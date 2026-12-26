export const UNITY_INTERSTITIAL_COOLDOWN_MS = 45_000;

export const UNITY_ADS_CONFIG = {
  gameId: '800556992',
  rewardedPlacementId: 'BP_Rewarded_Android',
  interstitialPlacementId: 'BP_Interstitial_Android',
  testMode: false,
  interstitialCooldownMs: UNITY_INTERSTITIAL_COOLDOWN_MS,
  appCreator24WebUrl:
    'https://ais-pre-tcho5swsoemmd2erwggycr-463682444278.asia-east1.run.app',
} as const;

export type UnityAdsRuntime = 'android-bridge' | 'appcreator24' | 'web';

interface AppCreator24Bridge {
  showRewardedAd?: () => void;
  showInterstitialAd?: () => void;
}

interface AndroidUnityBridge {
  showRewardedAd?: (gameId?: string, placementId?: string) => void;
  showInterstitialAd?: (gameId?: string, placementId?: string) => void;
}

export type GameAdEvent = 'level_complete' | 'game_win' | 'game_lose';

interface UnityAdsWindowLike {
  AppCreator24?: AppCreator24Bridge;
  Android?: AndroidUnityBridge;
  navigator?: { userAgent?: string };
  location?: { origin?: string };
  addEventListener?: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener?: (type: string, listener: (event: unknown) => void) => void;
  onAdReady?: () => void;
  onAdUnavailable?: () => void;
  onAdDismissed?: () => void;
  onRewardGranted?: (amount?: number) => void;
  onInterstitialClosed?: () => void;
  onUnityAdCompleted?: (placementId?: string) => void;
  onUnityAdFailed?: (errorMessage?: string) => void;
  onLevelComplete?: () => Promise<boolean>;
  onGameWin?: () => Promise<boolean>;
  onGameLose?: () => Promise<boolean>;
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
    target?.Android?.showInterstitialAd
  ) {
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

      // 3. Fallback: Interstitial Bridge if Rewarded is unavailable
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
            ? 'Native Unity Ads bridge not detected in this WebView. Use window.AppCreator24.showRewardedAd() or configure Unity Ads directly in your AppCreator24 Ads settings.'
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

const VALID_GAME_AD_EVENTS = new Set<string>([
  'level_complete',
  'game_win',
  'game_lose',
]);

let gameEventAdInFlight = false;

export function isGameAdEvent(value: unknown): value is GameAdEvent {
  return typeof value === 'string' && VALID_GAME_AD_EVENTS.has(value);
}

/**
 * Triggers a Unity interstitial ad (BP_Interstitial_Android) when a game ends
 * a level or match (level_complete, game_win, game_lose).
 */
export async function triggerUnityAdForGameEvent(
  event: GameAdEvent,
  targetWindow?: unknown,
  timeoutMs: number = 30_000
): Promise<boolean> {
  if (!isGameAdEvent(event) || gameEventAdInFlight) {
    return false;
  }

  gameEventAdInFlight = true;
  try {
    const shownInterstitial = await tryShowUnityInterstitialAd(
      targetWindow,
      timeoutMs
    );
    if (shownInterstitial) return true;

    const win = (targetWindow ??
      (typeof window !== 'undefined' ? window : undefined)) as
      | UnityAdsWindowLike
      | undefined;

    if (
      typeof win?.AppCreator24?.showInterstitialAd !== 'function' &&
      typeof win?.Android?.showInterstitialAd !== 'function' &&
      (typeof win?.AppCreator24?.showRewardedAd === 'function' ||
        typeof win?.Android?.showRewardedAd === 'function')
    ) {
      const rewardedResult = await tryShowUnityRewardedAd(
        targetWindow,
        timeoutMs
      );
      return rewardedResult.handled;
    }

    return false;
  } finally {
    gameEventAdInFlight = false;
  }
}

/**
 * Registers global window callbacks and same-origin event listeners so an
 * Android/AppCreator24 WebView or embedded game can trigger Unity Ads on
 * level complete, game win, or game lose without any custom URL schemes.
 */
export function registerUnityGameEventHooks(
  targetWindow?: unknown
): () => void {
  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityAdsWindowLike
    | undefined;

  if (!win) {
    return () => {};
  }

  const prevLevelComplete = win.onLevelComplete;
  const prevGameWin = win.onGameWin;
  const prevGameLose = win.onGameLose;

  const onLevelComplete = () => triggerUnityAdForGameEvent('level_complete', win);
  const onGameWin = () => triggerUnityAdForGameEvent('game_win', win);
  const onGameLose = () => triggerUnityAdForGameEvent('game_lose', win);

  win.onLevelComplete = onLevelComplete;
  win.onGameWin = onGameWin;
  win.onGameLose = onGameLose;

  const onMessage = (rawEvent: unknown) => {
    const event = rawEvent as {
      origin?: string;
      data?: unknown;
    } | null;
    if (!event) return;

    const expectedOrigin = win.location?.origin;
    if (
      expectedOrigin &&
      event.origin &&
      event.origin !== expectedOrigin
    ) {
      return;
    }

    const payload = event.data;
    const type =
      typeof payload === 'string'
        ? payload
        : payload && typeof payload === 'object'
          ? (payload as { type?: unknown; event?: unknown }).type ??
            (payload as { type?: unknown; event?: unknown }).event
          : undefined;

    if (isGameAdEvent(type)) {
      void triggerUnityAdForGameEvent(type, win);
    }
  };

  const onCustomEvent = (rawEvent: unknown) => {
    const detail = (rawEvent as { detail?: { event?: unknown; type?: unknown } } | null)
      ?.detail;
    const type = detail?.event ?? detail?.type;
    if (isGameAdEvent(type)) {
      void triggerUnityAdForGameEvent(type, win);
    }
  };

  win.addEventListener?.('message', onMessage);
  win.addEventListener?.('unity-ad-game-event', onCustomEvent);

  return () => {
    if (win.onLevelComplete === onLevelComplete) {
      win.onLevelComplete = prevLevelComplete;
    }
    if (win.onGameWin === onGameWin) {
      win.onGameWin = prevGameWin;
    }
    if (win.onGameLose === onGameLose) {
      win.onGameLose = prevGameLose;
    }
    win.removeEventListener?.('message', onMessage);
    win.removeEventListener?.('unity-ad-game-event', onCustomEvent);
  };
}

