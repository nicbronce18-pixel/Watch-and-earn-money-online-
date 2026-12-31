import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INTERSTITIAL_PLACEMENT_ID,
  isInterstitialAdReady,
  loadInterstitialAd,
  resetInterstitialStateForTests,
  showInterstitialAd,
} from './interstitialAd.ts';

test('showInterstitialAd fails cleanly when called before load', () => {
  resetInterstitialStateForTests();
  let reason = '';
  showInterstitialAd({
    onFailed: (r) => {
      reason = r;
    },
  });
  assert.equal(reason, 'Ad not ready');
  assert.equal(isInterstitialAdReady(), false);
});

test('loadInterstitialAd and showInterstitialAd use AndroidAds bridge when available', async () => {
  resetInterstitialStateForTests();
  const events: string[] = [];
  const fakeWindow = {
    AndroidAds: {
      loadInterstitialAd: (id: string) => events.push(`load:${id}`),
      showInterstitialAd: (id: string) => events.push(`show:${id}`),
    },
  };

  const loaded = await loadInterstitialAd(INTERSTITIAL_PLACEMENT_ID, fakeWindow);
  assert.equal(loaded, true);
  assert.equal(isInterstitialAdReady(), true);

  let closed = false;
  showInterstitialAd({
    targetWindow: fakeWindow,
    onClosed: () => {
      closed = true;
    },
  });

  assert.equal(closed, true);
  assert.equal(isInterstitialAdReady(), false);
  assert.deepEqual(events, [
    'load:Interstitial_Android',
    'show:Interstitial_Android',
  ]);
});

test('showInterstitialAd falls back to existing Android Unity bridge', async () => {
  resetInterstitialStateForTests();
  const calls: Array<{ gameId?: string; placementId?: string }> = [];
  const fakeWindow = {
    Android: {
      showInterstitialAd: (gameId?: string, placementId?: string) => {
        calls.push({ gameId, placementId });
      },
    },
  };

  const loaded = await loadInterstitialAd(INTERSTITIAL_PLACEMENT_ID, fakeWindow);
  assert.equal(loaded, true);

  let closed = false;
  showInterstitialAd({
    targetWindow: fakeWindow,
    onClosed: () => {
      closed = true;
    },
  });

  assert.equal(closed, true);
  assert.deepEqual(calls, [
    { gameId: '800556992', placementId: 'BP_Interstitial_Android' },
  ]);
});
