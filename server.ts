import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  calculateRegionalAdRewardInr,
  convertInrToCurrency,
  FALLBACK_RATES_FROM_INR,
  formatDirectCurrency,
  getCountryByCode,
  isSupportedCountryCode,
  isSupportedCurrencyCode,
  SUPPORTED_CURRENCY_CODES,
  type ExchangeRatesPayload,
} from './src/lib/regions.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

// Allowlisted HTTPS real-time exchange rate providers (base: INR, no secrets needed)
const FX_PROVIDERS = [
  'https://open.er-api.com/v6/latest/INR',
  'https://api.frankfurter.app/latest?from=INR',
] as const;

let cachedRates: { payload: ExchangeRatesPayload; fetchedAtMs: number } | null = null;
let inflightFetch: Promise<ExchangeRatesPayload> | null = null;

function sanitizeRates(rawRates: Record<string, unknown>): Record<string, number> {
  const cleaned: Record<string, number> = { ...FALLBACK_RATES_FROM_INR, INR: 1 };
  for (const code of SUPPORTED_CURRENCY_CODES) {
    if (code === 'INR') {
      cleaned.INR = 1;
      continue;
    }
    const value = rawRates[code];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      cleaned[code] = value;
    }
  }
  return cleaned;
}

async function fetchLiveExchangeRates(): Promise<ExchangeRatesPayload> {
  for (const url of FX_PROVIDERS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) continue;

      const data = (await response.json()) as {
        rates?: Record<string, unknown>;
        time_last_update_utc?: string;
        date?: string;
      };

      if (data && data.rates && typeof data.rates === 'object') {
        const rates = sanitizeRates(data.rates);
        // Confirm at least USD was returned live
        if (typeof data.rates.USD === 'number' && data.rates.USD > 0) {
          return {
            base: 'INR',
            rates,
            source: 'live',
            updatedAt: new Date().toISOString(),
          };
        }
      }
    } catch {
      // Try next provider
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    base: 'INR',
    rates: { ...FALLBACK_RATES_FROM_INR },
    source: 'fallback',
    updatedAt: new Date().toISOString(),
  };
}

async function getExchangeRates(forceRefresh = false): Promise<ExchangeRatesPayload> {
  const now = Date.now();
  if (!forceRefresh && cachedRates && now - cachedRates.fetchedAtMs < CACHE_TTL_MS) {
    return cachedRates.payload;
  }

  if (!inflightFetch) {
    inflightFetch = fetchLiveExchangeRates()
      .then((payload) => {
        cachedRates = { payload, fetchedAtMs: Date.now() };
        return payload;
      })
      .finally(() => {
        inflightFetch = null;
      });
  }

  return inflightFetch;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Public Unity Ads & AppCreator24 connection metadata (no secrets)
  app.get('/api/ads-config', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      appName: 'Watch and earn money online',
      packageName: 'com.earningapp.app',
      provider: 'unity-ads',
      appCreator24Ready: true,
      gameId: process.env.VITE_UNITY_GAME_ID || '800556992',
      admobAppId:
        process.env.VITE_ADMOB_APP_ID || 'ca-app-pub-6289088671754250~6217043961',
      androidFirebaseProjectId: 'watch-and-earn-money-onl-11bb9',
      interstitialPlacementId:
        process.env.VITE_UNITY_INTERSTITIAL_PLACEMENT_ID || 'BP_Interstitial_Android',
      rewardedPlacementId:
        process.env.VITE_UNITY_REWARDED_PLACEMENT_ID || 'BP_Rewarded_Android',
      triggerMode: 'js-bridge',
      jsBridgeRewarded: 'window.AppCreator24.showRewardedAd()',
      jsBridgeAndroidFallback: `window.Android.showRewardedAd('${process.env.VITE_UNITY_GAME_ID || '800556992'}', '${process.env.VITE_UNITY_REWARDED_PLACEMENT_ID || 'BP_Rewarded_Android'}')`,
      webUrl:
        process.env.APP_URL ||
        'https://ais-pre-tcho5swsoemmd2erwggycr-463682444278.asia-east1.run.app',
    });
  });

  // Real-time exchange rates (base INR -> all supported local currencies)
  app.get('/api/exchange-rates', async (req, res) => {
    try {
      const force = req.query.refresh === '1';
      const payload = await getExchangeRates(force);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(payload);
    } catch {
      res.status(200).json({
        base: 'INR',
        rates: { ...FALLBACK_RATES_FROM_INR },
        source: 'fallback',
        updatedAt: new Date().toISOString(),
      } satisfies ExchangeRatesPayload);
    }
  });

  // Backend wallet conversion endpoint using real-time rates
  app.get('/api/wallet/convert', async (req, res) => {
    const rawAmount = typeof req.query.amountInr === 'string' ? req.query.amountInr : '';
    const rawCurrency =
      typeof req.query.currency === 'string' ? req.query.currency.trim().toUpperCase() : 'INR';
    const rawCountry =
      typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : '';

    const amountInr = Number(rawAmount);
    if (!Number.isFinite(amountInr) || amountInr < 0 || amountInr > 100_000_000) {
      res.status(400).json({ error: 'Invalid amountInr parameter.' });
      return;
    }

    if (!isSupportedCurrencyCode(rawCurrency)) {
      res.status(400).json({ error: 'Unsupported currency code.' });
      return;
    }

    const countryCode = isSupportedCountryCode(rawCountry) ? rawCountry : undefined;
    const fx = await getExchangeRates();
    const rate = fx.rates[rawCurrency] ?? 1;
    const convertedAmount = convertInrToCurrency(amountInr, rawCurrency, fx.rates);

    res.json({
      amountInr: Number(amountInr.toFixed(2)),
      currency: rawCurrency,
      rate,
      convertedAmount,
      formatted: formatDirectCurrency(convertedAmount, rawCurrency, countryCode),
      source: fx.source,
      updatedAt: fx.updatedAt,
    });
  });

  // Backend regional ad payout calculator
  app.get('/api/ad-payout', async (req, res) => {
    const rawCountry =
      typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : 'IN';
    const rawBase =
      typeof req.query.baseRewardInr === 'string' ? req.query.baseRewardInr : '15';

    const baseRewardInr = Number(rawBase);
    if (!Number.isFinite(baseRewardInr) || baseRewardInr <= 0 || baseRewardInr > 50) {
      res.status(400).json({ error: 'Invalid baseRewardInr parameter.' });
      return;
    }

    const region = getCountryByCode(rawCountry);
    const fx = await getExchangeRates();
    const rewardInr = calculateRegionalAdRewardInr(baseRewardInr, region.code);
    const localReward = convertInrToCurrency(rewardInr, region.currencyCode, fx.rates);

    res.json({
      countryCode: region.code,
      countryName: region.name,
      currencyCode: region.currencyCode,
      adRateMultiplier: region.adRateMultiplier,
      adTierLabel: region.adTierLabel,
      baseRewardInr: Number(baseRewardInr.toFixed(2)),
      rewardInr,
      localReward,
      formattedLocalReward: formatDirectCurrency(
        localReward,
        region.currencyCode,
        region.code
      ),
      exchangeRate: fx.rates[region.currencyCode] ?? 1,
      rateSource: fx.source,
      updatedAt: fx.updatedAt,
    });
  });

  if (!IS_PRODUCTION) {
    app.use(express.static(path.resolve(__dirname, 'public')));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 in middlewareMode still calls transport.connect() on port 24678 even
    // when hmr/ws are false; omit only that connect call so style/HMR exports stay intact.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middlewareMode */'
          )
          .replace(
            'setupForwardConsoleHandler(transport, forwardConsole);',
            '/* Console WS forwarding disabled in middlewareMode */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BlueVault server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
