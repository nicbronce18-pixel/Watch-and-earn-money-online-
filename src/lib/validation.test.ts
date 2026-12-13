import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWithdrawalBreakdown,
  formatINR,
  generateCardLast4,
  generateReferralCode,
  maskAccountNumber,
  validateBankDetails,
  validateUpiId,
  validateUtrNumber,
} from './validation';

describe('BlueVault validation and formatting helpers', () => {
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
});
