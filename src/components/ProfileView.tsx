import { useEffect, useState, type FormEvent } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  Copy,
  FileText,
  Globe,
  Headphones,
  Info,
  KeyRound,
  LogIn,
  LogOut,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import type { WalletAccount } from '../hooks/useBlueVault';
import { DEFAULT_AVATAR_URL } from '../lib/constants';
import { getCountryByCode } from '../lib/regions';
import { formatINR, MAX_DISPLAY_NAME } from '../lib/validation';
import {
  AccountInfoModal,
  LegalDocumentModal,
  PhotoPickerModal,
} from './ProfileModals';

interface ProfileViewProps {
  account: WalletAccount;
  isSignedIn: boolean;
  googlePhotoUrl: string | null;
  authBusy: boolean;
  authError: string | null;
  onSignIn: () => void;
  onLogout: () => Promise<void>;
  onResetGuest: () => void;
  onUpdateName: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePhoto: (
    url: string,
    isLocalDataUrl?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  onOpenWallet: () => void;
  onOpenSupport: () => void;
  onChangeCountry?: () => void;
  formatAmount?: (amountInr: number) => string;
}

export function ProfileView({
  account,
  isSignedIn,
  googlePhotoUrl,
  authBusy,
  authError,
  onSignIn,
  onLogout,
  onResetGuest,
  onUpdateName,
  onUpdatePhoto,
  onOpenWallet,
  onOpenSupport,
  onChangeCountry,
  formatAmount = formatINR,
}: ProfileViewProps) {
  const region = getCountryByCode(account.countryCode);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(account.displayName);
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [copiedUid, setCopiedUid] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [accountInfoOpen, setAccountInfoOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [logoutMessage, setLogoutMessage] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(account.displayName);
  }, [account.displayName]);

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    setNameFeedback(null);
    setSavingName(true);
    try {
      const res = await onUpdateName(nameInput);
      if (res.ok) {
        setEditingName(false);
        setNameFeedback({ type: 'ok', text: 'Profile name updated.' });
      } else {
        setNameFeedback({
          type: 'err',
          text: res.error || 'Unable to update name.',
        });
      }
    } finally {
      setSavingName(false);
    }
  };

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(account.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleLogoutClick = async () => {
    setLogoutMessage(null);
    if (isSignedIn) {
      await onLogout();
      setLogoutMessage('You have been logged out of your Google account.');
    } else {
      onResetGuest();
      setLogoutMessage('Guest session cleared and reset.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Profile Identity Header */}
      <section className="glass-panel rounded-[24px] p-4 space-y-4">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Avatar + Change Photo Trigger */}
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              aria-label="Change profile photo"
              className="relative group shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 rounded-full"
            >
              <span className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/60 bg-sky-600 block shadow-lg">
                <img
                  src={account.photoURL || DEFAULT_AVATAR_URL}
                  alt={account.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </span>
              <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-sky-500 border-2 border-[#081739] flex items-center justify-center text-white shadow-md group-hover:bg-sky-400 transition-colors">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </button>

            <div className="min-w-0 space-y-0.5">
              <h2 className="font-display text-lg font-bold text-white truncate">
                {account.displayName}
              </h2>
              <p className="text-[11.5px] text-sky-200/75 truncate">
                {isSignedIn
                  ? `${account.email} · Google Connected`
                  : 'Guest Preview · Sign in with Google'}
              </p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-sky-200/65 shrink-0">ID:</span>
                <span className="font-mono text-[11px] text-sky-100 truncate max-w-[145px]">
                  {account.uid}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  aria-label="Copy User ID"
                  className="p-1 rounded-md text-sky-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  {copiedUid ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Google Account Login CTA */}
          {!isSignedIn && (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="watch-ads-cta w-full h-11 px-4 rounded-2xl text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              {authBusy ? 'Signing in...' : 'Google Account Login'}
            </button>
          )}
        </div>

        {/* Inline Edit Profile Name Panel */}
        {editingName && (
          <form
            onSubmit={handleSaveName}
            className="pt-3.5 border-t border-sky-200/12 space-y-2.5"
          >
            <label
              htmlFor="profile-edit-name"
              className="block text-xs font-medium text-sky-100/85"
            >
              Edit Profile Name
            </label>
            <div className="flex flex-col gap-2">
              <input
                id="profile-edit-name"
                type="text"
                autoFocus
                maxLength={MAX_DISPLAY_NAME}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Enter your name"
                className="w-full h-11 px-3.5 rounded-xl bg-white/80 backdrop-blur-md border border-sky-200/90 text-sm text-slate-900 focus:outline-none focus:border-sky-500"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingName}
                  className="watch-ads-cta flex-1 h-11 px-4 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {savingName ? 'Saving...' : 'Save Name'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(account.displayName);
                    setEditingName(false);
                    setNameFeedback(null);
                  }}
                  className="h-11 px-4 rounded-xl glass-surface text-xs font-medium text-sky-200 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {nameFeedback && (
          <p
            className={`text-xs ${
              nameFeedback.type === 'ok' ? 'text-sky-300' : 'text-rose-300'
            }`}
          >
            {nameFeedback.text}
          </p>
        )}
        {authError && <p className="text-xs text-rose-300">{authError}</p>}
        {logoutMessage && <p className="text-xs text-sky-300">{logoutMessage}</p>}
      </section>

      {/* Compact Stats Strip */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="glass-panel rounded-2xl p-3">
          <p className="text-[11px] text-sky-200/70">Balance</p>
          <p className="font-mono tabular-nums text-[13.5px] font-bold text-white mt-0.5 truncate">
            {formatAmount(account.balance)}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-3">
          <p className="text-[11px] text-sky-200/70">Earned</p>
          <p className="font-mono tabular-nums text-[13.5px] font-bold text-sky-300 mt-0.5 truncate">
            {formatAmount(account.totalEarned)}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-3">
          <p className="text-[11px] text-sky-200/70">Ads</p>
          <p className="font-mono tabular-nums text-[13.5px] font-bold text-white mt-0.5">
            {account.adsWatched}
          </p>
        </div>
      </section>

      {/* Main Profile Settings & Legal Lists (Single-Column Mobile) */}
      <div className="space-y-4">
        {/* Account Settings Group */}
        <section className="glass-panel rounded-[24px] px-4 py-1.5">
          <p className="font-display text-xs font-semibold text-sky-200/70 pt-2.5 pb-1">
            Profile & Account
          </p>
          <div className="divide-y divide-sky-200/10">
            {/* 1. Edit Profile Name */}
            <button
              type="button"
              onClick={() => {
                setEditingName((prev) => !prev);
                setNameFeedback(null);
              }}
              className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                  <Pencil className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                    Edit Profile Name
                  </p>
                  <p className="text-xs text-sky-200/65 truncate">
                    {account.displayName}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
            </button>

            {/* 2. Change Profile Photo */}
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                    Change Profile Photo
                  </p>
                  <p className="text-xs text-sky-200/65 truncate">
                    Upload photo or pick a studio avatar
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
            </button>

            {/* 3. Google Account Login */}
            <button
              type="button"
              disabled={authBusy}
              onClick={isSignedIn ? () => setAccountInfoOpen(true) : onSignIn}
              className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer disabled:opacity-60"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                  <LogIn className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                    Google Account Login
                  </p>
                  <p className="text-xs text-sky-200/65 truncate">
                    {isSignedIn
                      ? `Signed in as ${account.email}`
                      : 'Sign in to sync balance & payouts'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0">
                {isSignedIn ? 'Connected' : authBusy ? 'Loading...' : 'Sign In'}
              </span>
            </button>

            {/* 4. User ID */}
            <button
              type="button"
              onClick={handleCopyUid}
              className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                    User ID
                  </p>
                  <p className="font-mono text-xs text-sky-200/65 truncate">
                    {account.uid}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                {copiedUid ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </span>
            </button>

            {/* 5. Country & Currency */}
            {onChangeCountry && (
              <button
                type="button"
                onClick={onChangeCountry}
                className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                      Country &amp; Currency
                    </p>
                    <p className="text-xs text-sky-200/65 truncate">
                      {region.flag} {region.name} · {account.currencyCode || region.currencyCode} ·{' '}
                      {region.adRateMultiplier}x ad rate
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
              </button>
            )}

            {/* 6. Account Information */}
            <button
              type="button"
              onClick={() => setAccountInfoOpen(true)}
              className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                    Account Information
                  </p>
                  <p className="text-xs text-sky-200/65 truncate">
                    Card ·••• {account.cardLast4} · UPI, Bank & referral code
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
            </button>
          </div>
        </section>

        {/* Legal, Support & Logout Group */}
        <div className="space-y-4">
          <section className="glass-panel rounded-[24px] px-4 py-1.5">
            <p className="font-display text-xs font-semibold text-sky-200/70 pt-2.5 pb-1">
              Legal & Support
            </p>
            <div className="divide-y divide-sky-200/10">
              {/* 6. Privacy Policy */}
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                      Privacy Policy
                    </p>
                    <p className="text-xs text-sky-200/65 truncate">
                      How your account and payout data is protected
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
              </button>

              {/* 7. Terms and Conditions */}
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                      Terms and Conditions
                    </p>
                    <p className="text-xs text-sky-200/65 truncate">
                      Reward rules, withdrawal minimums & usage terms
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
              </button>

              {/* 8. Help and Support */}
              <button
                type="button"
                onClick={onOpenSupport}
                className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                    <Headphones className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                      Help and Support
                    </p>
                    <p className="text-xs text-sky-200/65 truncate">
                      24x7 Customer Care · FAQs & support tickets
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-sky-200/50 group-hover:text-sky-200 shrink-0" />
              </button>
            </div>
          </section>

          {/* 9. Logout */}
          <button
            type="button"
            disabled={authBusy}
            onClick={handleLogoutClick}
            className="w-full h-13 rounded-2xl bg-rose-500/14 hover:bg-rose-500/22 border border-rose-300/25 text-sm font-semibold text-rose-100 hover:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            <span>{isSignedIn ? 'Logout' : 'Logout (Reset Session)'}</span>
          </button>
        </div>
      </div>

      {/* Modals */}
      <PhotoPickerModal
        open={photoModalOpen}
        currentPhotoUrl={account.photoURL}
        googlePhotoUrl={googlePhotoUrl}
        onClose={() => setPhotoModalOpen(false)}
        onSelectPhoto={onUpdatePhoto}
      />

      <AccountInfoModal
        open={accountInfoOpen}
        account={account}
        isSignedIn={isSignedIn}
        formatAmount={formatAmount}
        onClose={() => setAccountInfoOpen(false)}
        onOpenWallet={onOpenWallet}
      />

      <LegalDocumentModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
}
