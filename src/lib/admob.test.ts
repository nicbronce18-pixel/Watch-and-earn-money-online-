import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMOB_CONFIG,
  buildGoogleTestVastTagUrl,
  DEFAULT_ADMOB_INTERSTITIAL_ID,
  DEFAULT_ADMOB_REWARDED_ID,
  detectAdMobRuntime,
  isOfficialAdMobTestUnitId,
  isValidAdMobUnitId,
  resolveAdMobUnitId,
  shouldShowInterstitial,
} from './admob.ts';

test('buildGoogleTestVastTagUrl builds official Google DoubleClick VAST test URLs', () => {
  const rewardedUrl = buildGoogleTestVastTagUrl('rewarded', 98765);
  assert.ok(rewardedUrl.startsWith('https://pubads.g.doubleclick.net/gampad/ads?'));
  assert.ok(rewardedUrl.includes('single_ad_samples'));
  assert.ok(rewardedUrl.endsWith('&correlator=98765'));

  const interstitialUrl = buildGoogleTestVastTagUrl('interstitial', 54321);
  assert.ok(interstitialUrl.includes('single_preroll_skippable'));
  assert.ok(interstitialUrl.endsWith('&correlator=54321'));
});

test('AdMob config defaults to exact official test rewarded and interstitial IDs', () => {
  assert.equal(
    ADMOB_CONFIG.rewardedAdUnitId,
    'ca-app-pub-3940256099942544/5224354917'
  );
  assert.equal(
    ADMOB_CONFIG.interstitialAdUnitId,
    'ca-app-pub-3940256099942544/1033173712'
  );
  assert.equal(isOfficialAdMobTestUnitId(DEFAULT_ADMOB_REWARDED_ID), true);
  assert.equal(isOfficialAdMobTestUnitId(DEFAULT_ADMOB_INTERSTITIAL_ID), true);
});

test('isValidAdMobUnitId validates AdMob format and rejects invalid strings', () => {
  assert.equal(
    isValidAdMobUnitId('ca-app-pub-3940256099942544/5224354917'),
    true
  );
  assert.equal(
    isValidAdMobUnitId('ca-app-pub-1234567890123456/0987654321'),
    true
  );
  assert.equal(isValidAdMobUnitId('invalid-ad-id'), false);
  assert.equal(isValidAdMobUnitId('ca-app-pub-3940256099942544~3347511713'), false);
  assert.equal(
    resolveAdMobUnitId('bad-value', DEFAULT_ADMOB_REWARDED_ID),
    DEFAULT_ADMOB_REWARDED_ID
  );
});

test('shouldShowInterstitial triggers on first completed rewarded ad and respects cadence + cooldown', () => {
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 0,
      lastShownAtMs: 0,
      nowMs: 1000,
    }),
    false
  );

  // First completed rewarded ad triggers interstitial cleanly at transition
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 1,
      lastShownAtMs: 0,
      nowMs: 10_000,
    }),
    true
  );

  // Too soon after previous interstitial (cooldown not elapsed)
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 2,
      lastShownAtMs: 10_000,
      nowMs: 25_000,
      cooldownMs: 45_000,
    }),
    false
  );

  // Even count after cooldown elapsed triggers interstitial
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 2,
      lastShownAtMs: 10_000,
      nowMs: 60_000,
      cooldownMs: 45_000,
    }),
    true
  );

  // Odd count after already showing does not trigger
  assert.equal(
    shouldShowInterstitial({
      completedRewardedCount: 3,
      lastShownAtMs: 60_000,
      nowMs: 200_000,
      cooldownMs: 45_000,
    }),
    false
  );
});

test('detectAdMobRuntime identifies native bridges and falls back to web-test-player', () => {
  assert.equal(detectAdMobRuntime({}), 'web-test-player');
  assert.equal(
    detectAdMobRuntime({ Capacitor: { Plugins: { AdMob: {} } } }),
    'capacitor'
  );
  assert.equal(detectAdMobRuntime({ AndroidAdMob: {} }), 'android-bridge');
  assert.equal(
    detectAdMobRuntime({
      webkit: { messageHandlers: { admob: { postMessage: () => {} } } },
    }),
    'ios-bridge'
  );
});
