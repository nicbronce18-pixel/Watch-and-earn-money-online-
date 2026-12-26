export interface CountryRegion {
  code: string; // ISO 3166-1 alpha-2 (e.g. 'IN', 'US')
  name: string;
  flag: string;
  currencyCode: string; // ISO 4217 (e.g. 'INR', 'USD')
  currencySymbol: string;
  locale: string;
  /**
   * Proportional ad payout multiplier relative to the India base rate (1.0x),
   * calibrated to regional mobile/video ad eCPM revenue generation.
   */
  adRateMultiplier: number;
  adTierLabel: 'Base Rate' | 'Growth Rate' | 'High Rate' | 'Premium Rate';
  regionGroup: string;
}

export const DEFAULT_COUNTRY_CODE = 'IN';
export const DEFAULT_CURRENCY_CODE = 'INR';
export const MAX_AD_REWARD_INR = 100;

export const SUPPORTED_COUNTRIES: CountryRegion[] = [
  {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    currencyCode: 'INR',
    currencySymbol: '₹',
    locale: 'en-IN',
    adRateMultiplier: 1.0,
    adTierLabel: 'Base Rate',
    regionGroup: 'South Asia',
  },
  {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    currencyCode: 'USD',
    currencySymbol: '$',
    locale: 'en-US',
    adRateMultiplier: 3.5,
    adTierLabel: 'Premium Rate',
    regionGroup: 'North America',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currencyCode: 'GBP',
    currencySymbol: '£',
    locale: 'en-GB',
    adRateMultiplier: 2.9,
    adTierLabel: 'High Rate',
    regionGroup: 'Europe',
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    currencyCode: 'CAD',
    currencySymbol: 'CA$',
    locale: 'en-CA',
    adRateMultiplier: 2.75,
    adTierLabel: 'High Rate',
    regionGroup: 'North America',
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    currencyCode: 'AUD',
    currencySymbol: 'A$',
    locale: 'en-AU',
    adRateMultiplier: 2.8,
    adTierLabel: 'High Rate',
    regionGroup: 'Oceania',
  },
  {
    code: 'CH',
    name: 'Switzerland',
    flag: '🇨🇭',
    currencyCode: 'CHF',
    currencySymbol: 'CHF',
    locale: 'de-CH',
    adRateMultiplier: 3.3,
    adTierLabel: 'Premium Rate',
    regionGroup: 'Europe',
  },
  {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    currencyCode: 'EUR',
    currencySymbol: '€',
    locale: 'de-DE',
    adRateMultiplier: 2.6,
    adTierLabel: 'High Rate',
    regionGroup: 'Europe',
  },
  {
    code: 'FR',
    name: 'France',
    flag: '🇫🇷',
    currencyCode: 'EUR',
    currencySymbol: '€',
    locale: 'fr-FR',
    adRateMultiplier: 2.5,
    adTierLabel: 'High Rate',
    regionGroup: 'Europe',
  },
  {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    currencyCode: 'SGD',
    currencySymbol: 'S$',
    locale: 'en-SG',
    adRateMultiplier: 2.45,
    adTierLabel: 'High Rate',
    regionGroup: 'Southeast Asia',
  },
  {
    code: 'JP',
    name: 'Japan',
    flag: '🇯🇵',
    currencyCode: 'JPY',
    currencySymbol: '¥',
    locale: 'ja-JP',
    adRateMultiplier: 2.4,
    adTierLabel: 'High Rate',
    regionGroup: 'East Asia',
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    currencyCode: 'AED',
    currencySymbol: 'AED',
    locale: 'en-AE',
    adRateMultiplier: 2.3,
    adTierLabel: 'High Rate',
    regionGroup: 'Middle East',
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    flag: '🇸🇦',
    currencyCode: 'SAR',
    currencySymbol: 'SAR',
    locale: 'en-SA',
    adRateMultiplier: 1.85,
    adTierLabel: 'Growth Rate',
    regionGroup: 'Middle East',
  },
  {
    code: 'MX',
    name: 'Mexico',
    flag: '🇲🇽',
    currencyCode: 'MXN',
    currencySymbol: 'MX$',
    locale: 'es-MX',
    adRateMultiplier: 1.55,
    adTierLabel: 'Growth Rate',
    regionGroup: 'Latin America',
  },
  {
    code: 'ZA',
    name: 'South Africa',
    flag: '🇿🇦',
    currencyCode: 'ZAR',
    currencySymbol: 'R',
    locale: 'en-ZA',
    adRateMultiplier: 1.5,
    adTierLabel: 'Growth Rate',
    regionGroup: 'Africa',
  },
  {
    code: 'BR',
    name: 'Brazil',
    flag: '🇧🇷',
    currencyCode: 'BRL',
    currencySymbol: 'R$',
    locale: 'pt-BR',
    adRateMultiplier: 1.45,
    adTierLabel: 'Growth Rate',
    regionGroup: 'Latin America',
  },
  {
    code: 'PH',
    name: 'Philippines',
    flag: '🇵🇭',
    currencyCode: 'PHP',
    currencySymbol: '₱',
    locale: 'en-PH',
    adRateMultiplier: 1.2,
    adTierLabel: 'Base Rate',
    regionGroup: 'Southeast Asia',
  },
  {
    code: 'ID',
    name: 'Indonesia',
    flag: '🇮🇩',
    currencyCode: 'IDR',
    currencySymbol: 'Rp',
    locale: 'id-ID',
    adRateMultiplier: 1.15,
    adTierLabel: 'Base Rate',
    regionGroup: 'Southeast Asia',
  },
  {
    code: 'PK',
    name: 'Pakistan',
    flag: '🇵🇰',
    currencyCode: 'PKR',
    currencySymbol: 'Rs',
    locale: 'en-PK',
    adRateMultiplier: 1.0,
    adTierLabel: 'Base Rate',
    regionGroup: 'South Asia',
  },
  {
    code: 'BD',
    name: 'Bangladesh',
    flag: '🇧🇩',
    currencyCode: 'BDT',
    currencySymbol: '৳',
    locale: 'en-BD',
    adRateMultiplier: 1.0,
    adTierLabel: 'Base Rate',
    regionGroup: 'South Asia',
  },
  {
    code: 'NG',
    name: 'Nigeria',
    flag: '🇳🇬',
    currencyCode: 'NGN',
    currencySymbol: '₦',
    locale: 'en-NG',
    adRateMultiplier: 1.0,
    adTierLabel: 'Base Rate',
    regionGroup: 'Africa',
  },
];

export const SUPPORTED_CURRENCY_CODES: string[] = Array.from(
  new Set(SUPPORTED_COUNTRIES.map((c) => c.currencyCode))
);

/**
 * Fallback exchange rates relative to 1 INR.
 * Only used if upstream real-time exchange rate APIs are unreachable.
 */
export const FALLBACK_RATES_FROM_INR: Record<string, number> = {
  INR: 1,
  USD: 0.0118,
  GBP: 0.0093,
  CAD: 0.0165,
  AUD: 0.0182,
  CHF: 0.0104,
  EUR: 0.0112,
  SGD: 0.0159,
  JPY: 1.81,
  AED: 0.0434,
  SAR: 0.0443,
  MXN: 0.239,
  ZAR: 0.214,
  BRL: 0.071,
  PHP: 0.694,
  IDR: 188.5,
  PKR: 3.29,
  BDT: 1.41,
  NGN: 18.4,
};

export interface ExchangeRatesPayload {
  base: 'INR';
  rates: Record<string, number>;
  source: 'live' | 'fallback';
  updatedAt: string;
}

const COUNTRY_BY_CODE = new Map<string, CountryRegion>(
  SUPPORTED_COUNTRIES.map((c) => [c.code, c])
);

const COUNTRY_BY_CURRENCY = new Map<string, CountryRegion>();
for (const c of SUPPORTED_COUNTRIES) {
  if (!COUNTRY_BY_CURRENCY.has(c.currencyCode)) {
    COUNTRY_BY_CURRENCY.set(c.currencyCode, c);
  }
}

export function isSupportedCountryCode(code: string): boolean {
  return COUNTRY_BY_CODE.has(code.trim().toUpperCase());
}

export function isSupportedCurrencyCode(code: string): boolean {
  return SUPPORTED_CURRENCY_CODES.includes(code.trim().toUpperCase());
}

export function getCountryByCode(code?: string | null): CountryRegion {
  const normalized = (code || '').trim().toUpperCase();
  return COUNTRY_BY_CODE.get(normalized) ?? SUPPORTED_COUNTRIES[0];
}

export function getCurrencyLocale(currencyCode: string, countryCode?: string): string {
  if (countryCode) {
    const country = COUNTRY_BY_CODE.get(countryCode.trim().toUpperCase());
    if (country && country.currencyCode === currencyCode.trim().toUpperCase()) {
      return country.locale;
    }
  }
  const byCurr = COUNTRY_BY_CURRENCY.get(currencyCode.trim().toUpperCase());
  return byCurr?.locale ?? 'en-US';
}

export function getCurrencySymbol(currencyCode: string): string {
  const byCurr = COUNTRY_BY_CURRENCY.get(currencyCode.trim().toUpperCase());
  return byCurr?.currencySymbol ?? currencyCode.toUpperCase();
}

export function getRateForCurrency(
  currencyCode: string,
  rates: Record<string, number>
): number {
  const code = currencyCode.trim().toUpperCase();
  if (code === 'INR') return 1;
  const candidate = rates[code];
  if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0) {
    return candidate;
  }
  return FALLBACK_RATES_FROM_INR[code] ?? 1;
}

/**
 * Calculates the canonical INR ad reward for a user in a specific country.
 * India (and other base-rate regions) receive the base rate (1.0x).
 * Higher ad-revenue regions like the US receive proportionally higher payouts (up to 3.5x).
 */
export function calculateRegionalAdRewardInr(
  baseRewardInr: number,
  countryCode?: string | null
): number {
  const safeBase = Number.isFinite(baseRewardInr) && baseRewardInr > 0 ? baseRewardInr : 0.1;
  const region = getCountryByCode(countryCode);
  const raw = safeBase * region.adRateMultiplier;
  const clamped = Math.min(Math.max(raw, 0.01), MAX_AD_REWARD_INR);
  return Number(clamped.toFixed(2));
}

export function convertInrToCurrency(
  amountInr: number,
  currencyCode: string,
  rates: Record<string, number>
): number {
  const safeAmount = Number.isFinite(amountInr) ? amountInr : 0;
  const code = currencyCode.trim().toUpperCase();
  const rate = getRateForCurrency(code, rates);
  const converted = safeAmount * rate;
  const decimals = code === 'JPY' || code === 'IDR' ? 0 : 2;
  return Number(converted.toFixed(decimals));
}

export function convertCurrencyToInr(
  localAmount: number,
  currencyCode: string,
  rates: Record<string, number>
): number {
  const safeAmount = Number.isFinite(localAmount) ? localAmount : 0;
  const code = currencyCode.trim().toUpperCase();
  const rate = getRateForCurrency(code, rates);
  if (rate <= 0) return 0;
  return Number((safeAmount / rate).toFixed(2));
}

export function formatDirectCurrency(
  localAmount: number,
  currencyCode: string,
  countryCode?: string
): string {
  const code = currencyCode.trim().toUpperCase() || DEFAULT_CURRENCY_CODE;
  const locale = getCurrencyLocale(code, countryCode);
  const isZeroDecimal = code === 'JPY' || code === 'IDR';
  const safeAmount = Number.isFinite(localAmount) ? localAmount : 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: isZeroDecimal ? 0 : 2,
      maximumFractionDigits: isZeroDecimal ? 0 : 2,
    }).format(safeAmount);
  } catch {
    const sym = getCurrencySymbol(code);
    return `${sym}${safeAmount.toFixed(isZeroDecimal ? 0 : 2)}`;
  }
}

export function formatLocalCurrency(
  amountInr: number,
  currencyCode: string,
  rates: Record<string, number>,
  countryCode?: string
): string {
  const local = convertInrToCurrency(amountInr, currencyCode, rates);
  return formatDirectCurrency(local, currencyCode, countryCode);
}

export function getMinWithdrawalLocal(
  minWithdrawalInr: number,
  currencyCode: string,
  rates: Record<string, number>
): number {
  const code = currencyCode.trim().toUpperCase();
  if (code === 'INR') return minWithdrawalInr;
  const exact = convertInrToCurrency(minWithdrawalInr, code, rates);
  if (code === 'JPY' || code === 'IDR') {
    return Math.ceil(exact);
  }
  return Number(exact.toFixed(2));
}

export function getWithdrawalPresetsLocal(
  currencyCode: string,
  rates: Record<string, number>,
  basePresetsInr: number[] = [100, 200, 500]
): { label: string; localValue: number; inrValue: number }[] {
  const code = currencyCode.trim().toUpperCase();
  const sym = getCurrencySymbol(code);
  const isZeroDecimal = code === 'JPY' || code === 'IDR';
  return basePresetsInr.map((inrValue) => {
    const localValue =
      code === 'INR' ? inrValue : convertInrToCurrency(inrValue, code, rates);
    const label =
      code === 'INR'
        ? `₹${inrValue}`
        : `${sym}${isZeroDecimal ? Math.round(localValue) : localValue.toFixed(2)}`;
    return { label, localValue, inrValue };
  });
}

export function formatExchangeRateSummary(
  currencyCode: string,
  rates: Record<string, number>
): string | null {
  const code = currencyCode.trim().toUpperCase();
  if (code === 'INR') return null;
  const rate = getRateForCurrency(code, rates);
  if (rate <= 0) return null;
  if (rate < 1) {
    const inrPerUnit = 1 / rate;
    return `1 ${code} = ₹${inrPerUnit.toFixed(2)}`;
  }
  return `₹1 = ${rate.toFixed(2)} ${code}`;
}
