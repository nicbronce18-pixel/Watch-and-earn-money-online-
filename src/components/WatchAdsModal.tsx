import { useEffect, useState, type MutableRefObject } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  detectUnityAdsRuntime,
  tryShowUnityRewardedAd,
  UNITY_ADS_CONFIG,
  type UnityRewardedResult,
} from '../lib/unityAds';
import { SPONSORED_ADS, type SponsoredAd } from '../lib/constants';
import {
  getCountryByCode,
} from '../lib/regions';
import { AD_REWARD_INR, formatCoins } from '../lib/validation';
import { CoinIcon } from './CoinIcon';

interface WatchAdsModalProps {
  open: boolean;
  countryCode: string;
  currencyCode: string;
  rates: Record<string, number>;
  adIndex: number;
  pendingAdPromiseRef?: MutableRefObject<Promise<UnityRewardedResult> | null>;
  onClose: () => void;
  onNextAd: () => void;
  onClaimReward: (ad: SponsoredAd) => Promise<number | void>;
  onRewardClaimed?: () => void;
  onFinishTransition?: (action: 'home' | 'next') => void;
}

type UnityAdPhase = 'loading' | 'unavailable' | 'claimed';

export function WatchAdsModal({
  open,
  countryCode,
  currencyCode,
  rates,
  adIndex,
  pendingAdPromiseRef,
  onClose,
  onNextAd,
  onClaimReward,
  onRewardClaimed,
  onFinishTransition,
}: WatchAdsModalProps) {
  const currentAd = SPONSORED_ADS[adIndex % SPONSORED_ADS.length];
  const [phase, setPhase] = useState<UnityAdPhase>('loading');
  const [attempt, setAttempt] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const region = getCountryByCode(countryCode);
  const formattedReward = formatCoins(AD_REWARD_INR);

  // Request Unity rewarded ad (consumes synchronous click promise if already started)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setPhase('loading');
    setStatusMessage('Loading ad...');

    const loadUnityAd = async () => {
      const preStarted = pendingAdPromiseRef?.current ?? null;
      if (pendingAdPromiseRef) {
        pendingAdPromiseRef.current = null;
      }

      const runtime = detectUnityAdsRuntime();
      if (!preStarted && runtime === 'web') {
        if (!cancelled) {
          setStatusMessage('');
          setPhase('unavailable');
        }
        return;
      }

      if (runtime === 'appcreator24') {
        setStatusMessage('Opening ad...');
      }

      const result = preStarted
        ? await preStarted
        : await tryShowUnityRewardedAd();
      if (cancelled) return;

      if (result.handled) {
        if (result.earned) {
          await onClaimReward(currentAd);
          if (!cancelled) {
            setStatusMessage('Ad completed! Coins added.');
            setPhase('claimed');
            onRewardClaimed?.();
          }
        } else {
          setStatusMessage('Ad closed.');
          onClose();
        }
        return;
      }

      setStatusMessage(
        result.error ? `Ad unavailable: ${result.error}` : ''
      );
      setPhase('unavailable');
    };

    void loadUnityAd();

    return () => {
      cancelled = true;
    };
  }, [open, adIndex, attempt]);

  if (!open) return null;

  const handleClose = () => {
    if (phase === 'claimed' && onFinishTransition) {
      onFinishTransition('home');
      return;
    }
    onClose();
  };

  const handleWatchNext = () => {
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
      aria-label="Unity Ads Rewarded Ad"
      data-testid="live-rewarded-ad-overlay"
      className="fixed inset-0 z-[80] bg-gradient-to-b from-[#071633] via-[#0a2352] to-[#071633] text-white flex flex-col overflow-hidden"
    >
      {/* Top Bar */}
      <div className="relative z-30 shrink-0 flex items-center justify-between gap-2 px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-1 rounded bg-white/14 border border-white/25 text-[11px] font-semibold tracking-wide text-white whitespace-nowrap shrink-0">
            Unity Ads
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-200 truncate">
            <span>{region.flag}</span>
            <CoinIcon size={16} />
            <span>{formattedReward}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close rewarded ad"
          className="min-h-[40px] min-w-[40px] rounded-full bg-white/14 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-6">
        {phase === 'loading' && (
          <div className="w-full max-w-sm rounded-[28px] bg-white/10 backdrop-blur-xl border border-white/20 p-6 text-center space-y-4 shadow-2xl">
            <Loader2 className="w-10 h-10 text-sky-300 animate-spin mx-auto" />
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-white">
                Loading Unity Ad…
              </h2>
              <p className="text-xs text-sky-100/80 leading-relaxed">
                {statusMessage || 'Connecting to your Unity Ads rewarded placement.'}
              </p>
            </div>
            <p className="font-mono text-[11px] text-sky-300/90 break-all">
              {UNITY_ADS_CONFIG.gameId} · {UNITY_ADS_CONFIG.rewardedPlacementId}
            </p>
          </div>
        )}

        {phase === 'unavailable' && (
          <div className="w-full max-w-sm rounded-[28px] bg-white/10 backdrop-blur-xl border border-white/20 p-6 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-sky-400/15 border border-sky-300/35 mx-auto flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-sky-300" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-extrabold text-white">
                No Ad Ready Yet
              </h2>
              <p className="text-sm text-sky-100/80 leading-relaxed">
                {statusMessage ||
                  'Rewarded ads (+10 Coins) run inside your AppCreator24 Android app using Unity Ads once an ad is available.'}
              </p>
            </div>

            <a
              href={UNITY_ADS_CONFIG.appCreator24AppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 rounded-2xl bg-white/14 border border-white/25 text-xs font-bold text-sky-100 hover:bg-white/22 transition-colors inline-flex items-center justify-center gap-2"
            >
              Open AppCreator24 Android App
            </a>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-12 rounded-2xl bg-white/12 border border-white/20 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                Back to Home
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingAdPromiseRef && detectUnityAdsRuntime() !== 'web') {
                    pendingAdPromiseRef.current = tryShowUnityRewardedAd();
                  }
                  setAttempt((prev) => prev + 1);
                }}
                className="h-12 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-sm font-bold text-white inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Retry Ad
              </button>
            </div>
          </div>
        )}

        {phase === 'claimed' && (
          <div className="w-full max-w-sm rounded-[28px] bg-white/10 backdrop-blur-xl border border-white/20 p-6 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-sky-400/20 border border-sky-300/40 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9 text-sky-300" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Reward Credited
              </p>
              <h2 className="font-display text-3xl font-extrabold font-mono tabular-nums text-white inline-flex items-center justify-center gap-2.5">
                <CoinIcon size={30} className="drop-shadow-[0_2px_8px_rgba(245,158,11,0.45)]" />
                <span>+{formattedReward}</span>
              </h2>
              <p className="text-sm text-sky-100/80">
                {formattedReward} credited to BlueVault (100 Coins = ₹1).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                className="h-12 rounded-2xl bg-white/12 border border-white/20 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                Back to Home
              </button>
              <button
                type="button"
                onClick={handleWatchNext}
                className="h-12 rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-sm font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Unity Ads Placement Disclosure */}
      <div className="relative z-30 shrink-0 px-4 py-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t border-white/10">
        <div className="flex items-center justify-center gap-1.5 text-[10px] text-sky-200/80 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-sky-300" />
          <span className="whitespace-nowrap">
            Unity ID: {UNITY_ADS_CONFIG.gameId} · {UNITY_ADS_CONFIG.rewardedPlacementId}
          </span>
        </div>
      </div>
    </div>
  );
}
