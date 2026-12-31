import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildReferralShareText,
  buildReferralShareUrl,
  computeReferralRewardInr,
  extractReferralFromSearch,
  normalizeReferralCode,
  validateReferralCodeInput,
} from './referrals.ts';

test('normalizeReferralCode uppercases and strips symbols/spaces', () => {
  assert.equal(normalizeReferralCode(' bv-12 34ab '), 'BV1234AB');
  assert.equal(normalizeReferralCode('test@99'), 'TEST99');
});

test('validateReferralCodeInput rejects invalid, self, and duplicate claims', () => {
  assert.equal(validateReferralCodeInput('', 'BV123456'), 'Please enter a referral code.');
  assert.equal(validateReferralCodeInput('ab', 'BV123456'), 'Referral code must be 4–16 letters or numbers (no spaces).');
  assert.equal(validateReferralCodeInput('BV 1234', 'BV123456'), 'Referral code must be 4–16 letters or numbers (no spaces).');
  assert.equal(validateReferralCodeInput('bv123456', 'BV123456'), 'You cannot use your own referral code.');
  assert.equal(validateReferralCodeInput('BV999999', 'BV123456', 'BV000111'), 'You have already redeemed a referral code.');
  assert.equal(validateReferralCodeInput('bv999999', 'BV123456'), null);
});

test('computeReferralRewardInr respects conversion rate and caps', () => {
  assert.deepEqual(computeReferralRewardInr(50, 100), { coins: 50, inr: 0.5 });
  assert.deepEqual(computeReferralRewardInr(25, 100), { coins: 25, inr: 0.25 });
  assert.deepEqual(computeReferralRewardInr(5000, 100), { coins: 1000, inr: 10 });
  assert.deepEqual(computeReferralRewardInr(-5, 100), { coins: 1, inr: 0.01 });
});

test('buildReferralShareUrl, buildReferralShareText, and extractReferralFromSearch round-trip', () => {
  const url = buildReferralShareUrl('https://bluevault.app/', 'BV778899');
  assert.equal(url, 'https://bluevault.app/?ref=BV778899');
  assert.equal(extractReferralFromSearch('?autostart=1&ref=bv778899'), 'BV778899');
  assert.equal(extractReferralFromSearch('?ref=bad!'), '');
  const text = buildReferralShareText('BV778899', 25, url);
  assert.match(text, /BV778899/);
  assert.match(text, /\+25 Bonus Coins/);
});
