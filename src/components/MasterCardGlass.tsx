import { formatCoins } from '../lib/validation';
import { CoinIcon } from './CoinIcon';

interface MasterCardGlassProps {
  balance: number;
  holderName: string;
  cardLast4?: string;
  balanceLabel?: string;
  formattedBalance?: string;
  secondaryText?: string;
}

export function MasterCardGlass({
  balance,
  holderName,
  balanceLabel = 'Available Coins',
  formattedBalance,
  secondaryText = '100 Coins = ₹1',
}: MasterCardGlassProps) {
  return (
    <div className="blue-master-card relative overflow-hidden rounded-[26px] px-6 py-5 aspect-[1.586/1] w-full flex flex-col justify-between select-none">
      {/* Top-right sweeping translucent blue waves matching reference card */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 252"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="bvWaveLower" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#60a5fa" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.62" />
          </linearGradient>
          <linearGradient id="bvWaveUpper" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#3b82f6" stopOpacity="0.74" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.86" />
          </linearGradient>
          <radialGradient id="bvCornerGlow" cx="85%" cy="18%" r="45%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft ambient sky glow behind waves */}
        <rect x="0" y="0" width="400" height="252" fill="url(#bvCornerGlow)" />

        {/* Lower translucent ribbon wave */}
        <path
          d="M 218,0 C 260,34 316,74 366,95 C 382,102 393,103 400,101 L 400,0 Z"
          fill="url(#bvWaveLower)"
        />

        {/* Upper deeper blue curved wave */}
        <path
          d="M 262,0 C 296,24 334,54 368,66 C 383,71 393,70 400,66 L 400,0 Z"
          fill="url(#bvWaveUpper)"
        />
      </svg>

      {/* Top Row: Metallic Silver EMV Chip + Royal Blue Contactless Icon */}
      <div className="relative z-10 flex items-center gap-3.5">
        <div
          aria-hidden="true"
          className="w-[46px] h-[34px] rounded-[8px] bg-gradient-to-br from-[#e7edf4] via-[#ffffff] to-[#cfd8e3] border border-slate-300/90 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_2px_5px_rgba(15,23,42,0.08)] relative overflow-hidden"
        >
          {/* Horizontal center line */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-px h-[1px] bg-slate-400/55" />
          {/* Left & right vertical dividers */}
          <div className="absolute inset-y-0 left-[32%] w-[1px] bg-slate-400/55" />
          <div className="absolute inset-y-0 right-[32%] w-[1px] bg-slate-400/55" />
          {/* Inner rounded contact pad */}
          <div className="absolute inset-x-[21%] inset-y-[22%] rounded-[4px] border border-slate-400/55 bg-gradient-to-b from-white/55 to-slate-200/35" />
        </div>

        {/* Crisp Blue Contactless Waves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px] text-[#1a68e8]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <circle cx="5.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
          <path d="M9 8.8a4.6 4.6 0 0 1 0 6.4" />
          <path d="M12.4 6.2a8.2 8.2 0 0 1 0 11.6" />
          <path d="M15.8 3.8a11.6 11.6 0 0 1 0 16.4" />
        </svg>
      </div>

      {/* Middle Row: Available Coins + Rate Line + Hairline Divider */}
      <div className="relative z-10 mt-2">
        <p className="text-[12.5px] font-medium text-[#526582] leading-tight mb-1">
          {balanceLabel}
        </p>
        <p className="font-mono tabular-nums text-[29px] font-extrabold tracking-tight text-[#071433] leading-none whitespace-nowrap inline-flex items-center gap-2">
          <CoinIcon size={28} className="drop-shadow-[0_2px_6px_rgba(245,158,11,0.38)]" />
          <span>{formattedBalance ?? formatCoins(balance)}</span>
        </p>
        {secondaryText && (
          <p className="text-[11px] font-semibold text-[#1d5bd6] mt-1.5 leading-tight">
            {secondaryText}
          </p>
        )}
        <div
          aria-hidden="true"
          className="mt-2.5 h-px w-[78%] bg-gradient-to-r from-[#b5cde9]/85 via-[#bed4ee]/45 to-transparent"
        />
      </div>

      {/* Bottom Row: Card Holder + Vivid Overlapping Dual Circles */}
      <div className="relative z-10 flex items-end justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#526582] leading-tight">
            Card Holder
          </p>
          <p className="font-display text-[16.5px] font-extrabold text-[#071433] tracking-tight truncate max-w-[205px] mt-0.5 leading-snug">
            {holderName}
          </p>
        </div>

        {/* Mastercard-style overlapping red & amber circles with soft glow */}
        <div
          aria-hidden="true"
          className="relative flex items-center shrink-0 pr-0.5 drop-shadow-[0_4px_10px_rgba(235,0,27,0.2)]"
        >
          <span className="w-[34px] h-[34px] rounded-full bg-[#ED001C]" />
          <span className="w-[34px] h-[34px] rounded-full bg-[#FF9A00] -ml-3.5 mix-blend-multiply" />
        </div>
      </div>
    </div>
  );
}
