import { type FormEvent, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type {
  WithdrawalRequestItem,
  WithdrawalStatus,
} from '../hooks/useBlueVault';
import { useAdminConsole } from '../hooks/useAdminConsole';
import {
  buildWithdrawalsCsv,
  computeAdminMetrics,
  filterAdminWithdrawals,
  isAdminDemoPreview,
} from '../lib/adminStats';
import { ADMIN_EMAIL } from '../lib/constants';
import { UNITY_ADS_CONFIG } from '../lib/unityAds';
import {
  formatCoins,
  formatHistoryTimestamp,
  formatINR,
  maskAccountNumber,
  MAX_ADMIN_NOTE,
  MAX_UTR_LENGTH,
} from '../lib/validation';

type AdminSection = 'overview' | 'withdrawals' | 'users';

const STATUS_LABELS: Record<
  WithdrawalStatus,
  { label: string; textClass: string; bgClass: string }
> = {
  pending_approval: {
    label: 'Pending Approval',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50 border-amber-200',
  },
  approved: {
    label: 'Approved · Awaiting UTR',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-50 border-blue-200',
  },
  paid: {
    label: 'Paid & Verified',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50 border-emerald-200',
  },
  rejected: {
    label: 'Rejected · Refunded',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50 border-rose-200',
  },
};

export function AdminPanel() {
  const demoMode = useMemo(() => isAdminDemoPreview(window.location.search), []);
  const {
    authReady,
    authUser,
    authBusy,
    authError,
    isVerifiedAdmin,
    isDemoMode,
    loadingData,
    withdrawals,
    users,
    signInAsAdmin,
    signOutAdmin,
    approveWithdrawal,
    verifyWithdrawalPayment,
    rejectWithdrawal,
  } = useAdminConsole(demoMode);

  const [section, setSection] = useState<AdminSection>('withdrawals');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | WithdrawalStatus>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const metrics = useMemo(
    () => computeAdminMetrics(withdrawals, users),
    [withdrawals, users]
  );

  const filteredWithdrawals = useMemo(
    () => filterAdminWithdrawals(withdrawals, statusFilter, searchQuery),
    [withdrawals, statusFilter, searchQuery]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.upiId.toLowerCase().includes(q) ||
        u.bankName.toLowerCase().includes(q)
    );
  }, [users, userSearchQuery]);

  const selectedWithdrawal: WithdrawalRequestItem | null = useMemo(() => {
    if (filteredWithdrawals.length === 0) return null;
    if (selectedId) {
      const found = filteredWithdrawals.find((w) => w.id === selectedId);
      if (found) return found;
    }
    return filteredWithdrawals[0];
  }, [filteredWithdrawals, selectedId]);

  const handleSelectRow = (item: WithdrawalRequestItem) => {
    setSelectedId(item.id);
    setUtrInput(item.utrNumber || '');
    setNoteInput(item.adminNote || '');
    setActionMessage(null);
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleApprove = async (item: WithdrawalRequestItem) => {
    setActionBusy(true);
    setActionMessage(null);
    try {
      const res = await approveWithdrawal(item.id, noteInput);
      setActionMessage({
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? 'Withdrawal approved. Send the net amount and enter the UTR to complete.'
          : res.error || 'Could not approve withdrawal.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleVerifyPaid = async (
    e: FormEvent,
    item: WithdrawalRequestItem
  ) => {
    e.preventDefault();
    setActionBusy(true);
    setActionMessage(null);
    try {
      const res = await verifyWithdrawalPayment(item.id, utrInput, noteInput);
      setActionMessage({
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? 'Payment verified and UTR recorded.'
          : res.error || 'Could not verify payment.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (item: WithdrawalRequestItem) => {
    setActionBusy(true);
    setActionMessage(null);
    try {
      const res = await rejectWithdrawal(item, noteInput);
      setActionMessage({
        type: res.ok ? 'ok' : 'err',
        text: res.ok
          ? `Request rejected and ${formatINR(item.grossAmount)} refunded to user wallet.`
          : res.error || 'Could not reject withdrawal.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildWithdrawalsCsv(filteredWithdrawals);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bluevault-withdrawals-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canAccessConsole = isVerifiedAdmin || isDemoMode;

  // Standalone Admin Sign-In / Access Gate
  if (!authReady && !isDemoMode) {
    return (
      <div className="min-h-screen w-full bg-[#f4f7fb] flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>Checking administrator session...</span>
        </div>
      </div>
    );
  }

  if (!canAccessConsole) {
    const wrongAccount = Boolean(authUser);
    return (
      <div className="min-h-screen w-full bg-[#f4f7fb] text-slate-900 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[420px] bg-white border border-slate-200 rounded-2xl p-8 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)]">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              {wrongAccount ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 leading-tight">
                BlueVault Admin
              </h1>
              <p className="text-xs text-slate-500">
                Standalone Payout & User Management Console
              </p>
            </div>
          </div>

          {wrongAccount ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
                <p className="font-semibold">Access Restricted</p>
                <p className="text-xs mt-1 leading-relaxed">
                  Signed in as{' '}
                  <span className="font-semibold">{authUser?.email}</span>. Only
                  the authorized administrator account ({ADMIN_EMAIL}) can
                  access this console.
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={signOutAdmin}
                className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {authBusy ? 'Signing out...' : 'Sign Out & Switch Account'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign in with your authorized administrator Google account to
                approve UPI & Bank withdrawals, record UTR references, and audit
                user accounts.
              </p>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {authError}
                </p>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={signInAsAdmin}
                className="w-full h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {authBusy ? 'Opening Google...' : 'Sign in as Administrator'}
                </span>
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Separate from user app</span>
            <a
              href="/"
              className="font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Open User App</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  const actionableCount = metrics.pendingCount + metrics.approvedCount;

  const sectionTitle =
    section === 'overview'
      ? 'Overview'
      : section === 'withdrawals'
        ? 'Withdrawals'
        : 'Users';

  return (
    <div className="min-h-screen w-full bg-[#f4f7fb] text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/35 lg:hidden cursor-pointer"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[256px] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span className="font-display text-[15px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
                BlueVault Admin
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Admin navigation" className="p-3 space-y-1">
            {(
              [
                {
                  key: 'overview' as const,
                  label: 'Overview',
                  icon: LayoutDashboard,
                  count: null,
                },
                {
                  key: 'withdrawals' as const,
                  label: 'Withdrawals',
                  icon: Wallet,
                  count: actionableCount > 0 ? actionableCount : null,
                },
                {
                  key: 'users' as const,
                  label: 'Users',
                  icon: Users,
                  count: metrics.totalUsers,
                },
              ] as const
            ).map(({ key, label, icon: Icon, count }) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSection(key);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full h-10 px-3 rounded-lg flex items-center justify-between text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {count !== null && (
                    <span className="tabular-nums text-xs text-slate-500 font-semibold">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin Account & External App Link */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {isDemoMode ? 'Preview Session' : authUser?.displayName || 'Admin'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {isDemoMode ? ADMIN_EMAIL : authUser?.email}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <a
              href="/"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>User App</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>

            {isVerifiedAdmin ? (
              <button
                type="button"
                onClick={signOutAdmin}
                disabled={authBusy}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInAsAdmin}
                disabled={authBusy}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
              >
                Sign In Live
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (3-Zone SaaS Contract: Breadcrumb — Primary Action) */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">
                BlueVault Admin
              </span>
              <span
                aria-hidden="true"
                className="text-slate-300 hidden sm:inline"
              >
                /
              </span>
              <h1 className="font-display font-bold text-slate-900 truncate">
                {sectionTitle}
              </h1>
              {isDemoMode && (
                <span className="text-xs text-amber-700 font-medium whitespace-nowrap">
                  · Preview Data
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredWithdrawals.length === 0}
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1320px] w-full mx-auto space-y-6">
          {/* OVERVIEW SECTION */}
          {section === 'overview' && (
            <>
              {/* 4-Column KPI Grid */}
              <section
                aria-label="Key metrics"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
              >
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Pending Approval
                  </p>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {metrics.pendingCount}
                  </p>
                  <p className="mt-1 text-xs text-amber-700 font-medium tabular-nums">
                    {formatINR(metrics.pendingNetTotal)} net payable
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Approved · Awaiting UTR
                  </p>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {metrics.approvedCount}
                  </p>
                  <p className="mt-1 text-xs text-blue-700 font-medium tabular-nums">
                    {formatINR(metrics.approvedNetTotal)} queued to send
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Total Paid Out
                  </p>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {formatINR(metrics.paidNetTotal)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700 font-medium tabular-nums">
                    {metrics.paidCount} verified payouts ·{' '}
                    {formatINR(metrics.totalFeesCollected)} fees
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Registered Users
                  </p>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {metrics.totalUsers}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {formatINR(metrics.totalUserBalances)} wallet liability ·{' '}
                    {metrics.totalAdsWatched} ads
                  </p>
                </div>
              </section>

              {/* Pending Payouts Preview + Channel Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-sm font-bold text-slate-900">
                        Action Required Queue
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Requests waiting for approval or UTR verification
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('withdrawals')}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                    >
                      Review all
                    </button>
                  </div>

                  {withdrawals.filter(
                    (w) =>
                      w.status === 'pending_approval' || w.status === 'approved'
                  ).length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      All withdrawal requests have been processed.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {withdrawals
                        .filter(
                          (w) =>
                            w.status === 'pending_approval' ||
                            w.status === 'approved'
                        )
                        .slice(0, 5)
                        .map((item) => {
                          const meta = STATUS_LABELS[item.status];
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                handleSelectRow(item);
                                setSection('withdrawals');
                              }}
                              className="w-full px-5 py-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {item.userName}
                                </p>
                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                  {item.method.toUpperCase()} ·{' '}
                                  {item.destination}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-sm font-bold tabular-nums text-slate-900">
                                  {formatINR(item.netPayable)}
                                </p>
                                <p
                                  className={`text-xs font-medium mt-0.5 ${meta.textClass}`}
                                >
                                  {meta.label}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  )}
                </section>

                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Payout Summary
                  </h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">UPI Requests</span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {metrics.upiCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Bank Transfers</span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {metrics.bankCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">PayPal Requests</span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {metrics.paypalCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Rejected / Refunded</span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {metrics.rejectedCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-slate-600">5% Fees Collected</span>
                      <span className="font-bold tabular-nums text-blue-700">
                        {formatINR(metrics.totalFeesCollected)}
                      </span>
                    </div>
                  </div>
                </section>
              </div>

              {/* AppCreator24 & Unity Ads Connection Config */}
              <section
                aria-label="AppCreator24 and Unity Ads setup"
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      AppCreator24 &amp; Unity Ads
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure Unity Ads under AppCreator24 &rarr; Ads &rarr; Unity Ads and trigger ads via the WebView JavaScript bridge instead of custom URL schemes.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {(
                    [
                      {
                        key: 'ac24-url',
                        label: 'AppCreator24 Web URL',
                        value: UNITY_ADS_CONFIG.appCreator24WebUrl,
                      },
                      {
                        key: 'unity-game-id',
                        label: 'Unity Ads Game ID',
                        value: UNITY_ADS_CONFIG.gameId,
                      },
                      {
                        key: 'unity-interstitial',
                        label: 'Interstitial Placement ID',
                        value: UNITY_ADS_CONFIG.interstitialPlacementId,
                      },
                      {
                        key: 'unity-rewarded',
                        label: 'Rewarded Placement ID',
                        value: UNITY_ADS_CONFIG.rewardedPlacementId,
                      },
                      {
                        key: 'ac24-js-rewarded',
                        label: 'Recommended JS Bridge (Rewarded)',
                        value: 'window.AppCreator24.showRewardedAd()',
                      },
                      {
                        key: 'android-js-rewarded',
                        label: 'Android JS Bridge (Rewarded)',
                        value: `window.Android.showRewardedAd('${UNITY_ADS_CONFIG.gameId}', '${UNITY_ADS_CONFIG.rewardedPlacementId}')`,
                      },
                    ] as const
                  ).map(({ key, label, value }) => (
                    <div
                      key={key}
                      className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500">
                          {label}
                        </p>
                        <p className="font-mono text-xs font-semibold text-slate-900 truncate mt-0.5">
                          {value}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(key, value)}
                        className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {copiedKey === key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* WITHDRAWALS MANAGEMENT SECTION */}
          {section === 'withdrawals' && (
            <div className="space-y-4">
              {/* Filter Bar & Search */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'pending_approval', label: 'Pending' },
                      { key: 'approved', label: 'Approved' },
                      { key: 'paid', label: 'Paid' },
                      { key: 'rejected', label: 'Rejected' },
                    ] as const
                  ).map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        statusFilter === key
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <label className="relative flex-1 sm:max-w-[280px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search user, destination, or UTR..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </label>
              </div>

              {/* Split Table + Right Verification Inspector */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Requests Table */}
                <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  {loadingData ? (
                    <div className="p-8 space-y-3">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className="h-11 rounded-lg bg-slate-100 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : filteredWithdrawals.length === 0 ? (
                    <div className="p-12 text-center">
                      <p className="text-sm font-semibold text-slate-900">
                        No withdrawal requests found
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Try clearing your filter or search query.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                            <th className="py-3 px-4">User / Destination</th>
                            <th className="py-3 px-3 text-right">Net Send</th>
                            <th className="py-3 px-3">Status</th>
                            <th className="py-3 px-4 text-right">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredWithdrawals.map((item) => {
                            const meta = STATUS_LABELS[item.status];
                            const active = selectedWithdrawal?.id === item.id;
                            return (
                              <tr
                                key={item.id}
                                onClick={() => handleSelectRow(item)}
                                className={`cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-blue-50/70'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="py-3 px-4 max-w-[230px]">
                                  <p className="font-semibold text-slate-900 truncate">
                                    {item.userName}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                    {item.method.toUpperCase()} ·{' '}
                                    {item.destination}
                                  </p>
                                </td>
                                <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-900 whitespace-nowrap">
                                  {formatINR(item.netPayable)}
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <span
                                    className={`font-semibold ${meta.textClass}`}
                                  >
                                    {meta.label}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right text-slate-500 tabular-nums whitespace-nowrap">
                                  {formatHistoryTimestamp(item.createdAtMs)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Verification & Action Inspector Panel */}
                <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
                  {!selectedWithdrawal ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      Select a withdrawal request to review and verify payment.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 tabular-nums">
                            Request {selectedWithdrawal.id}
                          </p>
                          <h2 className="font-display text-base font-bold text-slate-900 mt-0.5 truncate">
                            {selectedWithdrawal.userName}
                          </h2>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                            STATUS_LABELS[selectedWithdrawal.status].bgClass
                          } ${STATUS_LABELS[selectedWithdrawal.status].textClass}`}
                        >
                          {STATUS_LABELS[selectedWithdrawal.status].label}
                        </span>
                      </div>

                      {/* Payout Destination */}
                      <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-slate-500">
                            {selectedWithdrawal.method === 'upi'
                              ? 'UPI Payment Handle'
                              : selectedWithdrawal.method === 'paypal'
                                ? 'PayPal Email Address'
                                : 'Bank Account Destination'}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 break-all mt-0.5">
                            {selectedWithdrawal.destination}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              `dest-${selectedWithdrawal.id}`,
                              selectedWithdrawal.destination
                            )
                          }
                          className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          {copiedKey === `dest-${selectedWithdrawal.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Financial Breakdown */}
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <p className="text-slate-500">Gross</p>
                          <p className="font-bold tabular-nums text-slate-900 mt-0.5 text-sm">
                            {formatINR(selectedWithdrawal.grossAmount)}
                          </p>
                          <p className="text-[10.5px] font-medium text-slate-500 tabular-nums mt-0.5">
                            {formatCoins(selectedWithdrawal.grossAmount)}
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <p className="text-slate-500">5% Fee</p>
                          <p className="font-semibold tabular-nums text-slate-700 mt-0.5 text-sm">
                            -{formatINR(selectedWithdrawal.feeAmount)}
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-blue-50/80 border border-blue-200">
                          <p className="text-blue-700 font-medium">Send Net</p>
                          <p className="font-bold tabular-nums text-blue-700 mt-0.5 text-sm">
                            {formatINR(selectedWithdrawal.netPayable)}
                          </p>
                        </div>
                      </div>

                      {/* Action Form (Pending or Approved) */}
                      {selectedWithdrawal.status === 'pending_approval' ||
                      selectedWithdrawal.status === 'approved' ? (
                        <form
                          onSubmit={(e) =>
                            handleVerifyPaid(e, selectedWithdrawal)
                          }
                          className="space-y-3 pt-1"
                        >
                          <div>
                            <label
                              htmlFor="admin-utr-input"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Transaction ID / UTR Number
                            </label>
                            <input
                              id="admin-utr-input"
                              type="text"
                              maxLength={MAX_UTR_LENGTH}
                              value={utrInput}
                              onChange={(e) => setUtrInput(e.target.value)}
                              placeholder="e.g. UPI42891044312 or IMPS884120"
                              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-medium tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="admin-note-input"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Admin Note (Optional)
                            </label>
                            <input
                              id="admin-note-input"
                              type="text"
                              maxLength={MAX_ADMIN_NOTE}
                              value={noteInput}
                              onChange={(e) => setNoteInput(e.target.value)}
                              placeholder="Internal verification note"
                              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {selectedWithdrawal.status ===
                              'pending_approval' && (
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() =>
                                  handleApprove(selectedWithdrawal)
                                }
                                className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                Approve First
                              </button>
                            )}

                            <button
                              type="submit"
                              disabled={actionBusy}
                              className="h-10 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {actionBusy ? 'Saving...' : 'Verify & Mark Paid'}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleReject(selectedWithdrawal)}
                              className="h-10 px-3.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject & Refund</span>
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                          {selectedWithdrawal.utrNumber && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">
                                Recorded UTR
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    `utr-${selectedWithdrawal.id}`,
                                    selectedWithdrawal.utrNumber
                                  )
                                }
                                className="font-bold tabular-nums text-slate-900 inline-flex items-center gap-1.5 hover:text-blue-600 cursor-pointer"
                              >
                                <span>{selectedWithdrawal.utrNumber}</span>
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          {selectedWithdrawal.adminNote && (
                            <div className="flex items-start justify-between gap-4">
                              <span className="text-slate-500 shrink-0">
                                Note
                              </span>
                              <span className="text-slate-800 text-right">
                                {selectedWithdrawal.adminNote}
                              </span>
                            </div>
                          )}
                          {selectedWithdrawal.verifiedBy && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Verified By</span>
                              <span className="text-slate-800 font-medium">
                                {selectedWithdrawal.verifiedBy}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {actionMessage && (
                        <p
                          role="status"
                          className={`text-xs font-medium rounded-lg px-3 py-2 border ${
                            actionMessage.type === 'ok'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          {actionMessage.text}
                        </p>
                      )}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* USERS DIRECTORY SECTION */}
          {section === 'users' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-600 font-medium">
                  Showing{' '}
                  <span className="font-bold tabular-nums text-slate-900">
                    {filteredUsers.length}
                  </span>{' '}
                  registered user accounts
                </p>
                <label className="relative flex-1 sm:max-w-[300px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search name, email, UPI, or bank..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </label>
              </div>

              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {filteredUsers.length === 0 ? (
                  <div className="p-12 text-center text-sm text-slate-500">
                    No matching users found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                          <th className="py-3 px-4">User</th>
                          <th className="py-3 px-3 text-right">Balance</th>
                          <th className="py-3 px-3 text-right">Total Earned</th>
                          <th className="py-3 px-3 text-right">Ads</th>
                          <th className="py-3 px-4">Payout Method</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredUsers.map((u) => (
                          <tr key={u.uid} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">
                                {u.displayName}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {u.email || u.uid}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <p className="font-bold tabular-nums text-slate-900">
                                {formatCoins(u.balance)}
                              </p>
                              <p className="text-[10.5px] text-slate-500 tabular-nums">
                                ≈ {formatINR(u.balance)}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <p className="font-semibold tabular-nums text-blue-700">
                                {formatCoins(u.totalEarned)}
                              </p>
                              <p className="text-[10.5px] text-slate-500 tabular-nums">
                                ≈ {formatINR(u.totalEarned)}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums text-slate-600 whitespace-nowrap">
                              {u.adsWatched}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {u.upiId ? (
                                <span>UPI · {u.upiId}</span>
                              ) : u.paypalEmail ? (
                                <span>PayPal · {u.paypalEmail}</span>
                              ) : u.bankAccountNumber ? (
                                <span>
                                  {u.bankName || 'Bank'} ·{' '}
                                  {maskAccountNumber(u.bankAccountNumber)}
                                </span>
                              ) : (
                                <span className="text-slate-400">Not set</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
