import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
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
  ADMIN_EMAIL,
  DEFAULT_AVATAR_URL,
  DEMO_LEADERBOARD_ENTRIES,
  type LeaderboardItem,
  type SponsoredAd,
} from '../lib/constants';
import { getGoogleAuthErrorInfo } from '../lib/authErrors';
import {
  calculateWithdrawalBreakdown,
  generateCardLast4,
  generateReferralCode,
  maskAccountNumber,
  MAX_ADMIN_NOTE,
  MAX_BANK_HOLDER,
  MAX_BANK_NAME,
  MAX_DISPLAY_NAME,
  MAX_TICKET_MESSAGE,
  MAX_TICKET_SUBJECT,
  MAX_UTR_LENGTH,
  MIN_WITHDRAWAL_INR,
  sortLeaderboardEntries,
  validateBankDetails,
  validatePayPalEmail,
  validateUpiId,
  validateUtrNumber,
  MAX_PAYPAL_EMAIL,
  AD_REWARD_INR,
  MIN_WITHDRAWAL_COINS,
  formatCoins,
} from '../lib/validation';
import {
  getCountryByCode,
  isSupportedCountryCode,
  isSupportedCurrencyCode,
} from '../lib/regions';
import {
  computeReferralRewardInr,
  normalizeReferralCode,
  validateReferralCodeInput,
  type ReferralEntry,
} from '../lib/referrals';

export interface WalletAccount {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  balance: number;
  totalEarned: number;
  adsWatched: number;
  cardLast4: string;
  referralCode: string;
  upiId: string;
  paypalEmail: string;
  bankHolderName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankName: string;
  countryCode: string;
  currencyCode: string;
  accountStatus?: 'ACTIVE' | 'BLOCKED';
  referredByCode?: string;
  referredByUid?: string;
  referralCount?: number;
  referralEarnings?: number;
  lastReferralId?: string;
}

export interface WalletTransactionItem {
  id: string;
  type:
    | 'ad_reward'
    | 'referral_bonus'
    | 'withdrawal_upi'
    | 'withdrawal_bank'
    | 'withdrawal_paypal';
  amount: number;
  title: string;
  destination: string;
  status: 'completed' | 'processing';
  createdAtMs: number;
}

export interface SupportTicketItem {
  id: string;
  subject: string;
  message: string;
  status: 'open';
  createdAtMs: number;
}

export type WithdrawalStatus =
  | 'pending_approval'
  | 'approved'
  | 'paid'
  | 'rejected';

export interface WithdrawalRequestItem {
  id: string;
  uid: string;
  userName: string;
  method: 'upi' | 'bank' | 'paypal';
  destination: string;
  grossAmount: number;
  feePercent: number;
  feeAmount: number;
  netPayable: number;
  status: WithdrawalStatus;
  utrNumber: string;
  adminNote: string;
  verifiedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

const GUEST_STORAGE_KEY = 'bluevault_guest_state_v4';

interface GuestState {
  account: WalletAccount;
  transactions: WalletTransactionItem[];
  tickets: SupportTicketItem[];
  withdrawals: WithdrawalRequestItem[];
  referrals: ReferralEntry[];
}

function getInitialGuestState(): GuestState {
  try {
    const saved = localStorage.getItem(GUEST_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<GuestState>;
      if (parsed.account && Array.isArray(parsed.transactions)) {
        return {
          account: {
            ...parsed.account,
            paypalEmail:
              typeof parsed.account.paypalEmail === 'string'
                ? parsed.account.paypalEmail
                : '',
            countryCode:
              typeof parsed.account.countryCode === 'string'
                ? parsed.account.countryCode
                : '',
            currencyCode:
              typeof parsed.account.currencyCode === 'string'
                ? parsed.account.currencyCode
                : '',
            referredByCode:
              typeof parsed.account.referredByCode === 'string'
                ? parsed.account.referredByCode
                : '',
            referredByUid:
              typeof parsed.account.referredByUid === 'string'
                ? parsed.account.referredByUid
                : '',
            referralCount: Number.isFinite(parsed.account.referralCount)
              ? Math.max(0, Math.floor(Number(parsed.account.referralCount)))
              : 0,
            referralEarnings: Number.isFinite(parsed.account.referralEarnings)
              ? Number(parsed.account.referralEarnings)
              : 0,
            lastReferralId:
              typeof parsed.account.lastReferralId === 'string'
                ? parsed.account.lastReferralId
                : '',
          },
          transactions: parsed.transactions,
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
          withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
          referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
        };
      }
    }
  } catch {
    // ignore storage read errors
  }
  return {
    account: {
      uid: 'guest-preview',
      displayName: 'Arjun Mehta',
      email: '',
      photoURL: DEFAULT_AVATAR_URL,
      balance: 0,
      totalEarned: 0,
      adsWatched: 0,
      cardLast4: '4829',
      referralCode: 'BV4829IN',
      upiId: '',
      paypalEmail: '',
      bankHolderName: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankName: '',
      countryCode: '',
      currencyCode: '',
      referredByCode: '',
      referredByUid: '',
      referralCount: 0,
      referralEarnings: 0,
      lastReferralId: '',
    },
    transactions: [],
    tickets: [],
    withdrawals: [],
    referrals: [],
  };
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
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

export function useBlueVault() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const authInFlightRef = useRef(false);

  const [guestState, setGuestState] = useState<GuestState>(getInitialGuestState);
  const [cloudAccount, setCloudAccount] = useState<WalletAccount | null>(null);
  const [cloudAccountLoaded, setCloudAccountLoaded] = useState(false);
  const [cloudTransactions, setCloudTransactions] = useState<WalletTransactionItem[]>([]);
  const [cloudTickets, setCloudTickets] = useState<SupportTicketItem[]>([]);
  const [cloudWithdrawals, setCloudWithdrawals] = useState<WithdrawalRequestItem[]>([]);
  const [cloudAdminWithdrawals, setCloudAdminWithdrawals] = useState<
    WithdrawalRequestItem[]
  >([]);
  const [cloudLeaderboard, setCloudLeaderboard] = useState<LeaderboardItem[]>([]);
  const [cloudReferrals, setCloudReferrals] = useState<ReferralEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [localAvatarOverride, setLocalAvatarOverride] = useState<string | null>(null);

  const saveGuestState = useCallback((updater: (prev: GuestState) => GuestState) => {
    setGuestState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  // Auth listener
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const info = getGoogleAuthErrorInfo(err);
      if (!info.silent) {
        setAuthError(info.message);
      }
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Bootstrap and subscribe to user account & subcollections when signed in
  const uid = authUser?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !authUser) {
      setCloudAccount(null);
      setCloudAccountLoaded(false);
      setCloudTransactions([]);
      setCloudTickets([]);
      setCloudReferrals([]);
      return;
    }
    setCloudAccountLoaded(false);

    let cancelled = false;
    const currentUid: string = uid;
    const userPath = `users/${currentUid}`;
    const userRef = doc(db, 'users', currentUid);

    async function ensureProfile() {
      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;
        if (!snap.exists()) {
          const displayName = (authUser?.displayName || 'BlueVault Member').slice(
            0,
            MAX_DISPLAY_NAME
          );
          const photoURL = (authUser?.photoURL || DEFAULT_AVATAR_URL).slice(0, 500);
          const email = (authUser?.email || '').slice(0, 120);
          const cardLast4 = generateCardLast4(currentUid);
          const referralCode = generateReferralCode(currentUid);

          const batch = writeBatch(db);
          batch.set(userRef, {
            uid: currentUid,
            displayName,
            email,
            photoURL,
            balance: 0,
            totalEarned: 0,
            adsWatched: 0,
            cardLast4,
            referralCode,
            upiId: '',
            paypalEmail: '',
            bankHolderName: '',
            bankAccountNumber: '',
            bankIfsc: '',
            bankName: '',
            countryCode: '',
            currencyCode: '',
            referredByCode: '',
            referredByUid: '',
            referralCount: 0,
            referralEarnings: 0,
            lastReferralId: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'leaderboard', currentUid), {
            uid: currentUid,
            displayName,
            photoURL,
            totalEarned: 0,
            adsWatched: 0,
            isPublic: true,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'referralCodes', referralCode), {
            code: referralCode,
            uid: currentUid,
            displayName,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } else {
          const d = snap.data();
          const lbRef = doc(db, 'leaderboard', currentUid);
          const lbSnap = await getDoc(lbRef);
          if (!lbSnap.exists()) {
            const batch = writeBatch(db);
            batch.set(lbRef, {
              uid: currentUid,
              displayName: String(d.displayName || authUser?.displayName || 'BlueVault Member').slice(
                0,
                MAX_DISPLAY_NAME
              ),
              photoURL: String(d.photoURL || authUser?.photoURL || DEFAULT_AVATAR_URL).slice(0, 500),
              totalEarned: Number(d.totalEarned || 0),
              adsWatched: Math.max(0, Math.floor(Number(d.adsWatched || 0))),
              isPublic: true,
              updatedAt: serverTimestamp(),
            });
            await batch.commit();
          }

          const existingCode = normalizeReferralCode(
            String(d.referralCode || generateReferralCode(currentUid))
          );
          if (existingCode.length >= 4 && existingCode.length <= 16) {
            const refCodeRef = doc(db, 'referralCodes', existingCode);
            const refCodeSnap = await getDoc(refCodeRef);
            if (!refCodeSnap.exists()) {
              await setDoc(refCodeRef, {
                code: existingCode,
                uid: currentUid,
                displayName: String(
                  d.displayName || authUser?.displayName || 'BlueVault Member'
                ).slice(0, MAX_DISPLAY_NAME),
                createdAt: serverTimestamp(),
              });
            }
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    }

    ensureProfile();

    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setCloudAccount({
            uid: String(d.uid || uid),
            displayName: String(d.displayName || 'BlueVault Member'),
            email: String(d.email || ''),
            photoURL: String(d.photoURL || DEFAULT_AVATAR_URL),
            balance: Number(d.balance || 0),
            totalEarned: Number(d.totalEarned || 0),
            adsWatched: Number(d.adsWatched || 0),
            cardLast4: String(d.cardLast4 || generateCardLast4(uid)),
            referralCode: String(d.referralCode || generateReferralCode(uid)),
            upiId: String(d.upiId || ''),
            paypalEmail: typeof d.paypalEmail === 'string' ? d.paypalEmail : '',
            bankHolderName: String(d.bankHolderName || ''),
            bankAccountNumber: String(d.bankAccountNumber || ''),
            bankIfsc: String(d.bankIfsc || ''),
            bankName: String(d.bankName || ''),
            countryCode: typeof d.countryCode === 'string' ? d.countryCode : '',
            currencyCode: typeof d.currencyCode === 'string' ? d.currencyCode : '',
            accountStatus: d.accountStatus === 'BLOCKED' ? 'BLOCKED' : 'ACTIVE',
            referredByCode:
              typeof d.referredByCode === 'string' ? d.referredByCode : '',
            referredByUid:
              typeof d.referredByUid === 'string' ? d.referredByUid : '',
            referralCount: Math.max(0, Math.floor(Number(d.referralCount || 0))),
            referralEarnings: Number(d.referralEarnings || 0),
            lastReferralId:
              typeof d.lastReferralId === 'string' ? d.lastReferralId : '',
          });
          setCloudAccountLoaded(true);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      }
    );

    const txPath = `users/${uid}/transactions`;
    const txQuery = query(
      collection(db, 'users', uid, 'transactions'),
      where('uid', '==', uid),
      limit(25)
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const items: WalletTransactionItem[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              type: d.type as WalletTransactionItem['type'],
              amount: Number(d.amount || 0),
              title: String(d.title || ''),
              destination: String(d.destination || ''),
              status: (d.status as WalletTransactionItem['status']) || 'completed',
              createdAtMs: toMillis(d.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudTransactions(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, txPath);
      }
    );

    const ticketPath = `users/${uid}/supportTickets`;
    const ticketQuery = query(
      collection(db, 'users', uid, 'supportTickets'),
      where('uid', '==', uid),
      limit(15)
    );
    const unsubTickets = onSnapshot(
      ticketQuery,
      (snap) => {
        const items: SupportTicketItem[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              subject: String(d.subject || ''),
              message: String(d.message || ''),
              status: 'open' as const,
              createdAtMs: toMillis(d.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudTickets(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, ticketPath);
      }
    );

    const referralsPath = 'referrals';
    const referralsQuery = query(
      collection(db, referralsPath),
      where('referrerUid', '==', uid),
      limit(30)
    );
    const unsubReferrals = onSnapshot(
      referralsQuery,
      (snap) => {
        const items: ReferralEntry[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              refereeUid: String(d.refereeUid || docSnap.id),
              refereeName: String(d.refereeName || 'BlueVault Member'),
              referrerUid: String(d.referrerUid || uid),
              referrerCode: String(d.referrerCode || ''),
              referrerRewardCoins: Math.max(
                0,
                Math.floor(Number(d.referrerRewardCoins || 0))
              ),
              refereeRewardCoins: Math.max(
                0,
                Math.floor(Number(d.refereeRewardCoins || 0))
              ),
              referrerRewardInr: Number(d.referrerRewardInr || 0),
              refereeRewardInr: Number(d.refereeRewardInr || 0),
              referrerClaimed: Boolean(d.referrerClaimed),
              createdAtMs: toMillis(d.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudReferrals(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, referralsPath);
      }
    );

    return () => {
      cancelled = true;
      unsubUser();
      unsubTx();
      unsubTickets();
      unsubReferrals();
    };
  }, [authReady, uid, authUser]);

  const isCloudAdmin = Boolean(
    authUser?.emailVerified &&
      authUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Subscribe to user's own withdrawal requests (and admin queue if verified admin)
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudWithdrawals([]);
      setCloudAdminWithdrawals([]);
      return;
    }

    const userWdPath = 'withdrawals';
    const userWdQuery = query(
      collection(db, userWdPath),
      where('uid', '==', uid),
      limit(30)
    );
    const unsubUserWd = onSnapshot(
      userWdQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => parseWithdrawalDoc(d.id, d.data()))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudWithdrawals(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, userWdPath);
      }
    );

    let unsubAdminWd: (() => void) | null = null;
    if (isCloudAdmin) {
      const adminWdQuery = query(collection(db, userWdPath), limit(40));
      unsubAdminWd = onSnapshot(
        adminWdQuery,
        (snap) => {
          const items = snap.docs
            .map((d) => parseWithdrawalDoc(d.id, d.data()))
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          setCloudAdminWithdrawals(items);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, userWdPath);
        }
      );
    } else {
      setCloudAdminWithdrawals([]);
    }

    return () => {
      unsubUserWd();
      if (unsubAdminWd) unsubAdminWd();
    };
  }, [authReady, uid, isCloudAdmin]);

  const refreshLeaderboard = useCallback(async () => {
    if (!authReady || !uid) return;
    setLeaderboardLoading(true);
    const path = 'leaderboard';
    try {
      const q = query(
        collection(db, path),
        where('isPublic', '==', true),
        limit(50)
      );
      const snap = await getDocs(q);
      const rows: LeaderboardItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid || docSnap.id),
          displayName: String(d.displayName || 'Member'),
          photoURL: String(d.photoURL || ''),
          totalEarned: Number(d.totalEarned || 0),
          adsWatched: Number(d.adsWatched || 0),
        };
      });
      setCloudLeaderboard(rows);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLeaderboardLoading(false);
    }
  }, [authReady, uid]);

  // Live real-time Firestore subscription for real users on /leaderboard
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudLeaderboard([]);
      setLeaderboardLoading(false);
      return;
    }

    const path = 'leaderboard';
    setLeaderboardLoading(true);
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(50)
    );

    const unsubLeaderboard = onSnapshot(
      q,
      (snap) => {
        const rows: LeaderboardItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid || docSnap.id),
            displayName: String(d.displayName || 'Member'),
            photoURL: String(d.photoURL || ''),
            totalEarned: Number(d.totalEarned || 0),
            adsWatched: Number(d.adsWatched || 0),
          };
        });
        setCloudLeaderboard(rows);
        setLeaderboardLoading(false);
      },
      (error) => {
        setLeaderboardLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return () => unsubLeaderboard();
  }, [authReady, uid]);

  const baseAccount = uid && cloudAccount ? cloudAccount : guestState.account;
  const activeUid = baseAccount.uid;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`bluevault_local_avatar_${activeUid}`);
      setLocalAvatarOverride(saved || null);
    } catch {
      setLocalAvatarOverride(null);
    }
  }, [activeUid]);

  const account: WalletAccount = localAvatarOverride
    ? { ...baseAccount, photoURL: localAvatarOverride }
    : baseAccount;
  const transactions = uid ? cloudTransactions : guestState.transactions;
  const tickets = uid ? cloudTickets : guestState.tickets;
  const withdrawals = uid ? cloudWithdrawals : guestState.withdrawals;
  const referrals = uid ? cloudReferrals : guestState.referrals;
  const adminWithdrawals = uid ? cloudAdminWithdrawals : guestState.withdrawals;
  const canUseAdminPanel = !uid || isCloudAdmin;

  // Populated community/demo leaderboard ranked together with active user
  const leaderboard: LeaderboardItem[] = (() => {
    const map = new Map<string, LeaderboardItem>();
    for (const item of DEMO_LEADERBOARD_ENTRIES) {
      map.set(item.uid, item);
    }
    for (const item of cloudLeaderboard) {
      map.set(item.uid, item);
    }
    if (uid && cloudAccount) {
      map.set(cloudAccount.uid, {
        uid: cloudAccount.uid,
        displayName: cloudAccount.displayName,
        photoURL: cloudAccount.photoURL,
        totalEarned: cloudAccount.totalEarned,
        adsWatched: cloudAccount.adsWatched,
      });
    } else if (!uid) {
      map.set(account.uid, {
        uid: account.uid,
        displayName: account.displayName,
        photoURL: baseAccount.photoURL,
        totalEarned: account.totalEarned,
        adsWatched: account.adsWatched,
      });
    }
    return sortLeaderboardEntries(Array.from(map.values()));
  })();

  const signInWithGoogle = useCallback(async () => {
    if (authInFlightRef.current) return;
    authInFlightRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const info = getGoogleAuthErrorInfo(err);
      if (!info.silent) {
        setAuthError(info.message);
      }
    } finally {
      authInFlightRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const saveCountryAndCurrency = useCallback(
    async (
      rawCountryCode: string,
      rawCurrencyCode?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const normalizedCountry = rawCountryCode.trim().toUpperCase();
      if (!isSupportedCountryCode(normalizedCountry)) {
        return { ok: false, error: 'Please select a supported country.' };
      }
      const region = getCountryByCode(normalizedCountry);
      const normalizedCurrency = (rawCurrencyCode || region.currencyCode)
        .trim()
        .toUpperCase();
      if (!isSupportedCurrencyCode(normalizedCurrency)) {
        return { ok: false, error: 'Unsupported currency selected.' };
      }

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: {
            ...prev.account,
            countryCode: region.code,
            currencyCode: normalizedCurrency,
          },
        }));
        return { ok: true };
      }

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          countryCode: region.code,
          currencyCode: normalizedCurrency,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, cloudAccount, saveGuestState]
  );

  const creditAdReward = useCallback(
    async (ad: SponsoredAd): Promise<number> => {
      const reward = AD_REWARD_INR;

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: {
            ...prev.account,
            balance: Number((prev.account.balance + reward).toFixed(2)),
            totalEarned: Number((prev.account.totalEarned + reward).toFixed(2)),
            adsWatched: prev.account.adsWatched + 1,
          },
          transactions: [
            {
              id: `guest-ad-${Date.now()}`,
              type: 'ad_reward' as const,
              amount: reward,
              title: `${ad.brand} Ad`,
              destination: 'BlueVault Card',
              status: 'completed' as const,
              createdAtMs: Date.now(),
            },
            ...prev.transactions,
          ].slice(0, 30),
        }));
        return reward;
      }

      const nextBalance = Number((cloudAccount.balance + reward).toFixed(2));
      const nextTotal = Number((cloudAccount.totalEarned + reward).toFixed(2));
      const nextAds = cloudAccount.adsWatched + 1;

      const userPath = `users/${uid}`;
      try {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', uid);
        const txRef = doc(collection(db, 'users', uid, 'transactions'));
        const lbRef = doc(db, 'leaderboard', uid);

        batch.update(userRef, {
          balance: nextBalance,
          totalEarned: nextTotal,
          adsWatched: nextAds,
          updatedAt: serverTimestamp(),
        });
        batch.set(txRef, {
          uid,
          type: 'ad_reward',
          amount: reward,
          title: `${ad.brand} Ad`.slice(0, 120),
          destination: 'BlueVault Card',
          status: 'completed',
          createdAt: serverTimestamp(),
        });
        batch.set(
          lbRef,
          {
            uid,
            displayName: cloudAccount.displayName.slice(0, MAX_DISPLAY_NAME),
            photoURL: cloudAccount.photoURL.slice(0, 500),
            totalEarned: nextTotal,
            adsWatched: nextAds,
            isPublic: true,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        await batch.commit();
        refreshLeaderboard();
        return reward;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    },
    [uid, cloudAccount, guestState.account.countryCode, saveGuestState, refreshLeaderboard]
  );

  const saveUpiId = useCallback(
    async (rawUpi: string): Promise<{ ok: boolean; error?: string }> => {
      const validationErr = validateUpiId(rawUpi);
      if (validationErr) return { ok: false, error: validationErr };
      const cleaned = rawUpi.trim();

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: { ...prev.account, upiId: cleaned },
        }));
        return { ok: true };
      }

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          upiId: cleaned,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, cloudAccount, saveGuestState]
  );

  const savePayPalEmail = useCallback(
    async (rawEmail: string): Promise<{ ok: boolean; error?: string }> => {
      const validationErr = validatePayPalEmail(rawEmail);
      if (validationErr) return { ok: false, error: validationErr };
      const cleaned = rawEmail.trim().slice(0, MAX_PAYPAL_EMAIL);

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: { ...prev.account, paypalEmail: cleaned },
        }));
        return { ok: true };
      }

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          paypalEmail: cleaned,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, cloudAccount, saveGuestState]
  );

  const saveBankAccount = useCallback(
    async (details: {
      holderName: string;
      accountNumber: string;
      ifsc: string;
      bankName: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const validationErr = validateBankDetails(details);
      if (validationErr) return { ok: false, error: validationErr };

      const payload = {
        bankHolderName: details.holderName.trim().slice(0, MAX_BANK_HOLDER),
        bankAccountNumber: details.accountNumber.trim(),
        bankIfsc: details.ifsc.trim().toUpperCase(),
        bankName: details.bankName.trim().slice(0, MAX_BANK_NAME),
      };

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: { ...prev.account, ...payload },
        }));
        return { ok: true };
      }

      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, cloudAccount, saveGuestState]
  );

  const withdrawFunds = useCallback(
    async (
      method: 'upi' | 'bank' | 'paypal',
      amount: number
    ): Promise<{ ok: boolean; error?: string; withdrawalId?: string }> => {
      if (Number.isNaN(amount) || amount < MIN_WITHDRAWAL_INR) {
        return {
          ok: false,
          error: `Minimum withdrawal is ${MIN_WITHDRAWAL_COINS.toLocaleString('en-US')} Coins (₹${MIN_WITHDRAWAL_INR}).`,
        };
      }
      if (amount > account.balance) {
        return { ok: false, error: 'Insufficient coins balance for this withdrawal.' };
      }
      if (method === 'upi' && !account.upiId) {
        return { ok: false, error: 'Please save your UPI ID first.' };
      }
      if (method === 'paypal' && !account.paypalEmail) {
        return { ok: false, error: 'Please save your PayPal email first.' };
      }
      if (
        method === 'bank' &&
        (!account.bankAccountNumber || !account.bankIfsc || !account.bankHolderName)
      ) {
        return { ok: false, error: 'Please save your Bank Account details first.' };
      }

      const breakdown = calculateWithdrawalBreakdown(amount);
      const destination =
        method === 'upi'
          ? account.upiId
          : method === 'paypal'
            ? account.paypalEmail
            : `${account.bankName} · ${maskAccountNumber(account.bankAccountNumber)} (${account.bankIfsc})`;
      const txType: WalletTransactionItem['type'] =
        method === 'upi'
          ? 'withdrawal_upi'
          : method === 'paypal'
            ? 'withdrawal_paypal'
            : 'withdrawal_bank';
      const txTitle =
        method === 'upi'
          ? `UPI Payout (${formatCoins(breakdown.grossAmount)})`
          : method === 'paypal'
            ? `PayPal Payout (${formatCoins(breakdown.grossAmount)})`
            : `Bank Payout (${formatCoins(breakdown.grossAmount)})`;

      if (!uid || !cloudAccount) {
        const now = Date.now();
        const requestId = `WD-${new Date(now).getFullYear()}-${String(now).slice(-4)}`;
        const newWithdrawal: WithdrawalRequestItem = {
          id: requestId,
          uid: account.uid,
          userName: account.displayName,
          method,
          destination,
          grossAmount: breakdown.grossAmount,
          feePercent: breakdown.feePercent,
          feeAmount: breakdown.feeAmount,
          netPayable: breakdown.netPayable,
          status: 'pending_approval',
          utrNumber: '',
          adminNote: '',
          verifiedBy: '',
          createdAtMs: now,
          updatedAtMs: now,
        };
        saveGuestState((prev) => ({
          ...prev,
          account: {
            ...prev.account,
            balance: Number((prev.account.balance - breakdown.grossAmount).toFixed(2)),
          },
          transactions: [
            {
              id: `guest-wd-${now}`,
              type: txType,
              amount: breakdown.grossAmount,
              title: txTitle,
              destination,
              status: 'processing' as const,
              createdAtMs: now,
            },
            ...prev.transactions,
          ].slice(0, 30),
          withdrawals: [newWithdrawal, ...prev.withdrawals].slice(0, 30),
        }));
        return { ok: true, withdrawalId: requestId };
      }

      const nextBalance = Number(
        (cloudAccount.balance - breakdown.grossAmount).toFixed(2)
      );
      const path = `withdrawals`;
      try {
        const batch = writeBatch(db);
        const userRef = doc(db, 'users', uid);
        const txRef = doc(collection(db, 'users', uid, 'transactions'));
        const wdRef = doc(collection(db, 'withdrawals'));

        batch.update(userRef, {
          balance: nextBalance,
          updatedAt: serverTimestamp(),
        });
        batch.set(txRef, {
          uid,
          type: txType,
          amount: breakdown.grossAmount,
          title: txTitle.slice(0, 120),
          destination: destination.slice(0, 120),
          status: 'processing',
          createdAt: serverTimestamp(),
        });
        batch.set(wdRef, {
          uid,
          userName: cloudAccount.displayName.slice(0, MAX_DISPLAY_NAME),
          method,
          destination: destination.slice(0, 160),
          grossAmount: breakdown.grossAmount,
          feePercent: breakdown.feePercent,
          feeAmount: breakdown.feeAmount,
          netPayable: breakdown.netPayable,
          status: 'pending_approval',
          utrNumber: '',
          adminNote: '',
          verifiedBy: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return { ok: true, withdrawalId: wdRef.id };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [uid, cloudAccount, account, saveGuestState]
  );

  const approveWithdrawal = useCallback(
    async (
      withdrawalId: string,
      rawNote = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const note = rawNote.trim().slice(0, MAX_ADMIN_NOTE);
      const reviewer = authUser?.email || ADMIN_EMAIL;

      if (!uid) {
        saveGuestState((prev) => ({
          ...prev,
          withdrawals: prev.withdrawals.map((w) =>
            w.id === withdrawalId && w.status === 'pending_approval'
              ? {
                  ...w,
                  status: 'approved' as const,
                  adminNote: note || 'Approved for payout release',
                  verifiedBy: reviewer,
                  updatedAtMs: Date.now(),
                }
              : w
          ),
        }));
        return { ok: true };
      }

      if (!isCloudAdmin) {
        return { ok: false, error: 'Admin verification privileges required.' };
      }

      const path = `withdrawals/${withdrawalId}`;
      try {
        await updateDoc(doc(db, 'withdrawals', withdrawalId), {
          status: 'approved',
          adminNote: note || 'Approved for payout release',
          verifiedBy: reviewer.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, isCloudAdmin, authUser, saveGuestState]
  );

  const verifyWithdrawalPayment = useCallback(
    async (
      withdrawalId: string,
      rawUtr: string,
      rawNote = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const utrErr = validateUtrNumber(rawUtr);
      if (utrErr) return { ok: false, error: utrErr };

      const utrNumber = rawUtr.trim().slice(0, MAX_UTR_LENGTH);
      const note = rawNote.trim().slice(0, MAX_ADMIN_NOTE);
      const reviewer = authUser?.email || ADMIN_EMAIL;

      if (!uid) {
        saveGuestState((prev) => ({
          ...prev,
          withdrawals: prev.withdrawals.map((w) =>
            w.id === withdrawalId &&
            (w.status === 'pending_approval' || w.status === 'approved')
              ? {
                  ...w,
                  status: 'paid' as const,
                  utrNumber,
                  adminNote: note || 'Payment verified & UTR recorded',
                  verifiedBy: reviewer,
                  updatedAtMs: Date.now(),
                }
              : w
          ),
        }));
        return { ok: true };
      }

      if (!isCloudAdmin) {
        return { ok: false, error: 'Admin verification privileges required.' };
      }

      const path = `withdrawals/${withdrawalId}`;
      try {
        await updateDoc(doc(db, 'withdrawals', withdrawalId), {
          status: 'paid',
          utrNumber,
          adminNote: note || 'Payment verified & UTR recorded',
          verifiedBy: reviewer.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, isCloudAdmin, authUser, saveGuestState]
  );

  const rejectWithdrawal = useCallback(
    async (
      withdrawal: WithdrawalRequestItem,
      rawNote = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      const note =
        rawNote.trim().slice(0, MAX_ADMIN_NOTE) ||
        'Request rejected — gross amount refunded to wallet';
      const reviewer = authUser?.email || ADMIN_EMAIL;

      if (!uid) {
        saveGuestState((prev) => {
          const target = prev.withdrawals.find((w) => w.id === withdrawal.id);
          if (
            !target ||
            target.status === 'paid' ||
            target.status === 'rejected'
          ) {
            return prev;
          }
          return {
            ...prev,
            account: {
              ...prev.account,
              balance: Number(
                (prev.account.balance + target.grossAmount).toFixed(2)
              ),
            },
            withdrawals: prev.withdrawals.map((w) =>
              w.id === withdrawal.id
                ? {
                    ...w,
                    status: 'rejected' as const,
                    adminNote: note,
                    verifiedBy: reviewer,
                    updatedAtMs: Date.now(),
                  }
                : w
            ),
          };
        });
        return { ok: true };
      }

      if (!isCloudAdmin) {
        return { ok: false, error: 'Admin verification privileges required.' };
      }

      const path = `withdrawals/${withdrawal.id}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'withdrawals', withdrawal.id), {
          status: 'rejected',
          adminNote: note,
          verifiedBy: reviewer.slice(0, 120),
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
    [uid, isCloudAdmin, authUser, saveGuestState]
  );

  const updateDisplayName = useCallback(
    async (rawName: string): Promise<{ ok: boolean; error?: string }> => {
      const cleaned = rawName.trim().slice(0, MAX_DISPLAY_NAME);
      if (!cleaned) return { ok: false, error: 'Display name cannot be empty.' };

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: { ...prev.account, displayName: cleaned },
        }));
        return { ok: true };
      }

      const path = `users/${uid}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          displayName: cleaned,
          photoURL: cloudAccount.photoURL.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'leaderboard', uid), {
          displayName: cleaned,
          photoURL: cloudAccount.photoURL.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        refreshLeaderboard();
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, cloudAccount, saveGuestState, refreshLeaderboard]
  );

  const updateProfilePhoto = useCallback(
    async (
      nextPhotoUrl: string,
      isLocalDataUrl = false
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleaned = nextPhotoUrl.trim();
      if (!cleaned) {
        return { ok: false, error: 'Please choose or upload a valid photo.' };
      }

      const storageKey = `bluevault_local_avatar_${activeUid}`;

      // Custom uploaded image (data URL): store locally on device so Firestore docs never hold blobs
      if (isLocalDataUrl || cleaned.startsWith('data:image/')) {
        try {
          localStorage.setItem(storageKey, cleaned);
          setLocalAvatarOverride(cleaned);
          return { ok: true };
        } catch {
          return {
            ok: false,
            error: 'Image is too large to save locally. Try a smaller photo.',
          };
        }
      }

      if (cleaned.length > 500) {
        return { ok: false, error: 'Photo URL is too long (max 500 characters).' };
      }

      // Clear local override when picking a preset or Google photo
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore storage errors
      }
      setLocalAvatarOverride(null);

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          account: { ...prev.account, photoURL: cleaned },
        }));
        return { ok: true };
      }

      const path = `users/${uid}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid), {
          displayName: cloudAccount.displayName.slice(0, MAX_DISPLAY_NAME),
          photoURL: cleaned,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'leaderboard', uid), {
          displayName: cloudAccount.displayName.slice(0, MAX_DISPLAY_NAME),
          photoURL: cleaned,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        refreshLeaderboard();
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [activeUid, uid, cloudAccount, saveGuestState, refreshLeaderboard]
  );

  const resetGuestSession = useCallback(() => {
    try {
      localStorage.removeItem(GUEST_STORAGE_KEY);
      localStorage.removeItem('bluevault_local_avatar_guest-preview');
    } catch {
      // ignore storage errors
    }
    setLocalAvatarOverride(null);
    setGuestState(getInitialGuestState());
  }, []);

  const submitSupportTicket = useCallback(
    async (
      rawSubject: string,
      rawMessage: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const subject = rawSubject.trim().slice(0, MAX_TICKET_SUBJECT);
      const message = rawMessage.trim().slice(0, MAX_TICKET_MESSAGE);
      if (!subject || !message) {
        return { ok: false, error: 'Please fill in both subject and message.' };
      }

      if (!uid || !cloudAccount) {
        saveGuestState((prev) => ({
          ...prev,
          tickets: [
            {
              id: `guest-tk-${Date.now()}`,
              subject,
              message,
              status: 'open' as const,
              createdAtMs: Date.now(),
            },
            ...prev.tickets,
          ].slice(0, 15),
        }));
        return { ok: true };
      }

      const path = `users/${uid}/supportTickets`;
      try {
        await addDoc(collection(db, 'users', uid, 'supportTickets'), {
          uid,
          subject,
          message,
          status: 'open',
          createdAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, cloudAccount, saveGuestState]
  );

  const redeemReferralCode = useCallback(
    async (
      rawCode: string,
      referrerRewardCoins: number,
      refereeRewardCoins: number,
      coinsPerInr: number
    ): Promise<{
      ok: boolean;
      error?: string;
      rewardCoins?: number;
      rewardInr?: number;
    }> => {
      const validationError = validateReferralCodeInput(
        rawCode,
        account.referralCode,
        account.referredByCode
      );
      if (validationError) {
        return { ok: false, error: validationError };
      }

      const cleanCode = normalizeReferralCode(rawCode);
      const referrerReward = computeReferralRewardInr(
        referrerRewardCoins,
        coinsPerInr
      );
      const refereeReward = computeReferralRewardInr(
        refereeRewardCoins,
        coinsPerInr
      );

      if (!uid || !cloudAccount) {
        const now = Date.now();
        saveGuestState((prev) => ({
          ...prev,
          account: {
            ...prev.account,
            balance: Number((prev.account.balance + refereeReward.inr).toFixed(2)),
            totalEarned: Number(
              (prev.account.totalEarned + refereeReward.inr).toFixed(2)
            ),
            referredByCode: cleanCode,
            referredByUid: 'guest-referrer',
          },
          transactions: [
            {
              id: `guest-ref-${now}`,
              type: 'referral_bonus' as const,
              amount: refereeReward.inr,
              title: `Referral Bonus (${cleanCode})`,
              destination: 'BlueVault Card',
              status: 'completed' as const,
              createdAtMs: now,
            },
            ...prev.transactions,
          ].slice(0, 30),
        }));
        return {
          ok: true,
          rewardCoins: refereeReward.coins,
          rewardInr: refereeReward.inr,
        };
      }

      const codePath = `referralCodes/${cleanCode}`;
      try {
        const codeSnap = await getDoc(doc(db, 'referralCodes', cleanCode));
        if (!codeSnap.exists()) {
          return {
            ok: false,
            error: 'Referral code not found. Please check and try again.',
          };
        }
        const codeData = codeSnap.data();
        const referrerUid = String(codeData.uid || '');
        if (!referrerUid) {
          return { ok: false, error: 'Referral code is invalid.' };
        }
        if (referrerUid === uid) {
          return { ok: false, error: 'You cannot use your own referral code.' };
        }

        const nextBalance = Number(
          (cloudAccount.balance + refereeReward.inr).toFixed(2)
        );
        const nextTotal = Number(
          (cloudAccount.totalEarned + refereeReward.inr).toFixed(2)
        );

        const batch = writeBatch(db);
        batch.set(doc(db, 'referrals', uid), {
          refereeUid: uid,
          refereeName: (cloudAccount.displayName || 'BlueVault Member').slice(
            0,
            MAX_DISPLAY_NAME
          ),
          referrerUid,
          referrerCode: cleanCode,
          referrerRewardCoins: referrerReward.coins,
          refereeRewardCoins: refereeReward.coins,
          referrerRewardInr: referrerReward.inr,
          refereeRewardInr: refereeReward.inr,
          referrerClaimed: false,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', uid), {
          balance: nextBalance,
          totalEarned: nextTotal,
          referredByCode: cleanCode,
          referredByUid: referrerUid,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'users', uid, 'transactions')), {
          uid,
          type: 'referral_bonus',
          amount: refereeReward.inr,
          title: `Referral Bonus (${cleanCode})`.slice(0, 120),
          destination: 'BlueVault Card',
          status: 'completed',
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        return {
          ok: true,
          rewardCoins: refereeReward.coins,
          rewardInr: refereeReward.inr,
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to apply referral code.';
        if (message.includes('already') || message.includes('permission')) {
          return {
            ok: false,
            error: 'Referral code could not be applied (may already be claimed).',
          };
        }
        handleFirestoreError(error, OperationType.WRITE, codePath);
      }
    },
    [uid, cloudAccount, account.referralCode, account.referredByCode, saveGuestState]
  );

  const claimReferralBonus = useCallback(
    async (
      referral: ReferralEntry
    ): Promise<{
      ok: boolean;
      error?: string;
      rewardCoins?: number;
      rewardInr?: number;
    }> => {
      if (referral.referrerClaimed) {
        return { ok: false, error: 'This referral bonus is already claimed.' };
      }

      if (!uid || !cloudAccount) {
        const now = Date.now();
        saveGuestState((prev) => ({
          ...prev,
          account: {
            ...prev.account,
            balance: Number(
              (prev.account.balance + referral.referrerRewardInr).toFixed(2)
            ),
            totalEarned: Number(
              (prev.account.totalEarned + referral.referrerRewardInr).toFixed(2)
            ),
            referralCount: (prev.account.referralCount || 0) + 1,
            referralEarnings: Number(
              (
                (prev.account.referralEarnings || 0) + referral.referrerRewardInr
              ).toFixed(2)
            ),
            lastReferralId: referral.refereeUid,
          },
          referrals: prev.referrals.map((item) =>
            item.id === referral.id ? { ...item, referrerClaimed: true } : item
          ),
          transactions: [
            {
              id: `guest-ref-claim-${now}`,
              type: 'referral_bonus' as const,
              amount: referral.referrerRewardInr,
              title: `Invite Bonus · ${referral.refereeName}`.slice(0, 120),
              destination: 'BlueVault Card',
              status: 'completed' as const,
              createdAtMs: now,
            },
            ...prev.transactions,
          ].slice(0, 30),
        }));
        return {
          ok: true,
          rewardCoins: referral.referrerRewardCoins,
          rewardInr: referral.referrerRewardInr,
        };
      }

      const refPath = `referrals/${referral.refereeUid}`;
      try {
        const nextBalance = Number(
          (cloudAccount.balance + referral.referrerRewardInr).toFixed(2)
        );
        const nextTotal = Number(
          (cloudAccount.totalEarned + referral.referrerRewardInr).toFixed(2)
        );
        const nextCount = Math.max(0, Math.floor(cloudAccount.referralCount || 0)) + 1;
        const nextRefEarnings = Number(
          (
            (cloudAccount.referralEarnings || 0) + referral.referrerRewardInr
          ).toFixed(2)
        );

        const batch = writeBatch(db);
        batch.update(doc(db, 'referrals', referral.refereeUid), {
          referrerClaimed: true,
        });
        batch.update(doc(db, 'users', uid), {
          balance: nextBalance,
          totalEarned: nextTotal,
          referralCount: nextCount,
          referralEarnings: nextRefEarnings,
          lastReferralId: referral.refereeUid,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'users', uid, 'transactions')), {
          uid,
          type: 'referral_bonus',
          amount: referral.referrerRewardInr,
          title: `Invite Bonus · ${referral.refereeName}`.slice(0, 120),
          destination: 'BlueVault Card',
          status: 'completed',
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        return {
          ok: true,
          rewardCoins: referral.referrerRewardCoins,
          rewardInr: referral.referrerRewardInr,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, refPath);
      }
    },
    [uid, cloudAccount, saveGuestState]
  );

  return {
    authReady,
    accountLoaded: !uid || cloudAccountLoaded,
    isSignedIn: Boolean(uid),
    isAdmin: isCloudAdmin,
    canUseAdminPanel,
    googlePhotoUrl: authUser?.photoURL ?? null,
    authBusy,
    authError,
    account,
    transactions,
    tickets,
    withdrawals,
    referrals,
    adminWithdrawals,
    leaderboard,
    leaderboardLoading,
    signInWithGoogle,
    logout,
    resetGuestSession,
    saveCountryAndCurrency,
    creditAdReward,
    saveUpiId,
    savePayPalEmail,
    saveBankAccount,
    withdrawFunds,
    approveWithdrawal,
    verifyWithdrawalPayment,
    rejectWithdrawal,
    updateDisplayName,
    updateProfilePhoto,
    submitSupportTicket,
    refreshLeaderboard,
    redeemReferralCode,
    claimReferralBonus,
  };
}
