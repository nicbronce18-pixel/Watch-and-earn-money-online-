import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GAME_ID_ANDROID,
  getUnityGameId,
  initializeUnityAds,
  isUnityAdsInitialized,
  resetUnityAdsInitForTests,
} from './unityAds.ts';

test('GAME_ID_ANDROID uses configured Unity Game ID 800556992', () => {
  assert.equal(GAME_ID_ANDROID, '800556992');
});

test('initializeUnityAds initializes once and invokes Android bridge when present', () => {
  resetUnityAdsInitForTests();
  const calls: Array<{ gameId: string; isTestMode: boolean }> = [];
  const fakeWindow = {
    Android: {
      initializeUnityAds(gameId: string, isTestMode: boolean) {
        calls.push({ gameId, isTestMode });
      },
    },
    navigator: { userAgent: 'Mozilla/5.0 Android' },
  };

  assert.equal(isUnityAdsInitialized(), false);
  const first = initializeUnityAds(false, fakeWindow);
  const second = initializeUnityAds(true, fakeWindow);

  assert.equal(first.initialized, true);
  assert.equal(first.gameId, '800556992');
  assert.equal(first.testMode, false);
  assert.equal(second.initialized, true);
  assert.equal(isUnityAdsInitialized(), true);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], { gameId: '800556992', isTestMode: false });
});

test('getUnityGameId falls back to Android ID when iOS ID is unset', () => {
  const iosWindow = { navigator: { userAgent: 'iPhone OS 17_0' } };
  assert.equal(getUnityGameId(iosWindow), '800556992');
});
