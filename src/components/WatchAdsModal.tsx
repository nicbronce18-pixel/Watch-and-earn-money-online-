import { useEffect, useState } from 'react';
import { CheckCircle2, Play, X } from 'lucide-react';
import { SPONSORED_ADS, type SponsoredAd } from '../lib/constants';
import { formatINR } from '../lib/validation';

interface WatchAdsModalProps {
  open: boolean;
  onClose: () => void;
  onClaimReward: (ad: SponsoredAd) => Promise<void>;
}

export function WatchAdsModal({
  open,
  onClose,
  onClaimReward,
}: WatchAdsModalProps) {
  const [adIndex, setAdIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(SPONSORED_ADS[0].durationSeconds);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const currentAd = SPONSORED_ADS[adIndex % SPONSORED_ADS.length];

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(currentAd.durationSeconds);
    setClaimed(false);
    setClaiming(false);
  }, [open, adIndex, currentAd.durationSeconds]);

  useEffect(() => {
    if (!open || claimed || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, claimed, secondsLeft]);

  if (!open) return null;

  const progressPct = Math.round(
    ((currentAd.durationSeconds - secondsLeft) / currentAd.durationSeconds) * 100
  );

  const handleClaim = async () => {
    if (claiming || claimed || secondsLeft > 0) return;
    setClaiming(true);
    try {
      await onClaimReward(currentAd);
      setClaimed(true);
    } finally {
      setClaiming(false);
    }
  };

  const handleNextAd = () => {
    setAdIndex((prev) => (prev + 1) % SPONSORED_ADS.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Watch Sponsored Ad"
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#082256]/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-h-[90%] rounded-t-[28px] flex flex-col overflow-hidden border-t border-x border-sky-300/30 pb-safe">
        <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mt-2.5 mb-0.5 shrink-0" />
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-sky-200/12 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white truncate">
              {currentAd.brand}
            </h2>
            <p className="text-xs text-sky-200/70">
              {currentAd.category} · Reward {formatINR(currentAd.rewardInr)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad viewer"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-full flex items-center justify-center text-sky-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto mobile-scroll">
          {/* Ad Media Stage */}
          <div className="ad-media-stage relative aspect-[16/9] w-full bg-[#1447ae] overflow-hidden">
            <img
              src={currentAd.imageUrl}
              alt={currentAd.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050d21]/90 via-[#050d21]/25 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4">
              <p className="font-display text-base font-bold text-white leading-snug">
                {currentAd.title}
              </p>
              <p className="text-xs text-sky-100/80 mt-1 line-clamp-2">
                {currentAd.subtitle}
              </p>
            </div>
          </div>

          {/* Countdown Progress + Claim Controls */}
          <div className="p-4 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-sky-100/80 mb-2">
                <span>
                  {claimed
                    ? 'Reward added to your card'
                    : secondsLeft > 0
                      ? 'Watching sponsored preview'
                      : 'Ready to claim reward'}
                </span>
                <span className="font-mono tabular-nums font-semibold text-sky-300">
                  {claimed ? '100%' : secondsLeft > 0 ? `${secondsLeft}s` : 'Done'}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-sky-200/75 overflow-hidden border border-white/80">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-sky-400 transition-all duration-300"
                  style={{ width: `${claimed ? 100 : progressPct}%` }}
                />
              </div>
            </div>

            {claimed ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-sky-500/15 border border-sky-300/25">
                  <CheckCircle2 className="w-5 h-5 text-sky-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      +{formatINR(currentAd.rewardInr)} credited to BlueVault
                    </p>
                    <p className="text-xs text-sky-200/75">
                      Your card balance and leaderboard rank are updated.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-12 rounded-2xl glass-surface text-sm font-semibold text-sky-100 hover:text-white transition-colors cursor-pointer"
                  >
                    Back to Home
                  </button>
                  <button
                    type="button"
                    onClick={handleNextAd}
                    className="watch-ads-cta h-12 rounded-2xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Watch Next
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={secondsLeft > 0 || claiming}
                onClick={handleClaim}
                className={`w-full h-12 rounded-2xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                  secondsLeft > 0 || claiming
                    ? 'bg-sky-200/70 text-slate-500 border border-white/80 cursor-not-allowed'
                    : 'watch-ads-cta text-white cursor-pointer'
                }`}
              >
                {claiming
                  ? 'Crediting reward...'
                  : secondsLeft > 0
                    ? `Wait ${secondsLeft}s to Claim ${formatINR(currentAd.rewardInr)}`
                    : `Claim ${formatINR(currentAd.rewardInr)} Reward`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
