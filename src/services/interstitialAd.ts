import { UNITY_ADS_CONFIG } from '../lib/unityAds.ts';

export const INTERSTITIAL_PLACEMENT_ID = 'Interstitial_Android';

let isInterstitialReady = false;

interface InterstitialBridgeWindow {
  AndroidAds?: {
    loadInterstitialAd?: (placementId: string) => void;
    showInterstitialAd?: (placementId: string) => void;
  };
  AppCreator24?: {
    showInterstitialAd?: () => void;
  };
  Android?: {
    showInterstitialAd?: (gameId?: string, placementId?: string) => void;
  };
}

export interface ShowInterstitialOptions {
  onClosed?: () => void;
  onFailed?: (reason: string) => void;
  placementId?: string;
  targetWindow?: unknown;
  fallbackDelayMs?: number;
}

function getTargetWindow(targetWindow?: unknown): InterstitialBridgeWindow | undefined {
  return (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | InterstitialBridgeWindow
    | undefined;
}

export function isInterstitialAdReady(): boolean {
  return isInterstitialReady;
}

export function resetInterstitialStateForTests(): void {
  isInterstitialReady = false;
}

export function loadInterstitialAd(
  placementId: string = INTERSTITIAL_PLACEMENT_ID,
  targetWindow?: unknown,
  fallbackDelayMs: number = 1000
): Promise<boolean> {
  const win = getTargetWindow(targetWindow);

  return new Promise((resolve) => {
    try {
      if (typeof win?.AndroidAds?.loadInterstitialAd === 'function') {
        win.AndroidAds.loadInterstitialAd(placementId);
        isInterstitialReady = true;
        resolve(true);
        return;
      }

      if (
        typeof win?.AppCreator24?.showInterstitialAd === 'function' ||
        typeof win?.Android?.showInterstitialAd === 'function'
      ) {
        isInterstitialReady = true;
        resolve(true);
        return;
      }
    } catch {
      isInterstitialReady = false;
      resolve(false);
      return;
    }

    setTimeout(() => {
      isInterstitialReady = true;
      resolve(true);
    }, fallbackDelayMs);
  });
}

export function showInterstitialAd({
  onClosed,
  onFailed,
  placementId = INTERSTITIAL_PLACEMENT_ID,
  targetWindow,
  fallbackDelayMs = 1500,
}: ShowInterstitialOptions = {}): void {
  if (!isInterstitialReady) {
    onFailed?.('Ad not ready');
    return;
  }

  isInterstitialReady = false;
  const win = getTargetWindow(targetWindow);

  try {
    if (typeof win?.AndroidAds?.showInterstitialAd === 'function') {
      win.AndroidAds.showInterstitialAd(placementId);
      onClosed?.();
      return;
    }

    if (typeof win?.AppCreator24?.showInterstitialAd === 'function') {
      win.AppCreator24.showInterstitialAd();
      onClosed?.();
      return;
    }

    if (typeof win?.Android?.showInterstitialAd === 'function') {
      win.Android.showInterstitialAd(
        UNITY_ADS_CONFIG.gameId,
        UNITY_ADS_CONFIG.interstitialPlacementId
      );
      onClosed?.();
      return;
    }
  } catch {
    onFailed?.('Failed to show interstitial ad');
    return;
  }

  setTimeout(() => {
    onClosed?.();
    void loadInterstitialAd(placementId, targetWindow, fallbackDelayMs);
  }, fallbackDelayMs);
}
