import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { ADMIN_EMAIL } from '../lib/constants';
import {
  MAX_ADMIN_NOTE,
  MAX_UTR_LENGTH,
  validateUtrNumber,
} from '../lib/validation';
import type {
  WalletAccount,
  WithdrawalRequestItem,
  WithdrawalStatus,
} from './useBlueVault';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (
    val &&
    typeof val === 'object' &&
    'seconds' in val &&
    typeof (val as { seconds: unknown }).seconds === 'number'
  ) {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function parseWithdrawalDoc(
  id: string,
  d: Record<string, unknown>
): WithdrawalRequestItem {
  return {
    id,
    uid: String(d.uid || ''),
    userName: String(d.userName || 'Member'),
    method:
      d.method === 'bank'
        ? 'bank'
        : d.method === 'paypal'
          ? 'paypal'
          : 'upi',
    destination: String(d.destination || ''),
    grossAmount: Number(d.grossAmount || 0),
    feePercent: Number(d.feePercent || 5),
    feeAmount: Number(d.feeAmount || 0),
    netPayable: Number(d.netPayable || 0),
    status: (d.status as WithdrawalStatus) || 'pending_approval',
    utrNumber: String(d.utrNumber || ''),
    adminNote: String(d.adminNote || ''),
    verifiedBy: String(d.verifiedBy || ''),
    createdAtMs: toMillis(d.createdAt),
    updatedAtMs: toMillis(d.updatedAt),
  };
}

function parseUserDoc(id: string, d: Record<string, unknown>): WalletAccount {
  return {
    uid: String(d.uid || id),
    displayName: String(d.displayName || 'Member'),
    email: String(d.email || ''),
    photoURL: String(d.photoURL || ''),
    balance: Number(d.balance || 0),
    totalEarned: Number(d.totalEarned || 0),
    adsWatched: Number(d.adsWatched || 0),
    cardLast4: String(d.cardLast4 || '0000'),
    referralCode: String(d.referralCode || ''),
    upiId: String(d.upiId || ''),
    paypalEmail: typeof d.paypalEmail === 'string' ? d.paypalEmail : '',
    bankHolderName: String(d.bankHolderName || ''),
    bankAccountNumber: String(d.bankAccountNumber || ''),
    bankIfsc: String(d.bankIfsc || ''),
    bankName: String(d.bankName || ''),
    countryCode: String(d.countryCode || 'IN'),
    currencyCode: String(d.currencyCode || 'INR'),
  };
}

function getDemoWithdrawals(): WithdrawalRequestItem[] {
  const now = Date.now();
  const hr = 1000 * 60 * 60;
  return [
    {
      id: 'WD904182',
      uid: 'u-demo-1',
      userName: 'Aarav Sharma',
      method: 'upi',
      destination: 'aarav.sharma@okhdfcbank',
      grossAmount: 250,
      feePercent: 5,
      feeAmount: 12.5,
      netPayable: 237.5,
      status: 'pending_approval',
      utrNumber: '',
      adminNote: '',
      verifiedBy: '',
      createdAtMs: now - hr * 1,
      updatedAtMs: now - hr * 1,
    },
    {
      id: 'WD904145',
      uid: 'u-demo-2',
      userName: 'Ananya Verma',
      method: 'bank',
      destination: 'HDFC Bank · •••• 7821',
      grossAmount: 500,
      feePercent: 5,
      feeAmount: 25,
      netPayable: 475,
      status: 'approved',
      utrNumber: '',
      adminNote: 'Verified KYC details, ready for IMPS',
      verifiedBy: ADMIN_EMAIL,
      createdAtMs: now - hr * 4,
      updatedAtMs: now - hr * 2,
    },
    {
      id: 'WD903990',
      uid: 'u-demo-3',
      userName: 'Rohan Kulkarni',
      method: 'upi',
      destination: 'rohan.k@ybl',
      grossAmount: 300,
      feePercent: 5,
      feeAmount: 15,
      netPayable: 285,
      status: 'paid',
      utrNumber: 'UPI42891044312',
      adminNote: 'Instant UPI payout sent',
      verifiedBy: ADMIN_EMAIL,
      createdAtMs: now - hr * 26,
      updatedAtMs: now - hr * 24,
    },
    {
      id: 'WD903812',
      uid: 'u-demo-4',
      userName: 'Priya Nair',
      method: 'paypal',
      destination: 'priya.nair@paypal.me',
      grossAmount: 150,
      feePercent: 5,
      feeAmount: 7.5,
      netPayable: 142.5,
      status: 'pending_approval',
      utrNumber: '',
      adminNote: '',
      verifiedBy: '',
      createdAtMs: now - hr * 6,
      updatedAtMs: now - hr * 6,
    },
  ];
}

function getDemoUsers(): WalletAccount[] {
  return [
    {
      uid: 'u-demo-1',
      displayName: 'Aarav Sharma',
      email: 'aarav.sharma@gmail.com',
      photoURL: '/src/assets/images/avatar_creative_man_1797045118675.jpg',
      balance: 420.5,
      totalEarned: 2840,
      adsWatched: 184,
      cardLast4: '4821',
      referralCode: 'BV4821IN',
      upiId: 'aarav.sharma@okhdfcbank',
      paypalEmail: '',
      bankHolderName: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankName: '',
      countryCode: 'IN',
      currencyCode: 'INR',
    },
    {
      uid: 'u-demo-2',
      displayName: 'Ananya Verma',
      email: 'ananya.verma@gmail.com',
      photoURL: '/src/assets/images/avatar_woman_studio_1797045117910.jpg',
      balance: 615.0,
      totalEarned: 3945.5,
      adsWatched: 258,
      cardLast4: '7821',
      referralCode: 'BV7821IN',
      upiId: '',
      paypalEmail: 'ananya.verma@gmail.com',
      bankHolderName: 'Ananya Verma',
      bankAccountNumber: '5010023947821',
      bankIfsc: 'HDFC0001245',
      bankName: 'HDFC Bank',
      countryCode: 'US',
      currencyCode: 'USD',
    },
    {
      uid: 'u-demo-3',
      displayName: 'Rohan Kulkarni',
      email: 'rohan.k@gmail.com',
      photoURL: '/src/assets/images/user_profile_avatar_1796697766122.jpg',
      balance: 195.0,
      totalEarned: 1620,
      adsWatched: 108,
      cardLast4: '9104',
      referralCode: 'BV9104IN',
      upiId: 'rohan.k@ybl',
      paypalEmail: '',
      bankHolderName: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankName: '',
      countryCode: 'GB',
      currencyCode: 'GBP',
    },
  ];
}

export function useAdminConsole(demoMode: boolean) {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudWithdrawals, setCloudWithdrawals] = useState<
    WithdrawalRequestItem[]
  >([]);
  const [cloudUsers, setCloudUsers] = useState<WalletAccount[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [demoWithdrawals, setDemoWithdrawals] = useState<
    WithdrawalRequestItem[]
  >(() => getDemoWithdrawals());
  const [demoUsers, setDemoUsers] = useState<WalletAccount[]>(() =>
    getDemoUsers()
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isVerifiedAdmin = Boolean(
    authUser?.emailVerified &&
      authUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    if (!authReady) return;
    if (!isVerifiedAdmin) {
      setCloudWithdrawals([]);
      setCloudUsers([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);

    const wdQuery = query(collection(db, 'withdrawals'), limit(100));
    const unsubWd = onSnapshot(
      wdQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => parseWithdrawalDoc(d.id, d.data()))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudWithdrawals(items);
        setLoadingData(false);
      },
      (error) => {
        setLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, 'withdrawals');
      }
    );

    const usersQuery = query(collection(db, 'users'), limit(100));
    const unsubUsers = onSnapshot(
      usersQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => parseUserDoc(d.id, d.data()))
          .sort((a, b) => b.totalEarned - a.totalEarned);
        setCloudUsers(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    return () => {
      unsubWd();
      unsubUsers();
    };
  }, [authReady, isVerifiedAdmin]);

  const signInAsAdmin = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const approveWithdrawal = useCallback(
    async (
      withdrawalId: string,
      note = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanNote = note.trim().slice(0, MAX_ADMIN_NOTE);

      if (!isVerifiedAdmin && demoMode) {
        setDemoWithdrawals((prev) =>
          prev.map((w) =>
            w.id === withdrawalId
              ? {
                  ...w,
                  status: 'approved',
                  adminNote: cleanNote || 'Approved by admin',
                  verifiedBy: ADMIN_EMAIL,
                  updatedAtMs: Date.now(),
                }
              : w
          )
        );
        return { ok: true };
      }

      if (!isVerifiedAdmin) {
        return { ok: false, error: 'Verified admin sign-in required.' };
      }

      const path = `withdrawals/${withdrawalId}`;
      try {
        await updateDoc(doc(db, 'withdrawals', withdrawalId), {
          status: 'approved',
          adminNote: cleanNote,
          verifiedBy: authUser?.email || ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isVerifiedAdmin, demoMode, authUser?.email]
  );

  const verifyWithdrawalPayment = useCallback(
    async (
      withdrawalId: string,
      rawUtr: string,
      note = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const utrError = validateUtrNumber(rawUtr);
      if (utrError) {
        return { ok: false, error: utrError };
      }
      const cleanUtr = rawUtr.trim().slice(0, MAX_UTR_LENGTH);
      const cleanNote = note.trim().slice(0, MAX_ADMIN_NOTE);

      if (!isVerifiedAdmin && demoMode) {
        setDemoWithdrawals((prev) =>
          prev.map((w) =>
            w.id === withdrawalId
              ? {
                  ...w,
                  status: 'paid',
                  utrNumber: cleanUtr,
                  adminNote: cleanNote || 'Payment verified & UTR recorded',
                  verifiedBy: ADMIN_EMAIL,
                  updatedAtMs: Date.now(),
                }
              : w
          )
        );
        return { ok: true };
      }

      if (!isVerifiedAdmin) {
        return { ok: false, error: 'Verified admin sign-in required.' };
      }

      const path = `withdrawals/${withdrawalId}`;
      try {
        await updateDoc(doc(db, 'withdrawals', withdrawalId), {
          status: 'paid',
          utrNumber: cleanUtr,
          adminNote: cleanNote,
          verifiedBy: authUser?.email || ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isVerifiedAdmin, demoMode, authUser?.email]
  );

  const rejectWithdrawal = useCallback(
    async (
      withdrawal: WithdrawalRequestItem,
      note = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanNote = (note.trim() || 'Rejected & refunded to wallet').slice(
        0,
        MAX_ADMIN_NOTE
      );

      if (!isVerifiedAdmin && demoMode) {
        setDemoWithdrawals((prev) =>
          prev.map((w) =>
            w.id === withdrawal.id
              ? {
                  ...w,
                  status: 'rejected',
                  adminNote: cleanNote,
                  verifiedBy: ADMIN_EMAIL,
                  updatedAtMs: Date.now(),
                }
              : w
          )
        );
        setDemoUsers((prev) =>
          prev.map((u) =>
            u.uid === withdrawal.uid
              ? { ...u, balance: Number((u.balance + withdrawal.grossAmount).toFixed(2)) }
              : u
          )
        );
        return { ok: true };
      }

      if (!isVerifiedAdmin) {
        return { ok: false, error: 'Verified admin sign-in required.' };
      }

      const path = `withdrawals/${withdrawal.id}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'withdrawals', withdrawal.id), {
          status: 'rejected',
          adminNote: cleanNote,
          verifiedBy: authUser?.email || ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', withdrawal.uid), {
          balance: increment(withdrawal.grossAmount),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isVerifiedAdmin, demoMode, authUser?.email]
  );

  const activeDemo = !isVerifiedAdmin && demoMode;

  return {
    authReady,
    authUser,
    authBusy,
    authError,
    isVerifiedAdmin,
    isDemoMode: activeDemo,
    loadingData: activeDemo ? false : loadingData,
    withdrawals: activeDemo ? demoWithdrawals : cloudWithdrawals,
    users: activeDemo ? demoUsers : cloudUsers,
    signInAsAdmin,
    signOutAdmin,
    approveWithdrawal,
    verifyWithdrawalPayment,
    rejectWithdrawal,
  };
}
