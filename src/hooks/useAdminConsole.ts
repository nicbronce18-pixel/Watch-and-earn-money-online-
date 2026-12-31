import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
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
import {
  DEFAULT_APP_CONFIG,
  normalizeAppConfig,
  validateAppConfig,
  validateBannerInput,
  validateBroadcastNotificationInput,
  validateCustomOfferInput,
  validatePaymentMethodInput,
  type AdminBanner,
  type AdminBroadcastNotification,
  type AdminCustomOffer,
  type AdminPaymentMethod,
  type AppConfig,
} from '../lib/adminConfig';
import { getGoogleAuthErrorInfo } from '../lib/authErrors';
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
    accountStatus: d.accountStatus === 'BLOCKED' ? 'BLOCKED' : 'ACTIVE',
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
      accountStatus: 'ACTIVE',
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
      accountStatus: 'ACTIVE',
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
      accountStatus: 'ACTIVE',
    },
  ];
}

function getDemoPaymentMethods(): AdminPaymentMethod[] {
  const now = Date.now();
  return [
    { id: 'pm-upi', name: 'UPI', minWithdrawInr: 100, active: true, createdAtMs: now - 300000 },
    { id: 'pm-bank', name: 'Bank Transfer', minWithdrawInr: 100, active: true, createdAtMs: now - 200000 },
    { id: 'pm-paypal', name: 'PayPal', minWithdrawInr: 100, active: true, createdAtMs: now - 100000 },
  ];
}

export function useAdminConsole(demoMode: boolean) {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [authCanTryRedirect, setAuthCanTryRedirect] = useState(false);
  const authInFlightRef = useRef(false);

  const [cloudWithdrawals, setCloudWithdrawals] = useState<WithdrawalRequestItem[]>([]);
  const [cloudUsers, setCloudUsers] = useState<WalletAccount[]>([]);
  const [cloudConfig, setCloudConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [cloudBanners, setCloudBanners] = useState<AdminBanner[]>([]);
  const [cloudOffers, setCloudOffers] = useState<AdminCustomOffer[]>([]);
  const [cloudPaymentMethods, setCloudPaymentMethods] = useState<AdminPaymentMethod[]>([]);
  const [cloudNotifications, setCloudNotifications] = useState<AdminBroadcastNotification[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [demoWithdrawals, setDemoWithdrawals] = useState<WithdrawalRequestItem[]>(getDemoWithdrawals);
  const [demoUsers, setDemoUsers] = useState<WalletAccount[]>(getDemoUsers);
  const [demoConfig, setDemoConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [demoBanners, setDemoBanners] = useState<AdminBanner[]>([]);
  const [demoOffers, setDemoOffers] = useState<AdminCustomOffer[]>([]);
  const [demoPaymentMethods, setDemoPaymentMethods] = useState<AdminPaymentMethod[]>(getDemoPaymentMethods);
  const [demoNotifications, setDemoNotifications] = useState<AdminBroadcastNotification[]>([]);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const info = getGoogleAuthErrorInfo(err);
      if (!info.silent) {
        setAuthError(info.message);
      }
    });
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
      setCloudConfig(DEFAULT_APP_CONFIG);
      setCloudBanners([]);
      setCloudOffers([]);
      setCloudPaymentMethods([]);
      setCloudNotifications([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);

    const unsubWd = onSnapshot(
      query(collection(db, 'withdrawals'), limit(100)),
      (snap) => {
        setCloudWithdrawals(
          snap.docs
            .map((d) => parseWithdrawalDoc(d.id, d.data()))
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
        setLoadingData(false);
      },
      (error) => {
        setLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, 'withdrawals');
      }
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(100)),
      (snap) => {
        setCloudUsers(
          snap.docs
            .map((d) => parseUserDoc(d.id, d.data()))
            .sort((a, b) => b.totalEarned - a.totalEarned)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    const unsubConfig = onSnapshot(
      doc(db, 'appConfig', 'global'),
      (snap) => {
        if (snap.exists()) {
          setCloudConfig(normalizeAppConfig(snap.data()));
        } else {
          setCloudConfig(DEFAULT_APP_CONFIG);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'appConfig/global')
    );

    const unsubBanners = onSnapshot(
      query(collection(db, 'banners'), limit(50)),
      (snap) => {
        setCloudBanners(
          snap.docs
            .map((d) => {
              const r = d.data();
              return {
                id: d.id,
                imageUrl: String(r.imageUrl || ''),
                targetLink: String(r.targetLink || ''),
                active: Boolean(r.active),
                createdAtMs: toMillis(r.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'banners')
    );

    const unsubOffers = onSnapshot(
      query(collection(db, 'customOffers'), limit(50)),
      (snap) => {
        setCloudOffers(
          snap.docs
            .map((d) => {
              const r = d.data();
              return {
                id: d.id,
                title: String(r.title || ''),
                url: String(r.url || ''),
                rewardCoins: Number(r.rewardCoins || 0),
                timerSeconds: Number(r.timerSeconds || 30),
                active: Boolean(r.active),
                createdAtMs: toMillis(r.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'customOffers')
    );

    const unsubPayments = onSnapshot(
      query(collection(db, 'paymentMethods'), limit(30)),
      (snap) => {
        setCloudPaymentMethods(
          snap.docs
            .map((d) => {
              const r = d.data();
              return {
                id: d.id,
                name: String(r.name || ''),
                minWithdrawInr: Number(r.minWithdrawInr || 100),
                active: Boolean(r.active),
                createdAtMs: toMillis(r.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'paymentMethods')
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), limit(50)),
      (snap) => {
        setCloudNotifications(
          snap.docs
            .map((d) => {
              const r = d.data();
              return {
                id: d.id,
                title: String(r.title || ''),
                body: String(r.body || ''),
                imageUrl: String(r.imageUrl || ''),
                createdAtMs: toMillis(r.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubWd();
      unsubUsers();
      unsubConfig();
      unsubBanners();
      unsubOffers();
      unsubPayments();
      unsubNotifs();
    };
  }, [authReady, isVerifiedAdmin]);

  const signInAsAdmin = useCallback(async () => {
    if (authInFlightRef.current) return;
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    setAuthCanTryRedirect(false);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const info = getGoogleAuthErrorInfo(err);
      if (!info.silent) {
        setAuthError(info.message);
        setAuthCanTryRedirect(info.canTryRedirect);
      }
    } finally {
      authInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const signInAsAdminEmail = useCallback(async (rawEmail: string, password: string) => {
    if (authInFlightRef.current) return false;
    const email = rawEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Please enter a valid admin email address.');
      setAuthInfo(null);
      return false;
    }
    if (!password || password.length < 6) {
      setAuthError('Please enter your password (at least 6 characters).');
      setAuthInfo(null);
      return false;
    }
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    setAuthCanTryRedirect(false);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return true;
    } catch (err) {
      const info = getGoogleAuthErrorInfo(err);
      setAuthError(info.message);
      return false;
    } finally {
      authInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const sendAdminPasswordReset = useCallback(async (rawEmail: string) => {
    if (authInFlightRef.current) return;
    const email = rawEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Enter your admin email address first, then click Forgot password?.');
      setAuthInfo(null);
      return;
    }
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthInfo(`Password reset link sent to ${email}. Check your inbox or spam folder.`);
    } catch (err) {
      const info = getGoogleAuthErrorInfo(err);
      setAuthError(info.message);
    } finally {
      authInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const sendAdminVerificationEmail = useCallback(async () => {
    if (!auth.currentUser || authInFlightRef.current) return;
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthInfo(
        `Verification email sent to ${auth.currentUser.email}. Click the link in your inbox, then tap "I've Verified — Refresh".`
      );
    } catch (err) {
      const info = getGoogleAuthErrorInfo(err);
      setAuthError(info.message);
    } finally {
      authInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const refreshAdminVerification = useCallback(async () => {
    if (!auth.currentUser || authInFlightRef.current) return;
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setAuthUser(auth.currentUser);
      if (!auth.currentUser.emailVerified) {
        setAuthError(
          'Your email is still not verified. Please click the verification link in your email inbox first.'
        );
      }
    } catch (err) {
      const info = getGoogleAuthErrorInfo(err);
      setAuthError(info.message);
    } finally {
      authInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const signInAsAdminRedirect = useCallback(async () => {
    if (authInFlightRef.current) return;
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      authInFlightRef.current = false;
      setAuthBusy(false);
      const info = getGoogleAuthErrorInfo(err);
      setAuthError(info.message);
      setAuthCanTryRedirect(false);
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

  const updateUserBalance = useCallback(
    async (userId: string, nextBalanceInr: number): Promise<{ ok: boolean; error?: string }> => {
      if (!Number.isFinite(nextBalanceInr) || nextBalanceInr < 0 || nextBalanceInr > 10_000_000) {
        return { ok: false, error: 'Balance must be between ₹0 and ₹10,000,000.' };
      }
      const rounded = Number(nextBalanceInr.toFixed(2));
      if (!isVerifiedAdmin && demoMode) {
        setDemoUsers((prev) =>
          prev.map((u) => (u.uid === userId ? { ...u, balance: rounded } : u))
        );
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await updateDoc(doc(db, 'users', userId), {
          balance: rounded,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const toggleUserBlock = useCallback(
    async (userId: string, nextStatus: 'ACTIVE' | 'BLOCKED'): Promise<{ ok: boolean; error?: string }> => {
      if (!isVerifiedAdmin && demoMode) {
        setDemoUsers((prev) =>
          prev.map((u) => (u.uid === userId ? { ...u, accountStatus: nextStatus } : u))
        );
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await updateDoc(doc(db, 'users', userId), {
          accountStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const approveWithdrawal = useCallback(
    async (withdrawalId: string, note = ''): Promise<{ ok: boolean; error?: string }> => {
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
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await updateDoc(doc(db, 'withdrawals', withdrawalId), {
          status: 'approved',
          adminNote: cleanNote,
          verifiedBy: authUser?.email || ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${withdrawalId}`);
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
      if (utrError) return { ok: false, error: utrError };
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
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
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
        handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${withdrawalId}`);
      }
    },
    [isVerifiedAdmin, demoMode, authUser?.email]
  );

  const rejectWithdrawal = useCallback(
    async (
      withdrawal: WithdrawalRequestItem,
      note = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanNote = (note.trim() || 'Rejected & refunded to wallet').slice(0, MAX_ADMIN_NOTE);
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
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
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
        handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${withdrawal.id}`);
      }
    },
    [isVerifiedAdmin, demoMode, authUser?.email]
  );

  const saveAppConfig = useCallback(
    async (cfg: AppConfig): Promise<{ ok: boolean; error?: string }> => {
      const err = validateAppConfig(cfg);
      if (err) return { ok: false, error: err };
      const cleaned: AppConfig = {
        dailyBonusCoins: Math.round(cfg.dailyBonusCoins),
        refRewardReferrer: Math.round(cfg.refRewardReferrer),
        refRewardReferee: Math.round(cfg.refRewardReferee),
        streakCoins: cfg.streakCoins.trim(),
        spinReward: Math.round(cfg.spinReward),
        spinDailyLimit: Math.round(cfg.spinDailyLimit),
        scratchReward: Math.round(cfg.scratchReward),
        scratchDailyLimit: Math.round(cfg.scratchDailyLimit),
        videoReward: Math.round(cfg.videoReward),
        videoDailyLimit: Math.round(cfg.videoDailyLimit),
        coinsPerInr: Math.round(cfg.coinsPerInr),
        telegramUrl: cfg.telegramUrl.trim(),
        youtubeUrl: cfg.youtubeUrl.trim(),
        instagramUrl: cfg.instagramUrl.trim(),
        allAdsEnabled: Boolean(cfg.allAdsEnabled),
        unityAdsEnabled: Boolean(cfg.unityAdsEnabled),
      };
      if (!isVerifiedAdmin && demoMode) {
        setDemoConfig(cleaned);
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await setDoc(doc(db, 'appConfig', 'global'), {
          ...cleaned,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'appConfig/global');
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const addBanner = useCallback(
    async (imageUrl: string, targetLink: string): Promise<{ ok: boolean; error?: string }> => {
      const err = validateBannerInput(imageUrl, targetLink);
      if (err) return { ok: false, error: err };
      const payload = {
        imageUrl: imageUrl.trim(),
        targetLink: targetLink.trim(),
        active: true,
      };
      if (!isVerifiedAdmin && demoMode) {
        setDemoBanners((prev) => [{ id: `bn-${Date.now()}`, ...payload, createdAtMs: Date.now() }, ...prev]);
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await addDoc(collection(db, 'banners'), { ...payload, createdAt: serverTimestamp() });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'banners');
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const deleteBanner = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isVerifiedAdmin && demoMode) {
        setDemoBanners((prev) => prev.filter((b) => b.id !== id));
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await deleteDoc(doc(db, 'banners', id));
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `banners/${id}`);
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const addCustomOffer = useCallback(
    async (input: {
      title: string;
      url: string;
      rewardCoins: number;
      timerSeconds: number;
    }): Promise<{ ok: boolean; error?: string }> => {
      const err = validateCustomOfferInput(input);
      if (err) return { ok: false, error: err };
      const payload = {
        title: input.title.trim(),
        url: input.url.trim(),
        rewardCoins: Math.round(input.rewardCoins),
        timerSeconds: Math.round(input.timerSeconds),
        active: true,
      };
      if (!isVerifiedAdmin && demoMode) {
        setDemoOffers((prev) => [{ id: `of-${Date.now()}`, ...payload, createdAtMs: Date.now() }, ...prev]);
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await addDoc(collection(db, 'customOffers'), { ...payload, createdAt: serverTimestamp() });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'customOffers');
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const deleteCustomOffer = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isVerifiedAdmin && demoMode) {
        setDemoOffers((prev) => prev.filter((o) => o.id !== id));
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await deleteDoc(doc(db, 'customOffers', id));
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `customOffers/${id}`);
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const addPaymentMethod = useCallback(
    async (
      name: string,
      minWithdrawInr: number,
      active: boolean
    ): Promise<{ ok: boolean; error?: string }> => {
      const err = validatePaymentMethodInput(name, minWithdrawInr);
      if (err) return { ok: false, error: err };
      const payload = {
        name: name.trim(),
        minWithdrawInr: Number(minWithdrawInr.toFixed(2)),
        active: Boolean(active),
      };
      if (!isVerifiedAdmin && demoMode) {
        setDemoPaymentMethods((prev) => [
          { id: `pm-${Date.now()}`, ...payload, createdAtMs: Date.now() },
          ...prev,
        ]);
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await addDoc(collection(db, 'paymentMethods'), { ...payload, createdAt: serverTimestamp() });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'paymentMethods');
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const deletePaymentMethod = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isVerifiedAdmin && demoMode) {
        setDemoPaymentMethods((prev) => prev.filter((p) => p.id !== id));
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await deleteDoc(doc(db, 'paymentMethods', id));
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `paymentMethods/${id}`);
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const sendBroadcastNotification = useCallback(
    async (
      title: string,
      body: string,
      imageUrl: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const err = validateBroadcastNotificationInput(title, body, imageUrl);
      if (err) return { ok: false, error: err };
      const payload = {
        title: title.trim(),
        body: body.trim(),
        imageUrl: imageUrl.trim(),
      };
      if (!isVerifiedAdmin && demoMode) {
        setDemoNotifications((prev) => [
          { id: `nt-${Date.now()}`, ...payload, createdAtMs: Date.now() },
          ...prev,
        ]);
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await addDoc(collection(db, 'notifications'), { ...payload, createdAt: serverTimestamp() });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'notifications');
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const deleteBroadcastNotification = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isVerifiedAdmin && demoMode) {
        setDemoNotifications((prev) => prev.filter((n) => n.id !== id));
        return { ok: true };
      }
      if (!isVerifiedAdmin) return { ok: false, error: 'Verified admin sign-in required.' };
      try {
        await deleteDoc(doc(db, 'notifications', id));
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `notifications/${id}`);
      }
    },
    [isVerifiedAdmin, demoMode]
  );

  const activeDemo = !isVerifiedAdmin && demoMode;

  return {
    authReady,
    authUser,
    authBusy,
    authError,
    authInfo,
    authCanTryRedirect,
    isVerifiedAdmin,
    isDemoMode: activeDemo,
    loadingData: activeDemo ? false : loadingData,
    withdrawals: activeDemo ? demoWithdrawals : cloudWithdrawals,
    users: activeDemo ? demoUsers : cloudUsers,
    appConfig: activeDemo ? demoConfig : cloudConfig,
    banners: activeDemo ? demoBanners : cloudBanners,
    offers: activeDemo ? demoOffers : cloudOffers,
    paymentMethods: activeDemo ? demoPaymentMethods : cloudPaymentMethods,
    notifications: activeDemo ? demoNotifications : cloudNotifications,
    signInAsAdmin,
    signInAsAdminEmail,
    signInAsAdminRedirect,
    sendAdminPasswordReset,
    sendAdminVerificationEmail,
    refreshAdminVerification,
    signOutAdmin,
    updateUserBalance,
    toggleUserBlock,
    approveWithdrawal,
    verifyWithdrawalPayment,
    rejectWithdrawal,
    saveAppConfig,
    addBanner,
    deleteBanner,
    addCustomOffer,
    deleteCustomOffer,
    addPaymentMethod,
    deletePaymentMethod,
    sendBroadcastNotification,
    deleteBroadcastNotification,
  };
}
