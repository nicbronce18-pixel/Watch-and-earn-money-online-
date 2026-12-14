import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ADMOB_CONFIG,
  isOfficialAdMobTestUnitId,
  tryShowNativeRewardedAd,
} from '../lib/admob';
import { SPONSORED_ADS, type SponsoredAd } from '../lib/constants';
import {
  calculateRegionalAdRewardInr,
  formatLocalCurrency,
  getCountryByCode,
} from '../lib/regions';
import {
  GoogleImaVideoStage,
  type GoogleImaPlaybackMeta,
} from './GoogleImaVideoStage';

interface WatchAdsModalProps {
  open: boolean;
  countryCode: string;
  currencyCode: string;
  rates: Record<string, number>;
  adIndex: number;
  onClose: () => void;
  onNextAd: () => void;
  onClaimReward: (ad: SponsoredAd) => Promise<number | void>;
  onRewardClaimed?: () => void;
  onFinishTransition?: (action: 'home' | 'next') => void;
}

type RewardedPhase =
  | 'native-check'
  | 'ima-loading'
  | 'ima-playing'
  | 'fallback-playing'
  | 'ready-to-claim'
  | 'claimed';

export function WatchAdsModal({
  open,
  countryCode,
  currencyCode,
  rates,
  adIndex,
  onClose,
  onNextAd,
  onClaimReward,
  onRewardClaimed,
  onFinishTransition,
}: WatchAdsModalProps) {
  const currentAd = SPONSORED_ADS[adIndex % SPONSORED_ADS.length];
  const [phase, setPhase] = useState<RewardedPhase>('native-check');
  const [sessionId, setSessionId] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(10);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [adTitle, setAdTitle] = useState(currentAd.title);
  const [muted, setMuted] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const region = getCountryByCode(countryCode);
  const regionalRewardInr = calculateRegionalAdRewardInr(
    currentAd.rewardInr,
    region.code
  );
  const formattedReward = formatLocalCurrency(
    regionalRewardInr,
    currencyCode || region.currencyCode,
    rates,
    region.code
  );
  const isTestAd = isOfficialAdMobTestUnitId(ADMOB_CONFIG.rewardedAdUnitId);

  // Boot sequence: try native AdMob SDK first, then load real full-screen Google IMA test video ad
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    setPhase('native-check');
    setSessionId((prev) => prev + 1);
    setDurationSeconds(10);
    setSecondsLeft(10);
    setAdTitle(currentAd.title);
    setMuted(true);
    setClaiming(false);
    setConfirmExit(false);

    const startAd = async () => {
      const nativeResult = await tryShowNativeRewardedAd(
        ADMOB_CONFIG.rewardedAdUnitId
      );
      if (cancelled) return;

      if (nativeResult.handledByNative) {
        if (nativeResult.earned) {
          setClaiming(true);
          try {
            await onClaimReward(currentAd);
            if (!cancelled) {
              setPhase('claimed');
              onRewardClaimed?.();
            }
          } finally {
            if (!cancelled) setClaiming(false);
          }
        } else {
          onClose();
        }
        return;
      }

      setPhase('ima-loading');
    };

    void startAd();

    return () => {
      cancelled = true;
    };
  }, [open, adIndex, currentAd.title]);

  // Fallback timer ONLY when Google IMA SDK is blocked or offline
  useEffect(() => {
    if (
      !open ||
      phase !== 'fallback-playing' ||
      secondsLeft <= 0 ||
      confirmExit
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next === 0) {
          setPhase('ready-to-claim');
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, phase, secondsLeft, confirmExit]);

  const handleImaStarted = useCallback((meta: GoogleImaPlaybackMeta) => {
    setAdTitle(meta.title);
    setDurationSeconds(meta.duration);
    setSecondsLeft(meta.remaining);
    setPhase('ima-playing');
  }, []);

  const handleImaProgress = useCallback(
    (remaining: number, duration: number) => {
      setDurationSeconds(duration);
      setSecondsLeft(remaining);
    },
    []
  );

  const handleImaCompleted = useCallback(() => {
    setSecondsLeft(0);
    setConfirmExit(false);
    setPhase('ready-to-claim');
  }, []);

  const handleImaFallback = useCallback(() => {
    setDurationSeconds(currentAd.durationSeconds);
    setSecondsLeft(currentAd.durationSeconds);
    setAdTitle(currentAd.title);
    setPhase('fallback-playing');
  }, [currentAd.durationSeconds, currentAd.title]);

  if (!open) return null;

  const isPlaying = phase === 'ima-playing' || phase === 'fallback-playing';
  const isLoading = phase === 'native-check' || phase === 'ima-loading';
  const isRewardDone = phase === 'ready-to-claim' || phase === 'claimed';

  const progressPct = isRewardDone
    ? 100
    : isLoading
      ? 0
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(((durationSeconds - secondsLeft) / durationSeconds) * 100)
          )
        );

  const handleClaim = async () => {
    if (claiming || phase !== 'ready-to-claim') return;
    setClaiming(true);
    try {
      await onClaimReward(currentAd);
      setPhase('claimed');
      onRewardClaimed?.();
    } finally {
      setClaiming(false);
    }
  };

  const handleRequestClose = () => {
    if (isPlaying && secondsLeft > 0) {
      setConfirmExit(true);
      return;
    }
    if (phase === 'claimed' && onFinishTransition) {
      onFinishTransition('home');
      return;
    }
    onClose();
  };

  const handleNextClick = () => {
    if (phase === 'claimed' && onFinishTransition) {
      onFinishTransition('next');
      return;
    }
    onNextAd();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen AdMob Rewarded Ad"
      data-testid="fullscreen-rewarded-ad"
      className="fixed inset-0 z-[80] bg-black text-white flex flex-col overflow-hidden"
    >
      {/* Top Full-Screen AdMob HUD */}
      <div className="relative z-30 shrink-0 flex items-center justify-between gap-2 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 bg-black border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-1 rounded bg-white/14 border border-white/25 text-[11px] font-semibold tracking-wide text-white whitespace-nowrap shrink-0">
            {isTestAd ? 'Test Ad' : 'Ad'}
          </span>
          <span className="text-xs font-semibold text-sky-200 truncate">
            {region.flag} {formattedReward}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {phase === 'ima-playing' && (
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? 'Unmute ad video' : 'Mute ad video'}
              className="min-h-[40px] min-w-[40px] rounded-full bg-white/14 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          )}

          {isPlaying && secondsLeft > 0 && (
            <span className="min-h-[36px] px-2.5 rounded-full bg-white/14 border border-white/25 font-mono tabular-nums text-[11px] font-bold text-white inline-flex items-center whitespace-nowrap">
              Reward in {secondsLeft}s
            </span>
          )}

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close rewarded ad"
            className="min-h-[40px] min-w-[40px] rounded-full bg-white/14 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Center 100% Full-Screen Video / Creative Stage */}
      <div className="relative flex-1 min-h-0 w-full bg-black overflow-hidden flex items-center justify-center">
        {/* Live Google IMA HTML5 Real Test Video Ad */}
        {(phase === 'ima-loading' || phase === 'ima-playing') && (
          <GoogleImaVideoStage
            format="rewarded"
            sessionKey={sessionId}
            muted={muted}
            paused={confirmExit}
            onStarted={handleImaStarted}
            onProgress={handleImaProgress}
            onCompleted={handleImaCompleted}
            onFallback={handleImaFallback}
          />
        )}

        {/* Loading Overlay while Google VAST Video initializes */}
        {isLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center bg-[#06132b]">
            <Loader2 className="w-9 h-9 text-sky-400 animate-spin" />
            <p className="font-display text-base font-bold text-white">
              Loading Real Google Test Ad…
            </p>
            <p className="text-xs text-sky-200/80 max-w-xs">
              Connecting to Google AdMob Rewarded video test network
            </p>
            <p className="font-mono text-[11px] text-sky-300/85 break-all">
              {ADMOB_CONFIG.rewardedAdUnitId}
            </p>
          </div>
        )}

        {/* Ad-Blocker / Offline Full-Screen Fallback Creative */}
        {phase === 'fallback-playing' && (
          <div className="absolute inset-0 w-full h-full">
            <img
              src={currentAd.imageUrl}
              alt={currentAd.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/50" />
            <div className="absolute inset-x-6 bottom-12 max-w-md mx-auto text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                {currentAd.brand}
              </p>
              <h2 className="font-display text-2xl font-extrabold text-white">
                {currentAd.title}
              </h2>
              <p className="text-sm text-sky-100/85">{currentAd.subtitle}</p>
            </div>
          </div>
        )}

        {/* Early-Exit Confirmation Overlay (pauses real video ad) */}
        {confirmExit && isPlaying && (
          <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
            <div className="w-full max-w-sm rounded-[24px] bg-[#0c1d3d] border border-white/20 p-5 space-y-4 shadow-2xl">
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-bold text-white">
                  Close ad early?
                </h3>
                <p className="text-sm text-sky-100/80 leading-relaxed">
                  Leaving before the video ends forfeits your{' '}
                  <span className="font-mono font-bold text-white">
                    {formattedReward}
                  </span>{' '}
                  reward.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="h-12 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-sm font-bold text-white cursor-pointer"
                >
                  Keep Watching
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-12 rounded-2xl bg-white/12 border border-white/20 text-sm font-semibold text-sky-100 hover:bg-white/20 cursor-pointer"
                >
                  Close Ad
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full-Screen Reward Unlocked / Claimed Screen */}
        {isRewardDone && (
          <div className="absolute inset-0 z-30 bg-gradient-to-b from-[#071633] via-[#0a2352] to-[#071633] flex items-center justify-center p-6">
            <div className="w-full max-w-sm rounded-[28px] bg-white/10 backdrop-blur-xl border border-white/20 p-6 text-center space-y-5 shadow-2xl">
              <div className="w-16 h-16 rounded-full bg-sky-400/20 border border-sky-300/40 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-sky-300" />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  {phase === 'claimed'
                    ? 'Reward Credited'
                    : 'Video Ad Completed'}
                </p>
                <h2 className="font-display text-3xl font-extrabold font-mono tabular-nums text-white">
                  +{formattedReward}
                </h2>
                <p className="text-sm text-sky-100/80">
                  {phase === 'claimed'
                    ? `${formattedReward} credited to BlueVault (${region.name} ${region.adRateMultiplier}x rate).`
                    : `Tap below to add ${formattedReward} to your BlueVault card.`}
                </p>
              </div>

              {phase === 'ready-to-claim' ? (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaim}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-sm font-bold text-white shadow-[0_14px_28px_-10px_rgba(37,99,235,0.65)] cursor-pointer disabled:opacity-60"
                >
                  {claiming
                    ? 'Crediting reward…'
                    : `Claim ${formattedReward} Reward`}
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onFinishTransition ? onFinishTransition('home') : onClose()
                    }
                    className="h-12 rounded-2xl bg-white/12 border border-white/20 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    Back to Home
                  </button>
                  <button
                    type="button"
                    onClick={handleNextClick}
                    className="h-12 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-sm font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Watch Next
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Progress & Full AdMob Unit ID Bar */}
      <div className="relative z-30 shrink-0 px-4 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] bg-black border-t border-white/10 space-y-2">
        <div className="flex items-center justify-between text-xs text-sky-100/80 gap-3">
          <span className="truncate font-medium">
            {phase === 'ima-playing'
              ? `Google Video Ad · ${adTitle}`
              : phase === 'claimed'
                ? 'Reward added to your card'
                : phase === 'ready-to-claim'
                  ? 'Reward unlocked — ready to claim'
                  : 'Watching rewarded ad'}
          </span>
          <span className="font-mono tabular-nums font-bold text-sky-300 shrink-0">
            {isRewardDone ? '100%' : isLoading ? '…' : `${secondsLeft}s`}
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-sky-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-sky-200/75 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-sky-300" />
          <span className="whitespace-nowrap">
            ID: {ADMOB_CONFIG.rewardedAdUnitId}
          </span>
        </div>
      </div>
    </div>
  );
}
