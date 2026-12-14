import { type FormEvent, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  Sun,
  User,
} from 'lucide-react';

interface LoginPageProps {
  authBusy: boolean;
  authError: string | null;
  onGoogleLogin: () => Promise<void>;
  onLocalLogin: (identifier: string, rememberMe: boolean) => void;
}

export function LoginPage({
  authBusy,
  authError,
  onGoogleLogin,
  onLocalLogin,
}: LoginPageProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoNote, setInfoNote] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setInfoNote(null);
    const trimmed = identifier.trim();
    if (!trimmed) {
      setFormError('Please enter your username or email to continue.');
      return;
    }
    setFormError(null);
    onLocalLogin(trimmed, rememberMe);
  };

  const handleForgotPassword = () => {
    setFormError(null);
    setInfoNote(
      'Tap the Google button below for instant one-click sign-in, or enter your email to continue.'
    );
  };

  const displayedError = formError || authError;

  return (
    <div
      className={`relative h-full w-full overflow-y-auto overflow-x-hidden mobile-scroll flex flex-col justify-between items-center px-6 py-6 pt-safe pb-safe transition-colors duration-300 ${
        darkMode
          ? 'neo-login-canvas-dark text-white'
          : 'neo-login-canvas text-[#081838]'
      }`}
    >
      {/* Decorative Sculpted 3D Translucent Glass Spheres */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      >
        <div
          className={`absolute -top-24 -left-24 w-[270px] h-[270px] rounded-full ${
            darkMode ? 'neo-orb-arc-dark' : 'neo-orb-arc'
          }`}
        />
        <div
          className={`absolute top-[24%] -right-14 w-[138px] h-[138px] rounded-full ${
            darkMode ? 'neo-orb-mid-dark' : 'neo-orb-mid'
          }`}
        />
        <div
          className={`absolute -bottom-28 -left-20 w-[235px] h-[235px] rounded-full ${
            darkMode ? 'neo-orb-arc-dark' : 'neo-orb-arc'
          }`}
        />
      </div>

      {/* Top Row: Right Theme Toggle Squircle */}
      <div className="relative z-10 w-full flex items-center justify-end shrink-0">
        <button
          type="button"
          onClick={() => setDarkMode((prev) => !prev)}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className={`w-[46px] h-[46px] rounded-[15px] flex items-center justify-center cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            darkMode
              ? 'neo-social-btn-dark text-sky-200'
              : 'neo-social-btn text-[#0b1c3e]'
          }`}
        >
          {darkMode ? (
            <Sun className="w-[20px] h-[20px]" />
          ) : (
            <Moon className="w-[19px] h-[19px] fill-[#0b1c3e] text-[#0b1c3e]" />
          )}
        </button>
      </div>

      {/* Center Content Column */}
      <div className="relative z-10 w-full max-w-[348px] flex flex-col items-center my-auto py-2">
        {/* 3D Sculpted Frosted Squircle Emblem */}
        <div
          className={`w-[116px] h-[116px] rounded-[30px] flex items-center justify-center mb-6 ${
            darkMode ? 'neo-squircle-dark' : 'neo-squircle'
          }`}
        >
          <svg
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[74px] h-[74px] drop-shadow-[0_10px_14px_rgba(20,80,220,0.28)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="neoRibbonDeep"
                x1="28"
                y1="52"
                x2="66"
                y2="104"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#1D63FF" />
                <stop offset="55%" stopColor="#1245D6" />
                <stop offset="100%" stopColor="#08248A" />
              </linearGradient>
              <linearGradient
                id="neoRibbonMid"
                x1="34"
                y1="32"
                x2="82"
                y2="92"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="52%" stopColor="#2070F5" />
                <stop offset="100%" stopColor="#1245D6" />
              </linearGradient>
              <linearGradient
                id="neoRibbonTop"
                x1="54"
                y1="14"
                x2="94"
                y2="68"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="58%" stopColor="#E0EEFF" />
                <stop offset="100%" stopColor="#9EC5FF" />
              </linearGradient>
            </defs>

            <path
              d="M32 54C22 65 25 77 39 85C50 91 55 96 55 104C65 96 70 86 64 76C58 67 42 63 36 53C34.5 50.8 33.4 52.4 32 54Z"
              fill="url(#neoRibbonDeep)"
            />
            <path
              d="M44 35C32 47 35 60 51 69C64 76 70 82 69 92C81 83 86 71 78 59C70 48 53 45 48 34C46.8 31.5 45.6 33.3 44 35Z"
              fill="url(#neoRibbonMid)"
            />
            <path
              d="M64 16C52 28 54 41 70 50C82 57 88 64 87 74C98 65 102 52 93 40C84 29 70 26 67 15C66.4 12.8 65.3 14.7 64 16Z"
              fill="url(#neoRibbonTop)"
            />
          </svg>
        </div>

        {/* Welcome Back Heading */}
        <h1
          className={`font-display text-[31px] font-extrabold tracking-tight leading-tight text-center ${
            darkMode ? 'text-white' : 'text-[#081838]'
          }`}
        >
          Welcome Back
        </h1>
        <p
          className={`mt-1.5 mb-7 text-[14.5px] font-medium tracking-[0.16em] text-center ${
            darkMode ? 'text-sky-200/80' : 'text-[#445c84]'
          }`}
        >
          Sign in to continue
        </p>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          {/* Username or Email Input */}
          <label
            className={`w-full h-[56px] rounded-[18px] px-4 flex items-center gap-3.5 transition-all focus-within:ring-2 focus-within:ring-sky-400/80 ${
              darkMode ? 'neo-input-shell-dark' : 'neo-input-shell'
            }`}
          >
            <User
              className={`w-[19px] h-[19px] shrink-0 ${
                darkMode ? 'text-sky-300/80' : 'text-[#5b7194]'
              }`}
            />
            <input
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Username or Email"
              autoComplete="username"
              className={`w-full bg-transparent text-[15px] font-medium focus:outline-none ${
                darkMode
                  ? 'text-white placeholder:text-sky-200/55'
                  : 'text-[#081838] placeholder:text-[#6b7f9e]'
              }`}
            />
          </label>

          {/* Password Input */}
          <label
            className={`w-full h-[56px] rounded-[18px] px-4 flex items-center gap-3.5 transition-all focus-within:ring-2 focus-within:ring-sky-400/80 ${
              darkMode ? 'neo-input-shell-dark' : 'neo-input-shell'
            }`}
          >
            <Lock
              className={`w-[19px] h-[19px] shrink-0 ${
                darkMode ? 'text-sky-300/80' : 'text-[#5b7194]'
              }`}
            />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
              className={`w-full bg-transparent text-[15px] font-medium focus:outline-none ${
                darkMode
                  ? 'text-white placeholder:text-sky-200/55'
                  : 'text-[#081838] placeholder:text-[#6b7f9e]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className={`p-1 rounded-lg cursor-pointer transition-colors ${
                darkMode
                  ? 'text-sky-300/80 hover:text-white'
                  : 'text-[#5b7194] hover:text-[#081838]'
              }`}
            >
              {showPassword ? (
                <Eye className="w-[19px] h-[19px]" />
              ) : (
                <EyeOff className="w-[19px] h-[19px]" />
              )}
            </button>
          </label>

          {/* Remember Me & Forgot Password Row */}
          <div className="flex items-center justify-between gap-2 pt-0.5 px-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={rememberMe}
              onClick={() => setRememberMe((prev) => !prev)}
              className="inline-flex items-center gap-2.5 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
            >
              <span
                className={`w-[22px] h-[22px] rounded-[7px] flex items-center justify-center transition-colors ${
                  rememberMe
                    ? 'bg-[#1f62f0] text-white shadow-[0_4px_10px_rgba(31,98,240,0.35)]'
                    : darkMode
                      ? 'bg-slate-800/80 border border-sky-300/35'
                      : 'bg-white/80 border border-sky-300/70'
                }`}
              >
                {rememberMe && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <span
                className={`text-[14px] font-medium ${
                  darkMode ? 'text-sky-100' : 'text-[#1c2f54]'
                }`}
              >
                Remember Me
              </span>
            </button>

            <button
              type="button"
              onClick={handleForgotPassword}
              className={`text-[14px] font-semibold cursor-pointer hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md ${
                darkMode ? 'text-sky-300' : 'text-[#1b62f5]'
              }`}
            >
              Forgot Password?
            </button>
          </div>

          {/* Inline Error or Info Message */}
          {displayedError && (
            <p
              role="alert"
              className={`text-center text-[13px] font-medium pt-0.5 leading-snug ${
                darkMode ? 'text-rose-300' : 'text-[#dc2626]'
              }`}
            >
              {displayedError}
            </p>
          )}
          {!displayedError && infoNote && (
            <p
              className={`text-center text-[12.5px] font-medium pt-0.5 leading-snug ${
                darkMode ? 'text-sky-200' : 'text-[#1d5bd6]'
              }`}
            >
              {infoNote}
            </p>
          )}

          {/* Glossy 3D Blue Pill Login Button */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={authBusy}
              className="neo-login-btn group relative w-full h-[58px] rounded-full flex items-center justify-center text-white font-display text-[17.5px] font-bold tracking-tight cursor-pointer disabled:opacity-70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/75"
            >
              <span>Login</span>
              <span
                aria-hidden="true"
                className="absolute right-2.5 w-[40px] h-[40px] rounded-full bg-white/22 border border-white/35 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5"
              >
                <ArrowRight className="w-[18px] h-[18px] stroke-[2.4] text-white" />
              </span>
            </button>
          </div>
        </form>

        {/* OR CONTINUE WITH Divider */}
        <div className="w-full flex items-center gap-3.5 mt-7 mb-5">
          <div
            className={`h-px flex-1 ${
              darkMode ? 'bg-sky-300/20' : 'bg-[#6b95d6]/30'
            }`}
          />
          <span
            className={`text-[11.5px] font-semibold tracking-[0.18em] uppercase whitespace-nowrap ${
              darkMode ? 'text-sky-200/70' : 'text-[#4c6794]'
            }`}
          >
            OR CONTINUE WITH
          </span>
          <div
            className={`h-px flex-1 ${
              darkMode ? 'bg-sky-300/20' : 'bg-[#6b95d6]/30'
            }`}
          />
        </div>

        {/* Single Centered Google Squircle Button (Discord & Facebook Removed) */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            disabled={authBusy}
            onClick={onGoogleLogin}
            aria-label="Continue with Google"
            className={`w-[62px] h-[62px] rounded-[18px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              darkMode ? 'neo-social-btn-dark' : 'neo-social-btn'
            }`}
          >
            {authBusy ? (
              <Loader2 className="w-6 h-6 text-[#2070f5] animate-spin" />
            ) : (
              <svg viewBox="0 0 24 24" className="w-[27px] h-[27px]" aria-hidden="true">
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
            )}
          </button>
        </div>
      </div>

      {/* Bottom Premium Trust Assurances Footer */}
      <footer className="relative z-10 w-full max-w-[348px] pt-4 pb-1 shrink-0">
        <div
          className={`rounded-[20px] px-3.5 py-2.5 backdrop-blur-xl transition-colors ${
            darkMode
              ? 'bg-white/[0.06] border border-sky-200/20 shadow-[0_8px_22px_-10px_rgba(2,8,23,0.7),inset_0_1px_1px_rgba(255,255,255,0.14)]'
              : 'bg-white/55 border border-white/85 shadow-[0_10px_24px_-12px_rgba(37,99,235,0.22),inset_0_1px_1.5px_rgba(255,255,255,0.95)]'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-semibold tracking-[0.01em] leading-snug ${
              darkMode ? 'text-sky-100/90' : 'text-[#153160]'
            }`}
          >
            <span className="whitespace-nowrap">100% Withdrawal Available</span>
            <span
              aria-hidden="true"
              className={`w-1 h-1 rounded-full shrink-0 ${
                darkMode ? 'bg-sky-400/80' : 'bg-[#2563eb]/65'
              }`}
            />
            <span className="whitespace-nowrap">Secure Account</span>
          </div>

          <div
            aria-hidden="true"
            className={`my-1.5 h-px w-full ${
              darkMode
                ? 'bg-gradient-to-r from-transparent via-sky-300/20 to-transparent'
                : 'bg-gradient-to-r from-transparent via-[#3b82f6]/20 to-transparent'
            }`}
          />

          <div
            className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10.5px] font-medium tracking-[0.01em] leading-snug ${
              darkMode ? 'text-sky-200/80' : 'text-[#28477a]'
            }`}
          >
            <span className="whitespace-nowrap">Data Protected</span>
            <span
              aria-hidden="true"
              className={`w-1 h-1 rounded-full shrink-0 ${
                darkMode ? 'bg-sky-400/75' : 'bg-[#2563eb]/55'
              }`}
            />
            <span className="whitespace-nowrap">Trusted Payments</span>
            <span
              aria-hidden="true"
              className={`w-1 h-1 rounded-full shrink-0 ${
                darkMode ? 'bg-sky-400/75' : 'bg-[#2563eb]/55'
              }`}
            />
            <span className="whitespace-nowrap">Real Rewards</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
