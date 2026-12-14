import { useCallback, useEffect, useState } from 'react';
import {
  FALLBACK_RATES_FROM_INR,
  type ExchangeRatesPayload,
} from '../lib/regions';

export interface ExchangeRatesState {
  rates: Record<string, number>;
  source: 'live' | 'fallback';
  updatedAt: string | null;
  loading: boolean;
  refreshRates: () => Promise<void>;
}

export function useExchangeRates(): ExchangeRatesState {
  const [rates, setRates] = useState<Record<string, number>>(() => ({
    ...FALLBACK_RATES_FROM_INR,
  }));
  const [source, setSource] = useState<'live' | 'fallback'>('fallback');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadRates = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const url = force ? '/api/exchange-rates?refresh=1' : '/api/exchange-rates';
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return;
      const data = (await response.json()) as Partial<ExchangeRatesPayload>;
      if (data.rates && typeof data.rates === 'object') {
        setRates({ ...FALLBACK_RATES_FROM_INR, ...data.rates, INR: 1 });
        setSource(data.source === 'live' ? 'live' : 'fallback');
        setUpdatedAt(typeof data.updatedAt === 'string' ? data.updatedAt : null);
      }
    } catch {
      // Keep fallback rates if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRates(false);
    const interval = window.setInterval(() => {
      void loadRates(false);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [loadRates]);

  const refreshRates = useCallback(async () => {
    await loadRates(true);
  }, [loadRates]);

  return {
    rates,
    source,
    updatedAt,
    loading,
    refreshRates,
  };
}
