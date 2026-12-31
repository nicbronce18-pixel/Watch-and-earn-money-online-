import {
  ArrowDownLeft,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Wallet as WalletIcon,
  X,
  XCircle,
} from 'lucide-react';
import type {
  WalletTransactionItem,
  WithdrawalRequestItem,
} from '../hooks/useBlueVault';
import { formatINR } from '../lib/validation';

export interface NotificationItem {
  id: string;
  kind: 'reward' | 'withdrawal_paid' | 'withdrawal_pending' | 'withdrawal_rejected';
  title: string;
  body: string;
  createdAtMs: number;
}

export function buildNotifications(
  transactions: WalletTransactionItem[],
  withdrawals: WithdrawalRequestItem[],
  formatAmount: (amountInr: number) => string = formatINR,
  broadcasts: { id: string; title: string; body: string; createdAtMs: number }[] = []
): NotificationItem[] {
  const list: NotificationItem[] = [];

  for (const b of broadcasts) {
    list.push({
      id: `admin-${b.id}`,
      kind: 'reward',
      title: b.title,
      body: b.body,
      createdAtMs: b.createdAtMs,
    });
  }

  for (const w of withdrawals) {
    if (w.status === 'paid') {
      list.push({
        id: `wd-paid-${w.id}-${w.updatedAtMs}`,
        kind: 'withdrawal_paid',
        title: `Payout Verified · ${formatAmount(w.netPayable)}`,
        body: `${w.method === 'upi' ? 'UPI' : w.method === 'paypal' ? 'PayPal' : 'Bank'} transfer to ${w.destination}${w.utrNumber ? ` · UTR ${w.utrNumber}` : ''}`,
        createdAtMs: w.updatedAtMs,
      });
    } else if (w.status === 'approved') {
      list.push({
        id: `wd-app-${w.id}-${w.updatedAtMs}`,
        kind: 'withdrawal_pending',
        title: `Withdrawal Approved · ${formatAmount(w.netPayable)}`,
        body: `Request ${w.id} approved by admin and queued for payment verification.`,
        createdAtMs: w.updatedAtMs,
      });
    } else if (w.status === 'rejected') {
      list.push({
        id: `wd-rej-${w.id}-${w.updatedAtMs}`,
        kind: 'withdrawal_rejected',
        title: `Withdrawal Refunded · ${formatAmount(w.grossAmount)}`,
        body: w.adminNote || `Request ${w.id} was rejected and refunded to your wallet.`,
        createdAtMs: w.updatedAtMs,
      });
    } else {
      list.push({
        id: `wd-req-${w.id}`,
        kind: 'withdrawal_pending',
        title: `Withdrawal Requested · ${formatAmount(w.grossAmount)}`,
        body: `Net payable ${formatAmount(w.netPayable)} after ${w.feePercent}% fee · Pending admin approval.`,
        createdAtMs: w.createdAtMs,
      });
    }
  }

  for (const tx of transactions) {
    if (tx.type === 'ad_reward') {
      list.push({
        id: `tx-ad-${tx.id}`,
        kind: 'reward',
        title: `Reward Credited · +${formatAmount(tx.amount)}`,
        body: `${tx.title} reward added to your BlueVault card.`,
        createdAtMs: tx.createdAtMs,
      });
    } else if (tx.type === 'referral_bonus') {
      list.push({
        id: `tx-ref-${tx.id}`,
        kind: 'reward',
        title: `Referral Bonus · +${formatAmount(tx.amount)}`,
        body: `${tx.title} added to your BlueVault card.`,
        createdAtMs: tx.createdAtMs,
      });
    }
  }

  return list.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 20);
}

interface NotificationsSheetProps {
  open: boolean;
  items: NotificationItem[];
  lastReadMs: number;
  onMarkAllRead: () => void;
  onOpenWallet: () => void;
  onClose: () => void;
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationsSheet({
  open,
  items,
  lastReadMs,
  onMarkAllRead,
  onOpenWallet,
  onClose,
}: NotificationsSheetProps) {
  if (!open) return null;

  const hasUnread = items.some((item) => item.createdAtMs > lastReadMs);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#082256]/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-h-[86%] rounded-t-[28px] flex flex-col overflow-hidden border-t border-x border-sky-300/30 pb-safe">
        <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mt-2.5 mb-0.5 shrink-0" />
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-sky-200/12 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/18 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                Notifications
              </h2>
              <p className="text-[11px] text-sky-200/70 truncate">
                Rewards, approvals &amp; UTR updates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {hasUnread && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[36px] px-2.5 rounded-xl glass-surface text-[11px] font-semibold text-sky-200 hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-h-[44px] min-w-[44px] -mr-2 rounded-full flex items-center justify-center text-sky-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="p-4 overflow-y-auto mobile-scroll">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-sky-100/85">
                You are all caught up
              </p>
              <p className="text-xs text-sky-200/60 mt-1">
                Watch ads or request a withdrawal to see updates here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sky-200/10">
              {items.map((item) => {
                const isUnread = item.createdAtMs > lastReadMs;
                return (
                  <div
                    key={item.id}
                    className={`py-3.5 flex items-start gap-3.5 ${
                      isUnread ? 'opacity-100' : 'opacity-80'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        item.kind === 'withdrawal_paid'
                          ? 'bg-emerald-500/18 text-emerald-300'
                          : item.kind === 'withdrawal_rejected'
                            ? 'bg-rose-500/18 text-rose-300'
                            : item.kind === 'withdrawal_pending'
                              ? 'bg-amber-500/18 text-amber-300'
                              : 'bg-sky-500/18 text-sky-300'
                      }`}
                    >
                      {item.kind === 'withdrawal_paid' && (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      {item.kind === 'withdrawal_rejected' && (
                        <XCircle className="w-4 h-4" />
                      )}
                      {item.kind === 'withdrawal_pending' && (
                        <Clock className="w-4 h-4" />
                      )}
                      {item.kind === 'reward' && (
                        <ArrowDownLeft className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-sky-200/75 mt-0.5 leading-relaxed break-words">
                        {item.body}
                      </p>
                      <p className="text-[11px] text-sky-200/55 mt-1">
                        {formatTime(item.createdAtMs)}
                        {isUnread ? ' · New' : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-4 mt-2 border-t border-sky-200/12">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWallet();
              }}
              className="w-full h-11 rounded-2xl glass-surface text-xs font-semibold text-sky-100 hover:text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <WalletIcon className="w-4 h-4 text-sky-300" />
              View Wallet & Tracking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
