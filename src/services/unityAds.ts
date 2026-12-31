import { UNITY_ADS_CONFIG } from '../lib/unityAds.ts';

export const GAME_ID_ANDROID = UNITY_ADS_CONFIG.gameId;
// Replace when configuring an iOS Unity Ads project in Unity Cloud Dashboard
export const GAME_ID_IOS = '';

let isInitialized = false;

interface UnityInitWindowLike {
  Android?: {
    initializeUnityAds?: (gameId: string, isTestMode: boolean) => void;
  };
  navigator?: { userAgent?: string };
}

export function getUnityGameId(targetWindow?: unknown): string {
  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityInitWindowLike
    | undefined;
  const ua = win?.navigator?.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua) && GAME_ID_IOS) {
    return GAME_ID_IOS;
  }
  return GAME_ID_ANDROID;
}

export function initializeUnityAds(
  isTestMode: boolean = false,
  targetWindow?: unknown
): { initialized: boolean; gameId: string; testMode: boolean } {
  const gameId = getUnityGameId(targetWindow);
  if (isInitialized) {
    return { initialized: true, gameId, testMode: isTestMode };
  }

  const win = (targetWindow ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | UnityInitWindowLike
    | undefined;

  if (typeof win?.Android?.initializeUnityAds === 'function') {
    win.Android.initializeUnityAds(gameId, isTestMode);
  }

  isInitialized = true;
  return { initialized: true, gameId, testMode: isTestMode };
}

export function isUnityAdsInitialized(): boolean {
  return isInitialized;
}

export function resetUnityAdsInitForTests(): void {
  isInitialized = false;
}
