import { useMemo, useState } from 'react';
import {
  Bell,
  Home as HomeIcon,
  Play,
  Trophy,
  User as UserIcon,
  Wallet as WalletIcon,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeaderboardView } from './components/LeaderboardView';
import { LoginPage } from './components/LoginPage';
import { MasterCardGlass } from './components/MasterCardGlass';
import { MobileAppShell } from './components/MobileAppShell';
import {
  buildNotifications,
  NotificationsSheet,
} from './components/NotificationsSheet';
import { ProfileView } from './components/ProfileView';
import { SplashScreen } from './components/SplashScreen';
import { SupportSheet } from './components/SupportSheet';
import { WalletView } from './components/WalletView';
import { WatchAdsModal } from './components/WatchAdsModal';
import { useBlueVault } from './hooks/useBlueVault';
import { DEFAULT_AVATAR_URL } from './lib/constants';

type TabKey = 'home' | 'wallet' | 'leaderboard' | 'profile';

const NAV_TABS: { key: TabKey; label: string; icon: typeof HomeIcon }[] = [
  { key: 'home', label: 'Home', icon: HomeIcon },
  { key: 'wallet', label: 'Wallet', icon: WalletIcon },
  { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { key: 'profile', label: 'Profile', icon: UserIcon },
];

const NOTIF_READ_KEY = 'bluevault_notif_last_read_v1';
const LOCAL_LOGIN_KEY = 'bluevault_logged_in_v1';

function hasAutostartParam(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

function BlueVaultApp() {
  const autostart = hasAutostartParam();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [watchAdsOpen, setWatchAdsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(!autostart);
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
    authReady,
    isSignedIn,
    canUseAdminPanel,
    googlePhotoUrl,
    authBusy,
    authError,
    account,
    transactions,
    tickets,
    withdrawals,
    adminWithdrawals,
    leaderboard,
    leaderboardLoading,
    signInWithGoogle,
    logout,
    resetGuestSession,
    creditAdReward,
    saveUpiId,
    saveBankAccount,
    withdrawFunds,
    approveWithdrawal,
    verifyWithdrawalPayment,
    rejectWithdrawal,
    updateDisplayName,
    updateProfilePhoto,
    submitSupportTicket,
    refreshLeaderboard,
  } = useBlueVault();

  const notifications = useMemo(
    () => buildNotifications(transactions, withdrawals),
    [transactions, withdrawals]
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

  const handleCredentialsLogin = (
    usernameOrEmail: string,
    rememberMe: boolean
  ) => {
    const friendlyName = usernameOrEmail.includes('@')
      ? usernameOrEmail.split('@')[0]
      : usernameOrEmail;
    if (friendlyName.trim()) {
      void updateDisplayName(friendlyName.trim());
    }
    setLocalLoggedIn(true);
    setActiveTab('home');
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

  const handleFullLogout = async () => {
    setLocalLoggedIn(false);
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

  const isAuthenticated = isSignedIn || localLoggedIn;

  if (!isAuthenticated) {
    return (
      <MobileAppShell>
        {showSplash && (
          <SplashScreen
            ready={authReady}
            onComplete={() => setShowSplash(false)}
          />
        )}
        <LoginPage
          authBusy={authBusy}
          authError={authError}
          onGoogleLogin={signInWithGoogle}
          onCredentialsLogin={handleCredentialsLogin}
        />
      </MobileAppShell>
    );
  }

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

      {showSplash && (
        <SplashScreen
          ready={authReady}
          onComplete={() => setShowSplash(false)}
        />
      )}

      {/* Compact Mobile Top Bar: Left Profile Image — Right Notification Icon */}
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

          {/* Right Corner: Notification Icon */}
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
      </header>

      {/* Scrollable Mobile Content Area */}
      <main className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden mobile-scroll px-4 pt-2 pb-24 flex flex-col">
        {activeTab === 'home' && (
          <div className="flex-1 flex flex-col items-center pb-3">
            {/* Upper Breathing Space so Greeting & Card Sit Comfortably Lower */}
            <div className="flex-[0.6] min-h-2 w-full" aria-hidden="true" />

            {/* Two-Line Welcome Greeting Directly Above Card */}
            <div className="w-full shrink-0 px-1 mb-3.5 text-left">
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
                holderName={account.displayName}
                cardLast4={account.cardLast4}
              />
            </div>

            {/* Balanced Gap Between Card and Lower Watch Ads Orb */}
            <div className="flex-1 min-h-4 w-full" aria-hidden="true" />

            {/* Big Lower Circular Watch Ads Orb Button */}
            <div className="w-full shrink-0 flex items-center justify-center pb-2">
              <button
                type="button"
                onClick={() => setWatchAdsOpen(true)}
                className="watch-ads-orb-halo group relative p-4 [@media(max-height:720px)]:p-3 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/85"
              >
                <span className="watch-ads-orb relative w-[208px] h-[208px] [@media(max-height:720px)]:w-[162px] [@media(max-height:720px)]:h-[162px] rounded-full flex flex-col items-center justify-center gap-3 [@media(max-height:720px)]:gap-2 overflow-hidden text-white">
                  <span className="relative z-10 w-[72px] h-[72px] [@media(max-height:720px)]:w-14 [@media(max-height:720px)]:h-14 rounded-full bg-white/22 backdrop-blur-md border border-white/60 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.75),0_10px_22px_rgba(14,70,185,0.3)] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <Play className="w-8 h-8 [@media(max-height:720px)]:w-6 [@media(max-height:720px)]:h-6 fill-white text-white ml-1" />
                  </span>

                  <span className="relative z-10 text-[20px] [@media(max-height:720px)]:text-[17px] font-display font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(15,60,160,0.32)] whitespace-nowrap">
                    Watch Ads
                  </span>
                </span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'wallet' && (
          <WalletView
            account={account}
            transactions={transactions}
            withdrawals={withdrawals}
            adminWithdrawals={adminWithdrawals}
            isSignedIn={isSignedIn}
            canUseAdminPanel={canUseAdminPanel}
            onSignIn={signInWithGoogle}
            onSaveUpi={saveUpiId}
            onSaveBank={saveBankAccount}
            onWithdraw={withdrawFunds}
            onApproveWithdrawal={approveWithdrawal}
            onVerifyWithdrawalPayment={verifyWithdrawalPayment}
            onRejectWithdrawal={rejectWithdrawal}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            items={leaderboard}
            currentUserId={account.uid}
            loading={leaderboardLoading}
            onRefresh={refreshLeaderboard}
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

      {/* Interactive Mobile Bottom Sheets */}
      <WatchAdsModal
        open={watchAdsOpen}
        onClose={() => setWatchAdsOpen(false)}
        onClaimReward={creditAdReward}
      />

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
  return (
    <ErrorBoundary>
      <BlueVaultApp />
    </ErrorBoundary>
  );
}
