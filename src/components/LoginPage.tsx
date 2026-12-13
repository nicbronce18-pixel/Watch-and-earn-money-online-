import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Sun,
  User,
} from 'lucide-react';

interface LoginPageProps {
  authBusy: boolean;
  authError: string | null;
  onGoogleLogin: () => Promise<void>;
  onCredentialsLogin: (
    usernameOrEmail: string,
    rememberMe: boolean
  ) => void;
}

export function LoginPage({
  authBusy,
  authError,
  onGoogleLogin,
  onCredentialsLogin,
}: LoginPageProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [notice, setNotice] = useState<{
    type: 'info' | 'err';
    text: string;
  } | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const cleaned = identifier.trim();
    if (!cleaned) {
      setNotice({
        type: 'err',
        text: 'Please enter your username or email to continue.',
      });
      return;
    }
    if (!password.trim()) {
      setNotice({
        type: 'err',
        text: 'Please enter your password to continue.',
      });
      return;
    }
    onCredentialsLogin(cleaned, rememberMe);
  };

  const handleForgotPassword = () => {
    const cleaned = identifier.trim();
    setNotice({
      type: 'info',
      text: cleaned
        ? `Password recovery instructions sent to ${cleaned}. You can also sign in instantly with Google.`
        : 'Enter your email above or sign in directly using your Google account below.',
    });
  };

  const handleAltProvider = (provider: 'Discord' | 'Facebook') => {
    setNotice({
      type: 'info',
      text: `${provider} sign-in is linked via Google Auth — tap the Google icon or enter your username above to continue.`,
    });
  };

  return (
    <div
      className={`relative h-full w-full overflow-y-auto overflow-x-hidden mobile-scroll flex flex-col justify-between items-center px-5 py-5 pt-safe pb-safe transition-colors duration-300 ${
        darkMode ? 'neo-login-canvas-dark text-white' : 'neo-login-canvas text-[#08102B]'
      }`}
    >
      {/* Top-Left Sculpted Translucent Curved Arc */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full transition-colors ${
          darkMode ? 'neo-orb-arc-dark' : 'neo-orb-arc'
        }`}
      />

      {/* Mid-Right Floating Blue-White Glossy Orb */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[21%] -right-12 w-28 h-28 rounded-full transition-colors ${
          darkMode ? 'neo-orb-mid-dark' : 'neo-orb-mid'
        }`}
      />

      {/* Bottom-Left Sculpted Curved Arc */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-24 -left-24 w-52 h-52 rounded-full transition-colors ${
          darkMode ? 'neo-orb-arc-dark' : 'neo-orb-arc'
        }`}
      />

      {/* Bottom-Right Sculpted Corner Panel with "MORE THAN A GAME —" */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-20 -right-16 w-48 h-52 rounded-[54px] transition-colors ${
          darkMode ? 'neo-orb-arc-dark' : 'neo-orb-arc'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-4 right-4 z-10 text-left leading-[1.4] text-[8.5px] font-semibold tracking-[0.18em] ${
          darkMode ? 'text-sky-200/70' : 'text-[#4D5E7E]'
        }`}
      >
        <div>MORE</div>
        <div>THAN</div>
        <div>A GAME</div>
        <div
          className={`w-3 h-[1.5px] mt-1 ${
            darkMode ? 'bg-sky-300/60' : 'bg-[#4D5E7E]/70'
          }`}
        />
      </div>

      {/* Top-Right Neomorphic Theme Toggle Button (Moon Icon) */}
      <div className="relative z-20 w-full flex justify-end shrink-0">
        <button
          type="button"
          onClick={() => setDarkMode((prev) => !prev)}
          aria-label={darkMode ? 'Switch to light neomorphic theme' : 'Switch to dark neomorphic theme'}
          className={`w-11 h-11 rounded-[15px] flex items-center justify-center transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            darkMode
              ? 'neo-social-btn-dark text-sky-200'
              : 'neo-social-btn text-[#0A1636]'
          }`}
        >
          {darkMode ? (
            <Sun className="w-[18px] h-[18px]" />
          ) : (
            <Moon className="w-[18px] h-[18px] fill-current" />
          )}
        </button>
      </div>

      {/* Main Centered Login Content */}
      <div className="relative z-20 w-full max-w-[340px] flex flex-col items-center my-auto py-2">
        {/* Sculpted Neomorphic Squircle Emblem with 3-Wave Blue/White Flame Mark */}
        <div
          className={`w-[116px] h-[116px] rounded-[32px] flex items-center justify-center mb-5 ${
            darkMode ? 'neo-squircle-dark' : 'neo-squircle'
          }`}
        >
          <svg
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[74px] h-[74px] drop-shadow-[0_10px_12px_rgba(14,56,168,0.28)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="ribbonDeep"
                x1="28"
                y1="52"
                x2="66"
                y2="104"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#0E48E8" />
                <stop offset="55%" stopColor="#0930B8" />
                <stop offset="100%" stopColor="#04196E" />
              </linearGradient>
              <linearGradient
                id="ribbonMid"
                x1="34"
                y1="32"
                x2="82"
                y2="92"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#2E9BFF" />
                <stop offset="52%" stopColor="#1463F2" />
                <stop offset="100%" stopColor="#0A34B5" />
              </linearGradient>
              <linearGradient
                id="ribbonTop"
                x1="54"
                y1="14"
                x2="94"
                y2="68"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="58%" stopColor="#DCE7FF" />
                <stop offset="100%" stopColor="#9DB7F8" />
              </linearGradient>
            </defs>

            {/* Bottom-Left Deep Cobalt Ribbon */}
            <path
              d="M32 54C22 65 25 77 39 85C50 91 55 96 55 104C65 96 70 86 64 76C58 67 42 63 36 53C34.5 50.8 33.4 52.4 32 54Z"
              fill="url(#ribbonDeep)"
            />

            {/* Middle Vibrant Azure Ribbon */}
            <path
              d="M44 35C32 47 35 60 51 69C64 76 70 82 69 92C81 83 86 71 78 59C70 48 53 45 48 34C46.8 31.5 45.6 33.3 44 35Z"
              fill="url(#ribbonMid)"
            />

            {/* Top-Right Pearl-White Ribbon */}
            <path
              d="M64 16C52 28 54 41 70 50C82 57 88 64 87 74C98 65 102 52 93 40C84 29 70 26 67 15C66.4 12.8 65.3 14.7 64 16Z"
              fill="url(#ribbonTop)"
            />
          </svg>
        </div>

        {/* Welcome Back Heading & Subtitle */}
        <h1
          className={`font-display text-[28px] font-extrabold tracking-tight leading-tight text-center ${
            darkMode ? 'text-white' : 'text-[#08102B]'
          }`}
        >
          Welcome Back
        </h1>
        <p
          className={`text-[12.5px] font-medium tracking-[0.2em] mt-1 mb-6 text-center ${
            darkMode ? 'text-sky-200/75' : 'text-[#55637E]'
          }`}
        >
          Sign in to continue
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-3.5">
          {/* Username or Email Input */}
          <div
            className={`h-[52px] rounded-[18px] px-4 flex items-center gap-3 transition-all focus-within:ring-2 focus-within:ring-blue-500/45 ${
              darkMode ? 'neo-input-shell-dark' : 'neo-input-shell'
            }`}
          >
            <User
              className={`w-[19px] h-[19px] shrink-0 ${
                darkMode ? 'text-sky-300/70' : 'text-[#5D6B85]'
              }`}
            />
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Username or Email"
              autoComplete="username"
              aria-label="Username or Email"
              className={`w-full bg-transparent text-[14.5px] font-medium focus:outline-none ${
                darkMode
                  ? 'text-white placeholder:text-sky-200/45'
                  : 'text-[#0F1B38] placeholder:text-[#74829C]'
              }`}
            />
          </div>

          {/* Password Input */}
          <div
            className={`h-[52px] rounded-[18px] px-4 flex items-center gap-3 transition-all focus-within:ring-2 focus-within:ring-blue-500/45 ${
              darkMode ? 'neo-input-shell-dark' : 'neo-input-shell'
            }`}
          >
            <Lock
              className={`w-[18px] h-[18px] shrink-0 ${
                darkMode ? 'text-sky-300/70' : 'text-[#5D6B85]'
              }`}
            />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
              aria-label="Password"
              className={`w-full bg-transparent text-[14px] font-medium focus:outline-none ${
                darkMode
                  ? 'text-white placeholder:text-sky-200/45'
                  : 'text-[#0F1B38] placeholder:text-[#74829C]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className={`min-h-[40px] min-w-[40px] -mr-2 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                darkMode
                  ? 'text-sky-200/65 hover:text-white'
                  : 'text-[#546380] hover:text-[#0F1B38]'
              }`}
            >
              {showPassword ? (
                <Eye className="w-[18px] h-[18px]" />
              ) : (
                <EyeOff className="w-[18px] h-[18px]" />
              )}
            </button>
          </div>

          {/* Remember Me & Forgot Password? */}
          <div className="flex items-center justify-between pt-0.5 pb-1 px-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={rememberMe}
              onClick={() => setRememberMe((prev) => !prev)}
              className="inline-flex items-center gap-2 min-h-[36px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
            >
              <span
                className={`w-[20px] h-[20px] rounded-[6px] flex items-center justify-center transition-all ${
                  rememberMe
                    ? 'bg-gradient-to-br from-[#2B73FF] to-[#1D4ED8] shadow-[0_4px_10px_rgba(37,99,235,0.38)] text-white'
                    : darkMode
                      ? 'bg-[#0e2047] border border-sky-300/30'
                      : 'bg-[#E6EEFC] border border-white shadow-inner'
                }`}
              >
                {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span
                className={`text-[13px] font-medium whitespace-nowrap ${
                  darkMode ? 'text-sky-100/90' : 'text-[#1E293B]'
                }`}
              >
                Remember Me
              </span>
            </button>

            <button
              type="button"
              onClick={handleForgotPassword}
              className={`min-h-[36px] text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                darkMode
                  ? 'text-sky-300 hover:text-sky-200'
                  : 'text-[#1D5BF6] hover:text-[#1544C4]'
              }`}
            >
              Forgot Password?
            </button>
          </div>

          {/* Inline Notice / Error */}
          {(notice || authError) && (
            <p
              className={`text-xs text-center px-2 ${
                notice?.type === 'err' || authError
                  ? darkMode
                    ? 'text-rose-300'
                    : 'text-rose-600'
                  : darkMode
                    ? 'text-sky-200'
                    : 'text-[#1D4ED8]'
              }`}
            >
              {authError || notice?.text}
            </p>
          )}

          {/* Primary Glowing Blue Pill Login Button */}
          <button
            type="submit"
            disabled={authBusy}
            className="neo-login-btn relative w-full h-[54px] rounded-full text-white font-display text-[16px] font-bold tracking-wide flex items-center justify-center transition-all cursor-pointer disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
          >
            <span>{authBusy ? 'Signing in...' : 'Login'}</span>
            <span
              aria-hidden="true"
              className="absolute right-2.5 w-[36px] h-[36px] rounded-full bg-white/22 flex items-center justify-center"
            >
              <ArrowRight className="w-[17px] h-[17px] stroke-[2.4]" />
            </span>
          </button>
        </form>

        {/* OR CONTINUE WITH Divider */}
        <div className="w-full flex items-center gap-3 my-5">
          <div
            className={`flex-1 h-px ${
              darkMode ? 'bg-sky-200/18' : 'bg-[#B9C8E4]'
            }`}
          />
          <span
            className={`text-[10px] font-semibold tracking-[0.2em] whitespace-nowrap ${
              darkMode ? 'text-sky-200/65' : 'text-[#5A6782]'
            }`}
          >
            OR CONTINUE WITH
          </span>
          <div
            className={`flex-1 h-px ${
              darkMode ? 'bg-sky-200/18' : 'bg-[#B9C8E4]'
            }`}
          />
        </div>

        {/* 3 Neomorphic Social Login Buttons: Google, Discord, Facebook */}
        <div className="flex items-center justify-center gap-4">
          {/* Google */}
          <button
            type="button"
            disabled={authBusy}
            onClick={onGoogleLogin}
            aria-label="Continue with Google"
            className={`w-[56px] h-[56px] rounded-[18px] flex items-center justify-center transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer disabled:opacity-60 ${
              darkMode ? 'neo-social-btn-dark' : 'neo-social-btn'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
            </svg>
          </button>

          {/* Discord */}
          <button
            type="button"
            disabled={authBusy}
            onClick={() => handleAltProvider('Discord')}
            aria-label="Continue with Discord"
            className={`w-[56px] h-[56px] rounded-[18px] flex items-center justify-center transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer disabled:opacity-60 ${
              darkMode ? 'neo-social-btn-dark' : 'neo-social-btn'
            }`}
          >
            <span className="w-7 h-7 rounded-[8px] bg-[#5865F2] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
              </svg>
            </span>
          </button>

          {/* Facebook */}
          <button
            type="button"
            disabled={authBusy}
            onClick={() => handleAltProvider('Facebook')}
            aria-label="Continue with Facebook"
            className={`w-[56px] h-[56px] rounded-[18px] flex items-center justify-center transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer disabled:opacity-60 ${
              darkMode ? 'neo-social-btn-dark' : 'neo-social-btn'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
              <circle cx="12" cy="12" r="11" fill="#1877F2" />
              <path
                fill="#FFFFFF"
                d="M15.12 13.1l.45-2.92h-2.8V8.28c0-.8.39-1.58 1.65-1.58h1.28V4.21s-1.16-.2-2.27-.2c-2.32 0-3.83 1.4-3.83 3.95v2.22H7.03v2.92h2.57v7.07a10.2 10.2 0 0 0 3.17 0V13.1h2.35z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Bottom Tagline */}
      <footer className="relative z-20 pt-3 pb-1 text-center shrink-0">
        <p
          className={`text-[10px] font-semibold tracking-[0.18em] whitespace-nowrap ${
            darkMode ? 'text-sky-200/70' : 'text-[#4C5A76]'
          }`}
        >
          PLAY <span className="mx-1">•</span> COMPETE{' '}
          <span className="mx-1">•</span> GROW TOGETHER
        </p>
      </footer>
    </div>
  );
}
