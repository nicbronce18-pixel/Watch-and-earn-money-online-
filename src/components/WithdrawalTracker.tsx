import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  WithdrawalRequestItem,
  WithdrawalStatus,
} from '../hooks/useBlueVault';
import {
  formatINR,
  MAX_ADMIN_NOTE,
  MAX_UTR_LENGTH,
} from '../lib/validation';

interface WithdrawalTrackerProps {
  withdrawals: WithdrawalRequestItem[];
  adminWithdrawals: WithdrawalRequestItem[];
  isSignedIn: boolean;
  canUseAdminPanel: boolean;
  onApprove: (
    withdrawalId: string,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onVerifyPayment: (
    withdrawalId: string,
    utrNumber: string,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onReject: (
    withdrawal: WithdrawalRequestItem,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const STATUS_META: Record<
  WithdrawalStatus,
  { label: string; stepIndex: number; textClass: string }
> = {
  pending_approval: {
    label: 'Pending Admin Approval',
    stepIndex: 1,
    textClass: 'text-amber-300',
  },
  approved: {
    label: 'Approved · Awaiting UTR',
    stepIndex: 2,
    textClass: 'text-sky-300',
  },
  paid: {
    label: 'Paid & Verified',
    stepIndex: 3,
    textClass: 'text-emerald-300',
  },
  rejected: {
    label: 'Rejected · Refunded',
    stepIndex: 0,
    textClass: 'text-rose-300',
  },
};

function formatShortTime(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function WithdrawalTracker({
  withdrawals,
  adminWithdrawals,
  isSignedIn,
  canUseAdminPanel,
  onApprove,
  onVerifyPayment,
  onReject,
}: WithdrawalTrackerProps) {
  const [viewMode, setViewMode] = useState<'user' | 'admin'>('user');
  const [adminFilter, setAdminFilter] = useState<'all' | WithdrawalStatus>('all');
  const [copiedUtrId, setCopiedUtrId] = useState<string | null>(null);

  // Per-request UTR / Note draft inputs for Admin verification
  const [utrDrafts, setUtrDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    id: string;
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleCopyUtr = async (id: string, utr: string) => {
    try {
      await navigator.clipboard.writeText(utr);
      setCopiedUtrId(id);
      window.setTimeout(() => setCopiedUtrId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleApproveClick = async (item: WithdrawalRequestItem) => {
    setActionFeedback(null);
    setBusyId(item.id);
    try {
      const res = await onApprove(item.id, noteDrafts[item.id] || '');
      setActionFeedback({
        id: item.id,
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? 'Request approved. Ready for payment verification & UTR.'
          : res.error || 'Could not approve request.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifySubmit = async (
    e: FormEvent,
    item: WithdrawalRequestItem
  ) => {
    e.preventDefault();
    setActionFeedback(null);
    setBusyId(item.id);
    try {
      const res = await onVerifyPayment(
        item.id,
        utrDrafts[item.id] || '',
        noteDrafts[item.id] || ''
      );
      if (res.ok) {
        setUtrDrafts((prev) => ({ ...prev, [item.id]: '' }));
        setNoteDrafts((prev) => ({ ...prev, [item.id]: '' }));
      }
      setActionFeedback({
        id: item.id,
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? 'Payment verified and Transaction ID / UTR recorded.'
          : res.error || 'Could not verify payment.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectClick = async (item: WithdrawalRequestItem) => {
    setActionFeedback(null);
    setBusyId(item.id);
    try {
      const res = await onReject(item, noteDrafts[item.id] || '');
      setActionFeedback({
        id: item.id,
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? 'Request rejected and gross amount refunded to user balance.'
          : res.error || 'Could not reject request.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = adminWithdrawals.filter(
    (w) => w.status === 'pending_approval' || w.status === 'approved'
  ).length;

  const filteredAdminList =
    adminFilter === 'all'
      ? adminWithdrawals
      : adminWithdrawals.filter((w) => w.status === adminFilter);

  return (
    <section className="glass-panel rounded-[24px] p-4 space-y-4">
      {/* Header & View Switcher */}
      <div className="space-y-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Withdrawal Request Tracking
          </h2>
          <p className="text-xs text-sky-200/70 mt-0.5">
            Track payout approval, verification, and UTR numbers
          </p>
        </div>

        {canUseAdminPanel && (
          <div
            role="tablist"
            aria-label="Withdrawal tracking mode"
            className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-sky-100/75 backdrop-blur-md border border-white/90"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'user'}
              onClick={() => setViewMode('user')}
              className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'user'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-sky-200/75 hover:text-white'
              }`}
            >
              My Requests ({withdrawals.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'admin'}
              onClick={() => setViewMode('admin')}
              className={`min-h-[40px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'admin'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-sky-200/75 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Admin ({pendingCount})
            </button>
          </div>
        )}
      </div>

      {/* USER TRACKING VIEW */}
      {viewMode === 'user' && (
        <>
          {withdrawals.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-sky-100/85">
                No withdrawal requests yet
              </p>
              <p className="text-xs text-sky-200/60 mt-1">
                Submit a UPI or Bank withdrawal (min ₹100) to track approval and UTR here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sky-200/12">
              {withdrawals.map((item) => {
                const meta = STATUS_META[item.status];
                return (
                  <div key={item.id} className="py-4 first:pt-1 last:pb-1 space-y-3.5">
                    {/* Row Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {item.method === 'upi' ? 'UPI Payment' : 'Bank Account Payment'}
                          {' · '}
                          <span className="font-mono text-xs text-sky-200/80">
                            {item.id}
                          </span>
                        </p>
                        <p className="text-xs text-sky-200/70 truncate mt-0.5">
                          {item.destination} · {formatShortTime(item.createdAtMs)}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${meta.textClass}`}
                      >
                        {item.status === 'paid' && (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {item.status === 'rejected' && (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {(item.status === 'pending_approval' ||
                          item.status === 'approved') && (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {meta.label}
                      </span>
                    </div>

                    {/* Gross / 5% Fee / Net Payable Summary */}
                    <div className="grid grid-cols-3 gap-2 py-2.5 px-3.5 rounded-2xl bg-white/70 backdrop-blur-md border border-white/90">
                      <div>
                        <p className="text-[11px] text-sky-200/65">Gross Amount</p>
                        <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-white mt-0.5">
                          {formatINR(item.grossAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-sky-200/65">
                          Fee ({item.feePercent}%)
                        </p>
                        <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-sky-200/85 mt-0.5">
                          -{formatINR(item.feeAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-sky-200/65">Net Payable</p>
                        <p className="font-mono tabular-nums text-xs sm:text-sm font-bold text-sky-300 mt-0.5">
                          {formatINR(item.netPayable)}
                        </p>
                      </div>
                    </div>

                    {/* 3-Step Status Progress Bar */}
                    {item.status !== 'rejected' ? (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { step: 1, label: 'Requested' },
                            { step: 2, label: 'Admin Approved' },
                            { step: 3, label: 'Paid & UTR Verified' },
                          ].map(({ step, label }) => {
                            const reached = meta.stepIndex >= step;
                            return (
                              <div key={step} className="space-y-1">
                                <div
                                  className={`h-1.5 rounded-full transition-colors ${
                                    reached
                                      ? 'bg-gradient-to-r from-blue-500 to-sky-400'
                                      : 'bg-sky-200/80 border border-white/90'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] truncate ${
                                    reached ? 'text-sky-100 font-medium' : 'text-sky-200/45'
                                  }`}
                                >
                                  {label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-rose-200/85">
                        {item.adminNote || 'Request rejected and refunded to card balance.'}
                      </p>
                    )}

                    {/* Recorded Transaction ID / UTR */}
                    {item.utrNumber && (
                      <div className="flex items-center justify-between gap-3 py-2 px-3.5 rounded-xl bg-sky-500/12 border border-sky-300/20">
                        <div className="min-w-0">
                          <p className="text-[11px] text-sky-200/75">
                            Transaction ID / UTR
                          </p>
                          <p className="font-mono text-xs sm:text-sm font-semibold text-white truncate">
                            {item.utrNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyUtr(item.id, item.utrNumber)}
                          aria-label="Copy Transaction ID / UTR"
                          className="min-h-[36px] px-3 rounded-lg glass-surface text-xs font-semibold text-sky-100 hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {copiedUtrId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-sky-300" />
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
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ADMIN APPROVAL & PAYMENT VERIFICATION VIEW */}
      {viewMode === 'admin' && canUseAdminPanel && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
            <p className="text-xs text-sky-200/75">
              {isSignedIn
                ? 'Verified Admin Console · Approve payouts, verify payment, and record UTR'
                : 'Preview Admin Console · Test approving requests & recording Transaction ID / UTR'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'pending_approval', label: 'Pending' },
                  { key: 'approved', label: 'Approved' },
                  { key: 'paid', label: 'Paid' },
                ] as const
              ).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAdminFilter(key)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    adminFilter === key
                      ? 'bg-sky-500 text-white'
                      : 'bg-white/75 text-slate-700 hover:text-slate-900 border border-white/90'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredAdminList.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-sky-100/80">
                No requests in this queue
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sky-200/12">
              {filteredAdminList.map((item) => {
                const meta = STATUS_META[item.status];
                const isActionable =
                  item.status === 'pending_approval' || item.status === 'approved';
                const isBusy = busyId === item.id;

                return (
                  <div key={item.id} className="py-4 first:pt-1 last:pb-1 space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {item.userName} ·{' '}
                          <span className="font-mono text-xs text-sky-200/75">
                            {item.id}
                          </span>
                        </p>
                        <p className="text-xs text-sky-200/75 mt-0.5 break-all">
                          {item.method === 'upi' ? 'UPI' : 'Bank'} · {item.destination}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold ${meta.textClass}`}>
                        {meta.label}
                      </span>
                    </div>

                    {/* Payout Math Verification */}
                    <div className="grid grid-cols-3 gap-2 py-2.5 px-3.5 rounded-2xl bg-white/70 backdrop-blur-md border border-white/90">
                      <div>
                        <p className="text-[11px] text-sky-200/65">Gross</p>
                        <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-white">
                          {formatINR(item.grossAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-sky-200/65">5% Fee</p>
                        <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-sky-200/85">
                          -{formatINR(item.feeAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-sky-200/65">Send Net</p>
                        <p className="font-mono tabular-nums text-xs sm:text-sm font-bold text-sky-300">
                          {formatINR(item.netPayable)}
                        </p>
                      </div>
                    </div>

                    {/* Admin Verification Controls */}
                    {isActionable ? (
                      <form
                        onSubmit={(e) => handleVerifySubmit(e, item)}
                        className="space-y-3 pt-1"
                      >
                        <div className="grid grid-cols-1 gap-2.5">
                          <div>
                            <label
                              htmlFor={`utr-${item.id}`}
                              className="block text-[11px] text-sky-200/75 mb-1"
                            >
                              Transaction ID / UTR
                            </label>
                            <input
                              id={`utr-${item.id}`}
                              type="text"
                              maxLength={MAX_UTR_LENGTH}
                              value={utrDrafts[item.id] ?? ''}
                              onChange={(e) =>
                                setUtrDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. UTR434519820144"
                              className="w-full h-10 px-3 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-xs font-mono text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`note-${item.id}`}
                              className="block text-[11px] text-sky-200/75 mb-1"
                            >
                              Verification Note (Optional)
                            </label>
                            <input
                              id={`note-${item.id}`}
                              type="text"
                              maxLength={MAX_ADMIN_NOTE}
                              value={noteDrafts[item.id] ?? ''}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="Verified via UPI / IMPS"
                              className="w-full h-10 px-3 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-xs text-white placeholder:text-sky-200/35 focus:outline-none focus:border-sky-400"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {item.status === 'pending_approval' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApproveClick(item)}
                              className="h-10 px-4 rounded-xl glass-surface text-xs font-semibold text-sky-100 hover:text-white hover:bg-sky-500/25 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                            >
                              Approve Request
                            </button>
                          )}

                          <button
                            type="submit"
                            disabled={isBusy}
                            className="watch-ads-cta h-10 px-4 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            {isBusy ? 'Saving...' : 'Verify Payment & Record UTR'}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRejectClick(item)}
                            className="h-10 px-3.5 rounded-xl bg-rose-500/14 hover:bg-rose-500/24 border border-rose-300/25 text-xs font-semibold text-rose-100 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            Reject & Refund
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="text-xs text-sky-200/75 space-y-1">
                        {item.utrNumber && (
                          <p>
                            Recorded UTR:{' '}
                            <span className="font-mono font-semibold text-white">
                              {item.utrNumber}
                            </span>
                          </p>
                        )}
                        {item.adminNote && <p>Note: {item.adminNote}</p>}
                        {item.verifiedBy && (
                          <p className="text-[11px] text-sky-200/55">
                            Reviewed by {item.verifiedBy} ·{' '}
                            {formatShortTime(item.updatedAtMs)}
                          </p>
                        )}
                      </div>
                    )}

                    {actionFeedback && actionFeedback.id === item.id && (
                      <p
                        className={`text-xs ${
                          actionFeedback.type === 'ok'
                            ? 'text-sky-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {actionFeedback.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
