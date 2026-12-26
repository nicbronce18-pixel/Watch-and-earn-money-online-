import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAppCreator24UnityAdUrl,
  detectUnityAdsRuntime,
  shouldShowInterstitial,
  tryShowUnityInterstitialAd,
  tryShowUnityRewardedAd,
  UNITY_ADS_CONFIG,
} from './unityAds.ts';

test('UNITY_ADS_CONFIG defines configured Unity Game ID and BP Android placements', () => {
  assert.equal(UNITY_ADS_CONFIG.gameId, '800556992');
  assert.equal(UNITY_ADS_CONFIG.rewardedPlacementId, 'BP_Rewarded_Android');
  assert.equal(
    UNITY_ADS_CONFIG.interstitialPlacementId,
    'BP_Interstitial_Android'
  );
  assert.equal(UNITY_ADS_CONFIG.testMode, false);
  assert.equal(UNITY_ADS_CONFIG.appCreator24RewardedLink, 'go:rewarded');
  assert.equal(
    UNITY_ADS_CONFIG.appCreator24InterstitialLink,
    'go:interstitial'
  );
  assert.match(UNITY_ADS_CONFIG.appCreator24WebUrl, /^https:\/\//);
});

test('buildAppCreator24UnityAdUrl encodes gameId, rewarded, and interstitial placements', () => {
  assert.equal(
    buildAppCreator24UnityAdUrl(),
    'appcreator24://showunityad?gameId=800556992&rewarded=BP_Rewarded_Android&interstitial=BP_Interstitial_Android'
  );
});

test('detectUnityAdsRuntime distinguishes Android bridge, AppCreator24 WebView, and web', () => {
  assert.equal(detectUnityAdsRuntime({}), 'web');
  assert.equal(
    detectUnityAdsRuntime({ Android: { showRewardedAd: () => {} } }),
    'android-bridge'
  );
  assert.equal(
    detectUnityAdsRuntime({
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36' },
    }),
    'appcreator24'
  );
});

test('shouldShowInterstitial enforces cadence and cooldown', () => {
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 0,
      lastShownAtMs: 0,
      nowMs: 1000,
    }),
    false
  );
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 1,
      lastShownAtMs: 0,
      nowMs: 10_000,
    }),
    true
  );
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 2,
      lastShownAtMs: 10_000,
      nowMs: 20_000,
      cooldownMs: 45_000,
    }),
    false
  );
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 2,
      lastShownAtMs: 10_000,
      nowMs: 60_000,
      cooldownMs: 45_000,
    }),
    true
  );
});

test('Unity Ads bridge passes gameId and placementId and handles legacy + onUnityAd callbacks', async () => {
  const receivedArgs: Array<[string | undefined, string | undefined]> = [];

  const grantedWin: {
    Android: { showRewardedAd: (g?: string, p?: string) => void };
    onRewardGranted?: (amount?: number) => void;
  } = {
    Android: {
      showRewardedAd(g, p) {
        receivedArgs.push([g, p]);
        setTimeout(() => grantedWin.onRewardGranted?.(1), 5);
      },
    },
  };
  assert.deepEqual(await tryShowUnityRewardedAd(grantedWin, 1000), {
    handled: true,
    earned: true,
  });
  assert.deepEqual(receivedArgs[0], ['800556992', 'BP_Rewarded_Android']);

  const completedRewardedWin: {
    Android: { showRewardedAd: (g?: string, p?: string) => void };
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {
    Android: {
      showRewardedAd() {
        setTimeout(
          () => completedRewardedWin.onUnityAdCompleted?.('BP_Rewarded_Android'),
          5
        );
      },
    },
  };
  assert.deepEqual(await tryShowUnityRewardedAd(completedRewardedWin, 1000), {
    handled: true,
    earned: true,
  });

  const completedInterstitialWin: {
    Android: { showInterstitialAd: (g?: string, p?: string) => void };
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {
    Android: {
      showInterstitialAd(g, p) {
        receivedArgs.push([g, p]);
        setTimeout(
          () =>
            completedInterstitialWin.onUnityAdCompleted?.(
              'BP_Interstitial_Android'
            ),
          5
        );
      },
    },
  };
  assert.deepEqual(
    await tryShowUnityRewardedAd(completedInterstitialWin, 1000),
    { handled: true, earned: false }
  );
  assert.deepEqual(receivedArgs[1], ['800556992', 'BP_Interstitial_Android']);

  const failedWin: {
    Android: { showRewardedAd: (g?: string, p?: string) => void };
    onUnityAdFailed?: (msg?: string) => void;
  } = {
    Android: {
      showRewardedAd() {
        setTimeout(() => failedWin.onUnityAdFailed?.('No fill'), 5);
      },
    },
  };
  assert.deepEqual(await tryShowUnityRewardedAd(failedWin, 1000), {
    handled: false,
    earned: false,
    error: 'No fill',
  });

  const appCreatorWin: {
    navigator: { userAgent: string };
    location: { href: string };
  } = {
    navigator: { userAgent: 'AppCreator24 Android WebView' },
    location: { href: 'https://example.com' },
  };
  const schemeResult = await tryShowUnityRewardedAd(appCreatorWin, 1000, 20);
  assert.equal(schemeResult.handled, false);
  assert.equal(schemeResult.earned, false);
  assert.equal(appCreatorWin.location.href, 'go:rewarded');

  const interstitialWin: {
    Android: { showInterstitialAd: (g?: string, p?: string) => void };
    onInterstitialClosed?: () => void;
  } = {
    Android: {
      showInterstitialAd() {
        setTimeout(() => interstitialWin.onInterstitialClosed?.(), 5);
      },
    },
  };
  assert.equal(await tryShowUnityInterstitialAd(interstitialWin, 1000), true);
});
