import { type FormEvent, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Menu,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  WalletAccount,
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
import {
  formatCoins,
  formatINR,
  MAX_ADMIN_NOTE,
  MAX_UTR_LENGTH,
} from '../lib/validation';
import {
  AdminBannersSection,
  AdminConfigSection,
  AdminNotificationsSection,
  AdminOffersSection,
  AdminPaymentsSection,
} from './AdminCatalogSections';

type AdminSection =
  | 'dashboard'
  | 'users'
  | 'withdrawals'
  | 'config'
  | 'banners'
  | 'offers'
  | 'payments'
  | 'notifications';

const NAV_ITEMS: { key: AdminSection; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'users', label: 'Users & Blocking' },
  { key: 'withdrawals', label: 'Withdrawals' },
  { key: 'config', label: 'App Config' },
  { key: 'banners', label: 'Banners' },
  { key: 'offers', label: 'Custom Offers' },
  { key: 'payments', label: 'Payment Methods' },
  { key: 'notifications', label: 'Push Notifications' },
];

const STATUS_BADGE: Record<WithdrawalStatus, { label: string; cls: string }> = {
  pending_approval: { label: 'PENDING', cls: 'bg-[#f59e0b]' },
  approved: { label: 'APPROVED', cls: 'bg-[#7c3aed]' },
  paid: { label: 'PAID', cls: 'bg-[#06b6a4]' },
  rejected: { label: 'REJECTED', cls: 'bg-[#ef4444]' },
};

export function AdminPanel() {
  const demoMode = useMemo(() => isAdminDemoPreview(window.location.search), []);
  const admin = useAdminConsole(demoMode);

  const [section, setSection] = useState<AdminSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | WithdrawalStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<WalletAccount | null>(null);
  const [balanceDraft, setBalanceDraft] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    window.setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 2600);
  };

  const metrics = useMemo(
    () => computeAdminMetrics(admin.withdrawals, admin.users),
    [admin.withdrawals, admin.users]
  );

  const filteredWithdrawals = useMemo(
    () => filterAdminWithdrawals(admin.withdrawals, statusFilter, searchQuery),
    [admin.withdrawals, statusFilter, searchQuery]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return admin.users;
    return admin.users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [admin.users, userSearch]);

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
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleApprove = async (item: WithdrawalRequestItem) => {
    setActionBusy(true);
    try {
      const res = await admin.approveWithdrawal(item.id, noteInput);
      showToast(res.ok ? 'Withdrawal approved' : res.error || 'Failed to approve', res.ok ? 'ok' : 'err');
    } finally {
      setActionBusy(false);
    }
  };

  const handleVerifyPaid = async (e: FormEvent, item: WithdrawalRequestItem) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      const res = await admin.verifyWithdrawalPayment(item.id, utrInput, noteInput);
      showToast(res.ok ? 'Payment verified & marked PAID' : res.error || 'Failed to verify', res.ok ? 'ok' : 'err');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (item: WithdrawalRequestItem) => {
    setActionBusy(true);
    try {
      const res = await admin.rejectWithdrawal(item, noteInput);
      showToast(
        res.ok ? `Rejected & refunded ${formatINR(item.grossAmount)}` : res.error || 'Failed to reject',
        res.ok ? 'ok' : 'err'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveUserBalance = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const coins = Number(balanceDraft);
    if (!Number.isFinite(coins) || coins < 0) {
      showToast('Enter a valid coin balance (0 or more).', 'err');
      return;
    }
    const rate = Math.max(1, admin.appConfig.coinsPerInr || 100);
    const nextInr = Number((coins / rate).toFixed(2));
    setActionBusy(true);
    try {
      const res = await admin.updateUserBalance(editingUser.uid, nextInr);
      if (res.ok) {
        showToast('Balance updated');
        setEditingUser(null);
      } else {
        showToast(res.error || 'Could not update balance.', 'err');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleBlock = async (user: WalletAccount) => {
    const nextStatus = user.accountStatus === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED';
    const res = await admin.toggleUserBlock(user.uid, nextStatus);
    showToast(
      res.ok ? `User marked ${nextStatus}` : res.error || 'Could not update status',
      res.ok ? 'ok' : 'err'
    );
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

  const canAccessConsole = admin.isVerifiedAdmin || admin.isDemoMode;

  if (!admin.authReady && !admin.isDemoMode) {
    return (
      <div className="min-h-screen w-full bg-[#0e0b1a] flex items-center justify-center p-6 text-[#d1cbe6]">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-[#8b5cf6]" />
          <span>Checking administrator session...</span>
        </div>
      </div>
    );
  }

  if (!canAccessConsole) {
    const wrongAccount = Boolean(admin.authUser);
    const isUnverifiedAdminEmail = Boolean(
      admin.authUser &&
        !admin.authUser.emailVerified &&
        admin.authUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );
    const handleEmailLoginSubmit = async (e: FormEvent) => {
      e.preventDefault();
      const ok = await admin.signInAsAdminEmail(loginEmail, loginPassword);
      if (ok) {
        setLoginPassword('');
      }
    };
    return (
      <div className="min-h-screen w-full bg-[#0e0b1a] text-white flex items-center justify-center p-5">
        <div className="w-full max-w-[400px] bg-[#1b1530] border border-[#2c2447] rounded-xl px-7 py-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br from-[#7c3aed] to-[#9333ea] flex items-center justify-center">
            {wrongAccount ? (
              <ShieldAlert className="w-6 h-6 text-white" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-white" />
            )}
          </div>
          <h1 className="text-[22px] font-bold mb-1">Admin Login</h1>
          <p className="text-xs text-[#9a92b8] mb-5">
            Watch &amp; Earn Admin · Connected to Firebase
          </p>

          {wrongAccount ? (
            <div className="space-y-3">
              {isUnverifiedAdminEmail ? (
                <div className="rounded-lg bg-[#f59e0b]/15 border border-[#f59e0b]/40 p-3.5 text-xs text-amber-100 text-left leading-relaxed">
                  <p className="font-semibold text-white mb-1">Verify Admin Email</p>
                  Signed in as <span className="font-semibold">{admin.authUser?.email}</span>. Verify
                  your email address to unlock live Firestore data.
                </div>
              ) : (
                <div className="rounded-lg bg-[#ef4444]/15 border border-[#ef4444]/40 p-3.5 text-xs text-rose-200 text-left leading-relaxed">
                  <p className="font-semibold text-white mb-1">Access Restricted</p>
                  Signed in as <span className="font-semibold">{admin.authUser?.email}</span>. Sign
                  in with <span className="font-semibold">{ADMIN_EMAIL}</span> to access the live
                  console.
                </div>
              )}
              {admin.authError && (
                <p
                  role="alert"
                  className="rounded-md bg-[#ef4444]/15 border border-[#ef4444]/40 px-3 py-2 text-xs text-rose-200"
                >
                  {admin.authError}
                </p>
              )}
              {admin.authInfo && (
                <p
                  role="status"
                  className="rounded-md bg-[#06b6a4]/15 border border-[#06b6a4]/40 px-3 py-2 text-xs text-teal-200"
                >
                  {admin.authInfo}
                </p>
              )}
              {isUnverifiedAdminEmail && (
                <>
                  <button
                    type="button"
                    disabled={admin.authBusy}
                    onClick={admin.sendAdminVerificationEmail}
                    className="w-full py-2.5 rounded-md bg-gradient-to-r from-[#7c3aed] to-[#9333ea] hover:opacity-95 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    Send Verification Email
                  </button>
                  <button
                    type="button"
                    disabled={admin.authBusy}
                    onClick={admin.refreshAdminVerification}
                    className="w-full py-2.5 rounded-md bg-[#06b6a4] hover:opacity-95 text-[#052e2a] text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    I&apos;ve Verified — Refresh
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={admin.authBusy}
                onClick={admin.signOutAdmin}
                className="w-full py-3 rounded-md bg-[#ef4444] hover:bg-[#dc2626] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {admin.authBusy ? 'Signing out...' : 'Sign Out & Switch Account'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <form onSubmit={handleEmailLoginSubmit} noValidate className="space-y-3 text-left">
                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-[11px] font-semibold text-[#c4bce0] mb-1.5"
                  >
                    Admin Email
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={ADMIN_EMAIL}
                    className="w-full px-3 py-2.5 rounded-md bg-[#120d22] border border-[#2c2447] text-sm text-white placeholder-[#6f6690] focus:outline-none focus:border-[#8b5cf6]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-[11px] font-semibold text-[#c4bce0] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full pl-3 pr-10 py-2.5 rounded-md bg-[#120d22] border border-[#2c2447] text-sm text-white placeholder-[#6f6690] focus:outline-none focus:border-[#8b5cf6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9a92b8] hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={admin.authBusy}
                    onClick={() => admin.sendAdminPasswordReset(loginEmail)}
                    className="text-[11px] font-semibold text-[#f5b921] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    Forgot password?
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={admin.authBusy}
                  className="w-full py-2.5 rounded-md bg-gradient-to-r from-[#7c3aed] to-[#9333ea] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {admin.authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{admin.authBusy ? 'Signing in...' : 'Sign in with Email'}</span>
                </button>
              </form>

              <div className="flex items-center gap-2.5 py-1 text-[10px] uppercase tracking-widest text-[#7f769e]">
                <span className="h-px flex-1 bg-[#2c2447]" />
                <span>or</span>
                <span className="h-px flex-1 bg-[#2c2447]" />
              </div>

              {admin.authError && (
                <p
                  role="alert"
                  className="rounded-md bg-[#ef4444]/15 border border-[#ef4444]/40 px-3 py-2 text-xs text-rose-200"
                >
                  {admin.authError}
                </p>
              )}
              {admin.authInfo && (
                <p
                  role="status"
                  className="rounded-md bg-[#06b6a4]/15 border border-[#06b6a4]/40 px-3 py-2 text-xs text-teal-200"
                >
                  {admin.authInfo}
                </p>
              )}
              <button
                type="button"
                disabled={admin.authBusy}
                onClick={admin.signInAsAdmin}
                className="w-full py-2.5 rounded-md bg-[#281f47] hover:bg-[#322757] border border-[#3d3166] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Continue with Google (Admin)</span>
              </button>
              {admin.authCanTryRedirect && (
                <button
                  type="button"
                  disabled={admin.authBusy}
                  onClick={admin.signInAsAdminRedirect}
                  className="w-full py-2.5 rounded-md bg-[#221a3d] hover:bg-[#2b214d] border border-[#3d3166] text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  Sign in with Redirect instead
                </button>
              )}
              <a
                href="/admin?demo=1"
                className="block w-full py-2.5 rounded-md bg-[#22c55e] hover:bg-[#16a34a] text-white text-sm font-semibold transition"
              >
                Open Preview Mode
              </a>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#2c2447] flex items-center justify-between text-xs text-[#9a92b8]">
            <span>Separate from user app</span>
            <a
              href="/"
              className="text-[#f5b921] font-semibold inline-flex items-center gap-1 hover:underline"
            >
              <span>Open App</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0e0b1a] text-white flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden cursor-pointer"
        />
      )}

      {/* Left Sidebar (TaskEarn dark purple theme) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[224px] bg-[#161129] border-r border-[#2c2447] flex flex-col py-6 transition-transform duration-200 md:static md:translate-x-0 shrink-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 pb-6">
          <div className="min-w-0">
            <div className="text-[19px] font-bold text-[#f5b921] tracking-wide leading-tight">
              BlueVault Admin
            </div>
            {admin.isDemoMode && (
              <div className="text-[11px] text-[#9a92b8] mt-0.5">Preview Mode</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close sidebar"
            className="md:hidden p-1 text-[#9a92b8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1">
          {NAV_ITEMS.map((item) => {
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSection(item.key);
                  setMobileNavOpen(false);
                }}
                className={`w-full text-left px-5 py-3 text-[14px] border-l-[3px] transition cursor-pointer flex items-center justify-between ${
                  active
                    ? 'border-[#a855f7] text-white font-medium bg-gradient-to-r from-[#7c3aed]/40 to-[#7c3aed]/10'
                    : 'border-transparent text-[#d1cbe6] hover:bg-[#7c3aed]/12 hover:text-white'
                }`}
              >
                <span className="truncate">{item.label}</span>
                {item.key === 'withdrawals' && metrics.pendingCount + metrics.approvedCount > 0 && (
                  <span className="text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-[#f59e0b]/25 text-[#f5b921]">
                    {metrics.pendingCount + metrics.approvedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-[#2c2447]/70 space-y-1">
          <a
            href="/"
            className="flex items-center justify-between px-5 py-2.5 text-[13px] text-[#9a92b8] hover:text-white hover:bg-white/5"
          >
            <span>Open User App</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={admin.isVerifiedAdmin ? admin.signOutAdmin : () => (window.location.href = '/admin')}
            className="w-full text-left px-5 py-3 text-[14px] font-medium text-[#ef4444] hover:bg-[#ef4444]/10 cursor-pointer"
          >
            {admin.isVerifiedAdmin ? 'Logout' : 'Sign In Live'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="md:hidden h-14 px-4 bg-[#161129] border-b border-[#2c2447] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="w-9 h-9 rounded-md border border-[#2c2447] flex items-center justify-center text-white cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-[#f5b921] truncate">BlueVault Admin</span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredWithdrawals.length === 0}
            aria-label="Export CSV"
            className="w-9 h-9 rounded-md bg-[#7c3aed] text-white flex items-center justify-center cursor-pointer disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
          </button>
        </header>

        <main className="flex-1 px-5 py-7 md:px-8 max-w-[1280px] w-full">
          {/* 1. DASHBOARD */}
          {section === 'dashboard' && (
            <section aria-label="Dashboard Overview">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h1 className="text-[21px] font-semibold text-white">Dashboard Overview</h1>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredWithdrawals.length === 0}
                  className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-[#1b1530] border border-[#2c2447] hover:border-[#7c3aed] text-xs font-semibold text-[#d1cbe6] cursor-pointer disabled:opacity-45"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-7">
                <div className="rounded-[10px] p-5 bg-gradient-to-br from-[#6d28d9] to-[#7c3aed] shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                  <div className="text-xs opacity-90 font-medium mb-3">Total Users</div>
                  <div className="text-[28px] font-bold tabular-nums">{metrics.totalUsers}</div>
                </div>
                <div className="rounded-[10px] p-5 bg-gradient-to-br from-[#7c3aed] to-[#8b5cf6] shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                  <div className="text-xs opacity-90 font-medium mb-3">Pending Withdrawals</div>
                  <div className="text-[28px] font-bold tabular-nums">{metrics.pendingCount}</div>
                </div>
                <div className="rounded-[10px] p-5 bg-gradient-to-br from-[#059669] to-[#10b981] shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                  <div className="text-xs opacity-90 font-medium mb-3">Successful Withdrawals</div>
                  <div className="text-[28px] font-bold tabular-nums">{metrics.paidCount}</div>
                </div>
                <div className="rounded-[10px] p-5 bg-gradient-to-br from-[#d97706] to-[#f59e0b] shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                  <div className="text-xs opacity-90 font-medium mb-3">Total Money Sent (₹)</div>
                  <div className="text-[28px] font-bold tabular-nums">
                    {metrics.paidNetTotal.toFixed(0)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-[15px] font-semibold text-white">Action Required Queue</h2>
                    <button
                      type="button"
                      onClick={() => setSection('withdrawals')}
                      className="text-xs font-semibold text-[#a855f7] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {admin.withdrawals.filter(
                    (w) => w.status === 'pending_approval' || w.status === 'approved'
                  ).length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#6b6388]">
                      No pending withdrawals right now.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#2c2447]/60">
                      {admin.withdrawals
                        .filter((w) => w.status === 'pending_approval' || w.status === 'approved')
                        .slice(0, 5)
                        .map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              handleSelectRow(w);
                              setSection('withdrawals');
                            }}
                            className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/5 px-2 rounded cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {w.userName}
                              </p>
                              <p className="text-xs text-[#9a92b8] truncate">
                                {w.method.toUpperCase()} · {w.destination}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold tabular-nums text-[#f5b921]">
                                {formatINR(w.netPayable)}
                              </p>
                              <span
                                className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase text-white ${STATUS_BADGE[w.status].cls}`}
                              >
                                {STATUS_BADGE[w.status].label}
                              </span>
                            </div>
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-5 space-y-3 text-sm">
                  <h2 className="text-[15px] font-semibold text-white mb-1">Summary</h2>
                  <div className="flex justify-between py-2 border-b border-[#2c2447]/60">
                    <span className="text-[#9a92b8]">Wallet Liability</span>
                    <strong className="tabular-nums">{formatINR(metrics.totalUserBalances)}</strong>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[#2c2447]/60">
                    <span className="text-[#9a92b8]">Total Ads Watched</span>
                    <strong className="tabular-nums">{metrics.totalAdsWatched}</strong>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[#2c2447]/60">
                    <span className="text-[#9a92b8]">UPI / Bank / PayPal</span>
                    <strong className="tabular-nums">
                      {metrics.upiCount} / {metrics.bankCount} / {metrics.paypalCount}
                    </strong>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#9a92b8]">5% Fees Collected</span>
                    <strong className="tabular-nums text-[#10b981]">
                      {formatINR(metrics.totalFeesCollected)}
                    </strong>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. USERS & BLOCKING */}
          {section === 'users' && (
            <section aria-label="Manage Users">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h1 className="text-[21px] font-semibold text-white">Manage Users</h1>
                <label className="relative w-full sm:w-[260px]">
                  <Search className="w-3.5 h-3.5 text-[#9a92b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search email, name or UID..."
                    className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md pl-8 pr-3 py-2 text-xs text-white outline-none"
                  />
                </label>
              </div>

              {editingUser && (
                <form
                  onSubmit={handleSaveUserBalance}
                  className="bg-[#1b1530] border border-[#7c3aed] rounded-[10px] p-4 mb-4 flex flex-wrap items-end gap-3"
                >
                  <div className="flex-1 min-w-[200px]">
                    <label
                      htmlFor="edit-user-bal"
                      className="block text-xs text-[#9a92b8] mb-1.5"
                    >
                      New Balance in Coins for <strong className="text-white">{editingUser.displayName}</strong>
                    </label>
                    <input
                      id="edit-user-bal"
                      type="number"
                      min="0"
                      value={balanceDraft}
                      onChange={(e) => setBalanceDraft(e.target.value)}
                      className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2 text-sm text-white outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="px-4 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    Save Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}

              <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 overflow-x-auto">
                <table className="w-full border-collapse min-w-[640px] text-left">
                  <thead>
                    <tr className="border-b border-[#2c2447] text-xs text-[#9a92b8]">
                      <th className="py-3 px-3 font-medium">Email/UID</th>
                      <th className="py-3 px-3 font-medium">Name</th>
                      <th className="py-3 px-3 font-medium">Balance</th>
                      <th className="py-3 px-3 font-medium">Status</th>
                      <th className="py-3 px-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-[13px] divide-y divide-[#2c2447]/50">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[#6b6388]">
                          No users found.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const blocked = u.accountStatus === 'BLOCKED';
                        const coins = Math.round(
                          u.balance * (admin.appConfig.coinsPerInr || 100)
                        );
                        return (
                          <tr key={u.uid}>
                            <td className="py-3.5 px-3">
                              <div className="text-white">{u.email || '—'}</div>
                              <div className="text-[11px] text-[#6b6388] mt-0.5">{u.uid}</div>
                            </td>
                            <td className="py-3.5 px-3 font-medium text-white">{u.displayName}</td>
                            <td className="py-3.5 px-3 tabular-nums">
                              <div className="font-semibold text-[#f5b921]">
                                {coins.toLocaleString()} Coins
                              </div>
                              <div className="text-[11px] text-[#9a92b8]">
                                {formatINR(u.balance)}
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase text-white ${
                                  blocked ? 'bg-[#ef4444]' : 'bg-[#06b6a4]'
                                }`}
                              >
                                {blocked ? 'BLOCKED' : 'ACTIVE'}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingUser(u);
                                    setBalanceDraft(String(coins));
                                  }}
                                  className="px-3 py-1.5 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Edit Bal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleBlock(u)}
                                  className={`px-3 py-1.5 rounded-[5px] text-white text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                    blocked
                                      ? 'bg-[#10b981] hover:bg-[#059669]'
                                      : 'bg-[#ef4444] hover:bg-[#dc2626]'
                                  }`}
                                >
                                  {blocked ? 'Unblock' : 'Block'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 3. WITHDRAWALS */}
          {section === 'withdrawals' && (
            <section aria-label="Withdrawal Requests">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h1 className="text-[21px] font-semibold text-white">Withdrawal Requests</h1>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredWithdrawals.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-[#1b1530] border border-[#2c2447] hover:border-[#7c3aed] text-xs font-semibold text-[#d1cbe6] cursor-pointer disabled:opacity-45"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-3 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'pending_approval', label: 'Pending' },
                      { key: 'approved', label: 'Approved' },
                      { key: 'paid', label: 'Paid' },
                      { key: 'rejected', label: 'Rejected' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        statusFilter === tab.key
                          ? 'bg-[#7c3aed] text-white'
                          : 'text-[#9a92b8] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search user, UPI, or UTR..."
                  aria-label="Search withdrawals"
                  className="w-full sm:w-[240px] bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-4 overflow-x-auto">
                  {admin.loadingData ? (
                    <p className="py-10 text-center text-sm text-[#9a92b8]">Loading requests...</p>
                  ) : filteredWithdrawals.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#6b6388]">
                      No withdrawal requests yet.
                    </p>
                  ) : (
                    <table className="w-full border-collapse min-w-[620px] text-left">
                      <thead>
                        <tr className="border-b border-[#2c2447] text-xs text-[#9a92b8]">
                          <th className="py-3 px-3 font-medium">User / ID</th>
                          <th className="py-3 px-3 font-medium">Method</th>
                          <th className="py-3 px-3 font-medium">Details</th>
                          <th className="py-3 px-3 font-medium">Coins</th>
                          <th className="py-3 px-3 font-medium">Net ₹</th>
                          <th className="py-3 px-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="text-[13px] divide-y divide-[#2c2447]/50">
                        {filteredWithdrawals.map((w) => {
                          const selected = selectedWithdrawal?.id === w.id;
                          return (
                            <tr
                              key={w.id}
                              onClick={() => handleSelectRow(w)}
                              className={`cursor-pointer transition ${
                                selected ? 'bg-[#7c3aed]/20' : 'hover:bg-white/5'
                              }`}
                            >
                              <td className="py-3 px-3">
                                <div className="font-medium text-white">{w.userName}</div>
                                <div className="text-[11px] text-[#6b6388]">{w.id}</div>
                              </td>
                              <td className="py-3 px-3 uppercase text-xs font-semibold text-[#d1cbe6]">
                                {w.method}
                              </td>
                              <td className="py-3 px-3 max-w-[160px] truncate text-[#9a92b8]">
                                {w.destination}
                              </td>
                              <td className="py-3 px-3 tabular-nums text-[#f5b921]">
                                {formatCoins(w.grossAmount)}
                              </td>
                              <td className="py-3 px-3 tabular-nums font-semibold text-white">
                                ₹{w.netPayable}
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase text-white ${STATUS_BADGE[w.status].cls}`}
                                >
                                  {STATUS_BADGE[w.status].label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Inspector Panel */}
                <div className="xl:col-span-4 bg-[#1b1530] border border-[#2c2447] rounded-[10px] p-5">
                  {!selectedWithdrawal ? (
                    <p className="py-8 text-center text-xs text-[#6b6388]">
                      Select a withdrawal request to verify &amp; process.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#2c2447]">
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#9a92b8]">{selectedWithdrawal.id}</div>
                          <h2 className="text-base font-bold text-white truncate">
                            {selectedWithdrawal.userName}
                          </h2>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase text-white shrink-0 ${STATUS_BADGE[selectedWithdrawal.status].cls}`}
                        >
                          {STATUS_BADGE[selectedWithdrawal.status].label}
                        </span>
                      </div>

                      <div className="bg-[#141024] border border-[#2c2447] rounded-md p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#9a92b8]">
                            {selectedWithdrawal.method.toUpperCase()} Destination
                          </div>
                          <div className="text-xs font-semibold text-white break-all mt-0.5">
                            {selectedWithdrawal.destination}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(selectedWithdrawal.id, selectedWithdrawal.destination)
                          }
                          className="px-2.5 py-1.5 rounded bg-[#2c2447] hover:bg-[#7c3aed] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedKey === selectedWithdrawal.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="bg-[#141024] border border-[#2c2447] rounded-md p-2.5">
                          <div className="text-[#9a92b8]">Gross</div>
                          <div className="font-bold tabular-nums mt-0.5">
                            {formatINR(selectedWithdrawal.grossAmount)}
                          </div>
                        </div>
                        <div className="bg-[#141024] border border-[#2c2447] rounded-md p-2.5">
                          <div className="text-[#9a92b8]">5% Fee</div>
                          <div className="font-bold tabular-nums text-[#f59e0b] mt-0.5">
                            -{formatINR(selectedWithdrawal.feeAmount)}
                          </div>
                        </div>
                        <div className="bg-[#7c3aed]/20 border border-[#7c3aed]/60 rounded-md p-2.5">
                          <div className="text-[#d1cbe6]">Send Net</div>
                          <div className="font-bold tabular-nums text-[#f5b921] mt-0.5">
                            {formatINR(selectedWithdrawal.netPayable)}
                          </div>
                        </div>
                      </div>

                      {selectedWithdrawal.status === 'pending_approval' ||
                      selectedWithdrawal.status === 'approved' ? (
                        <form
                          onSubmit={(e) => void handleVerifyPaid(e, selectedWithdrawal)}
                          className="space-y-3"
                        >
                          <div>
                            <label
                              htmlFor="admin-utr-input"
                              className="block text-xs text-[#9a92b8] mb-1"
                            >
                              Transaction ID / UTR Number
                            </label>
                            <input
                              id="admin-utr-input"
                              type="text"
                              maxLength={MAX_UTR_LENGTH}
                              value={utrInput}
                              onChange={(e) => setUtrInput(e.target.value)}
                              placeholder="e.g. UPI42891044312"
                              className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2 text-xs text-white outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="admin-note-input"
                              className="block text-xs text-[#9a92b8] mb-1"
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
                              className="w-full bg-[#141024] border border-[#2c2447] focus:border-[#7c3aed] rounded-md px-3 py-2 text-xs text-white outline-none"
                            />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedWithdrawal.status === 'pending_approval' && (
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => void handleApprove(selectedWithdrawal)}
                                className="px-3 py-2 rounded-[5px] bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              type="submit"
                              disabled={actionBusy}
                              className="px-3 py-2 rounded-[5px] bg-[#10b981] hover:bg-[#059669] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Verify &amp; Mark Paid
                            </button>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => void handleReject(selectedWithdrawal)}
                              className="px-3 py-2 rounded-[5px] bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Reject &amp; Refund
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="bg-[#141024] border border-[#2c2447] rounded-md p-3 text-xs space-y-1.5">
                          {selectedWithdrawal.utrNumber && (
                            <div className="flex justify-between">
                              <span className="text-[#9a92b8]">UTR</span>
                              <span className="font-bold text-[#10b981]">
                                {selectedWithdrawal.utrNumber}
                              </span>
                            </div>
                          )}
                          {selectedWithdrawal.adminNote && (
                            <div className="flex justify-between gap-3">
                              <span className="text-[#9a92b8]">Note</span>
                              <span className="text-white text-right">
                                {selectedWithdrawal.adminNote}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 4. APP CONFIG */}
          {section === 'config' && (
            <AdminConfigSection
              config={admin.appConfig}
              onSave={admin.saveAppConfig}
              onToast={showToast}
            />
          )}

          {/* 5. BANNERS */}
          {section === 'banners' && (
            <AdminBannersSection
              banners={admin.banners}
              onAdd={admin.addBanner}
              onDelete={admin.deleteBanner}
              onToast={showToast}
            />
          )}

          {/* 6. CUSTOM OFFERS */}
          {section === 'offers' && (
            <AdminOffersSection
              offers={admin.offers}
              onAdd={admin.addCustomOffer}
              onDelete={admin.deleteCustomOffer}
              onToast={showToast}
            />
          )}

          {/* 7. PAYMENT METHODS */}
          {section === 'payments' && (
            <AdminPaymentsSection
              methods={admin.paymentMethods}
              onAdd={admin.addPaymentMethod}
              onDelete={admin.deletePaymentMethod}
              onToast={showToast}
            />
          )}

          {/* 8. PUSH NOTIFICATIONS */}
          {section === 'notifications' && (
            <AdminNotificationsSection
              notifications={admin.notifications}
              onSend={admin.sendBroadcastNotification}
              onDelete={admin.deleteBroadcastNotification}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[1000] px-5 py-3 rounded-lg text-[13px] font-medium text-white shadow-[0_10px_25px_rgba(0,0,0,0.45)] ${
            toast.type === 'err' ? 'bg-[#ef4444]' : 'bg-[#7c3aed]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
