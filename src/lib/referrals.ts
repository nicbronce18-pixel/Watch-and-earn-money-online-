export const REFERRAL_CODE_PATTERN = /^[A-Z0-9]{4,16}$/;
export const MAX_REFERRAL_REWARD_COINS = 1000;
export const MAX_REFERRAL_REWARD_INR = 10;
export const PENDING_REFERRAL_STORAGE_KEY = 'bluevault_pending_ref_v1';

export interface ReferralEntry {
  id: string;
  refereeUid: string;
  refereeName: string;
  referrerUid: string;
  referrerCode: string;
  referrerRewardCoins: number;
  refereeRewardCoins: number;
  referrerRewardInr: number;
  refereeRewardInr: number;
  referrerClaimed: boolean;
  createdAtMs: number;
}

export function normalizeReferralCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function validateReferralCodeInput(
  rawCode: string,
  ownReferralCode: string,
  alreadyReferredByCode?: string
): string | null {
  if (alreadyReferredByCode && alreadyReferredByCode.trim().length > 0) {
    return 'You have already redeemed a referral code.';
  }
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return 'Please enter a referral code.';
  }
  if (!REFERRAL_CODE_PATTERN.test(code)) {
    return 'Referral code must be 4–16 letters or numbers (no spaces).';
  }
  if (ownReferralCode && code === ownReferralCode.trim().toUpperCase()) {
    return 'You cannot use your own referral code.';
  }
  return null;
}

export function computeReferralRewardInr(
  coins: number,
  coinsPerInr: number
): { coins: number; inr: number } {
  const safeRate = Number.isFinite(coinsPerInr) && coinsPerInr >= 1 ? coinsPerInr : 100;
  const safeCoins = Math.min(
    MAX_REFERRAL_REWARD_COINS,
    Math.max(1, Math.round(Number.isFinite(coins) ? coins : 0))
  );
  const rawInr = safeCoins / safeRate;
  const safeInr = Math.min(
    MAX_REFERRAL_REWARD_INR,
    Math.max(0.01, Number(rawInr.toFixed(2)))
  );
  return { coins: safeCoins, inr: safeInr };
}

export function buildReferralShareUrl(origin: string, referralCode: string): string {
  const cleanCode = normalizeReferralCode(referralCode);
  const base = origin.replace(/\/+$/, '');
  return `${base}/?ref=${encodeURIComponent(cleanCode)}`;
}

export function extractReferralFromSearch(search: string): string {
  try {
    const raw = new URLSearchParams(search).get('ref') || '';
    const cleaned = raw.trim().toUpperCase();
    return REFERRAL_CODE_PATTERN.test(cleaned) ? cleaned : '';
  } catch {
    return '';
  }
}

export function buildReferralShareText(
  referralCode: string,
  friendRewardCoins: number,
  shareUrl: string
): string {
  const cleanCode = normalizeReferralCode(referralCode);
  return `Join BlueVault and earn +${friendRewardCoins} Bonus Coins! Use my referral code ${cleanCode} or open: ${shareUrl}`;
}
