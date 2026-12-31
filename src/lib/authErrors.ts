export interface GoogleAuthErrorInfo {
  code: string;
  message: string;
  canTryRedirect: boolean;
  silent: boolean;
}

const POPUP_REDIRECT_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);

export function extractFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string' && code.length > 0) {
      return code;
    }
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i);
  return match ? match[1].toLowerCase() : '';
}

export function canUseRedirectFallback(code: string): boolean {
  return POPUP_REDIRECT_CODES.has(code);
}

export function getGoogleAuthErrorInfo(err: unknown): GoogleAuthErrorInfo {
  const code = extractFirebaseErrorCode(err);

  if (code === 'auth/popup-blocked') {
    return {
      code,
      message:
        'Popup was blocked by your browser. Tap "Always show" in the browser popup bar, or use "Sign in with Redirect" below.',
      canTryRedirect: true,
      silent: false,
    };
  }

  if (code === 'auth/operation-not-supported-in-this-environment') {
    return {
      code,
      message:
        'Sign-in popup is not supported in this view. Open the live app URL in Chrome or tap "Sign in with Redirect" below.',
      canTryRedirect: true,
      silent: false,
    };
  }

  if (code === 'auth/popup-closed-by-user') {
    return {
      code,
      message: 'Sign-in window was closed. Tap again to continue.',
      canTryRedirect: false,
      silent: true,
    };
  }

  if (code === 'auth/cancelled-popup-request') {
    return {
      code,
      message: 'Sign-in request was cancelled. Please tap once to retry.',
      canTryRedirect: false,
      silent: true,
    };
  }

  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      message:
        'This domain is not authorized for Google Sign-In. Open the live app URL or add this domain in Firebase Auth Authorized domains.',
      canTryRedirect: false,
      silent: false,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      code,
      message: 'Network error during sign-in. Check your internet connection and retry.',
      canTryRedirect: false,
      silent: false,
    };
  }

  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      message:
        'Email/Password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method → Email/Password.',
      canTryRedirect: false,
      silent: false,
    };
  }

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return {
      code,
      message: 'Invalid email or password. Please check your credentials and try again.',
      canTryRedirect: false,
      silent: false,
    };
  }

  if (code === 'auth/invalid-email') {
    return {
      code,
      message: 'Please enter a valid email address.',
      canTryRedirect: false,
      silent: false,
    };
  }

  if (code === 'auth/too-many-requests') {
    return {
      code,
      message: 'Too many failed attempts. Wait a minute or use "Forgot password?".',
      canTryRedirect: false,
      silent: false,
    };
  }

  const fallback =
    err instanceof Error && err.message ? err.message : 'Unable to sign in.';
  return {
    code: code || 'unknown',
    message: fallback,
    canTryRedirect: false,
    silent: false,
  };
}
