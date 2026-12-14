import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type {
  WalletTransactionItem,
  WithdrawalRequestItem,
  WithdrawalStatus,
} from '../hooks/useBlueVault';
import {
  formatDisplayTxnId,
  formatHistoryTimestamp,
  formatINR,
  groupItemsByDate,
} from '../lib/validation';
import {
  convertInrToCurrency,
  FALLBACK_RATES_FROM_INR,
  formatLocalCurrency,
  getCurrencySymbol,
} from '../lib/regions';

interface WithdrawalTrackerProps {
  withdrawals: WithdrawalRequestItem[];
  transactions: WalletTransactionItem[];
  currencyCode?: string;
  countryCode?: string;
  rates?: Record<string, number>;
}

const STATUS_META: Record<
  WithdrawalStatus,
  {
    pillLabel: string;
    fullLabel: string;
    stepIndex: number;
    badgeClass: string;
    accentGradient: string;
  }
> = {
  paid: {
    pillLabel: 'SUCCESS',
    fullLabel: 'Paid & Verified',
    stepIndex: 3,
    badgeClass: 'history-3d-badge-success',
    accentGradient: 'from-[#2e3db8] to-[#3b5bdb]',
  },
  pending_approval: {
    pillLabel: 'PENDING',
    fullLabel: 'Pending Admin Approval',
    stepIndex: 1,
    badgeClass: 'history-3d-badge-pending',
    accentGradient: 'from-[#d97706] to-[#f59e0b]',
  },
  approved: {
    pillLabel: 'APPROVED',
    fullLabel: 'Approved · Awaiting UTR',
    stepIndex: 2,
    badgeClass: 'history-3d-badge-approved',
    accentGradient: 'from-[#1d4ed8] to-[#38bdf8]',
  },
  rejected: {
    pillLabel: 'REFUNDED',
    fullLabel: 'Rejected · Refunded',
    stepIndex: 0,
    badgeClass: 'history-3d-badge-rejected',
    accentGradient: 'from-[#e11d48] to-[#fb7185]',
  },
};

function WithdrawalTabIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`w-[22px] h-[22px] shrink-0 transition-transform ${active ? 'scale-105' : 'opacity-75'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wdCashGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="wdEnvGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      {/* Green Cash Bill Emerging from Envelope */}
      <rect x="6" y="3.5" width="16" height="12" rx="2.5" fill="url(#wdCashGrad)" />
      <circle cx="14" cy="9.5" r="2.6" fill="#ecfdf5" fillOpacity="0.88" />
      <path d="M13.2 8.6h1.6m-1.6 1.2h1.6m-1.1-1.2c.7 0 1 .4 1 .9s-.3.9-1 .9l1.2 1.3" stroke="#047857" strokeWidth="0.9" strokeLinecap="round" fill="none" />
      {/* 3D Frosted Envelope Front */}
      <path
        d="M3.5 11.5h21a1.5 1.5 0 0 1 1.5 1.5v9.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V13a1.5 1.5 0 0 1 1.5-1.5Z"
        fill="url(#wdEnvGrad)"
      />
      <path
        d="M3 12.2 14 18.8l11-6.6"
        stroke="#f8fafc"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function EarningTabIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`w-[22px] h-[22px] shrink-0 transition-transform ${active ? 'scale-105' : 'opacity-80'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="earnCoinTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="earnHandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      {/* Floating Coins */}
      <circle cx="15.5" cy="8" r="4" fill="url(#earnCoinTop)" />
      <circle cx="15.5" cy="8" r="2.2" fill="#dbeafe" fillOpacity="0.65" />
      <circle cx="11.5" cy="13" r="3" fill="#93c5fd" />
      {/* 3D Palm Holding Coins */}
      <path
        d="M4.5 18.8c0-1 .8-1.8 1.8-1.8h4.5c1 0 1.9.4 2.7 1h5.8c1 0 1.7.7 1.7 1.5 0 .7-.4 1.3-1.1 1.6l-6.4 2.5a4.5 4.5 0 0 1-3.1.1l-4.7-1.6a1.8 1.8 0 0 1-1.2-1.7v-1.6Z"
        fill="url(#earnHandGrad)"
      />
    </svg>
  );
}

function Bank3DIcon() {
  return (
    <svg viewBox="0 0 32 32" className="w-[26px] h-[26px]" aria-hidden="true">
      <defs>
        <linearGradient id="bankPillarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4353c9" />
          <stop offset="100%" stopColor="#27328c" />
        </linearGradient>
      </defs>
      {/* Roof Pediment */}
      <path
        d="M16 5.2 4.8 11.2c-.6.3-.4 1.2.3 1.2h21.8c.7 0 .9-.9.3-1.2L16 5.2Z"
        fill="url(#bankPillarGrad)"
      />
      <circle cx="16" cy="9.4" r="1.15" fill="#e0e7ff" />
      {/* Pillars */}
      <rect x="7.5" y="14" width="2.4" height="8.2" rx="0.9" fill="url(#bankPillarGrad)" />
      <rect x="12.4" y="14" width="2.4" height="8.2" rx="0.9" fill="url(#bankPillarGrad)" />
      <rect x="17.2" y="14" width="2.4" height="8.2" rx="0.9" fill="url(#bankPillarGrad)" />
      <rect x="22.1" y="14" width="2.4" height="8.2" rx="0.9" fill="url(#bankPillarGrad)" />
      {/* Base Steps */}
      <rect x="5.2" y="23.4" width="21.6" height="2.4" rx="1.2" fill="url(#bankPillarGrad)" />
    </svg>
  );
}

function Upi3DBadge() {
  return (
    <div className="flex items-center justify-center gap-0.5 select-none" aria-hidden="true">
      <span className="font-display italic font-black text-[13.5px] tracking-tight text-[#475569] leading-none">
        UPI
      </span>
      <svg viewBox="0 0 12 14" className="w-[9px] h-[11px] -ml-0.5">
        <path d="M1.2 1.2 6.8 7 1.2 12.8 3.2 7 1.2 1.2Z" fill="#ea580c" />
        <path d="M4.8 1.2 10.6 7 4.8 12.8 6.8 7 4.8 1.2Z" fill="#15803d" />
      </svg>
    </div>
  );
}

function GoldCoin3D({
  size = 20,
  symbol = '₹',
}: {
  size?: number;
  symbol?: string;
}) {
  const coinChar = symbol.length <= 2 ? symbol : symbol.slice(0, 1);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="shrink-0 drop-shadow-[0_2px_4px_rgba(234,88,12,0.38)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="coin3dOuter" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="42%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
        <radialGradient id="coin3dInner" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10.8" fill="url(#coin3dOuter)" />
      <circle
        cx="12"
        cy="12"
        r="8.2"
        fill="url(#coin3dInner)"
        stroke="#fef9c3"
        strokeWidth="0.9"
        strokeOpacity="0.8"
      />
      {/* Top specular highlight */}
      <ellipse cx="9.6" cy="7.4" rx="4.2" ry="1.8" fill="#ffffff" fillOpacity="0.45" />
      {/* Embossed currency mark */}
      <text
        x="12"
        y="15.3"
        textAnchor="middle"
        fontSize={coinChar.length > 1 ? '7.5' : '10'}
        fontWeight="800"
        fill="#fff7ed"
        fontFamily="system-ui, sans-serif"
      >
        {coinChar}
      </text>
    </svg>
  );
}

function Earning3DIcon({ symbol }: { symbol: string }) {
  return (
    <div className="relative flex items-center justify-center" aria-hidden="true">
      <GoldCoin3D size={28} symbol={symbol} />
    </div>
  );
}

export function WithdrawalTracker({
  withdrawals,
  transactions,
  currencyCode = 'INR',
  countryCode = 'IN',
  rates = FALLBACK_RATES_FROM_INR,
}: WithdrawalTrackerProps) {
  const [activeTab, setActiveTab] = useState<'withdrawals' | 'earnings'>(
    'withdrawals'
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedUtrId, setCopiedUtrId] = useState<string | null>(null);

  const activeCurrency = (currencyCode || 'INR').toUpperCase();
  const coinSymbol = getCurrencySymbol(activeCurrency);
  const isZeroDecimal = activeCurrency === 'JPY' || activeCurrency === 'IDR';

  const formatAmt = (inr: number) =>
    activeCurrency === 'INR'
      ? formatINR(inr)
      : formatLocalCurrency(inr, activeCurrency, rates, countryCode);

  const formatNumeric = (inr: number) => {
    const val = convertInrToCurrency(inr, activeCurrency, rates);
    return val.toFixed(isZeroDecimal ? 0 : 2);
  };

  const groupedWithdrawals = useMemo(
    () => groupItemsByDate(withdrawals),
    [withdrawals]
  );

  const earningTransactions = useMemo(
    () => transactions.filter((tx) => tx.type === 'ad_reward'),
    [transactions]
  );

  const groupedEarnings = useMemo(
    () => groupItemsByDate(earningTransactions),
    [earningTransactions]
  );

  const handleCopyUtr = async (id: string, utr: string) => {
    try {
      await navigator.clipboard.writeText(utr);
      setCopiedUtrId(id);
      window.setTimeout(() => setCopiedUtrId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="history-3d-shell rounded-[24px] overflow-hidden">
      {/* Top 2-Tab Bar: Withdrawal History | Earning History */}
      <div
        role="tablist"
        aria-label="History tabs"
        className="history-3d-tabbar grid grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'withdrawals'}
          onClick={() => setActiveTab('withdrawals')}
          className={`relative min-h-[54px] px-2.5 flex items-center justify-center gap-2 text-[13.5px] font-display font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'withdrawals'
              ? 'text-[#283593]'
              : 'text-[#7c879d] hover:text-[#283593]'
          }`}
        >
          <WithdrawalTabIcon active={activeTab === 'withdrawals'} />
          <span>Withdrawal History</span>
          {activeTab === 'withdrawals' && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 inset-x-0 h-[3px] rounded-t-full bg-gradient-to-r from-[#283593] via-[#2563eb] to-[#38bdf8]"
            />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'earnings'}
          onClick={() => setActiveTab('earnings')}
          className={`relative min-h-[54px] px-2.5 flex items-center justify-center gap-2 text-[13.5px] font-display font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'earnings'
              ? 'text-[#283593]'
              : 'text-[#7c879d] hover:text-[#283593]'
          }`}
        >
          <EarningTabIcon active={activeTab === 'earnings'} />
          <span>Earning History</span>
          {activeTab === 'earnings' && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 inset-x-0 h-[3px] rounded-t-full bg-gradient-to-r from-[#283593] via-[#2563eb] to-[#38bdf8]"
            />
          )}
        </button>
      </div>

      {/* 3D WITHDRAWAL HISTORY LIST */}
      {activeTab === 'withdrawals' && (
        <div className="px-3.5 py-4 space-y-5">
          {groupedWithdrawals.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#1e3a6d]">
                No withdrawals yet
              </p>
              <p className="text-xs text-[#5b7194] mt-1">
                Submit a UPI or Bank withdrawal (min {formatAmt(100)}) to see your 3D payout history here.
              </p>
            </div>
          ) : (
            groupedWithdrawals.map((group) => (
              <div key={group.label} className="space-y-3">
                <p className="px-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#5c6d89]">
                  {group.label}
                </p>

                <div className="space-y-3.5">
                  {group.items.map((item) => {
                    const meta = STATUS_META[item.status];
                    const isExpanded = expandedId === item.id;
                    const displayTxnId = formatDisplayTxnId(
                      item.method,
                      item.id,
                      item.utrNumber
                    );
                    const cardTitle =
                      item.method === 'bank'
                        ? 'Bank Withdrawal'
                        : 'UPI Withdrawal';

                    return (
                      <div
                        key={item.id}
                        className="history-3d-card relative rounded-[20px] overflow-hidden"
                      >
                        {/* Main Clickable 3D Row */}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : item.id)
                          }
                          aria-expanded={isExpanded}
                          className="relative w-full pl-4 pr-3.5 py-3.5 flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                        >
                          {/* Left Vertical Cobalt 3D Accent Pill */}
                          <span
                            aria-hidden="true"
                            className={`absolute left-0 top-1/2 -translate-y-1/2 w-[4.5px] h-10 rounded-r-full bg-gradient-to-b ${meta.accentGradient} shadow-[1px_0_8px_rgba(37,99,235,0.42)]`}
                          />
                          {/* Raised 3D Icon Tile */}
                          <span className="history-3d-icon-tile w-[50px] h-[50px] rounded-[15px] flex items-center justify-center shrink-0">
                            {item.method === 'bank' ? (
                              <Bank3DIcon />
                            ) : (
                              <Upi3DBadge />
                            )}
                          </span>

                          {/* Center Title, Txn ID, Timestamp */}
                          <span className="min-w-0 flex-1 block">
                            <span className="block font-display text-[15px] font-extrabold text-[#0f172a] leading-tight truncate">
                              {cardTitle}
                            </span>
                            <span className="block text-[11.5px] font-medium text-[#55647d] leading-snug truncate mt-1">
                              Txn ID: {displayTxnId}
                            </span>
                            <span className="block text-[11px] font-medium text-[#6e7e99] leading-snug mt-0.5">
                              {formatHistoryTimestamp(item.createdAtMs)}
                            </span>
                          </span>

                          {/* Right Amount + 3D Coin + Status Pill */}
                          <span className="shrink-0 flex flex-col items-end justify-center gap-2">
                            <span className="inline-flex items-center gap-1.5 font-display text-[16px] font-extrabold tabular-nums text-[#0f172a] leading-none">
                              <span className="text-[#1e293b] font-black">-</span>
                              <GoldCoin3D size={20} symbol={coinSymbol} />
                              <span>{formatNumeric(item.grossAmount)}</span>
                            </span>
                            <span
                              className={`inline-flex items-center justify-center px-2.5 py-1 rounded-[8px] text-[10px] font-extrabold uppercase tracking-[0.05em] leading-none ${meta.badgeClass}`}
                            >
                              {meta.pillLabel}
                            </span>
                          </span>
                        </button>

                        {/* Expandable 3D Payout Breakdown & Tracking Drawer */}
                        {isExpanded && (
                          <div className="px-4 pb-3.5 pt-2 border-t border-sky-200/60 bg-sky-50/55 space-y-3">
                            <div className="flex items-center justify-between gap-2 text-[11.5px]">
                              <span className="text-[#526582] truncate">
                                Destination:{' '}
                                <strong className="font-mono text-[#0f172a]">
                                  {item.destination}
                                </strong>
                              </span>
                              <span className="text-[11px] font-semibold text-[#1d4ed8] shrink-0">
                                {meta.fullLabel}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-xl bg-white/85 border border-white shadow-inner">
                              <div>
                                <p className="text-[10.5px] text-[#64748b]">Gross</p>
                                <p className="font-mono tabular-nums text-xs font-bold text-[#0f172a]">
                                  {formatAmt(item.grossAmount)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10.5px] text-[#64748b]">
                                  Fee ({item.feePercent}%)
                                </p>
                                <p className="font-mono tabular-nums text-xs font-semibold text-[#475569]">
                                  -{formatAmt(item.feeAmount)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10.5px] text-[#64748b]">Net Paid</p>
                                <p className="font-mono tabular-nums text-xs font-bold text-[#1d4ed8]">
                                  {formatAmt(item.netPayable)}
                                </p>
                              </div>
                            </div>

                            {item.status !== 'rejected' ? (
                              <div className="grid grid-cols-3 gap-1.5">
                                {[
                                  { step: 1, label: 'Requested' },
                                  { step: 2, label: 'Approved' },
                                  { step: 3, label: 'UTR Paid' },
                                ].map(({ step, label }) => {
                                  const reached = meta.stepIndex >= step;
                                  return (
                                    <div key={step} className="space-y-1">
                                      <div
                                        className={`h-1.5 rounded-full ${
                                          reached
                                            ? 'bg-gradient-to-r from-[#2563eb] to-[#38bdf8]'
                                            : 'bg-sky-200/80'
                                        }`}
                                      />
                                      <p
                                        className={`text-[10.5px] truncate ${
                                          reached
                                            ? 'text-[#1e3a8a] font-semibold'
                                            : 'text-[#64748b]'
                                        }`}
                                      >
                                        {label}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-[#be123c] font-medium">
                                {item.adminNote ||
                                  'Request rejected and refunded to card balance.'}
                              </p>
                            )}

                            {item.utrNumber && (
                              <div className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-sky-100/75 border border-white">
                                <div className="min-w-0">
                                  <p className="text-[10px] text-[#475569]">
                                    Verified UTR
                                  </p>
                                  <p className="font-mono text-xs font-bold text-[#0f172a] truncate">
                                    {item.utrNumber}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyUtr(item.id, item.utrNumber)
                                  }
                                  className="h-8 px-2.5 rounded-lg bg-white text-[#1d4ed8] border border-sky-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                                >
                                  {copiedUtrId === item.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      Copy
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 3D EARNING HISTORY LIST */}
      {activeTab === 'earnings' && (
        <div className="px-3.5 py-4 space-y-5">
          {groupedEarnings.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#1e3a6d]">
                No ad earnings yet
              </p>
              <p className="text-xs text-[#5b7194] mt-1">
                Tap Watch Ads on Home to claim your first reward.
              </p>
            </div>
          ) : (
            groupedEarnings.map((group) => (
              <div key={group.label} className="space-y-3">
                <p className="px-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#5c6d89]">
                  {group.label}
                </p>

                <div className="space-y-3.5">
                  {group.items.map((tx) => {
                    const displayTxnId = formatDisplayTxnId('ad_reward', tx.id);
                    return (
                      <div
                        key={tx.id}
                        className="history-3d-card relative rounded-[20px] pl-4 pr-3.5 py-3.5 flex items-center gap-3 overflow-hidden"
                      >
                        {/* Left Vertical Sky-Emerald Accent Pill */}
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[4.5px] h-10 rounded-r-full bg-gradient-to-b from-[#0ea5e9] to-[#2563eb] shadow-[1px_0_8px_rgba(14,165,233,0.42)]"
                        />

                        {/* Raised 3D Coin Icon Tile */}
                        <span className="history-3d-icon-tile w-[50px] h-[50px] rounded-[15px] flex items-center justify-center shrink-0">
                          <Earning3DIcon symbol={coinSymbol} />
                        </span>

                        {/* Center Metadata */}
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-[15px] font-extrabold text-[#0f172a] leading-tight truncate">
                            {tx.title}
                          </p>
                          <p className="text-[11.5px] font-medium text-[#55647d] leading-snug truncate mt-1">
                            Txn ID: {displayTxnId}
                          </p>
                          <p className="text-[11px] font-medium text-[#6e7e99] leading-snug mt-0.5">
                            {formatHistoryTimestamp(tx.createdAtMs)}
                          </p>
                        </div>

                        {/* Right Credit Amount + 3D Coin + SUCCESS Pill */}
                        <div className="shrink-0 flex flex-col items-end justify-center gap-2">
                          <span className="inline-flex items-center gap-1.5 font-display text-[16px] font-extrabold tabular-nums text-[#059669] leading-none">
                            <span>+</span>
                            <GoldCoin3D size={20} symbol={coinSymbol} />
                            <span>{formatNumeric(tx.amount)}</span>
                          </span>
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-[8px] text-[10px] font-extrabold uppercase tracking-[0.05em] leading-none history-3d-badge-success">
                            SUCCESS
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

    </section>
  );
}
