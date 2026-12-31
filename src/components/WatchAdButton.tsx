import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  detectUnityAdsRuntime,
  requestUnityRewardedPreload,
  tryShowUnityRewardedAd,
} from '../lib/unityAds';
import { initializeUnityAds } from '../services/unityAds';

export interface WatchAdButtonProps {
  onRewardEarned: (coins: number) => void;
  disabled?: boolean;
  className?: string;
}

const REWARD_COINS = 10;
const SUCCESS_DISMISS_MS = 4000;

interface AdReadyWindow extends Window {
  onAdReady?: () => void;
}

export function WatchAdButton({
  onRewardEarned,
  disabled = false,
  className = '',
}: WatchAdButtonProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    kind: 'success' | 'error' | 'info';
    message: string;
    canRetry?: boolean;
  } | null>(null);

  const mountedRef = useRef(true);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    initializeUnityAds(false);
    requestUnityRewardedPreload();

    const win =
      typeof window !== 'undefined' ? (window as AdReadyWindow) : undefined;
    const prevOnAdReady = win?.onAdReady;

    if (win) {
      win.onAdReady = () => {
        prevOnAdReady?.();
        if (!mountedRef.current) return;
        setStatus((prev) =>
          prev?.kind === 'error'
            ? {
                kind: 'info',
                message: 'Rewarded ad is ready! Tap Watch Ad to earn +10 Coins.',
              }
            : prev
        );
      };
    }

    return () => {
      mountedRef.current = false;
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      if (win && win.onAdReady !== prevOnAdReady) {
        win.onAdReady = prevOnAdReady;
      }
    };
  }, []);

  const showStatus = useCallback(
    (kind: 'success' | 'error' | 'info', message: string, canRetry = false) => {
      if (!mountedRef.current) return;
      setStatus({ kind, message, canRetry });
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      if (kind === 'success') {
        dismissTimerRef.current = setTimeout(() => {
          if (mountedRef.current) setStatus(null);
        }, SUCCESS_DISMISS_MS);
      }
    },
    []
  );

  const handleWatchAd = useCallback(async () => {
    if (loading || disabled) return;
    setLoading(true);
    setStatus(null);

    // Ensure Unity Ads is initialized and asked to preload before showing
    initializeUnityAds(false);
    const runtime = detectUnityAdsRuntime();

    // Never credit coins on button click or fake timer — only on Unity Ads
    // onUnityAdsShowComplete (COMPLETED) callback via the native bridge.
    if (runtime === 'web') {
      setLoading(false);
      showStatus(
        'error',
        'No rewarded ad ready yet. Open this app in Android with Unity Ads to earn +10 Coins after the video completes.',
        true
      );
      return;
    }

    requestUnityRewardedPreload();

    try {
      const result = await tryShowUnityRewardedAd();
      if (!mountedRef.current) return;
      setLoading(false);

      if (result.handled && result.earned) {
        onRewardEarned(REWARD_COINS);
        showStatus(
          'success',
          `Ad completed! You earned ${REWARD_COINS} coins.`
        );
        // Preload next rewarded ad automatically
        requestUnityRewardedPreload();
      } else if (result.handled && !result.earned) {
        showStatus(
          'error',
          'Ad was skipped or closed before completion. No coins were added.',
          true
        );
      } else {
        const fallbackMsg =
          runtime === 'appcreator24'
            ? 'No rewarded ad ready yet. Check your internet or tap Retry Ad below.'
            : 'Ad failed to load. Tap Retry Ad to try again.';
        showStatus('error', result.error || fallbackMsg, true);
      }
    } catch {
      if (!mountedRef.current) return;
      setLoading(false);
      showStatus(
        'error',
        'No rewarded ad ready yet. Tap Retry Ad to try again.',
        true
      );
    }
  }, [disabled, loading, onRewardEarned, showStatus]);

  return (
    <div className="flex w-full flex-col items-stretch gap-2.5">
      <button
        type="button"
        onClick={() => void handleWatchAd()}
        disabled={loading || disabled}
        className={
          className ||
          'bg-indigo-600 text-white px-4 py-2 rounded-lg font-semibold shadow hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer'
        }
      >
        {loading ? 'Loading Ad...' : `Watch Ad (+${REWARD_COINS} Coins)`}
      </button>

      {status && (
        <div
          role="status"
          aria-live="polite"
          className={
            status.kind === 'success'
              ? 'text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5'
              : status.kind === 'info'
                ? 'text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5'
                : 'text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 flex flex-col gap-2'
          }
        >
          <span>{status.message}</span>
          {status.kind === 'error' && status.canRetry && (
            <button
              type="button"
              onClick={() => void handleWatchAd()}
              disabled={loading || disabled}
              className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-[11px] font-bold shadow-sm transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Ad</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
