export const UNITY_INTERSTITIAL_COOLDOWN_MS = 45_000;
export const APPCREATOR24_REWARDED_LINK = 'go:rewarded';
export const APPCREATOR24_INTERSTITIAL_LINK = 'go:interstitial';
export const APPCREATOR24_AD_SCHEME = 'appcreator24://showunityad';

export const UNITY_ADS_CONFIG = {
  gameId: '800556992',
  rewardedPlacementId: 'BP_Rewarded_Android',
  interstitialPlacementId: 'BP_Interstitial_Android',
  testMode: false,
  interstitialCooldownMs: UNITY_INTERSTITIAL_COOLDOWN_MS,
  appCreator24WebUrl:
    'https://ais-pre-tcho5swsoemmd2erwggycr-463682444278.asia-east1.run.app',
  appCreator24RewardedLink: APPCREATOR24_REWARDED_LINK,
  appCreator24InterstitialLink: APPCREATOR24_INTERSTITIAL_LINK,
} as const;

export type UnityAdsRuntime = 'android-bridge' | 'appcreator24' | 'web';

interface AndroidUnityBridge {
  showRewardedAd?: (gameId?: string, placementId?: string) => void;
  showInterstitialAd?: (gameId?: string, placementId?: string) => void;
}

interface UnityAdsWindowLike {
  Android?: AndroidUnityBridge;
  navigator?: { userAgent?: string };
  location?: { href?: string };
  onAdReady?: () => void;
  onAdUnavailable?: () => void;
  onAdDismissed?: () => void;
  onRewardGranted?: (amount?: number) => void;
  onInterstitialClosed?: () => void;
  onUnityAdCompleted?: (placementId?: string) => void;
  onUnityAdFailed?: (errorMessage?: string) => void;
}

export function buildAppCreator24UnityAdUrl(
  config: Pick<
    typeof UNITY_ADS_CONFIG,
    'gameId' | 'rewardedPlacementId' | 'interstitialPlacementId'
  > = UNITY_ADS_CONFIG
): string {
  const encodedParams =
    'gameId=' +
    encodeURIComponent(config.gameId) +
    '&rewarded=' +
    encodeURIComponent(config.rewardedPlacementId) +
    '&interstitial=' +
    encodeURIComponent(config.interstitialPlacementId);
  return `${APPCREATOR24_AD_SCHEME}?${encodedParams}`;
}

export function detectUnityAdsRuntime(win?: unknown): UnityAdsRuntime {
  const target = (win ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  if (target?.Android?.showRewardedAd || target?.Android?.showInterstitialAd) {
    return 'android-bridge';
  }

  const ua = target?.navigator?.userAgent || '';
  if (/;\s*wv\)|appcreator/i.test(ua)) {
    return 'appcreator24';
  }

  return 'web';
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
      if (placementId === UNITY_ADS_CONFIG.rewardedPlacementId) {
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

    const effectiveTimeout =
      runtime === 'appcreator24' ? schemeTimeoutMs : timeoutMs;
    const timer = setTimeout(() => {
      finish({ handled: false, earned: false });
    }, effectiveTimeout);

    win.onRewardGranted = onRewardGranted;
    win.onAdUnavailable = onAdUnavailable;
    win.onAdDismissed = onAdDismissed;
    win.onUnityAdCompleted = onUnityAdCompleted;
    win.onUnityAdFailed = onUnityAdFailed;

    try {
      // 1. AppCreator24 / Android JavaScript Bridge (Rewarded Video)
      if (typeof win.Android?.showRewardedAd === 'function') {
        win.Android.showRewardedAd(
          UNITY_ADS_CONFIG.gameId,
          UNITY_ADS_CONFIG.rewardedPlacementId
        );
        return;
      }

      // 2. Fallback: Interstitial Bridge if Rewarded is unavailable
      if (typeof win.Android?.showInterstitialAd === 'function') {
        win.Android.showInterstitialAd(
          UNITY_ADS_CONFIG.gameId,
          UNITY_ADS_CONFIG.interstitialPlacementId
        );
        return;
      }

      // 3. Fallback: AppCreator24 native section link (go:rewarded)
      if (runtime === 'appcreator24' && win.location) {
        win.location.href = UNITY_ADS_CONFIG.appCreator24RewardedLink;
        return;
      }

      finish({ handled: false, earned: false });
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

  if (typeof win?.Android?.showInterstitialAd !== 'function') {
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
