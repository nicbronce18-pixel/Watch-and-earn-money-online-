import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_APP_CONFIG,
  isValidOptionalHttpUrl,
  isValidStreakCsv,
  normalizeAppConfig,
  validateAppConfig,
  validateBannerInput,
  validateBroadcastNotificationInput,
  validateCustomOfferInput,
  validatePaymentMethodInput,
} from './adminConfig';

test('isValidStreakCsv enforces 7 comma-separated non-negative numbers', () => {
  assert.equal(isValidStreakCsv('10,20,30,40,50,60,100'), true);
  assert.equal(isValidStreakCsv('10, 20, 30, 40, 50, 60, 100'), true);
  assert.equal(isValidStreakCsv('10,20,30'), false);
  assert.equal(isValidStreakCsv('10,20,30,40,50,60,-5'), false);
  assert.equal(isValidStreakCsv('a,b,c,d,e,f,g'), false);
});

test('URL validators block javascript: and non-http schemes', () => {
  assert.equal(isValidOptionalHttpUrl(''), true);
  assert.equal(isValidOptionalHttpUrl('https://t.me/bluevault'), true);
  assert.equal(isValidOptionalHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidOptionalHttpUrl('go:rewarded'), false);
});

test('validateAppConfig accepts defaults and rejects invalid rates/links', () => {
  assert.equal(validateAppConfig(DEFAULT_APP_CONFIG), null);
  assert.ok(validateAppConfig({ ...DEFAULT_APP_CONFIG, coinsPerInr: 0 }));
  assert.ok(validateAppConfig({ ...DEFAULT_APP_CONFIG, telegramUrl: 'javascript:evil()' }));
  assert.ok(validateAppConfig({ ...DEFAULT_APP_CONFIG, streakCoins: '1,2,3' }));
});

test('banner, offer, payment method, and notification validators guard inputs', () => {
  assert.equal(validateBannerInput('https://example.com/b.png', ''), null);
  assert.ok(validateBannerInput('not-a-url', ''));
  assert.ok(validateBannerInput('https://example.com/b.png', 'javascript:x'));

  assert.equal(
    validateCustomOfferInput({
      title: 'Watch Promo',
      url: 'https://youtube.com/watch?v=123',
      rewardCoins: 20,
      timerSeconds: 30,
    }),
    null
  );
  assert.ok(
    validateCustomOfferInput({
      title: '',
      url: 'https://youtube.com',
      rewardCoins: 20,
      timerSeconds: 30,
    })
  );
  assert.ok(
    validateCustomOfferInput({
      title: 'Short timer',
      url: 'https://youtube.com',
      rewardCoins: 20,
      timerSeconds: 1,
    })
  );

  assert.equal(validatePaymentMethodInput('UPI', 100), null);
  assert.ok(validatePaymentMethodInput('', 100));
  assert.ok(validatePaymentMethodInput('UPI', 0));

  assert.equal(validateBroadcastNotificationInput('Bonus', 'Claim 10 coins!', ''), null);
  assert.ok(validateBroadcastNotificationInput('', 'Body', ''));
  assert.ok(validateBroadcastNotificationInput('Title', 'Body', 'data:image/png;base64,abc'));
});

test('normalizeAppConfig falls back safely on malformed fields', () => {
  const cfg = normalizeAppConfig({
    coinsPerInr: -5,
    streakCoins: 'bad',
    allAdsEnabled: false,
    unityAdsEnabled: true,
    dailyBonusCoins: 45,
  });
  assert.equal(cfg.coinsPerInr, 1);
  assert.equal(cfg.streakCoins, DEFAULT_APP_CONFIG.streakCoins);
  assert.equal(cfg.allAdsEnabled, false);
  assert.equal(cfg.unityAdsEnabled, true);
  assert.equal(cfg.dailyBonusCoins, 45);
});
