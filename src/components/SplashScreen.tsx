import { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  ready: boolean;
  onComplete: () => void;
}

const TRUST_LABELS = [
  '100% Withdrawal Available',
  'Secure Account',
  'Data Protected',
  'Trusted Payments',
  'Real Rewards',
];

export function SplashScreen({ ready, onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  useEffect(() => {
    const minDurationMs = 1800;
    const maxWaitMs = 3500;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / minDurationMs, 1);
      const eased = 1 - Math.pow(1 - ratio, 3);
      const isReady = readyRef.current || elapsed >= maxWaitMs;
      const target = isReady
        ? Math.round(eased * 100)
        : Math.min(92, Math.round(eased * 92));
      setProgress(target);

      if (ratio < 1 || !isReady) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setExiting(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!exiting) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 360);
    return () => window.clearTimeout(timer);
  }, [exiting, onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading BlueVault"
      className={`absolute inset-0 z-50 blue-white-glass-splash flex flex-col justify-between items-center px-5 py-7 pt-safe pb-safe transition-opacity duration-350 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle decorative glass refraction fields */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-20 -left-16 w-60 h-60 rounded-full bg-white/75 blur-3xl animate-splash-float" />
        <div className="absolute top-1/4 -right-20 w-64 h-64 rounded-full bg-sky-300/35 blur-3xl" />
        <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-80 h-60 rounded-full bg-blue-500/25 blur-3xl" />
      </div>

      {/* Top breathing spacer */}
      <div className="h-3 shrink-0" aria-hidden="true" />

      {/* Center: Frosted Blue-White Glass Brand Emblem, Name & Smooth Loader */}
      <div className="relative z-10 w-full max-w-[330px] flex flex-col items-center text-center">
        <div className="splash-glass-card rounded-[28px] px-7 py-8 w-full flex flex-col items-center">
          {/* Logo Emblem with subtle orbital light ring */}
          <div className="relative flex items-center justify-center mb-5">
            <div
              aria-hidden="true"
              className="w-22 h-22 rounded-[26px] border border-blue-400/30 animate-splash-spin absolute"
              style={{
                borderTopColor: 'rgba(37, 99, 235, 0.72)',
                borderRightColor: 'rgba(14, 165, 233, 0.35)',
              }}
            />
            <div className="splash-logo-emblem w-[74px] h-[74px] rounded-[22px] flex items-center justify-center relative z-10">
              {/* Custom geometric BlueVault vector mark */}
              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-10 h-10"
                aria-hidden="true"
              >
                <path
                  d="M24 5L39 11.5V23.2C39 32.8 32.6 40.4 24 43.2C15.4 40.4 9 32.8 9 23.2V11.5L24 5Z"
                  fill="url(#bvShield)"
                  fillOpacity="0.24"
                  stroke="white"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M17.5 19.5L24 31L30.5 19.5"
                  stroke="white"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="24" cy="15.5" r="2.2" fill="#BAE6FD" />
                <defs>
                  <linearGradient
                    id="bvShield"
                    x1="9"
                    y1="5"
                    x2="39"
                    y2="43"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#FFFFFF" />
                    <stop offset="1" stopColor="#7DD3FC" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>

          {/* App Name */}
          <h1 className="font-display text-[28px] font-extrabold tracking-tight text-[#071636]">
            BlueVault
          </h1>
          <p className="text-xs font-medium tracking-wide text-blue-900/65 mt-1">
            Rewards & Instant Payout Wallet
          </p>

          {/* Smooth Loading Bar */}
          <div className="w-full mt-7 space-y-2">
            <div className="relative h-2 w-full rounded-full bg-blue-950/10 overflow-hidden border border-white/75">
              <div
                className="h-full origin-left rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-blue-500 transition-transform duration-150 ease-out relative overflow-hidden"
                style={{ transform: `scaleX(${Math.max(progress, 4) / 100})` }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-splash-shimmer"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-medium text-blue-950/60">
              <span>Securing wallet session</span>
              <span className="font-mono tabular-nums text-blue-800 font-semibold">
                {progress}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Small Trust Labels (Unboxed Clean Typography) */}
      <footer className="relative z-10 w-full pt-5">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-medium text-[#0c2454]/80">
          {TRUST_LABELS.map((label, index) => (
            <span key={label} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span>{label}</span>
              {index < TRUST_LABELS.length - 1 && (
                <span aria-hidden="true" className="text-blue-500/55">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
}
