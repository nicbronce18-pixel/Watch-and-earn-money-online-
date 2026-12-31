// Validation constants synchronized verbatim with firebase-blueprint.json
export const MAX_DISPLAY_NAME = 80;
export const MAX_UPI_LENGTH = 100;
export const MAX_PAYPAL_EMAIL = 120;
export const MAX_BANK_HOLDER = 80;
export const MAX_BANK_ACCOUNT = 24;
export const MAX_IFSC = 16;
export const MAX_BANK_NAME = 80;
export const MAX_TICKET_SUBJECT = 120;
export const MAX_TICKET_MESSAGE = 1000;
export const MAX_UTR_LENGTH = 64;
export const MAX_ADMIN_NOTE = 240;

export const COINS_PER_INR = 100;
export const AD_REWARD_COINS = 10;
export const AD_REWARD_INR = Number((AD_REWARD_COINS / COINS_PER_INR).toFixed(2));
export const MIN_WITHDRAWAL_INR = 100;
export const MIN_WITHDRAWAL_COINS = MIN_WITHDRAWAL_INR * COINS_PER_INR;
export const WITHDRAWAL_FEE_PERCENT = 5;

export const UPI_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
export const PAYPAL_EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const BANK_ACCOUNT_PATTERN = /^[0-9]{9,18}$/;
export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const UTR_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

export function inrToCoins(amountInr: number): number {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return 0;
  return Math.round(amountInr * COINS_PER_INR);
}

export function coinsToInr(coins: number): number {
  if (!Number.isFinite(coins) || coins <= 0) return 0;
  return Number((coins / COINS_PER_INR).toFixed(2));
}

export function formatCoinNumber(coins: number): string {
  const safe = Number.isFinite(coins) ? Math.round(coins) : 0;
  return safe.toLocaleString('en-US');
}

export function formatCoins(amountInr: number): string {
  return `${formatCoinNumber(inrToCoins(amountInr))} Coins`;
}

export function validatePayPalEmail(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'Please enter your PayPal email address.';
  if (value.length > MAX_PAYPAL_EMAIL) return 'PayPal email is too long.';
  if (!PAYPAL_EMAIL_PATTERN.test(value)) {
    return 'Enter a valid PayPal email (e.g. name@example.com).';
  }
  return null;
}

export interface WithdrawalBreakdown {
  grossAmount: number;
  feePercent: number;
  feeAmount: number;
  netPayable: number;
}

export function calculateWithdrawalBreakdown(rawAmount: number): WithdrawalBreakdown {
  const safeGross = Number.isFinite(rawAmount) && rawAmount > 0
    ? Number(rawAmount.toFixed(2))
    : 0;
  const feeAmount = Number(((safeGross * WITHDRAWAL_FEE_PERCENT) / 100).toFixed(2));
  const netPayable = Number(Math.max(0, safeGross - feeAmount).toFixed(2));
  return {
    grossAmount: safeGross,
    feePercent: WITHDRAWAL_FEE_PERCENT,
    feeAmount,
    netPayable,
  };
}

export function validateUtrNumber(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'Enter the Transaction ID or UTR number.';
  if (!UTR_PATTERN.test(value)) {
    return 'UTR / Transaction ID must be 6–64 alphanumeric characters (letters, digits, - or _).';
  }
  return null;
}

export function validateUpiId(raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'Please enter a valid UPI ID (e.g. name@okaxis).';
  if (value.length > MAX_UPI_LENGTH) return 'UPI ID is too long.';
  if (!UPI_PATTERN.test(value)) {
    return 'Invalid UPI format. Example: rahul@upi or priya@okhdfcbank';
  }
  return null;
}

export function validateBankDetails(input: {
  holderName: string;
  accountNumber: string;
  ifsc: string;
  bankName: string;
}): string | null {
  const holder = input.holderName.trim();
  const account = input.accountNumber.trim();
  const ifsc = input.ifsc.trim().toUpperCase();
  const bank = input.bankName.trim();

  if (!holder || holder.length > MAX_BANK_HOLDER) {
    return 'Enter account holder name (1–80 characters).';
  }
  if (!BANK_ACCOUNT_PATTERN.test(account)) {
    return 'Account number must be 9 to 18 digits.';
  }
  if (!IFSC_PATTERN.test(ifsc)) {
    return 'IFSC must be 11 characters (e.g. HDFC0001234).';
  }
  if (!bank || bank.length > MAX_BANK_NAME) {
    return 'Enter bank name (e.g. HDFC Bank, SBI).';
  }
  return null;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function maskAccountNumber(acc: string): string {
  if (!acc || acc.length < 4) return acc;
  return `•••• •••• ${acc.slice(-4)}`;
}

export function generateCardLast4(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  }
  return String(Math.abs(hash)).padStart(4, '0');
}

export function generateReferralCode(seed: string): string {
  const clean = seed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (clean.slice(0, 6) || 'BLUE88').padEnd(6, 'X');
  return `BV${suffix}`;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatHistoryDateGroup(
  ms: number,
  nowMs: number = Date.now()
): string {
  const date = new Date(ms);
  const now = new Date(nowMs);
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'TODAY';
  if (diffDays === 1) return 'YESTERDAY';

  const day = String(date.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS[date.getMonth()].toUpperCase();
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatHistoryTimestamp(ms: number): string {
  const date = new Date(ms);
  const day = String(date.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS[date.getMonth()];
  let hours = date.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hh}:${mm} ${ampm}`;
}

export function formatDisplayTxnId(
  kind: 'bank' | 'upi' | 'paypal' | 'ad_reward' | 'referral_bonus',
  id: string,
  utrNumber?: string
): string {
  const cleanUtr = (utrNumber || '').trim();
  if (cleanUtr) return cleanUtr;
  const cleanId = id.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (
    cleanId.startsWith('BANK') ||
    cleanId.startsWith('UPI') ||
    cleanId.startsWith('PAYPAL') ||
    cleanId.startsWith('EARN') ||
    cleanId.startsWith('REF')
  ) {
    return cleanId.slice(0, 14);
  }
  const digits = cleanId.replace(/[^0-9]/g, '').slice(-7).padStart(7, '2');
  const prefix =
    kind === 'bank'
      ? 'BANK'
      : kind === 'upi'
        ? 'UPI'
        : kind === 'paypal'
          ? 'PAYPAL'
          : kind === 'referral_bonus'
            ? 'REF'
            : 'EARN';
  return `${prefix}${digits}`;
}

export function groupItemsByDate<T extends { createdAtMs: number }>(
  items: T[],
  nowMs: number = Date.now()
): { label: string; items: T[] }[] {
  const sorted = [...items].sort((a, b) => b.createdAtMs - a.createdAtMs);
  const groups: { label: string; items: T[] }[] = [];
  for (const item of sorted) {
    const label = formatHistoryDateGroup(item.createdAtMs, nowMs);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.items.push(item);
    } else {
      groups.push({ label, items: [item] });
    }
  }
  return groups;
}

export function sortLeaderboardEntries<
  T extends { totalEarned: number; adsWatched: number; displayName: string },
>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    if (b.totalEarned !== a.totalEarned) return b.totalEarned - a.totalEarned;
    if (b.adsWatched !== a.adsWatched) return b.adsWatched - a.adsWatched;
    return a.displayName.localeCompare(b.displayName);
  });
}


