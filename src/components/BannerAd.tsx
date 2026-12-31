import React, { useEffect, useState } from 'react';

export const BANNER_PLACEMENT_ID = 'Banner_Android';

export interface BannerAdProps {
  position?: 'top' | 'bottom';
  placementId?: string;
}

interface AndroidAdsBannerWindow extends Window {
  AndroidAds?: {
    loadBannerAd?: (placementId: string, position: 'top' | 'bottom') => void;
    destroyBannerAd?: () => void;
  };
}

export function BannerAd({
  position = 'bottom',
  placementId = BANNER_PLACEMENT_ID,
}: BannerAdProps) {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const win =
      typeof window !== 'undefined'
        ? (window as AndroidAdsBannerWindow)
        : undefined;

    try {
      if (typeof win?.AndroidAds?.loadBannerAd === 'function') {
        win.AndroidAds.loadBannerAd(placementId, position);
      }
      setLoaded(true);
    } catch {
      setHasError(true);
    }

    return () => {
      try {
        if (typeof win?.AndroidAds?.destroyBannerAd === 'function') {
          win.AndroidAds.destroyBannerAd();
        }
      } catch {
        // Ignore teardown errors from native WebView bridges
      }
    };
  }, [placementId, position]);

  if (hasError) return null;

  return (
    <div
      className={`w-full flex items-center justify-center bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 h-[50px] ${
        position === 'bottom'
          ? 'fixed bottom-0 left-0 right-0 z-30 border-t'
          : 'border-b'
      }`}
      aria-label="Banner Advertisement"
    >
      {loaded ? 'Unity Banner Ad Slot (320×50)' : 'Loading banner...'}
    </div>
  );
}
