import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ADMOB_CONFIG,
  ADMOB_INTERSTITIAL_CREATIVES,
  isOfficialAdMobTestUnitId,
} from '../lib/admob';
import {
  GoogleImaVideoStage,
  type GoogleImaPlaybackMeta,
} from './GoogleImaVideoStage';

interface InterstitialAdOverlayProps {
  open: boolean;
  creativeIndex: number;
  onClose: () => void;
}

type InterstitialPhase = 'ima-loading' | 'ima-playing' | 'fallback-playing' | 'done';

export function InterstitialAdOverlay({
  open,
  creativeIndex,
  onClose,
}: InterstitialAdOverlayProps) {
  const [phase, setPhase] = useState<InterstitialPhase>('ima-loading');
  const [sessionId, setSessionId] = useState(0);
  const [muted, setMuted] = useState(true);
  const [skipSecondsLeft, setSkipSecondsLeft] = useState<number>(
    ADMOB_CONFIG.interstitialSkipSeconds
  );
  const [videoRemaining, setVideoRemaining] = useState<number>(10);
  const [videoDuration, setVideoDuration] = useState<number>(10);

  const creative =
    ADMOB_INTERSTITIAL_CREATIVES[
      creativeIndex % ADMOB_INTERSTITIAL_CREATIVES.length
    ];
  const isTestAd = isOfficialAdMobTestUnitId(
    ADMOB_CONFIG.interstitialAdUnitId
  );

  useEffect(() => {
    if (!open) return;
    setPhase('ima-loading');
    setSessionId((prev) => prev + 1);
    setMuted(true);
    setSkipSecondsLeft(ADMOB_CONFIG.interstitialSkipSeconds);
    setVideoRemaining(10);
    setVideoDuration(10);
  }, [open, creativeIndex]);

  // Countdown until Close button activates on full-screen interstitial
  useEffect(() => {
    if (
      !open ||
      (phase !== 'ima-playing' && phase !== 'fallback-playing') ||
      skipSecondsLeft <= 0
    ) {
      return;
    }
    const tick = window.setInterval(() => {
      setSkipSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [open, phase, skipSecondsLeft]);

  const handleImaStarted = useCallback((meta: GoogleImaPlaybackMeta) => {
    setVideoDuration(meta.duration);
    setVideoRemaining(meta.remaining);
    setPhase('ima-playing');
  }, []);

  const handleImaProgress = useCallback(
    (remaining: number, duration: number) => {
      setVideoDuration(duration);
      setVideoRemaining(remaining);
    },
    []
  );

  const handleImaCompleted = useCallback(() => {
    setSkipSecondsLeft(0);
    setVideoRemaining(0);
    setPhase('done');
  }, []);

  const handleImaFallback = useCallback(() => {
    setSkipSecondsLeft(3);
    setPhase('fallback-playing');
  }, []);

  if (!open) return null;

  const canClose =
    phase === 'done' ||
    ((phase === 'ima-playing' || phase === 'fallback-playing') &&
      skipSecondsLeft <= 0);

  const progressPct =
    phase === 'done'
      ? 100
      : phase === 'ima-playing'
        ? Math.min(
            100,
            Math.max(
              0,
              Math.round(((videoDuration - videoRemaining) / videoDuration) * 100)
            )
          )
        : phase === 'fallback-playing'
          ? Math.round(((3 - Math.min(3, skipSecondsLeft)) / 3) * 100)
          : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen AdMob Interstitial Ad"
      data-testid="fullscreen-interstitial-ad"
      className="fixed inset-0 z-[90] flex flex-col bg-black text-white overflow-hidden"
    >
      {/* Top Bar: AdMob Test Ad Disclosure, Sound Toggle & Skip/Close */}
      <div className="relative z-30 shrink-0 flex items-center justify-between gap-2 px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 bg-black border-b border-white/10">
        <span className="px-2.5 py-1 rounded bg-white/14 border border-white/25 text-[11px] font-semibold tracking-wide text-white whitespace-nowrap">
          {isTestAd ? 'Test Ad · Interstitial' : 'Ad · Interstitial'}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {phase === 'ima-playing' && (
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? 'Unmute interstitial video' : 'Mute interstitial video'}
              className="min-h-[40px] min-w-[40px] rounded-full bg-white/14 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          )}

          {canClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close interstitial ad"
              className="min-h-[40px] px-4 rounded-full bg-white text-[#081838] text-xs font-bold inline-flex items-center gap-1.5 shadow-lg hover:bg-sky-50 transition-colors cursor-pointer"
            >
              <span>Close</span>
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="min-h-[36px] px-3 rounded-full bg-white/14 border border-white/25 font-mono tabular-nums text-[11px] font-semibold text-sky-100 inline-flex items-center whitespace-nowrap">
              {phase === 'ima-loading' ? 'Loading…' : `Close in ${skipSecondsLeft}s`}
            </span>
          )}
        </div>
      </div>

      {/* Center 100% Full-Screen Interstitial Stage */}
      <div className="relative flex-1 min-h-0 w-full bg-black overflow-hidden flex items-center justify-center">
        {(phase === 'ima-loading' || phase === 'ima-playing') && (
          <GoogleImaVideoStage
            format="interstitial"
            sessionKey={sessionId}
            muted={muted}
            paused={false}
            onStarted={handleImaStarted}
            onProgress={handleImaProgress}
            onCompleted={handleImaCompleted}
            onSkipped={onClose}
            onFallback={handleImaFallback}
          />
        )}

        {phase === 'ima-loading' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center bg-[#06132b]">
            <Loader2 className="w-9 h-9 text-sky-400 animate-spin" />
            <p className="font-display text-base font-bold text-white">
              Loading Real Google Interstitial Ad…
            </p>
            <p className="font-mono text-[11px] text-sky-300/85 break-all">
              {ADMOB_CONFIG.interstitialAdUnitId}
            </p>
          </div>
        )}

        {(phase === 'fallback-playing' || phase === 'done') && (
          <div className="absolute inset-0 flex flex-col justify-between px-5 py-6 bg-[#071633]">
            <div className="my-auto max-w-md mx-auto w-full space-y-5">
              <div className="relative w-full aspect-[4/3] rounded-[24px] overflow-hidden border border-white/18 shadow-2xl">
                <img
                  src={creative.imageUrl}
                  alt={creative.headline}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061229]/85 via-transparent to-transparent" />
                <p className="absolute bottom-3.5 left-4 right-4 text-xs font-semibold uppercase tracking-wider text-sky-200">
                  {creative.advertiser}
                </p>
              </div>

              <div className="space-y-2 text-center">
                <h2 className="font-display text-[22px] font-extrabold tracking-tight text-white leading-snug">
                  {creative.headline}
                </h2>
                <p className="text-sm text-sky-100/80 leading-relaxed">
                  {creative.description}
                </p>
              </div>

              <button
                type="button"
                onClick={canClose ? onClose : undefined}
                disabled={!canClose}
                className={`w-full h-12 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
                  canClose
                    ? 'bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-white shadow-lg cursor-pointer'
                    : 'bg-white/15 text-sky-100/65 cursor-not-allowed'
                }`}
              >
                <span>
                  {canClose
                    ? `${creative.ctaLabel} · Continue`
                    : `Please wait ${skipSecondsLeft}s…`}
                </span>
                {canClose && <ExternalLink className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Progress + Full AdMob Interstitial Unit Disclosure */}
      <div className="relative z-30 shrink-0 px-4 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] bg-black border-t border-white/10 space-y-2">
        <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-sky-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-sky-200/75 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-sky-300" />
          <span className="whitespace-nowrap">
            ID: {ADMOB_CONFIG.interstitialAdUnitId}
          </span>
        </div>
      </div>
    </div>
  );
}
