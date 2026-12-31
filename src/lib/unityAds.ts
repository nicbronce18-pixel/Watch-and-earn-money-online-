export const UNITY_INTERSTITIAL_COOLDOWN_MS = 45_000;

export const UNITY_ADS_CONFIG = {
  appName: 'Watch and earn money online',
  packageName: 'com.earningapp.app',
  gameId: '800556992',
  admobAppId: 'ca-app-pub-6289088671754250~6217043961',
  rewardedPlacementId: 'BP_Rewarded_Android',
  interstitialPlacementId: 'BP_Interstitial_Android',
  testMode: false,
  interstitialCooldownMs: UNITY_INTERSTITIAL_COOLDOWN_MS,
  appCreator24WebUrl:
    'https://ais-pre-tcho5swsoemmd2erwggycr-463682444278.asia-east1.run.app',
  appCreator24AppUrl: 'https://www.appcreator24.com/app4278304-sxvj15',
  androidFirebaseProjectId: 'watch-and-earn-money-onl-11bb9',
} as const;

export const REWARDED_PLACEMENT_IDS = new Set<string>([
  UNITY_ADS_CONFIG.rewardedPlacementId,
  'Rewarded_Android',
]);

export function isRewardedPlacementId(placementId?: string): boolean {
  return Boolean(placementId && REWARDED_PLACEMENT_IDS.has(placementId));
}

export type UnityAdsRuntime = 'android-bridge' | 'appcreator24' | 'web';

interface AppCreator24Bridge {
  showRewardedAd?: () => void;
  showInterstitialAd?: () => void;
}

interface AndroidUnityBridge {
  initializeUnityAds?: (gameId?: string, testMode?: boolean) => void;
  loadRewardedAd?: (placementId?: string) => void;
  isRewardedAdReady?: () => boolean;
  showRewardedAd?: (gameId?: string, placementId?: string) => void;
  showInterstitialAd?: (gameId?: string, placementId?: string) => void;
}

interface AndroidAdsBridge {
  loadRewardedAd?: (placementId?: string) => void;
  showRewardedAd?: (placementId?: string) => void;
  showInterstitialAd?: (placementId?: string) => void;
}

interface UnityAdsWindowLike {
  AppCreator24?: AppCreator24Bridge;
  Android?: AndroidUnityBridge;
  AndroidAds?: AndroidAdsBridge;
  navigator?: { userAgent?: string };
  onAdReady?: () => void;
  onAdUnavailable?: () => void;
  onAdDismissed?: () => void;
  onRewardGranted?: (amount?: number) => void;
  onInterstitialClosed?: () => void;
  onUnityAdCompleted?: (placementId?: string) => void;
  onUnityAdFailed?: (errorMessage?: string) => void;
}

export function detectUnityAdsRuntime(win?: unknown): UnityAdsRuntime {
  const target = (win ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  if (
    target?.AppCreator24?.showRewardedAd ||
    target?.AppCreator24?.showInterstitialAd ||
    target?.Android?.showRewardedAd ||
    target?.Android?.showInterstitialAd ||
    target?.AndroidAds?.showRewardedAd ||
    target?.AndroidAds?.showInterstitialAd
  ) {
    return 'android-bridge';
  }

  const ua = target?.navigator?.userAgent || '';
  if (/;\s*wv\)|appcreator/i.test(ua)) {
    return 'appcreator24';
  }

  return 'web';
}

export function requestUnityRewardedPreload(targetWindow?: unknown): boolean {
  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  if (!win) return false;
  let requested = false;

  try {
    if (typeof win.Android?.initializeUnityAds === 'function') {
      win.Android.initializeUnityAds(
        UNITY_ADS_CONFIG.gameId,
        UNITY_ADS_CONFIG.testMode
      );
      requested = true;
    }
    if (typeof win.Android?.loadRewardedAd === 'function') {
      win.Android.loadRewardedAd(UNITY_ADS_CONFIG.rewardedPlacementId);
      requested = true;
    }
    if (typeof win.AndroidAds?.loadRewardedAd === 'function') {
      win.AndroidAds.loadRewardedAd(UNITY_ADS_CONFIG.rewardedPlacementId);
      requested = true;
    }
  } catch {
    // Ignore native bridge preload errors so callers can still show Retry UI
  }

  return requested;
}

export interface UnityRewardedResult {
  handled: boolean;
  earned: boolean;
  error?: string;
}

export async function tryShowUnityRewardedAd(
  targetWindow?: unknown,
  timeoutMs: number = 90_000,
  schemeTimeoutMs: number = 4_000
): Promise<UnityRewardedResult> {
  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  const runtime = detectUnityAdsRuntime(win);
  if (!win || runtime === 'web') {
    return { handled: false, earned: false };
  }

  return await new Promise<UnityRewardedResult>((resolve) => {
    let settled = false;

    const prevRewardGranted = win.onRewardGranted;
    const prevAdUnavailable = win.onAdUnavailable;
    const prevAdDismissed = win.onAdDismissed;
    const prevUnityCompleted = win.onUnityAdCompleted;
    const prevUnityFailed = win.onUnityAdFailed;

    const finish = (result: UnityRewardedResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (win.onRewardGranted === onRewardGranted) {
        win.onRewardGranted = prevRewardGranted;
      }
      if (win.onAdUnavailable === onAdUnavailable) {
        win.onAdUnavailable = prevAdUnavailable;
      }
      if (win.onAdDismissed === onAdDismissed) {
        win.onAdDismissed = prevAdDismissed;
      }
      if (win.onUnityAdCompleted === onUnityAdCompleted) {
        win.onUnityAdCompleted = prevUnityCompleted;
      }
      if (win.onUnityAdFailed === onUnityAdFailed) {
        win.onUnityAdFailed = prevUnityFailed;
      }
      resolve(result);
    };

    const onRewardGranted = () => {
      finish({ handled: true, earned: true });
    };

    const onAdUnavailable = () => {
      finish({ handled: false, earned: false });
    };

    const onAdDismissed = () => {
      finish({ handled: true, earned: false });
    };

    const onUnityAdCompleted = (placementId?: string) => {
      if (isRewardedPlacementId(placementId)) {
        finish({ handled: true, earned: true });
      } else {
        finish({ handled: true, earned: false });
      }
    };

    const onUnityAdFailed = (errorMessage?: string) => {
      finish({
        handled: false,
        earned: false,
        error: errorMessage || undefined,
      });
    };

    const timer = setTimeout(() => {
      finish({ handled: false, earned: false });
    }, timeoutMs);

    win.onRewardGranted = onRewardGranted;
    win.onAdUnavailable = onAdUnavailable;
    win.onAdDismissed = onAdDismissed;
    win.onUnityAdCompleted = onUnityAdCompleted;
    win.onUnityAdFailed = onUnityAdFailed;

    try {
      // 1. Direct AppCreator24 native JS bridge (called synchronously on click)
      if (typeof win.AppCreator24?.showRewardedAd === 'function') {
        win.AppCreator24.showRewardedAd();
        return;
      }

      // 2. Android JavaScript Bridge (Rewarded Video)
      if (typeof win.Android?.showRewardedAd === 'function') {
        win.Android.showRewardedAd(
          UNITY_ADS_CONFIG.gameId,
          UNITY_ADS_CONFIG.rewardedPlacementId
        );
        return;
      }

      // 3. Alternate AndroidAds JS Bridge (Rewarded Video)
      if (typeof win.AndroidAds?.showRewardedAd === 'function') {
        win.AndroidAds.showRewardedAd(UNITY_ADS_CONFIG.rewardedPlacementId);
        return;
      }

      // 4. Fallback: AppCreator24 Interstitial Bridge if Rewarded is unavailable
      if (typeof win.AppCreator24?.showInterstitialAd === 'function') {
        win.AppCreator24.showInterstitialAd();
        return;
      }

      // 5. Fallback: Android Interstitial Bridge if Rewarded is unavailable
      if (typeof win.Android?.showInterstitialAd === 'function') {
        win.Android.showInterstitialAd(
          UNITY_ADS_CONFIG.gameId,
          UNITY_ADS_CONFIG.interstitialPlacementId
        );
        return;
      }

      // Trigger native Unity Ads only through injected JavaScript bridges.
      finish({
        handled: false,
        earned: false,
        error:
          runtime === 'appcreator24'
            ? 'No rewarded ad ready yet. Please try again shortly.'
            : undefined,
      });
    } catch {
      finish({ handled: false, earned: false });
    }
  });
}

export async function tryShowUnityInterstitialAd(
  targetWindow?: unknown,
  timeoutMs: number = 30_000
): Promise<boolean> {
  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  if (
    typeof win?.AppCreator24?.showInterstitialAd !== 'function' &&
    typeof win?.Android?.showInterstitialAd !== 'function'
  ) {
    return false;
  }

  return await new Promise<boolean>((resolve) => {
    let settled = false;
    const prevClosed = win.onInterstitialClosed;
    const prevUnityCompleted = win.onUnityAdCompleted;
    const prevUnityFailed = win.onUnityAdFailed;

    const finish = (shown: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (win.onInterstitialClosed === onClosed) {
        win.onInterstitialClosed = prevClosed;
      }
      if (win.onUnityAdCompleted === onUnityAdCompleted) {
        win.onUnityAdCompleted = prevUnityCompleted;
      }
      if (win.onUnityAdFailed === onUnityAdFailed) {
        win.onUnityAdFailed = prevUnityFailed;
      }
      resolve(shown);
    };

    const onClosed = () => finish(true);
    const onUnityAdCompleted = () => finish(true);
    const onUnityAdFailed = () => finish(false);

    const timer = setTimeout(() => finish(false), timeoutMs);
    win.onInterstitialClosed = onClosed;
    win.onUnityAdCompleted = onUnityAdCompleted;
    win.onUnityAdFailed = onUnityAdFailed;

    try {
      if (typeof win.AppCreator24?.showInterstitialAd === 'function') {
        win.AppCreator24.showInterstitialAd();
        return;
      }
      win.Android?.showInterstitialAd?.(
        UNITY_ADS_CONFIG.gameId,
        UNITY_ADS_CONFIG.interstitialPlacementId
      );
    } catch {
      finish(false);
    }
  });
}

export function shouldShowInterstitial(params: {
  completedRewardedCount: number;
  lastShownAtMs: number;
  nowMs: number;
  cooldownMs?: number;
}): boolean {
  const {
    completedRewardedCount,
    lastShownAtMs,
    nowMs,
    cooldownMs = UNITY_INTERSTITIAL_COOLDOWN_MS,
  } = params;

  if (completedRewardedCount < 1) return false;
  if (lastShownAtMs <= 0) return true;
  if (completedRewardedCount % 2 !== 0) return false;
  return nowMs - lastShownAtMs >= cooldownMs;
}

/**
 * Listens globally for AppCreator24 / Android Unity Ads completion callbacks
 * so coins (+10 Coins) are credited even when the native ad completes outside
 * an active WatchAdsModal promise. Deduplicates back-to-back calls.
 */
export function registerGlobalRewardCallback(
  onRewardEarned: (placementId?: string) => void,
  targetWindow?: unknown,
  dedupWindowMs: number = 1500
): () => void {
  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  if (!win) {
    return () => {};
  }

  let lastCreditedAt = 0;
  const triggerOnce = (placementId?: string) => {
    const now = Date.now();
    if (now - lastCreditedAt < dedupWindowMs) {
      return;
    }
    lastCreditedAt = now;
    onRewardEarned(placementId);
  };

  const prevRewardGranted = win.onRewardGranted;
  const prevUnityCompleted = win.onUnityAdCompleted;

  const onRewardGranted = () => {
    triggerOnce(UNITY_ADS_CONFIG.rewardedPlacementId);
  };

  const onUnityAdCompleted = (placementId?: string) => {
    if (isRewardedPlacementId(placementId)) {
      triggerOnce(placementId);
    }
  };

  win.onRewardGranted = onRewardGranted;
  win.onUnityAdCompleted = onUnityAdCompleted;

  return () => {
    if (win.onRewardGranted === onRewardGranted) {
      win.onRewardGranted = prevRewardGranted;
    }
    if (win.onUnityAdCompleted === onUnityAdCompleted) {
      win.onUnityAdCompleted = prevUnityCompleted;
    }
  };
}

