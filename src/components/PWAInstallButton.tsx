import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          id="installAppBtn"
          type="button"
          onClick={handleClick}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#0ea5e9] px-4 py-3 text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)] flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-transform"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-white" />
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-sm font-extrabold leading-tight">
                {isIOS ? 'Install on iPhone' : 'Install Android App'}
              </span>
              <span className="block text-[11px] text-sky-100 leading-snug mt-0.5 truncate">
                Add BlueVault to your home screen
              </span>
            </span>
          </span>
          <Download className="w-4 h-4 text-white shrink-0" />
        </button>
      ) : (
        <button
          id="installAppBtn"
          type="button"
          onClick={handleClick}
          aria-label="Install BlueVault App"
          className="min-h-[38px] px-3 rounded-full bg-white/90 hover:bg-white border border-sky-200 text-[#1b5cd6] text-[11.5px] font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install on iPhone or iPad"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#082256]/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-xs rounded-[26px] bg-white border border-sky-100 p-5 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-base font-extrabold text-[#081c44]">
                Install BlueVault
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              1. Tap the <strong>Share</strong> button in Safari.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
              <br />
              3. Tap <strong>Add</strong> to launch BlueVault full-screen.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full h-10 rounded-xl bg-[#1d4ed8] text-white text-xs font-bold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
