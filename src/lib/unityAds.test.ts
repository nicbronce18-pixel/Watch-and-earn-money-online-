import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectUnityAdsRuntime,
  registerGlobalRewardCallback,
  requestUnityRewardedPreload,
  shouldShowInterstitial,
  tryShowUnityInterstitialAd,
  tryShowUnityRewardedAd,
  UNITY_ADS_CONFIG,
} from './unityAds.ts';

test('UNITY_ADS_CONFIG defines configured Unity Game ID and BP Android placements', () => {
  assert.equal(UNITY_ADS_CONFIG.appName, 'Watch and earn money online');
  assert.equal(UNITY_ADS_CONFIG.packageName, 'com.earningapp.app');
  assert.equal(UNITY_ADS_CONFIG.gameId, '800556992');
  assert.equal(UNITY_ADS_CONFIG.admobAppId, 'ca-app-pub-6289088671754250~6217043961');
  assert.equal(UNITY_ADS_CONFIG.rewardedPlacementId, 'BP_Rewarded_Android');
  assert.equal(
    UNITY_ADS_CONFIG.interstitialPlacementId,
    'BP_Interstitial_Android'
  );
  assert.equal(UNITY_ADS_CONFIG.testMode, false);
  assert.match(UNITY_ADS_CONFIG.appCreator24WebUrl, /^https:\/\//);
});

test('detectUnityAdsRuntime distinguishes Android bridge, AppCreator24 WebView, and web', () => {
  assert.equal(detectUnityAdsRuntime({}), 'web');
  assert.equal(
    detectUnityAdsRuntime({ AppCreator24: { showRewardedAd: () => {} } }),
    'android-bridge'
  );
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
  assert.match(schemeResult.error || '', /No rewarded ad ready yet/i);
  assert.equal(appCreatorWin.location.href, 'https://example.com');

  let ac24CalledSync = false;
  let androidCalledWhenAc24Present = false;
  const ac24Win: {
    AppCreator24: { showRewardedAd: () => void };
    Android: { showRewardedAd: () => void };
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {
    AppCreator24: {
      showRewardedAd() {
        ac24CalledSync = true;
        setTimeout(
          () => ac24Win.onUnityAdCompleted?.('BP_Rewarded_Android'),
          5
        );
      },
    },
    Android: {
      showRewardedAd() {
        androidCalledWhenAc24Present = true;
      },
    },
  };
  const ac24Promise = tryShowUnityRewardedAd(ac24Win, 1000);
  assert.equal(ac24CalledSync, true);
  assert.equal(androidCalledWhenAc24Present, false);
  assert.deepEqual(await ac24Promise, { handled: true, earned: true });

  let ac24InterstitialFallback = false;
  const ac24InterstitialOnlyWin: {
    AppCreator24: { showInterstitialAd: () => void };
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {
    AppCreator24: {
      showInterstitialAd() {
        ac24InterstitialFallback = true;
        setTimeout(
          () =>
            ac24InterstitialOnlyWin.onUnityAdCompleted?.(
              'BP_Interstitial_Android'
            ),
          5
        );
      },
    },
  };
  assert.deepEqual(await tryShowUnityRewardedAd(ac24InterstitialOnlyWin, 1000), {
    handled: true,
    earned: false,
  });
  assert.equal(ac24InterstitialFallback, true);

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

test('registerGlobalRewardCallback credits once per rewarded completion and ignores interstitials', () => {
  const earned: Array<string | undefined> = [];
  const win: {
    onRewardGranted?: () => void;
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {};

  const cleanup = registerGlobalRewardCallback((p) => earned.push(p), win, 1000);

  // Interstitial must never credit coins
  win.onUnityAdCompleted?.('BP_Interstitial_Android');
  assert.equal(earned.length, 0);

  // Back-to-back onRewardGranted + onUnityAdCompleted(rewarded) must credit ONCE
  win.onRewardGranted?.();
  win.onUnityAdCompleted?.('BP_Rewarded_Android');
  assert.deepEqual(earned, ['BP_Rewarded_Android']);

  cleanup();
  assert.equal(win.onRewardGranted, undefined);
  assert.equal(win.onUnityAdCompleted, undefined);
});

test('requestUnityRewardedPreload initializes and preloads native bridges', () => {
  const events: string[] = [];
  const win = {
    Android: {
      initializeUnityAds: (g?: string, t?: boolean) =>
        events.push(`init:${g}:${t}`),
      loadRewardedAd: (p?: string) => events.push(`load:${p}`),
    },
    AndroidAds: {
      loadRewardedAd: (p?: string) => events.push(`ads-load:${p}`),
    },
  };

  assert.equal(requestUnityRewardedPreload(win), true);
  assert.deepEqual(events, [
    'init:800556992:false',
    'load:BP_Rewarded_Android',
    'ads-load:BP_Rewarded_Android',
  ]);
  assert.equal(requestUnityRewardedPreload({}), false);
});

test('AndroidAds bridge is detected and invoked for rewarded ads', async () => {
  const adsWin: {
    AndroidAds: { showRewardedAd: (p?: string) => void };
    onRewardGranted?: () => void;
  } = {
    AndroidAds: {
      showRewardedAd(p) {
        assert.equal(p, 'BP_Rewarded_Android');
        setTimeout(() => adsWin.onRewardGranted?.(), 5);
      },
    },
  };
  assert.equal(detectUnityAdsRuntime(adsWin), 'android-bridge');
  assert.deepEqual(await tryShowUnityRewardedAd(adsWin, 1000), {
    handled: true,
    earned: true,
  });
});

test('skipped/dismissed ads never grant rewards, and Rewarded_Android fallback grants on completion', async () => {
  const skippedWin: {
    Android: { showRewardedAd: () => void };
    onAdDismissed?: () => void;
  } = {
    Android: {
      showRewardedAd() {
        setTimeout(() => skippedWin.onAdDismissed?.(), 5);
      },
    },
  };
  assert.deepEqual(await tryShowUnityRewardedAd(skippedWin, 1000), {
    handled: true,
    earned: false,
  });

  const fallbackCompletedWin: {
    Android: { showRewardedAd: () => void };
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {
    Android: {
      showRewardedAd() {
        setTimeout(
          () => fallbackCompletedWin.onUnityAdCompleted?.('Rewarded_Android'),
          5
        );
      },
    },
  };
  assert.deepEqual(await tryShowUnityRewardedAd(fallbackCompletedWin, 1000), {
    handled: true,
    earned: true,
  });
});



