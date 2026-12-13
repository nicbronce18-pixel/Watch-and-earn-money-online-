// Validation constants synchronized verbatim with firebase-blueprint.json
export const MAX_DISPLAY_NAME = 80;
export const MAX_UPI_LENGTH = 100;
export const MAX_BANK_HOLDER = 80;
export const MAX_BANK_ACCOUNT = 24;
export const MAX_IFSC = 16;
export const MAX_BANK_NAME = 80;
export const MAX_TICKET_SUBJECT = 120;
export const MAX_TICKET_MESSAGE = 1000;
export const MAX_UTR_LENGTH = 64;
export const MAX_ADMIN_NOTE = 240;

export const MIN_WITHDRAWAL_INR = 100;
export const WITHDRAWAL_FEE_PERCENT = 5;

export const UPI_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
export const BANK_ACCOUNT_PATTERN = /^[0-9]{9,18}$/;
export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const UTR_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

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
