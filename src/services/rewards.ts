import {
  doc,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export const DAILY_AD_LIMIT = 24;
export const AD_REWARD_COINS = 10;
export const MAX_RECENT_EARNINGS = 20;

export interface RecentEarningEntry {
  coins: number;
  label: string;
  timestamp: string;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildRecentEarningsList(
  existing: unknown,
  entry: RecentEarningEntry
): RecentEarningEntry[] {
  const prev = Array.isArray(existing)
    ? (existing as RecentEarningEntry[])
    : [];
  return [entry, ...prev].slice(0, MAX_RECENT_EARNINGS);
}

export interface AddRewardResult {
  coins: number;
  adsWatchedToday: number;
  lastResetDate: string;
}

/**
 * Credits +10 Watch & Earn coins to users/{userId} in compliance with
 * firestore.rules (Action 10 daily reset + Action 11 atomic +10 credit,
 * max 24 ads/day, max 20 recentEarnings entries, server timestamp).
 */
export async function addRewardToUser(
  userId: string,
  amount: number = AD_REWARD_COINS
): Promise<AddRewardResult> {
  if (!userId || typeof userId !== 'string') {
    throw new Error('A valid userId is required.');
  }
  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    throw new Error('You must be signed in as this user to claim a reward.');
  }
  if (amount !== AD_REWARD_COINS) {
    throw new Error(
      `Reward amount must be exactly ${AD_REWARD_COINS} coins per completed ad.`
    );
  }

  const path = `users/${userId}`;
  const userRef = doc(db, 'users', userId);
  const today = getLocalDateKey();

  try {
    const outcome = await runTransaction(
      db,
      async (
        tx
      ): Promise<
        | { kind: 'done'; result: AddRewardResult }
        | {
            kind: 'reset';
            coins: number;
            recentEarnings: RecentEarningEntry[];
          }
      > => {
        const snap = await tx.get(userRef);
        if (!snap.exists()) {
          throw new Error('User profile document does not exist.');
        }

        const data = snap.data();
        const currentCoins =
          typeof data.coins === 'number' && Number.isFinite(data.coins)
            ? data.coins
            : 0;
        const lastResetDate =
          typeof data.lastResetDate === 'string' ? data.lastResetDate : '';
        const currentAdsToday =
          typeof data.adsWatchedToday === 'number' &&
          Number.isFinite(data.adsWatchedToday)
            ? data.adsWatchedToday
            : 0;
        const currentRecentEarnings = Array.isArray(data.recentEarnings)
          ? (data.recentEarnings as RecentEarningEntry[])
          : [];

        if (lastResetDate !== today) {
          return {
            kind: 'reset',
            coins: currentCoins,
            recentEarnings: currentRecentEarnings,
          };
        }

        if (currentAdsToday >= DAILY_AD_LIMIT) {
          throw new Error('Daily limit reached! Come back tomorrow.');
        }

        const nextCoins = currentCoins + AD_REWARD_COINS;
        const nextAdsWatchedToday = currentAdsToday + 1;
        const nextEntry: RecentEarningEntry = {
          coins: AD_REWARD_COINS,
          label: '+10 Coins (Ad Watched)',
          timestamp: new Date().toISOString(),
        };
        const nextRecentEarnings = buildRecentEarningsList(
          currentRecentEarnings,
          nextEntry
        );

        tx.update(userRef, {
          coins: nextCoins,
          adsWatchedToday: nextAdsWatchedToday,
          lastResetDate: today,
          recentEarnings: nextRecentEarnings,
          updatedAt: serverTimestamp(),
        });

        return {
          kind: 'done',
          result: {
            coins: nextCoins,
            adsWatchedToday: nextAdsWatchedToday,
            lastResetDate: today,
          },
        };
      }
    );

    if (outcome.kind === 'reset') {
      // Action 10: reset daily counter for the new day (preserving coins & recentEarnings)
      await updateDoc(userRef, {
        coins: outcome.coins,
        adsWatchedToday: 0,
        lastResetDate: today,
        recentEarnings: outcome.recentEarnings,
        updatedAt: serverTimestamp(),
      });
      return await addRewardToUser(userId, amount);
    }

    return outcome.result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'Daily limit reached! Come back tomorrow.' ||
        error.message === 'User profile document does not exist.')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
