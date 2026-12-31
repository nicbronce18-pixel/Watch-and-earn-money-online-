import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUseRedirectFallback,
  extractFirebaseErrorCode,
  getGoogleAuthErrorInfo,
} from './authErrors';

test('extracts error code from Firebase error object', () => {
  assert.equal(
    extractFirebaseErrorCode({ code: 'auth/popup-blocked', message: 'blocked' }),
    'auth/popup-blocked'
  );
});

test('extracts error code from formatted Firebase message string', () => {
  assert.equal(
    extractFirebaseErrorCode(new Error('Firebase: Error (auth/popup-blocked).')),
    'auth/popup-blocked'
  );
});

test('maps auth/popup-blocked to helpful message with redirect fallback', () => {
  const info = getGoogleAuthErrorInfo({ code: 'auth/popup-blocked' });
  assert.equal(info.code, 'auth/popup-blocked');
  assert.equal(info.canTryRedirect, true);
  assert.equal(info.silent, false);
  assert.match(info.message, /Always show/i);
  assert.match(info.message, /Redirect/i);
});

test('marks cancelled and user-closed popups as silent', () => {
  assert.equal(getGoogleAuthErrorInfo({ code: 'auth/popup-closed-by-user' }).silent, true);
  assert.equal(getGoogleAuthErrorInfo({ code: 'auth/cancelled-popup-request' }).silent, true);
});

test('allows redirect fallback only for popup-incompatible errors', () => {
  assert.equal(canUseRedirectFallback('auth/popup-blocked'), true);
  assert.equal(
    canUseRedirectFallback('auth/operation-not-supported-in-this-environment'),
    true
  );
  assert.equal(canUseRedirectFallback('auth/unauthorized-domain'), false);
  assert.equal(canUseRedirectFallback('auth/network-request-failed'), false);
});

test('maps email/password auth errors cleanly', () => {
  assert.match(
    getGoogleAuthErrorInfo({ code: 'auth/operation-not-allowed' }).message,
    /Email\/Password/i
  );
  assert.match(
    getGoogleAuthErrorInfo({ code: 'auth/invalid-credential' }).message,
    /Invalid email or password/i
  );
  assert.match(
    getGoogleAuthErrorInfo({ code: 'auth/too-many-requests' }).message,
    /Too many failed attempts/i
  );
});
