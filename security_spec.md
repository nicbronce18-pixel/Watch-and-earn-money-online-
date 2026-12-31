# BlueVault Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation (Split Collection)**: Private user PII (`email`, `upiId`, `bankAccountNumber`, `bankIfsc`, `bankHolderName`) lives strictly in `/users/{userId}` and is readable/writable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). `/leaderboard/{userId}` contains zero PII.
2. **Master Gate on Subcollections**: Every document in `/users/{userId}/transactions/{txId}` and `/users/{userId}/supportTickets/{ticketId}` requires the parent `/users/{userId}` document to exist and belong to `request.auth.uid`.
3. **Immutable Audit History**: Wallet transactions and support tickets are append-only (`update` and `delete` denied) so users cannot tamper with historical payout records.
4. **Action-Based Balance & Payout Updates**: Every update to `/users/{userId}` passes `isValidUser()` plus an explicit action branch (`updateProfile`, `updateUpi`, `updateBank`, `creditAdReward`, `requestWithdrawal`) with `affectedKeys().hasOnly(...)` and strict numerical bounds (single ad reward capped at ₹50, withdrawals cannot make balance negative).
5. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must equal `request.time`; `uid`, `cardLast4`, `referralCode`, and `createdAt` are immutable after creation.
6. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on User Create**: `{ uid, ..., isAdmin: true }` -> Denied by `keys().hasOnly(...)`.
2. **Identity Spoofing**: Creating `/users/victimUid` with `uid: "victimUid"` while signed in as `attackerUid` -> Denied by `request.auth.uid == userId && data.uid == request.auth.uid`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to write `/users/{uid}` -> Denied by `isVerifiedUser()`.
4. **Cross-User PII Read**: Authenticated user A reads `/users/userB` -> Denied by `isOwner(userId)`.
5. **Arbitrary Balance Inflation**: Updating `/users/{uid}` setting `balance: 999999` in a single ad credit -> Denied by `incoming().balance <= existing().balance + 50`.
6. **Negative Balance Withdrawal**: Updating `/users/{uid}` setting `balance: -500` -> Denied by `incoming().balance >= 0`.
7. **Invalid UPI Format Poisoning**: Updating `upiId` to `"not-a-valid-upi"` or 5KB string -> Denied by regex and `.size() <= 100`.
8. **Invalid IFSC / Bank Account Poisoning**: Updating `bankIfsc` to `"12345"` -> Denied by IFSC regex `^[A-Z]{4}0[A-Z0-9]{6}$`.
9. **Immutable Field Tampering**: Updating `createdAt`, `uid`, `cardLast4`, or `referralCode` -> Denied by action `affectedKeys().hasOnly(...)` and immutability checks.
10. **Client-Forged Timestamp**: Creating a transaction with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> Denied by `data.createdAt == request.time`.
11. **Transaction History Tampering**: Attempting to `update` or `delete` `/users/{uid}/transactions/{txId}` -> Denied by `allow update, delete: if false`.
12. **Path ID Poisoning / Blanket Leaderboard Scrape**: Using a 200-char junk document ID or listing private `/users` collection -> Denied by `isValidId()` and `allow list: if isAdmin()` on `/users`.
13. **Admin-Only Config & Catalog Integrity**: `/appConfig/global`, `/banners`, `/customOffers`, `/paymentMethods`, and `/notifications` reject all non-admin writes and block `javascript:`/`data:` URLs via regex.
14. **Self-Unblock / Account Standing Tampering**: Non-admin users attempting to modify `accountStatus` on `/users/{uid}` -> Denied by owner action `affectedKeys().hasOnly(...)` allowlists.

