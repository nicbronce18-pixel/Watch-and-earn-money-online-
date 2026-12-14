import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Edit3,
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
  formatINR,
  maskAccountNumber,
  MAX_BANK_ACCOUNT,
  MAX_BANK_HOLDER,
  MAX_BANK_NAME,
  MAX_IFSC,
  MAX_UPI_LENGTH,
  MIN_WITHDRAWAL_INR,
  WITHDRAWAL_FEE_PERCENT,
} from '../lib/validation';
import {
  convertCurrencyToInr,
  convertInrToCurrency,
  FALLBACK_RATES_FROM_INR,
  formatDirectCurrency,
  formatExchangeRateSummary,
  formatLocalCurrency,
  getCurrencySymbol,
  getMinWithdrawalLocal,
  getWithdrawalPresetsLocal,
} from '../lib/regions';
import { WithdrawalTracker } from './WithdrawalTracker';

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
  onWithdraw: (
    method: 'upi' | 'bank',
    amount: number
  ) => Promise<{ ok: boolean; error?: string; withdrawalId?: string }>;
}

const UPI_SUFFIXES = ['@upi', '@okhdfcbank', '@okicici', '@ybl'];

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
  onWithdraw,
}: WalletViewProps) {
  const [payoutTab, setPayoutTab] = useState<'upi' | 'bank'>('upi');

  // UPI form state
  const [upiInput, setUpiInput] = useState(account.upiId);
  const [editingUpi, setEditingUpi] = useState(!account.upiId);
  const [upiFeedback, setUpiFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [savingUpi, setSavingUpi] = useState(false);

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

  // Withdrawal form state
  const [withdrawAmount, setWithdrawAmount] = useState('');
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
  const currencySymbol = getCurrencySymbol(activeCurrency);
  const isZeroDecimal = activeCurrency === 'JPY' || activeCurrency === 'IDR';

  const formatAmt = (inr: number) =>
    activeCurrency === 'INR'
      ? formatINR(inr)
      : formatLocalCurrency(inr, activeCurrency, rates, activeCountry);

  const formatLocalDirect = (local: number) =>
    formatDirectCurrency(local, activeCurrency, activeCountry);

  const minWithdrawalLocal = getMinWithdrawalLocal(
    MIN_WITHDRAWAL_INR,
    activeCurrency,
    rates
  );
  const presetsLocal = getWithdrawalPresetsLocal(activeCurrency, rates);
  const fxRateSummary = formatExchangeRateSummary(activeCurrency, rates);

  const parsedAmount = Number(withdrawAmount);
  const breakdown = calculateWithdrawalBreakdown(parsedAmount);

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

  const handleWithdraw = async (e: FormEvent) => {
    e.preventDefault();
    setWithdrawFeedback(null);
    const localAmountNum = Number(withdrawAmount);
    const inrAmount =
      activeCurrency === 'INR'
        ? localAmountNum
        : convertCurrencyToInr(localAmountNum, activeCurrency, rates);
    setWithdrawing(true);
    try {
      const res = await onWithdraw(payoutTab, inrAmount);
      if (res.ok) {
        const calc = calculateWithdrawalBreakdown(localAmountNum);
        setWithdrawAmount('');
        setWithdrawFeedback({
          type: 'ok',
          text: `Withdrawal request ${res.withdrawalId ? `(${res.withdrawalId}) ` : ''}submitted for admin approval — Net payable ${formatLocalDirect(calc.netPayable)} after 5% fee.`,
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
    payoutTab === 'upi' ? Boolean(account.upiId) : hasSavedBank;

  return (
    <div className="space-y-4">
      {/* Wallet Balance Overview */}
      <section className="glass-panel rounded-[24px] p-4 space-y-3">
        <div>
          <p className="text-xs font-medium text-sky-200/75">
            Withdrawable Balance
          </p>
          <p className="font-mono tabular-nums text-[28px] font-bold text-white mt-0.5 leading-tight">
            {formatAmt(account.balance)}
          </p>
          <p className="text-[11.5px] text-sky-200/70 mt-1">
            Min {formatLocalDirect(minWithdrawalLocal)} · {WITHDRAWAL_FEE_PERCENT}% fee · Earned{' '}
            {formatAmt(account.totalEarned)}
          </p>
          {fxRateSummary && (
            <p className="text-[11px] font-mono tabular-nums text-sky-300 mt-1">
              {fxRateSummary} · {rateSource === 'live' ? 'Live exchange rate' : 'Reference rate'}
            </p>
          )}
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
                Withdraw Funds
              </h2>
              <p className="text-xs text-sky-200/70 mt-0.5">
                Min {formatLocalDirect(minWithdrawalLocal)} · {WITHDRAWAL_FEE_PERCENT}% withdrawal fee
              </p>
            </div>

            {/* Interactive Segmented Control: UPI Payment | Bank Account */}
            <div
              role="tablist"
              aria-label="Withdrawal payment method"
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-sky-100/75 backdrop-blur-md border border-white/90"
            >
              <button
                type="button"
                role="tab"
                aria-selected={payoutTab === 'upi'}
                onClick={() => {
                  setPayoutTab('upi');
                  setWithdrawFeedback(null);
                }}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  payoutTab === 'upi'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-sky-200/75 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                UPI Payment
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={payoutTab === 'bank'}
                onClick={() => {
                  setPayoutTab('bank');
                  setWithdrawFeedback(null);
                }}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  payoutTab === 'bank'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-sky-200/75 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                Bank Account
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

          {/* Withdrawal Amount Input + Live Gross / 5% Fee / Net Payable Breakdown */}
          <form
            onSubmit={handleWithdraw}
            className="pt-4 border-t border-sky-200/12 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="withdraw-amount"
                className="text-sm font-display font-semibold text-white"
              >
                Withdrawal Amount ({payoutTab === 'upi' ? 'UPI' : 'Bank'})
              </label>
              <span className="text-xs text-sky-200/75 font-mono tabular-nums">
                Min {formatLocalDirect(minWithdrawalLocal)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 font-mono text-sm font-bold text-[#1b64e8] pointer-events-none">
                  {currencySymbol}
                </span>
                <input
                  id="withdraw-amount"
                  type="number"
                  step={isZeroDecimal ? '1' : '0.01'}
                  min={minWithdrawalLocal}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={minWithdrawalLocal.toFixed(isZeroDecimal ? 0 : 2)}
                  className={`w-full h-12 pr-4 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-base font-mono tabular-nums text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400 ${
                    currencySymbol.length > 2 ? 'pl-14' : currencySymbol.length > 1 ? 'pl-11' : 'pl-8'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const localBal = convertInrToCurrency(
                    account.balance,
                    activeCurrency,
                    rates
                  );
                  const val =
                    localBal >= minWithdrawalLocal ? localBal : minWithdrawalLocal;
                  setWithdrawAmount(val.toFixed(isZeroDecimal ? 0 : 2));
                }}
                className="h-12 px-4 rounded-xl glass-surface text-xs font-semibold text-sky-200 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Max
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {presetsLocal.map((preset) => (
                <button
                  key={preset.inrValue}
                  type="button"
                  onClick={() =>
                    setWithdrawAmount(
                      preset.localValue.toFixed(isZeroDecimal ? 0 : 2)
                    )
                  }
                  className="h-9 px-3.5 rounded-lg bg-sky-500/10 border border-sky-300/15 text-xs font-mono tabular-nums text-sky-100 hover:bg-sky-500/20 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Gross Amount / 5% Withdrawal Fee / Net Payable Breakdown */}
            <div className="rounded-2xl bg-white/70 backdrop-blur-md border border-white/90 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-sky-200/80">
                <span>Gross Amount</span>
                <span className="font-mono tabular-nums font-medium text-white">
                  {formatLocalDirect(breakdown.grossAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-sky-200/80">
                <span>Withdrawal Fee ({WITHDRAWAL_FEE_PERCENT}%)</span>
                <span className="font-mono tabular-nums font-medium text-sky-200">
                  -{formatLocalDirect(breakdown.feeAmount)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-sky-200/12 flex items-center justify-between">
                <span className="text-sm font-display font-semibold text-white">
                  Net Payable Amount
                </span>
                <span className="font-mono tabular-nums text-base font-bold text-sky-300">
                  {formatLocalDirect(breakdown.netPayable)}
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
                  ? `Save ${payoutTab === 'upi' ? 'UPI ID' : 'Bank Account'} to Withdraw`
                  : breakdown.grossAmount >= minWithdrawalLocal
                    ? `Request ${formatLocalDirect(breakdown.netPayable)} via ${payoutTab === 'upi' ? 'UPI' : 'Bank'}`
                    : `Request ${payoutTab === 'upi' ? 'UPI' : 'Bank'} Withdrawal`}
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
