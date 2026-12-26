import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectUnityAdsRuntime,
  registerUnityGameEventHooks,
  shouldShowInterstitial,
  triggerUnityAdForGameEvent,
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
  assert.match(schemeResult.error || '', /Native Unity Ads bridge/i);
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

test('Unity Ads runs on level_complete, game_win, and game_lose via hooks and same-origin messages', async () => {
  const calls: string[] = [];
  const listeners = new Map<string, Array<(event: unknown) => void>>();

  const mockWin: {
    AppCreator24: { showInterstitialAd: () => void };
    location: { origin: string };
    addEventListener: (type: string, fn: (event: unknown) => void) => void;
    removeEventListener: (type: string, fn: (event: unknown) => void) => void;
    onUnityAdCompleted?: (placementId?: string) => void;
    onLevelComplete?: () => Promise<boolean>;
    onGameWin?: () => Promise<boolean>;
    onGameLose?: () => Promise<boolean>;
  } = {
    AppCreator24: {
      showInterstitialAd() {
        calls.push('interstitial');
        setTimeout(
          () => mockWin.onUnityAdCompleted?.('BP_Interstitial_Android'),
          5
        );
      },
    },
    location: { origin: 'https://bluevault.example' },
    addEventListener(type, fn) {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    removeEventListener(type, fn) {
      const list = listeners.get(type) ?? [];
      listeners.set(
        type,
        list.filter((item) => item !== fn)
      );
    },
  };

  const cleanup = registerUnityGameEventHooks(mockWin);

  assert.equal(await mockWin.onLevelComplete?.(), true);
  assert.equal(await mockWin.onGameWin?.(), true);
  assert.equal(await mockWin.onGameLose?.(), true);
  assert.equal(calls.length, 3);

  // Cross-origin postMessage must be ignored
  for (const fn of listeners.get('message') ?? []) {
    fn({ origin: 'https://untrusted.example', data: { type: 'game_win' } });
  }
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(calls.length, 3);

  // Same-origin postMessage triggers Unity Ad
  for (const fn of listeners.get('message') ?? []) {
    fn({ origin: 'https://bluevault.example', data: { type: 'level_complete' } });
  }
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(calls.length, 4);

  // Fallback to rewarded bridge if only showRewardedAd is present
  let rewardedFallbackCalled = false;
  const rewardedOnlyWin: {
    AppCreator24: { showRewardedAd: () => void };
    onUnityAdCompleted?: (placementId?: string) => void;
  } = {
    AppCreator24: {
      showRewardedAd() {
        rewardedFallbackCalled = true;
        setTimeout(
          () => rewardedOnlyWin.onUnityAdCompleted?.('BP_Rewarded_Android'),
          5
        );
      },
    },
  };
  assert.equal(
    await triggerUnityAdForGameEvent('game_lose', rewardedOnlyWin, 1000),
    true
  );
  assert.equal(rewardedFallbackCalled, true);

  cleanup();
  assert.equal(mockWin.onLevelComplete, undefined);
  assert.equal(mockWin.onGameWin, undefined);
  assert.equal(mockWin.onGameLose, undefined);
});

