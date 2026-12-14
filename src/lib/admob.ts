export const DEFAULT_ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
export const DEFAULT_ADMOB_REWARDED_ID =
  'ca-app-pub-3940256099942544/5224354917';
export const DEFAULT_ADMOB_INTERSTITIAL_ID =
  'ca-app-pub-3940256099942544/1033173712';

export const ADMOB_TEST_PUBLISHER_PREFIX = 'ca-app-pub-3940256099942544/';
export const INTERSTITIAL_COOLDOWN_MS = 45_000;
export const INTERSTITIAL_SKIP_SECONDS = 5;

export const GOOGLE_TEST_REWARDED_VAST_BASE =
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_ad_samples&sz=640x480&cust_params=sample_ct%3Dlinear&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s';

export const GOOGLE_TEST_INTERSTITIAL_VAST_BASE =
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_preroll_skippable&sz=640x480&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s';

export function buildGoogleTestVastTagUrl(
  format: 'rewarded' | 'interstitial',
  correlator: number = Date.now()
): string {
  const base =
    format === 'rewarded'
      ? GOOGLE_TEST_REWARDED_VAST_BASE
      : GOOGLE_TEST_INTERSTITIAL_VAST_BASE;
  const safeCorrelator = Number.isFinite(correlator)
    ? Math.floor(Math.abs(correlator))
    : 1;
  return `${base}&correlator=${safeCorrelator}`;
}

function readEnvString(key: string): string | undefined {
  try {
    const meta = import.meta as unknown as {
      env?: Record<string, string | undefined>;
    };
    const val = meta?.env?.[key];
    return typeof val === 'string' && val.trim().length > 0
      ? val.trim()
      : undefined;
  } catch {
    return undefined;
  }
}

export function isValidAdMobUnitId(unitId: string): boolean {
  return /^ca-app-pub-\d{16}\/\d{10}$/.test(unitId.trim());
}

export function isOfficialAdMobTestUnitId(unitId: string): boolean {
  return (
    isValidAdMobUnitId(unitId) &&
    unitId.trim().startsWith(ADMOB_TEST_PUBLISHER_PREFIX)
  );
}

export function resolveAdMobUnitId(
  candidate: string | undefined,
  fallback: string
): string {
  if (candidate && isValidAdMobUnitId(candidate)) {
    return candidate.trim();
  }
  return fallback;
}

export const ADMOB_CONFIG = {
  appId: DEFAULT_ADMOB_APP_ID,
  rewardedAdUnitId: resolveAdMobUnitId(
    readEnvString('VITE_ADMOB_REWARDED_ID'),
    DEFAULT_ADMOB_REWARDED_ID
  ),
  interstitialAdUnitId: resolveAdMobUnitId(
    readEnvString('VITE_ADMOB_INTERSTITIAL_ID'),
    DEFAULT_ADMOB_INTERSTITIAL_ID
  ),
  interstitialCooldownMs: INTERSTITIAL_COOLDOWN_MS,
  interstitialSkipSeconds: INTERSTITIAL_SKIP_SECONDS,
} as const;

export type AdMobRuntime =
  | 'capacitor'
  | 'android-bridge'
  | 'ios-bridge'
  | 'web-test-player';

interface CapacitorAdMobPlugin {
  prepareRewardVideoAd?: (opts: {
    adId: string;
    isTesting?: boolean;
  }) => Promise<unknown>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number } | void>;
  prepareInterstitial?: (opts: {
    adId: string;
    isTesting?: boolean;
  }) => Promise<unknown>;
  showInterstitial?: () => Promise<unknown>;
}

interface AndroidAdMobBridge {
  showRewardedAd?: (adUnitId: string) => Promise<boolean> | boolean;
  showInterstitialAd?: (adUnitId: string) => Promise<boolean> | boolean;
}

interface AdMobWindowLike {
  Capacitor?: {
    Plugins?: {
      AdMob?: CapacitorAdMobPlugin;
    };
  };
  AndroidAdMob?: AndroidAdMobBridge;
  webkit?: {
    messageHandlers?: {
      admob?: {
        postMessage?: (payload: Record<string, unknown>) => void;
      };
    };
  };
}

export function detectAdMobRuntime(win?: unknown): AdMobRuntime {
  const target = (win ??
    (typeof window !== 'undefined' ? window : undefined)) as
    | AdMobWindowLike
    | undefined;

  if (!target) return 'web-test-player';
  if (target.Capacitor?.Plugins?.AdMob) return 'capacitor';
  if (target.AndroidAdMob) return 'android-bridge';
  if (target.webkit?.messageHandlers?.admob?.postMessage) return 'ios-bridge';
  return 'web-test-player';
}

export interface NativeRewardedResult {
  handledByNative: boolean;
  earned: boolean;
}

export async function tryShowNativeRewardedAd(
  adUnitId: string = ADMOB_CONFIG.rewardedAdUnitId
): Promise<NativeRewardedResult> {
  if (typeof window === 'undefined') {
    return { handledByNative: false, earned: false };
  }
  const win = window as unknown as AdMobWindowLike;
  const isTesting = isOfficialAdMobTestUnitId(adUnitId);

  try {
    const capAdMob = win.Capacitor?.Plugins?.AdMob;
    if (capAdMob?.prepareRewardVideoAd && capAdMob?.showRewardVideoAd) {
      await capAdMob.prepareRewardVideoAd({ adId: adUnitId, isTesting });
      await capAdMob.showRewardVideoAd();
      return { handledByNative: true, earned: true };
    }

    if (win.AndroidAdMob?.showRewardedAd) {
      const earned = Boolean(await win.AndroidAdMob.showRewardedAd(adUnitId));
      return { handledByNative: true, earned };
    }
  } catch {
    return { handledByNative: false, earned: false };
  }

  return { handledByNative: false, earned: false };
}

export async function tryShowNativeInterstitialAd(
  adUnitId: string = ADMOB_CONFIG.interstitialAdUnitId
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as AdMobWindowLike;
  const isTesting = isOfficialAdMobTestUnitId(adUnitId);

  try {
    const capAdMob = win.Capacitor?.Plugins?.AdMob;
    if (capAdMob?.prepareInterstitial && capAdMob?.showInterstitial) {
      await capAdMob.prepareInterstitial({ adId: adUnitId, isTesting });
      await capAdMob.showInterstitial();
      return true;
    }

    if (win.AndroidAdMob?.showInterstitialAd) {
      await win.AndroidAdMob.showInterstitialAd(adUnitId);
      return true;
    }
  } catch {
    return false;
  }

  return false;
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
    cooldownMs = INTERSTITIAL_COOLDOWN_MS,
  } = params;

  if (completedRewardedCount < 1) return false;
  if (lastShownAtMs <= 0) return true;
  if (completedRewardedCount % 2 !== 0) return false;
  return nowMs - lastShownAtMs >= cooldownMs;
}

export interface InterstitialCreative {
  id: string;
  advertiser: string;
  headline: string;
  description: string;
  ctaLabel: string;
  imageUrl: string;
}

export const ADMOB_INTERSTITIAL_CREATIVES: InterstitialCreative[] = [
  {
    id: 'interstitial-mobility',
    advertiser: 'VeloCity Mobility',
    headline: 'Ride Electric Across the City',
    description:
      'Discover zero-emission urban commuters with fast swap batteries and smart lock protection.',
    ctaLabel: 'Explore Models',
    imageUrl: '/src/assets/images/ad_banner_mobility_1796697765891.jpg',
  },
  {
    id: 'interstitial-travel',
    advertiser: 'Aurelia Retreats',
    headline: 'Weekend Lakefront Glass Villas',
    description:
      'Private hillside getaways with instant booking confirmation and flexible cancellation.',
    ctaLabel: 'View Stays',
    imageUrl: '/src/assets/images/ad_banner_travel_1796697766472.jpg',
  },
  {
    id: 'interstitial-audio',
    advertiser: 'Nordic Acoustic',
    headline: 'Studio-Grade Adaptive Noise Cancelling',
    description:
      '48 hours of lossless wireless playback engineered in lightweight cobalt aluminum.',
    ctaLabel: 'Learn More',
    imageUrl: '/src/assets/images/ad_banner_audio_1796697766992.jpg',
  },
];
