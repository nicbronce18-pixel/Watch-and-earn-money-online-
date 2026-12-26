import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_REWARD_COINS,
  AD_REWARD_INR,
  calculateWithdrawalBreakdown,
  coinsToInr,
  formatCoins,
  formatDisplayTxnId,
  formatHistoryDateGroup,
  formatHistoryTimestamp,
  formatINR,
  generateCardLast4,
  generateReferralCode,
  groupItemsByDate,
  inrToCoins,
  maskAccountNumber,
  sortLeaderboardEntries,
  validateBankDetails,
  validatePayPalEmail,
  validateUpiId,
  validateUtrNumber,
} from './validation';

describe('BlueVault validation and formatting helpers', () => {
  it('converts between INR and Coins accurately (100 Coins = 1 INR)', () => {
    assert.equal(inrToCoins(1), 100);
    assert.equal(inrToCoins(345.5), 34550);
    assert.equal(coinsToInr(10000), 100);
    assert.equal(coinsToInr(1250), 12.5);
    assert.equal(formatCoins(345.5), '34,550 Coins');
    assert.equal(AD_REWARD_COINS, 10);
    assert.equal(AD_REWARD_INR, 0.1);
    assert.equal(formatCoins(AD_REWARD_INR), '10 Coins');
  });

  it('validates PayPal email addresses cleanly', () => {
    assert.equal(validatePayPalEmail('payouts@example.com'), null);
    assert.ok(validatePayPalEmail(''));
    assert.ok(validatePayPalEmail('not-an-email'));
  });

  it('calculates 5% withdrawal fee breakdown accurately', () => {
    const breakdown = calculateWithdrawalBreakdown(200);
    assert.equal(breakdown.grossAmount, 200);
    assert.equal(breakdown.feePercent, 5);
    assert.equal(breakdown.feeAmount, 10);
    assert.equal(breakdown.netPayable, 190);

    const zero = calculateWithdrawalBreakdown(-50);
    assert.equal(zero.grossAmount, 0);
    assert.equal(zero.feeAmount, 0);
    assert.equal(zero.netPayable, 0);
  });

  it('validates UPI IDs cleanly', () => {
    assert.equal(validateUpiId('aarav.sharma@okaxis'), null);
    assert.ok(validateUpiId(''));
    assert.ok(validateUpiId('invalid-upi'));
  });

  it('validates Indian bank account and IFSC details', () => {
    assert.equal(
      validateBankDetails({
        holderName: 'Aarav Sharma',
        accountNumber: '123456789012',
        ifsc: 'HDFC0001234',
        bankName: 'HDFC Bank',
      }),
      null
    );
    assert.ok(
      validateBankDetails({
        holderName: 'Aarav Sharma',
        accountNumber: '1234',
        ifsc: 'HDFC0001234',
        bankName: 'HDFC Bank',
      })
    );
    assert.ok(
      validateBankDetails({
        holderName: 'Aarav Sharma',
        accountNumber: '123456789012',
        ifsc: 'INVALID',
        bankName: 'HDFC Bank',
      })
    );
  });

  it('validates UTR numbers and masks account numbers', () => {
    assert.equal(validateUtrNumber('UTR4928172635'), null);
    assert.ok(validateUtrNumber('123'));
    assert.equal(maskAccountNumber('123456789012'), '•••• •••• 9012');
    assert.equal(maskAccountNumber('12'), '12');
  });

  it('generates deterministic card last4, referral codes, and INR currency', () => {
    const last4 = generateCardLast4('bluevault-user-1');
    assert.match(last4, /^\d{4}$/);
    assert.equal(last4, generateCardLast4('bluevault-user-1'));

    assert.equal(generateReferralCode('ab12'), 'BVAB12XX');
    assert.match(formatINR(1250.5), /1,250\.50/);
  });

  it('groups history entries by date and formats display Txn IDs and timestamps', () => {
    const refNow = new Date(2026, 5, 30, 14, 0, 0).getTime(); // 30 Jun 2026
    const todayTs = new Date(2026, 5, 30, 10, 15, 0).getTime();
    const yesterdayTs = new Date(2026, 5, 29, 11, 29, 0).getTime();
    const mayTs = new Date(2026, 4, 1, 11, 24, 0).getTime();

    assert.equal(formatHistoryDateGroup(todayTs, refNow), 'TODAY');
    assert.equal(formatHistoryDateGroup(yesterdayTs, refNow), 'YESTERDAY');
    assert.equal(formatHistoryDateGroup(mayTs, refNow), '01 MAY 2026');
    assert.equal(formatHistoryTimestamp(yesterdayTs), '29 Jun, 11:29 AM');

    assert.equal(formatDisplayTxnId('bank', 'BANK2480382'), 'BANK2480382');
    assert.equal(formatDisplayTxnId('upi', 'WD-1042', 'UPI558787'), 'UPI558787');
    assert.match(formatDisplayTxnId('paypal', 'WD-2048'), /^PAYPAL/);

    const grouped = groupItemsByDate(
      [
        { id: 'a', createdAtMs: mayTs },
        { id: 'b', createdAtMs: todayTs },
        { id: 'c', createdAtMs: yesterdayTs },
      ],
      refNow
    );
    assert.deepEqual(
      grouped.map((g) => g.label),
      ['TODAY', 'YESTERDAY', '01 MAY 2026']
    );
  });

  it('sorts real leaderboard entries by totalEarned desc, adsWatched desc, then name asc', () => {
    const sorted = sortLeaderboardEntries([
      { displayName: 'Zara', totalEarned: 150, adsWatched: 10 },
      { displayName: 'Aarav', totalEarned: 150, adsWatched: 12 },
      { displayName: 'Ranjan', totalEarned: 320, adsWatched: 24 },
      { displayName: 'Bhavna', totalEarned: 150, adsWatched: 10 },
    ]);
    assert.deepEqual(
      sorted.map((item) => item.displayName),
      ['Ranjan', 'Aarav', 'Bhavna', 'Zara']
    );
  });
});
