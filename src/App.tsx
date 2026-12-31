import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Home as HomeIcon,
  Play,
  Trophy,
  User as UserIcon,
  Wallet as WalletIcon,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { CoinIcon } from './components/CoinIcon';
import { CountrySelectionScreen } from './components/CountrySelectionScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeaderboardView } from './components/LeaderboardView';
import { LoginPage } from './components/LoginPage';
import { MasterCardGlass } from './components/MasterCardGlass';
import { MobileAppShell } from './components/MobileAppShell';
import {
  buildNotifications,
  NotificationsSheet,
} from './components/NotificationsSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SupportSheet } from './components/SupportSheet';
import { WalletView } from './components/WalletView';
import { WatchAdButton } from './components/WatchAdButton';
import { useBlueVault } from './hooks/useBlueVault';
import { useExchangeRates } from './hooks/useExchangeRates';
import { usePublicAppData } from './hooks/usePublicAppConfig';
import { isAdminRoute } from './lib/adminStats';
import { DEFAULT_AVATAR_URL, SPONSORED_ADS } from './lib/constants';
import {
  formatLocalCurrency,
  getCountryByCode,
  type CountryRegion,
} from './lib/regions';
import { registerGlobalRewardCallback, UNITY_ADS_CONFIG } from './lib/unityAds';
import { formatCoins } from './lib/validation';

type TabKey = 'home' | 'wallet' | 'leaderboard' | 'profile';

const NAV_TABS: { key: TabKey; label: string; icon: typeof HomeIcon }[] = [
  { key: 'home', label: 'Home', icon: HomeIcon },
  { key: 'wallet', label: 'Wallet', icon: WalletIcon },
  { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { key: 'profile', label: 'Profile', icon: UserIcon },
];

const NOTIF_READ_KEY = 'bluevault_notif_last_read_v1';
const LOCAL_LOGIN_KEY = 'bluevault_logged_in_v1';

function hasQueryFlag(key: string): boolean {
  try {
    return new URLSearchParams(window.location.search).get(key) === '1';
  } catch {
    return false;
  }
}

function BlueVaultApp() {
  const autostart = hasQueryFlag('autostart');
  const forceCountryStep = hasQueryFlag('country_step');
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [editingCountry, setEditingCountry] = useState(false);
  const [savingCountry, setSavingCountry] = useState(false);
  const [backendFormattedBalance, setBackendFormattedBalance] = useState<string | null>(
    null
  );
  const [localLoggedIn, setLocalLoggedIn] = useState<boolean>(() => {
    if (autostart) return true;
    try {
      return localStorage.getItem(LOCAL_LOGIN_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [lastReadMs, setLastReadMs] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(NOTIF_READ_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const {
    accountLoaded,
    isSignedIn,
    googlePhotoUrl,
    authBusy,
    authError,
    account,
    transactions,
    tickets,
    withdrawals,
    leaderboardLoading,
    signInWithGoogle,
    logout,
    resetGuestSession,
    saveCountryAndCurrency,
    creditAdReward,
    saveUpiId,
    savePayPalEmail,
    saveBankAccount,
    withdrawFunds,
    updateDisplayName,
    updateProfilePhoto,
    submitSupportTicket,
    refreshLeaderboard,
  } = useBlueVault();

  const { rates, source: rateSource } = useExchangeRates();
  const publicAppData = usePublicAppData(isSignedIn);

  const activeRegion = useMemo(
    () => getCountryByCode(account.countryCode || 'IN'),
    [account.countryCode]
  );
  const activeCountryCode = account.countryCode || activeRegion.code;
  const activeCurrencyCode = account.currencyCode || activeRegion.currencyCode;

  const formatAmount = useCallback(
    (amountInr: number) =>
      formatLocalCurrency(amountInr, activeCurrencyCode, rates, activeCountryCode),
    [activeCurrencyCode, rates, activeCountryCode]
  );

  // Real-time backend conversion for primary wallet card balance
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      amountInr: String(account.balance),
      currency: activeCurrencyCode,
      country: activeCountryCode,
    });
    fetch(`/api/wallet/convert?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { formatted?: string } | null) => {
        if (!cancelled && data && typeof data.formatted === 'string') {
          setBackendFormattedBalance(data.formatted);
        }
      })
      .catch(() => {
        if (!cancelled) setBackendFormattedBalance(null);
      });
    return () => {
      cancelled = true;
    };
  }, [account.balance, activeCurrencyCode, activeCountryCode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setRewardToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setRewardToast(null), 3200);
  }, []);

  const creditAdRewardRef = useRef(creditAdReward);
  creditAdRewardRef.current = creditAdReward;
  const adCycleIndexRef = useRef(0);

  // Global AppCreator24 / Android Unity Ads completion listener (+10 Coins per completed ad)
  useEffect(() => {
    const cleanup = registerGlobalRewardCallback(() => {
      const ad = SPONSORED_ADS[adCycleIndexRef.current % SPONSORED_ADS.length];
      adCycleIndexRef.current += 1;
      void creditAdRewardRef.current(ad).then(() => {
        showToast('+10 Coins added to your balance');
      });
    });
    return cleanup;
  }, [showToast]);

  const notifications = useMemo(
    () =>
      buildNotifications(
        transactions,
        withdrawals,
        formatCoins,
        publicAppData.notifications
      ),
    [transactions, withdrawals, publicAppData.notifications]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.createdAtMs > lastReadMs).length,
    [notifications, lastReadMs]
  );

  const handleMarkAllRead = () => {
    const now = Date.now();
    setLastReadMs(now);
    try {
      localStorage.setItem(NOTIF_READ_KEY, String(now));
    } catch {
      // ignore storage errors
    }
  };

  const handleFullLogout = async () => {
    setLocalLoggedIn(false);
    setEditingCountry(false);
    try {
      localStorage.removeItem(LOCAL_LOGIN_KEY);
    } catch {
      // ignore storage errors
    }
    if (isSignedIn) {
      await logout();
    } else {
      resetGuestSession();
    }
    setActiveTab('home');
  };

  const handleLocalLogin = (identifier: string, rememberMe: boolean) => {
    const cleaned = identifier.trim();
    if (cleaned) {
      const derivedName = cleaned.includes('@')
        ? cleaned.split('@')[0].replace(/[._-]+/g, ' ').trim()
        : cleaned;
      if (derivedName) {
        const formatted = derivedName
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        void updateDisplayName(formatted);
      }
    }
    setLocalLoggedIn(true);
    try {
      if (rememberMe) {
        localStorage.setItem(LOCAL_LOGIN_KEY, 'true');
      } else {
        localStorage.removeItem(LOCAL_LOGIN_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleConfirmCountry = async (country: CountryRegion) => {
    setSavingCountry(true);
    try {
      const res = await saveCountryAndCurrency(country.code, country.currencyCode);
      if (!res.ok) {
        throw new Error(res.error || 'Could not save country selection.');
      }
      setEditingCountry(false);
    } finally {
      setSavingCountry(false);
    }
  };

  const isAuthenticated = isSignedIn || localLoggedIn;

  if (!isAuthenticated) {
    return (
      <MobileAppShell>
        <LoginPage
          authBusy={authBusy}
          authError={authError}
          onGoogleLogin={signInWithGoogle}
          onLocalLogin={handleLocalLogin}
        />
      </MobileAppShell>
    );
  }

  if (account.accountStatus === 'BLOCKED') {
    return (
      <MobileAppShell screenClassName="blue-glass-canvas text-slate-900">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-[340px] rounded-3xl bg-white/90 border border-rose-200 p-6 text-center shadow-xl">
            <h1 className="text-lg font-display font-bold text-slate-900">
              Account Suspended
            </h1>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Your BlueVault account has been temporarily blocked by an administrator.
              Please contact support if you believe this is a mistake.
            </p>
            <button
              type="button"
              onClick={() => void handleFullLogout()}
              className="mt-5 w-full h-11 rounded-2xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </MobileAppShell>
    );
  }

  const needsCountrySelection =
    accountLoaded &&
    (!account.countryCode || !account.currencyCode) &&
    (!autostart || forceCountryStep);

  if (needsCountrySelection || editingCountry) {
    return (
      <MobileAppShell>
        <CountrySelectionScreen
          initialCountryCode={account.countryCode || 'IN'}
          rates={rates}
          rateSource={rateSource}
          saving={savingCountry}
          allowCancel={editingCountry && Boolean(account.countryCode)}
          onCancel={() => setEditingCountry(false)}
          onConfirm={handleConfirmCountry}
        />
      </MobileAppShell>
    );
  }

  const cardFormattedBalance =
    backendFormattedBalance ?? formatAmount(account.balance);

  return (
    <MobileAppShell screenClassName="blue-glass-canvas text-slate-900">
      {/* Luminous Blur-Glass Blue-White Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-20 -left-16 w-68 h-68 rounded-full bg-[#3b82f6]/42 blur-[82px]" />
        <div className="absolute top-[14%] -right-20 w-76 h-76 rounded-full bg-[#38bdf8]/48 blur-[85px]" />
        <div className="absolute top-[46%] left-[12%] w-64 h-64 rounded-full bg-white/75 blur-[72px]" />
        <div className="absolute bottom-[14%] -left-16 w-76 h-76 rounded-full bg-[#60a5fa]/48 blur-[85px]" />
        <div className="absolute -bottom-16 right-0 w-68 h-68 rounded-full bg-[#3b82f6]/36 blur-[80px]" />
        <div className="absolute inset-0 blue-glass-grain" />
      </div>

      {/* Compact Mobile Top Bar: Only on Home Page (Left Profile Image — Right Notification Icon) */}
      {activeTab === 'home' && (
        <header className="relative z-30 h-14 shrink-0 pt-safe">
          <div className="h-full px-4 flex items-center justify-between gap-3">
            {/* Left Corner: Profile Image */}
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              aria-label="Open Profile"
              className="min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-full shrink-0"
            >
              <span className="w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-[0_6px_14px_rgba(59,130,246,0.22)] bg-sky-100 block">
                <img
                  src={account.photoURL || DEFAULT_AVATAR_URL}
                  alt={account.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </span>
            </button>

            {/* Right Corner: Install App & Notification Icon */}
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton variant="compact" />
              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                aria-label={
                  unreadCount > 0
                    ? `Notifications (${unreadCount} unread)`
                    : 'Notifications'
                }
                className="relative min-h-[44px] min-w-[44px] -mr-1 rounded-full glass-header-btn text-[#1b5cd6] hover:bg-white transition-colors inline-flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Bell className="w-[18px] h-[18px] text-[#1b5cd6]" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#388bf8] border border-white font-mono tabular-nums text-[10px] font-bold text-white flex items-center justify-center leading-none shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Scrollable Mobile Content Area */}
      <main
        className={`relative z-10 flex-1 overflow-y-auto overflow-x-hidden mobile-scroll px-4 pb-28 flex flex-col ${
          activeTab === 'home' ? 'pt-2' : 'pt-[max(1rem,env(safe-area-inset-top))]'
        }`}
      >
        {activeTab === 'home' && (
          <div className="flex-1 flex flex-col items-stretch gap-3 pb-6">
            {/* Two-Line Welcome Greeting Directly Above Card */}
            <div className="w-full shrink-0 px-1 text-left">
              <p className="text-[15px] font-semibold tracking-tight text-[#143266]/90 leading-snug">
                Welcome to BlueVault,
              </p>
              <h1 className="mt-0.5 text-[26px] font-display font-extrabold tracking-tight text-[#081c44] leading-tight flex items-center gap-2">
                <span className="truncate">{account.displayName}</span>
                <span aria-hidden="true" className="text-[24px] leading-none shrink-0">
                  👋
                </span>
              </h1>
            </div>

            <div className="w-full shrink-0">
              {/* Mastercard-style Blue Glass Card */}
              <MasterCardGlass
                balance={account.balance}
                balanceLabel="Available Coins"
                formattedBalance={formatCoins(account.balance)}
                secondaryText={`100 Coins = ₹1 · ≈ ${cardFormattedBalance}`}
                holderName={account.displayName}
                cardLast4={account.cardLast4}
              />
            </div>

            {/* Watch Ads Reward Section */}
            <section
              id="watchAdsSection"
              aria-label="Watch Ads"
              className="w-full shrink-0 rounded-[28px] bg-white/72 backdrop-blur-xl border border-white/85 shadow-[0_14px_34px_rgba(37,99,235,0.12)] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#0ea5e9] text-white flex items-center justify-center shadow-[0_8px_18px_rgba(37,99,235,0.28)] shrink-0">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[17px] font-display font-extrabold tracking-tight text-[#081c44] leading-snug">
                      Watch Ads
                    </h2>
                    <p className="text-xs text-[#425c84] leading-snug mt-0.5">
                      Watch a short rewarded ad to earn +10 Coins.
                    </p>
                  </div>
                </div>
                <div className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200/80 text-[11px] font-bold text-[#1b5cd6]">
                  <CoinIcon size={14} />
                  <span>+10</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#f0f6ff]/90 border border-sky-100 text-xs">
                <span className="font-medium text-[#425c84]">Total Ads Watched</span>
                <span className="font-mono font-bold tabular-nums text-[#081c44]">
                  {account.adsWatched}
                </span>
              </div>

              <WatchAdButton
                onRewardEarned={() => {
                  const ad =
                    SPONSORED_ADS[adCycleIndexRef.current % SPONSORED_ADS.length];
                  adCycleIndexRef.current += 1;
                  void creditAdRewardRef.current(ad).then(() => {
                    showToast('+10 Coins added to your balance');
                  });
                }}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-white text-sm font-bold shadow-[0_10px_22px_rgba(37,99,235,0.28)] hover:brightness-105 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer inline-flex items-center justify-center gap-2"
              />

              <p className="text-center text-[10px] font-mono text-[#5c7399]">
                Unity Ads ID: {UNITY_ADS_CONFIG.gameId} · 100 Coins = ₹1
              </p>
            </section>
          </div>
        )}

        {activeTab === 'wallet' && (
          <WalletView
            account={account}
            transactions={transactions}
            withdrawals={withdrawals}
            isSignedIn={isSignedIn}
            countryCode={activeCountryCode}
            currencyCode={activeCurrencyCode}
            rates={rates}
            rateSource={rateSource}
            onSignIn={signInWithGoogle}
            onSaveUpi={saveUpiId}
            onSavePayPal={savePayPalEmail}
            onSaveBank={saveBankAccount}
            onWithdraw={withdrawFunds}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            currentUser={{
              uid: account.uid,
              displayName: account.displayName,
              photoURL: account.photoURL,
              totalEarned: account.totalEarned,
              adsWatched: account.adsWatched,
            }}
            loading={leaderboardLoading}
            onRefresh={refreshLeaderboard}
            formatAmount={formatCoins}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            account={account}
            isSignedIn={isSignedIn}
            googlePhotoUrl={googlePhotoUrl}
            authBusy={authBusy}
            authError={authError}
            onSignIn={signInWithGoogle}
            onLogout={handleFullLogout}
            onResetGuest={handleFullLogout}
            onUpdateName={updateDisplayName}
            onUpdatePhoto={updateProfilePhoto}
            onOpenWallet={() => setActiveTab('wallet')}
            onOpenSupport={() => setSupportOpen(true)}
            onChangeCountry={() => setEditingCountry(true)}
            formatAmount={formatCoins}
          />
        )}
      </main>

      {/* Floating Frosted Liquid-Glass Pill Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="absolute bottom-3 left-3 right-3 z-40 pb-safe pointer-events-none"
      >
        <div className="liquid-glass-dock pointer-events-auto w-full rounded-full px-2.5 py-1.5 grid grid-cols-4 items-center">
          {NAV_TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'text-[#1b64e8]'
                    : 'text-[#547199] hover:text-[#1b64e8]'
                }`}
              >
                <Icon
                  className={`w-[20px] h-[20px] transition-transform ${
                    active
                      ? 'fill-[#1b64e8]/18 stroke-[#1b64e8] stroke-[2.1]'
                      : 'stroke-[1.9]'
                  }`}
                />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap leading-none">
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-1 h-1 rounded-full mt-0.5 transition-opacity ${
                    active ? 'bg-[#1b64e8] opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Transient Confirmation Banner */}
      {rewardToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[max(1rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-full bg-[#081c44]/92 backdrop-blur-md border border-white/25 text-white text-xs font-bold shadow-xl flex items-center gap-2 whitespace-nowrap pointer-events-none"
        >
          <CoinIcon size={16} />
          <span>{rewardToast}</span>
        </div>
      )}

      {/* Interactive Mobile Bottom Sheets */}

      <NotificationsSheet
        open={notificationsOpen}
        items={notifications}
        lastReadMs={lastReadMs}
        onMarkAllRead={handleMarkAllRead}
        onOpenWallet={() => setActiveTab('wallet')}
        onClose={() => setNotificationsOpen(false)}
      />

      <SupportSheet
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        tickets={tickets}
        onSubmitTicket={submitSupportTicket}
      />
    </MobileAppShell>
  );
}

export default function App() {
  const showStandaloneAdmin = isAdminRoute(
    window.location.pathname,
    window.location.search,
    window.location.hash
  );

  return (
    <ErrorBoundary>
      {showStandaloneAdmin ? <AdminPanel /> : <BlueVaultApp />}
    </ErrorBoundary>
  );
}
