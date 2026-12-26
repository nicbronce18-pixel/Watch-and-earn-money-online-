import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Edit3,
  Mail,
  Smartphone,
  Wallet as WalletIcon,
} from 'lucide-react';
import type {
  WalletAccount,
  WalletTransactionItem,
  WithdrawalRequestItem,
} from '../hooks/useBlueVault';
import { POPULAR_INDIAN_BANKS } from '../lib/constants';
import {
  calculateWithdrawalBreakdown,
  COINS_PER_INR,
  coinsToInr,
  formatCoinNumber,
  formatCoins,
  formatINR,
  inrToCoins,
  maskAccountNumber,
  MAX_BANK_ACCOUNT,
  MAX_BANK_HOLDER,
  MAX_BANK_NAME,
  MAX_IFSC,
  MAX_PAYPAL_EMAIL,
  MAX_UPI_LENGTH,
  MIN_WITHDRAWAL_COINS,
  WITHDRAWAL_FEE_PERCENT,
} from '../lib/validation';
import {
  FALLBACK_RATES_FROM_INR,
  formatExchangeRateSummary,
  formatLocalCurrency,
} from '../lib/regions';
import { WithdrawalTracker } from './WithdrawalTracker';
import { CoinIcon } from './CoinIcon';

interface WalletViewProps {
  account: WalletAccount;
  transactions: WalletTransactionItem[];
  withdrawals: WithdrawalRequestItem[];
  isSignedIn: boolean;
  countryCode?: string;
  currencyCode?: string;
  rates?: Record<string, number>;
  rateSource?: 'live' | 'fallback';
  onSignIn: () => void;
  onSaveUpi: (upiId: string) => Promise<{ ok: boolean; error?: string }>;
  onSaveBank: (details: {
    holderName: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSavePayPal: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onWithdraw: (
    method: 'upi' | 'bank' | 'paypal',
    amount: number
  ) => Promise<{ ok: boolean; error?: string; withdrawalId?: string }>;
}

const UPI_SUFFIXES = ['@upi', '@okhdfcbank', '@okicici', '@ybl'];
const COIN_PRESETS = [10_000, 20_000, 50_000];

export function WalletView({
  account,
  transactions,
  withdrawals,
  isSignedIn,
  countryCode = 'IN',
  currencyCode = 'INR',
  rates = FALLBACK_RATES_FROM_INR,
  rateSource = 'live',
  onSignIn,
  onSaveUpi,
  onSaveBank,
  onSavePayPal,
  onWithdraw,
}: WalletViewProps) {
  const [payoutTab, setPayoutTab] = useState<'upi' | 'bank' | 'paypal'>('upi');

  // UPI form state
  const [upiInput, setUpiInput] = useState(account.upiId);
  const [editingUpi, setEditingUpi] = useState(!account.upiId);
  const [upiFeedback, setUpiFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [savingUpi, setSavingUpi] = useState(false);

  // PayPal form state
  const [paypalInput, setPaypalInput] = useState(account.paypalEmail || '');
  const [editingPayPal, setEditingPayPal] = useState(!account.paypalEmail);
  const [paypalFeedback, setPaypalFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [savingPayPal, setSavingPayPal] = useState(false);

  // Bank form state
  const hasSavedBank = Boolean(
    account.bankAccountNumber && account.bankIfsc && account.bankHolderName
  );
  const [holderName, setHolderName] = useState(account.bankHolderName);
  const [bankName, setBankName] = useState(
    account.bankName || POPULAR_INDIAN_BANKS[0]
  );
  const [accountNumber, setAccountNumber] = useState(account.bankAccountNumber);
  const [ifsc, setIfsc] = useState(account.bankIfsc);
  const [editingBank, setEditingBank] = useState(!hasSavedBank);
  const [bankFeedback, setBankFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [savingBank, setSavingBank] = useState(false);

  // Withdrawal form state (entered in Coins)
  const [withdrawCoins, setWithdrawCoins] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawFeedback, setWithdrawFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    setUpiInput(account.upiId);
    if (account.upiId) setEditingUpi(false);
  }, [account.upiId]);

  useEffect(() => {
    const email = account.paypalEmail || '';
    setPaypalInput(email);
    if (email) setEditingPayPal(false);
  }, [account.paypalEmail]);

  useEffect(() => {
    setHolderName(account.bankHolderName);
    if (account.bankName) setBankName(account.bankName);
    setAccountNumber(account.bankAccountNumber);
    setIfsc(account.bankIfsc);
    if (account.bankAccountNumber && account.bankIfsc) {
      setEditingBank(false);
    }
  }, [
    account.bankHolderName,
    account.bankName,
    account.bankAccountNumber,
    account.bankIfsc,
  ]);

  const activeCurrency = (currencyCode || 'INR').toUpperCase();
  const activeCountry = (countryCode || 'IN').toUpperCase();

  const formatAmt = (inr: number) =>
    activeCurrency === 'INR'
      ? formatINR(inr)
      : formatLocalCurrency(inr, activeCurrency, rates, activeCountry);

  const fxRateSummary = formatExchangeRateSummary(activeCurrency, rates);

  const parsedCoins = Number(withdrawCoins);
  const validCoins = Number.isFinite(parsedCoins) && parsedCoins > 0 ? Math.floor(parsedCoins) : 0;
  const grossInr = coinsToInr(validCoins);
  const breakdown = calculateWithdrawalBreakdown(grossInr);

  const handleSaveUpi = async (e: FormEvent) => {
    e.preventDefault();
    setUpiFeedback(null);
    setSavingUpi(true);
    try {
      const res = await onSaveUpi(upiInput);
      if (res.ok) {
        setEditingUpi(false);
        setUpiFeedback({ type: 'ok', text: 'UPI ID saved for withdrawals.' });
      } else {
        setUpiFeedback({
          type: 'err',
          text: res.error || 'Could not save UPI ID.',
        });
      }
    } finally {
      setSavingUpi(false);
    }
  };

  const handleSavePayPal = async (e: FormEvent) => {
    e.preventDefault();
    setPaypalFeedback(null);
    setSavingPayPal(true);
    try {
      const res = await onSavePayPal(paypalInput);
      if (res.ok) {
        setEditingPayPal(false);
        setPaypalFeedback({
          type: 'ok',
          text: 'PayPal email saved for withdrawals.',
        });
      } else {
        setPaypalFeedback({
          type: 'err',
          text: res.error || 'Could not save PayPal email.',
        });
      }
    } finally {
      setSavingPayPal(false);
    }
  };

  const handleSaveBank = async (e: FormEvent) => {
    e.preventDefault();
    setBankFeedback(null);
    setSavingBank(true);
    try {
      const res = await onSaveBank({
        holderName,
        accountNumber,
        ifsc,
        bankName,
      });
      if (res.ok) {
        setEditingBank(false);
        setBankFeedback({
          type: 'ok',
          text: 'Bank account saved for IMPS/NEFT withdrawals.',
        });
      } else {
        setBankFeedback({
          type: 'err',
          text: res.error || 'Could not save bank details.',
        });
      }
    } finally {
      setSavingBank(false);
    }
  };

  const methodLabel =
    payoutTab === 'upi' ? 'UPI' : payoutTab === 'bank' ? 'Bank' : 'PayPal';

  const handleWithdraw = async (e: FormEvent) => {
    e.preventDefault();
    setWithdrawFeedback(null);
    const coinsNum = Number(withdrawCoins);
    if (!Number.isFinite(coinsNum) || coinsNum < MIN_WITHDRAWAL_COINS) {
      setWithdrawFeedback({
        type: 'err',
        text: `Minimum withdrawal is ${formatCoinNumber(MIN_WITHDRAWAL_COINS)} Coins (₹100).`,
      });
      return;
    }
    const inrAmount = coinsToInr(Math.floor(coinsNum));
    setWithdrawing(true);
    try {
      const res = await onWithdraw(payoutTab, inrAmount);
      if (res.ok) {
        const calc = calculateWithdrawalBreakdown(inrAmount);
        setWithdrawCoins('');
        setWithdrawFeedback({
          type: 'ok',
          text: `Withdrawal request ${res.withdrawalId ? `(${res.withdrawalId}) ` : ''}submitted via ${methodLabel} — Net payable ${formatAmt(calc.netPayable)} after 5% fee.`,
        });
      } else {
        setWithdrawFeedback({
          type: 'err',
          text: res.error || 'Unable to submit withdrawal request.',
        });
      }
    } finally {
      setWithdrawing(false);
    }
  };

  const applyUpiSuffix = (suffix: string) => {
    const base = upiInput.split('@')[0].trim();
    if (!base) {
      setUpiInput(`member${suffix}`);
      return;
    }
    setUpiInput(`${base}${suffix}`);
  };

  const canWithdraw =
    payoutTab === 'upi'
      ? Boolean(account.upiId)
      : payoutTab === 'bank'
        ? hasSavedBank
        : Boolean(account.paypalEmail);

  const missingMethodLabel =
    payoutTab === 'upi'
      ? 'UPI ID'
      : payoutTab === 'bank'
        ? 'Bank Account'
        : 'PayPal Email';

  return (
    <div className="space-y-4">
      {/* Wallet Coin Balance Overview */}
      <section className="glass-panel rounded-[24px] p-4 space-y-3">
        <div>
          <p className="text-xs font-medium text-sky-200/75">
            Available Coins
          </p>
          <p className="font-mono tabular-nums text-[28px] font-bold text-white mt-0.5 leading-tight inline-flex items-center gap-2">
            <CoinIcon size={26} className="drop-shadow-[0_2px_6px_rgba(245,158,11,0.38)]" />
            <span>{formatCoins(account.balance)}</span>
          </p>
          <p className="text-[11.5px] text-sky-200/70 mt-1">
            {COINS_PER_INR} Coins = ₹1 · Min {formatCoinNumber(MIN_WITHDRAWAL_COINS)} Coins · Earned{' '}
            {formatCoins(account.totalEarned)}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-sky-300 mt-1">
            Converted value: ≈ {formatAmt(account.balance)}
            {fxRateSummary
              ? ` · ${fxRateSummary} (${rateSource === 'live' ? 'Live' : 'Ref'})`
              : ''}
          </p>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full h-11 px-4 rounded-xl glass-surface text-xs font-semibold text-sky-100 hover:text-white hover:bg-sky-500/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            Sign in to Cloud Sync
          </button>
        )}
      </section>

      {/* Single-Column Mobile Stack: Withdrawal Form & Recent Activity */}
      <div className="space-y-4">
        {/* Withdrawal Section (UPI & Bank Payment + Fee Breakdown) */}
        <section className="glass-panel rounded-[24px] p-4 space-y-4">
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Redeem Coins
              </h2>
              <p className="text-xs text-sky-200/70 mt-0.5">
                {COINS_PER_INR} Coins = ₹1 · Min {formatCoinNumber(MIN_WITHDRAWAL_COINS)} Coins · {WITHDRAWAL_FEE_PERCENT}% fee
              </p>
            </div>

            {/* Interactive Segmented Control: UPI | Bank | PayPal */}
            <div
              role="tablist"
              aria-label="Withdrawal payment method"
              className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-sky-100/75 backdrop-blur-md border border-white/90"
            >
              <button
                type="button"
                role="tab"
                aria-selected={payoutTab === 'upi'}
                onClick={() => {
                  setPayoutTab('upi');
                  setWithdrawFeedback(null);
                }}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  payoutTab === 'upi'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-sky-200/75 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                UPI
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={payoutTab === 'bank'}
                onClick={() => {
                  setPayoutTab('bank');
                  setWithdrawFeedback(null);
                }}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  payoutTab === 'bank'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-sky-200/75 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                Bank
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={payoutTab === 'paypal'}
                onClick={() => {
                  setPayoutTab('paypal');
                  setWithdrawFeedback(null);
                }}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  payoutTab === 'paypal'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-sky-200/75 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                PayPal
              </button>
            </div>
          </div>

          {/* UPI Payment Details */}
          {payoutTab === 'upi' && (
            <div className="space-y-4 pt-1">
              {!editingUpi && account.upiId ? (
                <div className="flex items-center justify-between gap-4 py-3.5 border-y border-sky-200/12">
                  <div className="min-w-0">
                    <p className="text-xs text-sky-200/70">Saved UPI ID</p>
                    <p className="font-mono text-base font-semibold text-white truncate mt-0.5">
                      {account.upiId}
                    </p>
                    <p className="text-xs text-sky-300/80 mt-0.5">
                      UPI Payment · Admin verified with UTR recording
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUpi(true);
                      setUpiFeedback(null);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl glass-surface text-xs font-semibold text-sky-100 hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveUpi} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="upi-id-input"
                      className="block text-xs font-medium text-sky-100/85 mb-1.5"
                    >
                      Enter your UPI ID
                    </label>
                    <input
                      id="upi-id-input"
                      type="text"
                      maxLength={MAX_UPI_LENGTH}
                      value={upiInput}
                      onChange={(e) => setUpiInput(e.target.value)}
                      placeholder="yourname@okhdfcbank"
                      className="w-full h-12 px-4 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm font-mono text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {UPI_SUFFIXES.map((suffix) => (
                      <button
                        key={suffix}
                        type="button"
                        onClick={() => applyUpiSuffix(suffix)}
                        className="h-8 px-2.5 rounded-lg bg-sky-500/12 border border-sky-300/18 text-xs font-mono text-sky-200 hover:bg-sky-500/22 hover:text-white transition-colors cursor-pointer"
                      >
                        {suffix}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={savingUpi}
                      className="watch-ads-cta h-11 px-5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {savingUpi ? 'Saving...' : 'Save UPI ID'}
                    </button>
                    {account.upiId && (
                      <button
                        type="button"
                        onClick={() => {
                          setUpiInput(account.upiId);
                          setEditingUpi(false);
                        }}
                        className="h-11 px-4 rounded-xl text-xs font-medium text-sky-200/80 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}

              {upiFeedback && (
                <p
                  className={`text-xs flex items-center gap-2 ${
                    upiFeedback.type === 'ok' ? 'text-sky-300' : 'text-rose-300'
                  }`}
                >
                  {upiFeedback.type === 'ok' && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{upiFeedback.text}</span>
                </p>
              )}
            </div>
          )}

          {/* Bank Account Details */}
          {payoutTab === 'bank' && (
            <div className="space-y-4 pt-1">
              {!editingBank && hasSavedBank ? (
                <div className="flex items-start justify-between gap-4 py-3.5 border-y border-sky-200/12">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-sky-200/70">Saved Bank Account</p>
                    <p className="font-display text-base font-semibold text-white truncate">
                      {account.bankName}
                    </p>
                    <p className="text-xs text-sky-100/85">
                      {account.bankHolderName}
                    </p>
                    <p className="font-mono tabular-nums text-xs text-sky-200/80">
                      {maskAccountNumber(account.bankAccountNumber)} · IFSC{' '}
                      {account.bankIfsc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBank(true);
                      setBankFeedback(null);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl glass-surface text-xs font-semibold text-sky-100 hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveBank} className="space-y-3.5">
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label
                        htmlFor="bank-holder"
                        className="block text-xs font-medium text-sky-100/85 mb-1.5"
                      >
                        Account Holder Name
                      </label>
                      <input
                        id="bank-holder"
                        type="text"
                        maxLength={MAX_BANK_HOLDER}
                        value={holderName}
                        onChange={(e) => setHolderName(e.target.value)}
                        placeholder="Arjun Mehta"
                        className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="bank-name"
                        className="block text-xs font-medium text-sky-100/85 mb-1.5"
                      >
                        Bank Name
                      </label>
                      <input
                        id="bank-name"
                        type="text"
                        list="indian-banks-list"
                        maxLength={MAX_BANK_NAME}
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="HDFC Bank"
                        className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                      />
                      <datalist id="indian-banks-list">
                        {POPULAR_INDIAN_BANKS.map((bank) => (
                          <option key={bank} value={bank} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label
                        htmlFor="bank-acc"
                        className="block text-xs font-medium text-sky-100/85 mb-1.5"
                      >
                        Account Number
                      </label>
                      <input
                        id="bank-acc"
                        type="text"
                        inputMode="numeric"
                        maxLength={MAX_BANK_ACCOUNT}
                        value={accountNumber}
                        onChange={(e) =>
                          setAccountNumber(e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="9 to 18 digits"
                        className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm font-mono tabular-nums text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="bank-ifsc"
                        className="block text-xs font-medium text-sky-100/85 mb-1.5"
                      >
                        IFSC Code
                      </label>
                      <input
                        id="bank-ifsc"
                        type="text"
                        maxLength={MAX_IFSC}
                        value={ifsc}
                        onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                        placeholder="HDFC0001234"
                        className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm font-mono uppercase text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={savingBank}
                      className="watch-ads-cta h-11 px-5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {savingBank ? 'Saving...' : 'Save Bank Account'}
                    </button>
                    {hasSavedBank && (
                      <button
                        type="button"
                        onClick={() => {
                          setHolderName(account.bankHolderName);
                          setBankName(account.bankName);
                          setAccountNumber(account.bankAccountNumber);
                          setIfsc(account.bankIfsc);
                          setEditingBank(false);
                        }}
                        className="h-11 px-4 rounded-xl text-xs font-medium text-sky-200/80 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}

              {bankFeedback && (
                <p
                  className={`text-xs flex items-center gap-2 ${
                    bankFeedback.type === 'ok' ? 'text-sky-300' : 'text-rose-300'
                  }`}
                >
                  {bankFeedback.type === 'ok' && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{bankFeedback.text}</span>
                </p>
              )}
            </div>
          )}

          {/* PayPal Email Details */}
          {payoutTab === 'paypal' && (
            <div className="space-y-4 pt-1">
              {!editingPayPal && account.paypalEmail ? (
                <div className="flex items-center justify-between gap-4 py-3.5 border-y border-sky-200/12">
                  <div className="min-w-0">
                    <p className="text-xs text-sky-200/70">Saved PayPal Email</p>
                    <p className="font-mono text-base font-semibold text-white truncate mt-0.5">
                      {account.paypalEmail}
                    </p>
                    <p className="text-xs text-sky-300/80 mt-0.5">
                      PayPal Transfer · Admin verified with transaction ID
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPayPal(true);
                      setPaypalFeedback(null);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl glass-surface text-xs font-semibold text-sky-100 hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSavePayPal} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="paypal-email-input"
                      className="block text-xs font-medium text-sky-100/85 mb-1.5"
                    >
                      Enter your PayPal Email
                    </label>
                    <input
                      id="paypal-email-input"
                      type="email"
                      maxLength={MAX_PAYPAL_EMAIL}
                      value={paypalInput}
                      onChange={(e) => setPaypalInput(e.target.value)}
                      placeholder="yourname@example.com"
                      className="w-full h-12 px-4 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm font-mono text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={savingPayPal}
                      className="watch-ads-cta h-11 px-5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {savingPayPal ? 'Saving...' : 'Save PayPal Email'}
                    </button>
                    {account.paypalEmail && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaypalInput(account.paypalEmail || '');
                          setEditingPayPal(false);
                        }}
                        className="h-11 px-4 rounded-xl text-xs font-medium text-sky-200/80 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}

              {paypalFeedback && (
                <p
                  className={`text-xs flex items-center gap-2 ${
                    paypalFeedback.type === 'ok' ? 'text-sky-300' : 'text-rose-300'
                  }`}
                >
                  {paypalFeedback.type === 'ok' && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{paypalFeedback.text}</span>
                </p>
              )}
            </div>
          )}

          {/* Withdrawal Coin Input + Live Converted Value / 5% Fee / Net Payable Breakdown */}
          <form
            onSubmit={handleWithdraw}
            className="pt-4 border-t border-sky-200/12 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="withdraw-coins"
                className="text-sm font-display font-semibold text-white"
              >
                Coins to Withdraw ({methodLabel})
              </label>
              <span className="text-xs text-sky-200/75 font-mono tabular-nums">
                Min {formatCoinNumber(MIN_WITHDRAWAL_COINS)} Coins
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none flex items-center justify-center">
                  <CoinIcon size={20} />
                </span>
                <input
                  id="withdraw-coins"
                  type="number"
                  step="100"
                  min={MIN_WITHDRAWAL_COINS}
                  value={withdrawCoins}
                  onChange={(e) => setWithdrawCoins(e.target.value)}
                  placeholder={String(MIN_WITHDRAWAL_COINS)}
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-base font-mono tabular-nums text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const maxCoins = Math.floor(inrToCoins(account.balance));
                  const val =
                    maxCoins >= MIN_WITHDRAWAL_COINS
                      ? maxCoins
                      : MIN_WITHDRAWAL_COINS;
                  setWithdrawCoins(String(val));
                }}
                className="h-12 px-4 rounded-xl glass-surface text-xs font-semibold text-sky-200 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Max
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {COIN_PRESETS.map((presetCoins) => (
                <button
                  key={presetCoins}
                  type="button"
                  onClick={() => setWithdrawCoins(String(presetCoins))}
                  className="h-9 px-2 rounded-lg bg-sky-500/10 border border-sky-300/15 text-xs font-mono tabular-nums text-sky-100 hover:bg-sky-500/20 cursor-pointer whitespace-nowrap text-center"
                >
                  {formatCoinNumber(presetCoins)}
                </button>
              ))}
            </div>

            {/* Coins / Converted Value / 5% Withdrawal Fee / Net Payable Breakdown */}
            <div className="rounded-2xl bg-white/70 backdrop-blur-md border border-white/90 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-sky-200/80">
                <span>Coins to Redeem</span>
                <span className="font-mono tabular-nums font-medium text-white">
                  {formatCoinNumber(validCoins)} Coins
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-sky-200/80">
                <span>Converted Value ({COINS_PER_INR} Coins = ₹1)</span>
                <span className="font-mono tabular-nums font-medium text-white">
                  {formatAmt(breakdown.grossAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-sky-200/80">
                <span>Withdrawal Fee ({WITHDRAWAL_FEE_PERCENT}%)</span>
                <span className="font-mono tabular-nums font-medium text-sky-200">
                  -{formatAmt(breakdown.feeAmount)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-sky-200/12 flex items-center justify-between">
                <span className="text-sm font-display font-semibold text-white">
                  Net Payable Amount
                </span>
                <span className="font-mono tabular-nums text-base font-bold text-sky-300">
                  {formatAmt(breakdown.netPayable)}
                </span>
              </div>
            </div>

            {withdrawFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                  withdrawFeedback.type === 'ok'
                    ? 'bg-sky-500/15 text-sky-100 border border-sky-300/25'
                    : 'bg-rose-500/15 text-rose-100 border border-rose-300/25'
                }`}
              >
                {withdrawFeedback.type === 'ok' && (
                  <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                )}
                <span>{withdrawFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={withdrawing || !canWithdraw}
              className={`w-full h-12 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all ${
                !canWithdraw
                  ? 'bg-sky-200/70 text-slate-500 border border-white/80 cursor-not-allowed'
                  : 'watch-ads-cta text-white cursor-pointer disabled:opacity-60'
              }`}
            >
              <WalletIcon className="w-4 h-4" />
              {withdrawing
                ? 'Submitting request...'
                : !canWithdraw
                  ? `Save ${missingMethodLabel} to Withdraw`
                  : validCoins >= MIN_WITHDRAWAL_COINS
                    ? `Request ${formatAmt(breakdown.netPayable)} via ${methodLabel}`
                    : `Request ${methodLabel} Withdrawal`}
            </button>
          </form>
        </section>

        {/* 3D Withdrawal History & Earning History */}
        <WithdrawalTracker
          withdrawals={withdrawals}
          transactions={transactions}
          currencyCode={activeCurrency}
          countryCode={activeCountry}
          rates={rates}
        />
      </div>
    </div>
  );
}
