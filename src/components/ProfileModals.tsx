import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  FileText,
  ImagePlus,
  ShieldCheck,
  UserCheck,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import type { WalletAccount } from '../hooks/useBlueVault';
import {
  PRIVACY_POLICY_SECTIONS,
  PROFILE_AVATAR_PRESETS,
  TERMS_CONDITIONS_SECTIONS,
} from '../lib/constants';
import { getCountryByCode } from '../lib/regions';
import { formatINR, maskAccountNumber } from '../lib/validation';

function renderInMobileShell(node: ReactNode) {
  if (typeof document === 'undefined') return node;
  const shell = document.querySelector('[data-testid="mobile-app-shell"]');
  return shell ? createPortal(node, shell) : node;
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface PhotoPickerModalProps {
  open: boolean;
  currentPhotoUrl: string;
  googlePhotoUrl: string | null;
  onClose: () => void;
  onSelectPhoto: (
    url: string,
    isLocalDataUrl?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function PhotoPickerModal({
  open,
  currentPhotoUrl,
  googlePhotoUrl,
  onClose,
  onSelectPhoto,
}: PhotoPickerModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a JPG, PNG, or WebP image.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const res = await onSelectPhoto(dataUrl, true);
      if (res.ok) {
        onClose();
      } else {
        setError(res.error || 'Could not update photo.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process photo.');
    } finally {
      setBusy(false);
    }
  };

  const handlePresetClick = async (url: string) => {
    setError(null);
    setBusy(true);
    try {
      const res = await onSelectPhoto(url, false);
      if (res.ok) {
        onClose();
      } else {
        setError(res.error || 'Could not update photo.');
      }
    } finally {
      setBusy(false);
    }
  };

  return renderInMobileShell(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Change Profile Photo"
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#082256]/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-h-[86%] rounded-t-[28px] flex flex-col overflow-hidden border-t border-x border-sky-300/30 pb-safe">
        <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mt-2.5 mb-0.5 shrink-0" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-sky-200/12 shrink-0">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Change Profile Photo
            </h2>
            <p className="text-[11px] text-sky-200/70">
              Upload a photo or pick a studio avatar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo picker"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-full flex items-center justify-center text-sky-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto mobile-scroll">
          {/* Upload from Device */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="watch-ads-cta w-full h-12 rounded-2xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <ImagePlus className="w-4 h-4" />
            {busy ? 'Updating photo...' : 'Upload Photo from Device'}
          </button>

          {/* Use Google Account Photo if available */}
          {googlePhotoUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handlePresetClick(googlePhotoUrl)}
              className="w-full h-12 px-4 rounded-2xl glass-surface text-xs font-semibold text-sky-100 hover:text-white flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-3 min-w-0">
                <img
                  src={googlePhotoUrl}
                  alt="Google account"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-sky-300/35 shrink-0"
                />
                <span className="truncate">Use Google Account Photo</span>
              </span>
              {currentPhotoUrl === googlePhotoUrl && (
                <Check className="w-4 h-4 text-sky-300 shrink-0" />
              )}
            </button>
          )}

          {/* Preset Studio Avatars */}
          <div>
            <p className="text-xs font-medium text-sky-200/75 mb-3">
              Studio Avatars
            </p>
            <div className="grid grid-cols-4 gap-3">
              {PROFILE_AVATAR_PRESETS.map((preset) => {
                const selected = currentPhotoUrl === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={busy}
                    onClick={() => handlePresetClick(preset.url)}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer disabled:opacity-60"
                  >
                    <span
                      className={`relative w-16 h-16 rounded-full overflow-hidden border-2 transition-transform group-hover:scale-[1.03] block ${
                        selected
                          ? 'border-sky-300 shadow-[0_0_0_3px_rgba(56,189,248,0.28)]'
                          : 'border-sky-300/25'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </span>
                    <span className="text-[11px] font-medium text-sky-100/85">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}
        </div>
      </div>
    </div>
  );
}

interface AccountInfoModalProps {
  open: boolean;
  account: WalletAccount;
  isSignedIn: boolean;
  formatAmount?: (amountInr: number) => string;
  onClose: () => void;
  onOpenWallet: () => void;
}

export function AccountInfoModal({
  open,
  account,
  isSignedIn,
  formatAmount = formatINR,
  onClose,
  onOpenWallet,
}: AccountInfoModalProps) {
  const [copiedField, setCopiedField] = useState<'uid' | 'ref' | null>(null);
  const region = getCountryByCode(account.countryCode);

  if (!open) return null;

  const copyText = async (value: string, field: 'uid' | 'ref') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return renderInMobileShell(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account Information"
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#082256]/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-h-[88%] rounded-t-[28px] flex flex-col overflow-hidden border-t border-x border-sky-300/30 pb-safe">
        <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mt-2.5 mb-0.5 shrink-0" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-sky-200/12 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/18 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                Account Information
              </h2>
              <p className="text-[11px] text-sky-200/70 truncate">
                Identity, virtual card &amp; payout status
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account information"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-full flex items-center justify-center text-sky-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto mobile-scroll divide-y divide-sky-200/10">
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Profile Name</span>
            <span className="text-sm font-semibold text-white truncate">
              {account.displayName}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70 shrink-0">User ID</span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs text-sky-100 truncate max-w-[180px]">
                {account.uid}
              </span>
              <button
                type="button"
                onClick={() => copyText(account.uid, 'uid')}
                aria-label="Copy User ID"
                className="p-1.5 rounded-lg glass-surface text-sky-200 hover:text-white cursor-pointer shrink-0"
              >
                {copiedField === 'uid' ? (
                  <Check className="w-3.5 h-3.5 text-sky-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Google Account</span>
            <span className="text-sm text-white truncate">
              {isSignedIn ? account.email || 'Connected' : 'Not signed in'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Virtual Card</span>
            <span className="font-mono tabular-nums text-sm text-white">
              •••• •••• •••• {account.cardLast4}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Referral Code</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-semibold text-white">
                {account.referralCode}
              </span>
              <button
                type="button"
                onClick={() => copyText(account.referralCode, 'ref')}
                aria-label="Copy referral code"
                className="p-1.5 rounded-lg glass-surface text-sky-200 hover:text-white cursor-pointer"
              >
                {copiedField === 'ref' ? (
                  <Check className="w-3.5 h-3.5 text-sky-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Saved UPI ID</span>
            <span className="font-mono text-xs text-white truncate">
              {account.upiId || 'Not configured'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Saved Bank Account</span>
            <span className="text-xs text-white truncate">
              {account.bankAccountNumber
                ? `${account.bankName} · ${maskAccountNumber(account.bankAccountNumber)}`
                : 'Not configured'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Saved PayPal</span>
            <span className="font-mono text-xs text-white truncate">
              {account.paypalEmail || 'Not configured'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Country &amp; Currency</span>
            <span className="text-xs font-semibold text-white truncate">
              {region.flag} {region.name} ({account.currencyCode || region.currencyCode})
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-xs text-sky-200/70">Wallet Summary</span>
            <span className="font-mono tabular-nums text-xs text-sky-200">
              {formatAmount(account.balance)} · {account.adsWatched} ads
            </span>
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWallet();
              }}
              className="watch-ads-cta w-full h-12 rounded-2xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <WalletIcon className="w-4 h-4" />
              Manage UPI, Bank &amp; PayPal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LegalDocumentModalProps {
  docType: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export function LegalDocumentModal({
  docType,
  onClose,
}: LegalDocumentModalProps) {
  if (!docType) return null;

  const isPrivacy = docType === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions';
  const sections = isPrivacy
    ? PRIVACY_POLICY_SECTIONS
    : TERMS_CONDITIONS_SECTIONS;

  return renderInMobileShell(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#082256]/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-h-[86%] rounded-t-[28px] flex flex-col overflow-hidden border-t border-x border-sky-300/30 pb-safe">
        <div className="w-10 h-1 rounded-full bg-slate-400/45 mx-auto mt-2.5 mb-0.5 shrink-0" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-sky-200/12 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/18 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
              {isPrivacy ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                {title}
              </h2>
              <p className="text-[11px] text-sky-200/70 truncate">
                BlueVault · Effective December 2026
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-full flex items-center justify-center text-sky-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto mobile-scroll">
          {sections.map((section) => (
            <div key={section.heading} className="space-y-1.5">
              <h3 className="font-display text-sm font-semibold text-white">
                {section.heading}
              </h3>
              <p className="text-xs sm:text-sm text-sky-100/80 leading-relaxed">
                {section.body}
              </p>
            </div>
          ))}

          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full h-11 rounded-2xl glass-surface text-xs font-semibold text-white hover:bg-sky-500/20 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
