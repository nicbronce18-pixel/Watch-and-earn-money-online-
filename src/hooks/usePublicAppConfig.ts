import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  DEFAULT_APP_CONFIG,
  normalizeAppConfig,
  type AdminBanner,
  type AdminBroadcastNotification,
  type AdminCustomOffer,
  type AdminPaymentMethod,
  type AppConfig,
} from '../lib/adminConfig';

function toMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: unknown }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds: unknown }).seconds === 'number') {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

export interface PublicAppData {
  config: AppConfig;
  banners: AdminBanner[];
  offers: AdminCustomOffer[];
  paymentMethods: AdminPaymentMethod[];
  notifications: AdminBroadcastNotification[];
}

export function usePublicAppData(isSignedIn: boolean): PublicAppData {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [offers, setOffers] = useState<AdminCustomOffer[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<AdminPaymentMethod[]>([]);
  const [notifications, setNotifications] = useState<AdminBroadcastNotification[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadPublicCatalog() {
      try {
        const cfgSnap = await getDoc(doc(db, 'appConfig', 'global'));
        if (!cancelled && cfgSnap.exists()) {
          setConfig(normalizeAppConfig(cfgSnap.data()));
        }
      } catch {
        // Keep safe defaults if config doc hasn't been created yet
      }

      try {
        const bannersSnap = await getDocs(
          query(collection(db, 'banners'), where('active', '==', true), limit(10))
        );
        if (!cancelled) {
          setBanners(
            bannersSnap.docs
              .map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  imageUrl: String(raw.imageUrl || ''),
                  targetLink: String(raw.targetLink || ''),
                  active: Boolean(raw.active),
                  createdAtMs: toMs(raw.createdAt),
                };
              })
              .sort((a, b) => b.createdAtMs - a.createdAtMs)
          );
        }
      } catch {
        // Leave empty
      }

      try {
        const offersSnap = await getDocs(
          query(collection(db, 'customOffers'), where('active', '==', true), limit(20))
        );
        if (!cancelled) {
          setOffers(
            offersSnap.docs
              .map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  title: String(raw.title || ''),
                  url: String(raw.url || ''),
                  rewardCoins: Number(raw.rewardCoins || 0),
                  timerSeconds: Number(raw.timerSeconds || 30),
                  active: Boolean(raw.active),
                  createdAtMs: toMs(raw.createdAt),
                };
              })
              .sort((a, b) => b.createdAtMs - a.createdAtMs)
          );
        }
      } catch {
        // Leave empty
      }

      try {
        const paySnap = await getDocs(
          query(collection(db, 'paymentMethods'), where('active', '==', true), limit(15))
        );
        if (!cancelled) {
          setPaymentMethods(
            paySnap.docs
              .map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  name: String(raw.name || ''),
                  minWithdrawInr: Number(raw.minWithdrawInr || 100),
                  active: Boolean(raw.active),
                  createdAtMs: toMs(raw.createdAt),
                };
              })
              .sort((a, b) => b.createdAtMs - a.createdAtMs)
          );
        }
      } catch {
        // Leave empty
      }
    }

    void loadPublicCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isSignedIn) {
      setNotifications([]);
      return;
    }
    let cancelled = false;
    getDocs(query(collection(db, 'notifications'), limit(20)))
      .then((snap) => {
        if (cancelled) return;
        setNotifications(
          snap.docs
            .map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                title: String(raw.title || ''),
                body: String(raw.body || ''),
                imageUrl: String(raw.imageUrl || ''),
                createdAtMs: toMs(raw.createdAt),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
        );
      })
      .catch(() => {
        if (!cancelled) setNotifications([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  return { config, banners, offers, paymentMethods, notifications };
}
