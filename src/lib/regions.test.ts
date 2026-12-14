import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRegionalAdRewardInr,
  convertCurrencyToInr,
  convertInrToCurrency,
  FALLBACK_RATES_FROM_INR,
  formatLocalCurrency,
  getCountryByCode,
  isSupportedCountryCode,
  isSupportedCurrencyCode,
} from './regions';

test('getCountryByCode resolves India, US, UK and defaults safely', () => {
  const india = getCountryByCode('IN');
  const us = getCountryByCode('US');
  const fallback = getCountryByCode('ZZ');

  assert.equal(india.currencyCode, 'INR');
  assert.equal(india.adRateMultiplier, 1.0);
  assert.equal(us.currencyCode, 'USD');
  assert.equal(us.adRateMultiplier, 3.5);
  assert.equal(fallback.code, 'IN');
  assert.equal(isSupportedCountryCode('us'), true);
  assert.equal(isSupportedCountryCode('XX'), false);
  assert.equal(isSupportedCurrencyCode('USD'), true);
  assert.equal(isSupportedCurrencyCode('ZZZ'), false);
});

test('regional ad payout gives India base rate and US proportionally higher payout', () => {
  const baseReward = 15.0;
  const indiaPayout = calculateRegionalAdRewardInr(baseReward, 'IN');
  const ukPayout = calculateRegionalAdRewardInr(baseReward, 'GB');
  const usPayout = calculateRegionalAdRewardInr(baseReward, 'US');

  assert.equal(indiaPayout, 15.0);
  assert.equal(ukPayout, 43.5);
  assert.equal(usPayout, 52.5);
  assert.ok(usPayout > ukPayout && ukPayout > indiaPayout);
  assert.ok(calculateRegionalAdRewardInr(18.0, 'US') <= 100);
});

test('currency conversion converts INR to USD and back accurately using rates', () => {
  const customRates = { ...FALLBACK_RATES_FROM_INR, USD: 0.012 };
  const usdAmount = convertInrToCurrency(500, 'USD', customRates);
  assert.equal(usdAmount, 6.0);

  const roundTripInr = convertCurrencyToInr(usdAmount, 'USD', customRates);
  assert.equal(roundTripInr, 500);

  const jpyAmount = convertInrToCurrency(100, 'JPY', { JPY: 1.81 });
  assert.equal(jpyAmount, 181);
});

test('formatLocalCurrency formats INR and USD cleanly', () => {
  const rates = { ...FALLBACK_RATES_FROM_INR, USD: 0.012 };
  const inrFormatted = formatLocalCurrency(345.5, 'INR', rates, 'IN');
  const usdFormatted = formatLocalCurrency(345.5, 'USD', rates, 'US');

  assert.ok(inrFormatted.includes('345.50'));
  assert.ok(inrFormatted.includes('₹'));
  assert.equal(usdFormatted, '$4.15');
});
