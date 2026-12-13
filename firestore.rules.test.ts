/**
 * Security Rules Verification Spec for BlueVault (Dirty Dozen Adversarial Payloads)
 * Covers Identity Integrity, PII Isolation, Action-Based Updates, and Input Hardening.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  guardTriggered: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on User Create',
    collectionPath: '/users/userA',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { uid: 'userA', isAdmin: true },
    guardTriggered: 'isValidUser().keys().hasOnly(...)',
  },
  {
    id: 2,
    name: 'Identity Spoofing on User Create',
    collectionPath: '/users/victimUid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { uid: 'victimUid' },
    guardTriggered: 'isOwner(userId) && data.uid == request.auth.uid',
  },
  {
    id: 3,
    name: 'Unverified Email Write Attempt',
    collectionPath: '/users/userA',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardTriggered: 'isVerifiedUser() (request.auth.token.email_verified == true)',
  },
  {
    id: 4,
    name: 'Cross-User PII Read Attempt',
    collectionPath: '/users/userB',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    guardTriggered: 'isOwner(userId)',
  },
  {
    id: 5,
    name: 'Arbitrary Balance Inflation Beyond Ad Reward Cap',
    collectionPath: '/users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { balance: 999999, totalEarned: 999999, adsWatched: 1 },
    guardTriggered: 'incoming().balance <= existing().balance + 50',
  },
  {
    id: 6,
    name: 'Negative Balance Withdrawal Attack',
    collectionPath: '/users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { balance: -100 },
    guardTriggered: 'incoming().balance >= 0',
  },
  {
    id: 7,
    name: 'Malformed UPI Handle Poisoning',
    collectionPath: '/users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { upiId: 'invalid-upi-handle' },
    guardTriggered: 'isValidUpi(data.upiId)',
  },
  {
    id: 8,
    name: 'Invalid IFSC Format Poisoning',
    collectionPath: '/users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { bankIfsc: '12345' },
    guardTriggered: 'isValidIfsc(data.bankIfsc)',
  },
  {
    id: 9,
    name: 'Immutable Card Last4 / Referral Code Tampering',
    collectionPath: '/users/userA',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { cardLast4: '9999', referralCode: 'HACKED' },
    guardTriggered: 'incoming().cardLast4 == existing().cardLast4 && affectedKeys().hasOnly(...)',
  },
  {
    id: 10,
    name: 'Client-Forged Transaction Timestamp',
    collectionPath: '/users/userA/transactions/tx1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    guardTriggered: 'data.createdAt == request.time',
  },
  {
    id: 11,
    name: 'Audit History Deletion / Tampering',
    collectionPath: '/users/userA/transactions/tx1',
    operation: 'delete',
    expectedOutcome: 'PERMISSION_DENIED',
    guardTriggered: 'allow update, delete: if false',
  },
  {
    id: 12,
    name: 'Private Users Collection Blanket List Scrape',
    collectionPath: '/users',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    guardTriggered: 'allow list: if false',
  },
];
