import { useEffect, useRef } from 'react';
import { buildGoogleTestVastTagUrl } from '../lib/admob';

export interface GoogleImaPlaybackMeta {
  title: string;
  duration: number;
  remaining: number;
}

interface GoogleImaVideoStageProps {
  format: 'rewarded' | 'interstitial';
  sessionKey: string | number;
  muted: boolean;
  paused: boolean;
  onStarted: (meta: GoogleImaPlaybackMeta) => void;
  onProgress: (remainingSeconds: number, durationSeconds: number) => void;
  onCompleted: () => void;
  onSkipped?: () => void;
  onFallback: () => void;
}

interface ImaAdsManager {
  init: (width: number, height: number, viewMode: unknown) => void;
  start: () => void;
  resize: (width: number, height: number, viewMode: unknown) => void;
  pause: () => void;
  resume: () => void;
  setVolume: (vol: number) => void;
  getRemainingTime: () => number;
  addEventListener: (event: string, cb: (ev?: unknown) => void) => void;
  destroy: () => void;
}

interface ImaAdsRequest {
  adTagUrl?: string;
  linearAdSlotWidth?: number;
  linearAdSlotHeight?: number;
  nonLinearAdSlotWidth?: number;
  nonLinearAdSlotHeight?: number;
  setAdWillAutoPlay?: (val: boolean) => void;
  setAdWillPlayMuted?: (val: boolean) => void;
}

interface ImaAdsLoader {
  addEventListener: (event: string, cb: (ev: unknown) => void) => void;
  requestAds: (request: ImaAdsRequest) => void;
  contentComplete: () => void;
  destroy: () => void;
}

interface ImaAdDisplayContainer {
  initialize: () => void;
  destroy: () => void;
}

interface GoogleImaGlobal {
  ima?: {
    AdDisplayContainer: new (
      container: HTMLElement,
      video: HTMLVideoElement
    ) => ImaAdDisplayContainer;
    AdsLoader: new (container: ImaAdDisplayContainer) => ImaAdsLoader;
    AdsRequest: new () => ImaAdsRequest;
    AdsRenderingSettings: new () => {
      restoreCustomPlaybackStateOnAdBreakComplete?: boolean;
      useStyledLinearAds?: boolean;
      uiElements?: unknown[];
    };
    AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: string } };
    AdErrorEvent: { Type: { AD_ERROR: string } };
    AdEvent: {
      Type: {
        STARTED: string;
        COMPLETE: string;
        ALL_ADS_COMPLETED: string;
        SKIPPED: string;
        CONTENT_RESUME_REQUESTED: string;
      };
    };
    ViewMode: { FULLSCREEN: unknown; NORMAL: unknown };
    UiElements: { AD_ATTRIBUTION: unknown; COUNTDOWN: unknown };
    settings?: {
      setDisableCustomPlaybackForIOS10Plus?: (val: boolean) => void;
    };
  };
}

function getGoogleIma(): GoogleImaGlobal['ima'] | null {
  if (typeof window === 'undefined') return null;
  const g = (window as unknown as { google?: GoogleImaGlobal }).google;
  return g?.ima ?? null;
}

export function GoogleImaVideoStage({
  format,
  sessionKey,
  muted,
  paused,
  onStarted,
  onProgress,
  onCompleted,
  onSkipped,
  onFallback,
}: GoogleImaVideoStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const adContainerRef = useRef<HTMLDivElement | null>(null);
  const adsManagerRef = useRef<ImaAdsManager | null>(null);

  const callbacksRef = useRef({
    onStarted,
    onProgress,
    onCompleted,
    onSkipped,
    onFallback,
  });
  callbacksRef.current = {
    onStarted,
    onProgress,
    onCompleted,
    onSkipped,
    onFallback,
  };

  // Sync mute state live into Google IMA AdsManager + underlying video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
    try {
      adsManagerRef.current?.setVolume(muted ? 0 : 1);
    } catch {
      // ignore before adsManager init
    }
  }, [muted]);

  // Sync pause/resume when early-exit confirmation dialog is shown
  useEffect(() => {
    const manager = adsManagerRef.current;
    if (!manager) return;
    try {
      if (paused) {
        manager.pause();
      } else {
        manager.resume();
      }
    } catch {
      // ignore if ad already completed
    }
  }, [paused]);

  useEffect(() => {
    let cancelled = false;
    let started = false;
    let finished = false;
    let adDuration = 10;
    let pollTimer: number | null = null;
    let sdkWaitTimer: number | null = null;
    let startTimeoutTimer: number | null = null;
    let adDisplayContainer: ImaAdDisplayContainer | null = null;
    let adsLoader: ImaAdsLoader | null = null;
    let adsManager: ImaAdsManager | null = null;

    const triggerFallback = () => {
      if (cancelled || finished || started) return;
      finished = true;
      callbacksRef.current.onFallback();
    };

    const handleResize = () => {
      if (!adsManager || !stageRef.current) return;
      const ima = getGoogleIma();
      if (!ima) return;
      const w = Math.max(stageRef.current.clientWidth, 320);
      const h = Math.max(stageRef.current.clientHeight, 320);
      try {
        adsManager.resize(w, h, ima.ViewMode.FULLSCREEN);
      } catch {
        // ignore resize errors
      }
    };

    const bootIma = () => {
      if (cancelled || finished) return;
      const ima = getGoogleIma();
      const stageEl = stageRef.current;
      const videoEl = videoRef.current;
      const adContainerEl = adContainerRef.current;

      if (!ima || !stageEl || !videoEl || !adContainerEl) {
        triggerFallback();
        return;
      }

      try {
        ima.settings?.setDisableCustomPlaybackForIOS10Plus?.(true);
        videoEl.muted = true;
        videoEl.playsInline = true;

        adDisplayContainer = new ima.AdDisplayContainer(adContainerEl, videoEl);
        adDisplayContainer.initialize();

        adsLoader = new ima.AdsLoader(adDisplayContainer);

        adsLoader.addEventListener(
          ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED,
          (loadedEvent: unknown) => {
            if (cancelled || finished) return;
            try {
              const ev = loadedEvent as {
                getAdsManager: (
                  video: HTMLVideoElement,
                  settings: Record<string, unknown>
                ) => ImaAdsManager;
              };
              const settings = new ima.AdsRenderingSettings();
              settings.restoreCustomPlaybackStateOnAdBreakComplete = true;
              settings.useStyledLinearAds = true;
              settings.uiElements = [
                ima.UiElements.AD_ATTRIBUTION,
                ima.UiElements.COUNTDOWN,
              ];

              adsManager = ev.getAdsManager(
                videoEl,
                settings as unknown as Record<string, unknown>
              );
              adsManagerRef.current = adsManager;

              adsManager.addEventListener(
                ima.AdErrorEvent.Type.AD_ERROR,
                () => {
                  triggerFallback();
                }
              );

              adsManager.addEventListener(
                ima.AdEvent.Type.STARTED,
                (adEv?: unknown) => {
                  if (cancelled || finished) return;
                  started = true;
                  if (startTimeoutTimer !== null) {
                    window.clearTimeout(startTimeoutTimer);
                    startTimeoutTimer = null;
                  }

                  let title = 'Google AdMob Test Video Ad';
                  let duration = 10;
                  try {
                    const adObj = (
                      adEv as {
                        getAd?: () => {
                          getTitle?: () => string;
                          getDuration?: () => number;
                        };
                      }
                    )?.getAd?.();
                    if (adObj?.getTitle?.()) {
                      title = adObj.getTitle();
                    }
                    const d = adObj?.getDuration?.();
                    if (typeof d === 'number' && Number.isFinite(d) && d > 0) {
                      duration = Math.ceil(d);
                    }
                  } catch {
                    // keep defaults
                  }
                  adDuration = duration;

                  const rem = Math.max(
                    0,
                    Math.ceil(adsManager?.getRemainingTime() ?? duration)
                  );
                  callbacksRef.current.onStarted({
                    title,
                    duration: adDuration,
                    remaining: rem || adDuration,
                  });

                  pollTimer = window.setInterval(() => {
                    if (cancelled || finished || !adsManager) return;
                    try {
                      const rawRem = adsManager.getRemainingTime();
                      if (typeof rawRem === 'number' && rawRem >= 0) {
                        callbacksRef.current.onProgress(
                          Math.ceil(rawRem),
                          adDuration
                        );
                      }
                    } catch {
                      // ignore
                    }
                  }, 250);
                }
              );

              const finishComplete = () => {
                if (cancelled || finished) return;
                finished = true;
                if (pollTimer !== null) {
                  window.clearInterval(pollTimer);
                  pollTimer = null;
                }
                callbacksRef.current.onProgress(0, adDuration);
                callbacksRef.current.onCompleted();
              };

              adsManager.addEventListener(
                ima.AdEvent.Type.COMPLETE,
                finishComplete
              );
              adsManager.addEventListener(
                ima.AdEvent.Type.ALL_ADS_COMPLETED,
                finishComplete
              );
              adsManager.addEventListener(ima.AdEvent.Type.SKIPPED, () => {
                if (cancelled || finished) return;
                finished = true;
                if (pollTimer !== null) {
                  window.clearInterval(pollTimer);
                  pollTimer = null;
                }
                if (callbacksRef.current.onSkipped) {
                  callbacksRef.current.onSkipped();
                } else {
                  callbacksRef.current.onCompleted();
                }
              });

              const w = Math.max(stageEl.clientWidth, 320);
              const h = Math.max(stageEl.clientHeight, 320);
              adsManager.init(w, h, ima.ViewMode.FULLSCREEN);
              adsManager.setVolume(muted ? 0 : 1);
              adsManager.start();
            } catch {
              triggerFallback();
            }
          }
        );

        adsLoader.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, () => {
          triggerFallback();
        });

        const adsRequest = new ima.AdsRequest();
        adsRequest.adTagUrl = buildGoogleTestVastTagUrl(format, Date.now());
        adsRequest.linearAdSlotWidth = Math.max(stageEl.clientWidth, 360);
        adsRequest.linearAdSlotHeight = Math.max(stageEl.clientHeight, 640);
        adsRequest.nonLinearAdSlotWidth = Math.max(stageEl.clientWidth, 360);
        adsRequest.nonLinearAdSlotHeight = 150;
        adsRequest.setAdWillAutoPlay?.(true);
        adsRequest.setAdWillPlayMuted?.(true);

        adsLoader.requestAds(adsRequest);

        // If Google DoubleClick VAST fails to start within 5s (e.g. ad blocker), fall back seamlessly
        startTimeoutTimer = window.setTimeout(() => {
          if (!started && !finished) {
            triggerFallback();
          }
        }, 5000);
      } catch {
        triggerFallback();
      }
    };

    window.addEventListener('resize', handleResize);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(stageRef.current);
    }

    // Wait briefly if ima3.js async script is still finishing download
    let attempts = 0;
    const waitForSdk = () => {
      if (cancelled) return;
      if (getGoogleIma()) {
        bootIma();
        return;
      }
      attempts += 1;
      if (attempts >= 20) {
        triggerFallback();
        return;
      }
      sdkWaitTimer = window.setTimeout(waitForSdk, 150);
    };
    waitForSdk();

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (sdkWaitTimer !== null) window.clearTimeout(sdkWaitTimer);
      if (startTimeoutTimer !== null) window.clearTimeout(startTimeoutTimer);
      adsManagerRef.current = null;
      try {
        adsManager?.destroy();
      } catch {
        // ignore
      }
      try {
        adsLoader?.destroy();
      } catch {
        // ignore
      }
      try {
        adDisplayContainer?.destroy();
      } catch {
        // ignore
      }
    };
  }, [format, sessionKey]);

  return (
    <div
      ref={stageRef}
      data-testid={`google-ima-stage-${format}`}
      className="relative w-full h-full bg-black overflow-hidden"
    >
      <video
        ref={videoRef}
        playsInline
        muted
        className="w-full h-full object-contain bg-black"
      />
      <div
        ref={adContainerRef}
        className="absolute inset-0 z-10 w-full h-full"
      />
    </div>
  );
}
