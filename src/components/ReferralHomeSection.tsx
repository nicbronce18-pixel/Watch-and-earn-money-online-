import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Share2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { WalletAccount } from '../hooks/useBlueVault';
import {
  buildReferralShareText,
  buildReferralShareUrl,
  computeReferralRewardInr,
  extractReferralFromSearch,
  normalizeReferralCode,
  PENDING_REFERRAL_STORAGE_KEY,
  type ReferralEntry,
} from '../lib/referrals';
import { CoinIcon } from './CoinIcon';

interface ReferralHomeSectionProps {
  account: WalletAccount;
  referrals: ReferralEntry[];
  referrerRewardCoins: number;
  refereeRewardCoins: number;
  coinsPerInr: number;
  formatCoins: (amountInr: number) => string;
  onRedeemCode: (
    rawCode: string,
    referrerRewardCoins: number,
    refereeRewardCoins: number,
    coinsPerInr: number
  ) => Promise<{
    ok: boolean;
    error?: string;
    rewardCoins?: number;
    rewardInr?: number;
  }>;
  onClaimBonus: (
    referral: ReferralEntry
  ) => Promise<{
    ok: boolean;
    error?: string;
    rewardCoins?: number;
    rewardInr?: number;
  }>;
  onNotify: (message: string) => void;
}

export function ReferralHomeSection({
  account,
  referrals,
  referrerRewardCoins,
  refereeRewardCoins,
  coinsPerInr,
  formatCoins,
  onRedeemCode,
  onClaimBonus,
  onNotify,
}: ReferralHomeSectionProps) {
  const [friendCode, setFriendCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const safeReferrerCoins = useMemo(
    () => computeReferralRewardInr(referrerRewardCoins, coinsPerInr).coins,
    [referrerRewardCoins, coinsPerInr]
  );
  const safeRefereeCoins = useMemo(
    () => computeReferralRewardInr(refereeRewardCoins, coinsPerInr).coins,
    [refereeRewardCoins, coinsPerInr]
  );

  // Auto-prefill referral input from URL ?ref=CODE (checked directly to avoid effect ordering races) or saved localStorage
  useEffect(() => {
    if (account.referredByCode) {
      setFriendCode('');
      return;
    }
    try {
      const fromUrl =
        typeof window !== 'undefined'
          ? extractReferralFromSearch(window.location.search)
          : '';
      const saved =
        fromUrl || localStorage.getItem(PENDING_REFERRAL_STORAGE_KEY) || '';
      if (saved && saved !== account.referralCode.toUpperCase()) {
        setFriendCode(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [account.referredByCode, account.referralCode]);

  const shareUrl = useMemo(
    () =>
      buildReferralShareUrl(
        typeof window !== 'undefined' ? window.location.origin : 'https://bluevault.app',
        account.referralCode
      ),
    [account.referralCode]
  );

  const pendingReferrals = useMemo(
    () => referrals.filter((item) => !item.referrerClaimed),
    [referrals]
  );

  const displayReferralCount = Math.max(
    account.referralCount || 0,
    referrals.filter((r) => r.referrerClaimed).length
  );

  const displayReferralEarnings = Math.max(
    account.referralEarnings || 0,
    referrals
      .filter((r) => r.referrerClaimed)
      .reduce((sum, r) => sum + r.referrerRewardInr, 0)
  );

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(account.referralCode);
      setCopiedCode(true);
      onNotify(`Referral code ${account.referralCode} copied`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onNotify(`Code: ${account.referralCode}`);
    }
  };

  const handleShareLink = async () => {
    const shareText = buildReferralShareText(
      account.referralCode,
      safeRefereeCoins,
      shareUrl
    );
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Join BlueVault & Earn Bonus Coins',
          text: shareText,
          url: shareUrl,
        });
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onNotify('Invite link copied to clipboard');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onNotify('Could not copy invite link automatically');
    }
  };

  const handleApplyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);
    try {
      const res = await onRedeemCode(
        friendCode,
        safeReferrerCoins,
        safeRefereeCoins,
        coinsPerInr
      );
      if (!res.ok) {
        setFormError(res.error || 'Could not apply referral code.');
        return;
      }
      try {
        localStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      const rewardCoins = res.rewardCoins ?? safeRefereeCoins;
      setFriendCode('');
      setFormSuccess(`+${rewardCoins} Coins added to your wallet!`);
      onNotify(`+${rewardCoins} Coins referral bonus added`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimPending = async (referral: ReferralEntry) => {
    setClaimingId(referral.id);
    try {
      const res = await onClaimBonus(referral);
      if (!res.ok) {
        onNotify(res.error || 'Unable to claim bonus right now.');
        return;
      }
      const rewardCoins = res.rewardCoins ?? referral.referrerRewardCoins;
      onNotify(`+${rewardCoins} Coins claimed from ${referral.refereeName}`);
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <section
      id="referralSection"
      aria-label="Refer and Earn"
      className="w-full space-y-3"
    >
      {/* Primary Invite & Share Card */}
      <div className="rounded-[24px] bg-white/80 backdrop-blur-xl border border-white/90 shadow-[0_14px_34px_rgba(30,90,190,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] p-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-[#2563eb] to-[#38bdf8] text-white shadow-[0_8px_18px_rgba(37,99,235,0.3)] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[16.5px] font-extrabold tracking-tight text-[#081c44] leading-tight">
              Refer &amp; Earn Coins
            </h2>
            <p className="text-[12px] font-medium text-[#3b5785] leading-snug mt-0.5 truncate">
              <strong className="text-[#1b5cd6]">+{safeReferrerCoins} Coins</strong> per invite · Friend gets{' '}
              <strong className="text-[#1b5cd6]">+{safeRefereeCoins}</strong>
            </p>
          </div>
        </div>

        {/* Own Referral Code Box */}
        <div className="mt-3 rounded-2xl bg-[#eef5ff]/95 border border-sky-200/80 px-3.5 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#4c6b9c]">
              Your Invite Code
            </p>
            <p
              id="myReferralCode"
              className="font-mono text-[18px] font-extrabold tracking-[0.12em] text-[#0b2a66] leading-tight mt-0.5 truncate"
            >
              {account.referralCode}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyCode()}
            aria-label="Copy referral code"
            className="min-h-[40px] px-3.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-[#1b5cd6] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
          >
            {copiedCode ? (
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

        {/* Primary Share Action */}
        <button
          id="shareReferralBtn"
          type="button"
          onClick={() => void handleShareLink()}
          className="mt-2.5 w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] hover:brightness-105 active:scale-[0.99] text-white font-display text-[14.5px] font-extrabold tracking-tight shadow-[0_10px_24px_rgba(37,99,235,0.34)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {copiedLink ? (
            <>
              <Check className="w-4 h-4" />
              <span>Invite Link Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>Share Invite Link</span>
            </>
          )}
        </button>

        {/* Compact 2-Column Referral Stats */}
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/85 border border-sky-100 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.04em] text-[#55719d]">
              <Users className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
              <span>Referrals</span>
            </div>
            <p className="font-display text-[16px] font-extrabold text-[#081c44] tabular-nums leading-none">
              {displayReferralCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/85 border border-sky-100 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.04em] text-[#55719d] shrink-0">
              <CoinIcon size={13} />
              <span>Earned</span>
            </div>
            <p className="font-display text-[15px] font-extrabold text-[#059669] tabular-nums leading-none truncate">
              {formatCoins(displayReferralEarnings)}
            </p>
          </div>
        </div>
      </div>

      {/* Pending Referrer Rewards Claim Banner */}
      {pendingReferrals.length > 0 && (
        <div className="rounded-[22px] bg-gradient-to-r from-[#ecfdf5]/95 to-[#e0f2fe]/95 border border-emerald-200 shadow-[0_8px_20px_rgba(16,185,129,0.12)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-[13px] font-extrabold text-[#065f46]">
              Pending Invite Rewards ({pendingReferrals.length})
            </p>
            <span className="text-[11px] font-semibold text-[#047857]">
              Ready to claim
            </span>
          </div>
          {pendingReferrals.map((ref) => (
            <div
              key={ref.id}
              className="flex items-center justify-between gap-2.5 rounded-xl bg-white/90 border border-emerald-100 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0f172a] truncate">
                  {ref.refereeName}
                </p>
                <p className="text-[11px] font-medium text-[#059669] tabular-nums">
                  +{ref.referrerRewardCoins} Coins
                </p>
              </div>
              <button
                type="button"
                disabled={claimingId === ref.id}
                onClick={() => void handleClaimPending(ref)}
                className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
              >
                {claimingId === ref.id ? 'Claiming...' : 'Claim'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Apply Friend's Referral Code Card */}
      <div className="rounded-[22px] bg-white/76 backdrop-blur-xl border border-white/85 shadow-[0_10px_28px_rgba(30,90,190,0.1)] p-3.5">
        <div className="flex items-center gap-2 mb-2">
          <UserPlus className="w-4 h-4 text-[#1b5cd6]" />
          <h3 className="font-display text-[14px] font-extrabold text-[#081c44]">
            Have a friend&apos;s invite code?
          </h3>
        </div>

        {account.referredByCode ? (
          <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#065f46]">
                Referral bonus claimed
              </p>
              <p className="text-[11px] text-[#047857] font-mono">
                Applied code: {account.referredByCode}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleApplyCode(e)} className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                id="referralCodeInput"
                type="text"
                value={friendCode}
                onChange={(e) => {
                  setFriendCode(normalizeReferralCode(e.target.value).slice(0, 16));
                  if (formError) setFormError(null);
                  if (formSuccess) setFormSuccess(null);
                }}
                placeholder="Enter invite code"
                maxLength={16}
                autoCapitalize="characters"
                autoComplete="off"
                className="flex-1 min-w-0 h-11 rounded-xl bg-white/95 border border-sky-200 px-3.5 font-mono text-sm font-bold tracking-wider text-[#0b2a66] placeholder:font-sans placeholder:font-medium placeholder:tracking-normal placeholder:text-[#7c94ba] focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              <button
                id="claimReferralBtn"
                type="submit"
                disabled={submitting || !friendCode.trim()}
                className="min-h-[44px] px-4 rounded-xl bg-[#0b2a66] hover:bg-[#133b8c] disabled:opacity-50 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
              >
                {submitting ? 'Applying...' : 'Claim Bonus'}
              </button>
            </div>
            {formError && (
              <p role="alert" className="text-[11.5px] font-semibold text-rose-600 px-0.5">
                {formError}
              </p>
            )}
            {formSuccess && (
              <p role="status" className="text-[11.5px] font-semibold text-emerald-700 px-0.5">
                {formSuccess}
              </p>
            )}
          </form>
        )}
      </div>

      {/* Recent Referrals List */}
      {referrals.length > 0 && (
        <div className="rounded-[24px] bg-white/74 backdrop-blur-xl border border-white/85 shadow-[0_10px_28px_rgba(30,90,190,0.09)] p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-[14px] font-extrabold text-[#081c44]">
              Recent Referrals
            </h3>
            <span className="text-[11px] font-semibold text-[#55719d] tabular-nums">
              {referrals.length} joined
            </span>
          </div>

          <div className="divide-y divide-sky-100">
            {referrals.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="py-2.5 first:pt-1 last:pb-0.5 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#0f172a] truncate">
                    {item.refereeName}
                  </p>
                  <p className="text-[11px] text-[#5c749c]">
                    {new Date(item.createdAtMs).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-0.5">
                  <span className="text-[12.5px] font-extrabold text-[#059669] tabular-nums">
                    +{item.referrerRewardCoins} Coins
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      item.referrerClaimed ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {item.referrerClaimed ? 'Claimed' : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
