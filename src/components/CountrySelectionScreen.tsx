import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, Search } from 'lucide-react';
import { SPONSORED_ADS } from '../lib/constants';
import {
  calculateRegionalAdRewardInr,
  formatLocalCurrency,
  getCountryByCode,
  SUPPORTED_COUNTRIES,
  type CountryRegion,
} from '../lib/regions';

interface CountrySelectionScreenProps {
  initialCountryCode?: string;
  rates: Record<string, number>;
  rateSource: 'live' | 'fallback';
  saving?: boolean;
  allowCancel?: boolean;
  onCancel?: () => void;
  onConfirm: (country: CountryRegion) => Promise<void> | void;
}

const MAX_BASE_AD_REWARD_INR = Math.max(
  ...SPONSORED_ADS.map((ad) => ad.rewardInr)
);

export function CountrySelectionScreen({
  initialCountryCode,
  rates,
  rateSource,
  saving = false,
  allowCancel = false,
  onCancel,
  onConfirm,
}: CountrySelectionScreenProps) {
  const [selectedCode, setSelectedCode] = useState<string>(
    initialCountryCode && initialCountryCode.length === 2
      ? initialCountryCode.toUpperCase()
      : 'IN'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedCountry = useMemo(
    () => getCountryByCode(selectedCode),
    [selectedCode]
  );

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_COUNTRIES;
    return SUPPORTED_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currencyCode.toLowerCase().includes(q) ||
        c.regionGroup.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleSave = async () => {
    setError(null);
    try {
      await onConfirm(selectedCountry);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your country selection. Please try again.'
      );
    }
  };

  const selectedMaxRewardInr = calculateRegionalAdRewardInr(
    MAX_BASE_AD_REWARD_INR,
    selectedCountry.code
  );
  const selectedMaxRewardDisplay = formatLocalCurrency(
    selectedMaxRewardInr,
    selectedCountry.currencyCode,
    rates,
    selectedCountry.code
  );

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col neo-login-canvas text-[#081838]">
      {/* Subtle Ambient Orbs matching Login Aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-24 -left-24 w-[240px] h-[240px] rounded-full neo-orb-arc opacity-85" />
        <div className="absolute top-[18%] -right-16 w-[130px] h-[130px] rounded-full neo-orb-mid opacity-80" />
        <div className="absolute -bottom-24 -left-20 w-[210px] h-[210px] rounded-full neo-orb-arc opacity-75" />
      </div>

      {/* Top Header */}
      <div className="relative z-10 px-5 pt-5 pb-3 shrink-0 pt-safe">
        <div className="flex items-center justify-between gap-2 mb-3">
          {allowCancel && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Back to profile"
              className="min-h-[40px] px-3 rounded-xl neo-social-btn text-xs font-semibold text-[#13326b] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <div className="w-11 h-11 rounded-[15px] neo-squircle flex items-center justify-center text-[#1d63ff]">
              <Globe className="w-5 h-5" />
            </div>
          )}

          <span className="text-[11px] font-semibold text-[#3c5987]">
            {rateSource === 'live' ? 'Live FX Rates' : 'Standard FX Rates'}
          </span>
        </div>

        <h1 className="font-display text-[25px] font-extrabold tracking-tight text-[#081838] leading-tight">
          Select Your Country
        </h1>
        <p className="mt-1 text-[13px] font-medium text-[#445c84] leading-snug">
          Your wallet balance converts to your local currency and ad payouts match
          regional ad rates.
        </p>

        {/* Search Input */}
        <label className="mt-3.5 w-full h-[48px] rounded-[16px] px-3.5 flex items-center gap-2.5 neo-input-shell focus-within:ring-2 focus-within:ring-sky-400/80">
          <Search className="w-4 h-4 text-[#5b7194] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search country or currency (US, India, UK)"
            aria-label="Search country or currency"
            className="w-full bg-transparent text-[14px] font-medium text-[#081838] placeholder:text-[#6b7f9e] focus:outline-none"
          />
        </label>
      </div>

      {/* Scrollable Country Directory */}
      <div className="relative z-10 flex-1 overflow-y-auto mobile-scroll px-5 pb-4 space-y-2.5">
        {filteredCountries.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[#153160]">
              No matching country found
            </p>
            <p className="text-xs text-[#4b648d] mt-1">
              Try searching by country name or currency code like USD, INR, or EUR.
            </p>
          </div>
        ) : (
          filteredCountries.map((country) => {
            const isSelected = country.code === selectedCountry.code;
            const maxRewardInr = calculateRegionalAdRewardInr(
              MAX_BASE_AD_REWARD_INR,
              country.code
            );
            const maxLocalReward = formatLocalCurrency(
              maxRewardInr,
              country.currencyCode,
              rates,
              country.code
            );

            return (
              <button
                key={country.code}
                type="button"
                onClick={() => setSelectedCode(country.code)}
                aria-pressed={isSelected}
                className={`w-full min-h-[66px] px-3.5 py-3 rounded-[18px] flex items-center justify-between gap-3 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isSelected
                    ? 'bg-white/95 border-2 border-[#2070f5] shadow-[0_12px_24px_-10px_rgba(32,112,245,0.34)]'
                    : 'bg-white/68 hover:bg-white/85 border border-white/90 shadow-[0_6px_16px_-10px_rgba(37,99,235,0.2)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-[13px] bg-[#eaf3ff] border border-white flex items-center justify-center text-[21px] shrink-0 shadow-xs"
                  >
                    {country.flag}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[14.5px] font-bold text-[#081838] truncate leading-tight">
                      {country.name}
                    </p>
                    <p className="text-[11px] font-medium text-[#476085] mt-0.5 truncate">
                      {country.currencySymbol === country.currencyCode
                        ? country.currencyCode
                        : `${country.currencyCode} (${country.currencySymbol})`}{' '}
                      · {country.adTierLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <p className="font-mono tabular-nums text-[12.5px] font-bold text-[#1450c8] leading-tight">
                      Up to {maxLocalReward}
                    </p>
                    <p className="font-mono tabular-nums text-[10.5px] font-medium text-[#5c7296] mt-0.5">
                      {country.adRateMultiplier.toFixed(
                        country.adRateMultiplier % 1 === 0 ? 1 : 2
                      )}
                      x / ad
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#2070f5] text-white shadow-sm'
                        : 'bg-[#dfeeff] border border-white text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Sticky Frosted Bottom Summary & Confirm CTA */}
      <div className="relative z-20 px-5 pt-3 pb-5 pb-safe bg-gradient-to-t from-[#c6e2ff] via-[#d7ebff]/95 to-transparent shrink-0">
        <div className="rounded-[20px] bg-white/80 backdrop-blur-xl border border-white/95 px-4 py-3 mb-3 shadow-[0_10px_22px_-12px_rgba(37,99,235,0.28)]">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#081838] truncate">
              {selectedCountry.flag} {selectedCountry.name} ·{' '}
              {selectedCountry.currencyCode}
            </span>
            <span className="font-mono tabular-nums font-bold text-[#1b5cd6] shrink-0">
              {selectedCountry.adRateMultiplier}x · Up to {selectedMaxRewardDisplay}/ad
            </span>
          </div>
          {error && (
            <p role="alert" className="text-[11.5px] font-medium text-rose-600 mt-1.5">
              {error}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="neo-login-btn group relative w-full h-[54px] rounded-full flex items-center justify-center text-white font-display text-[16px] font-bold tracking-tight cursor-pointer disabled:opacity-70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/75"
        >
          <span>{saving ? 'Saving Selection...' : 'Save & Continue'}</span>
          <span
            aria-hidden="true"
            className="absolute right-2 w-[38px] h-[38px] rounded-full bg-white/22 border border-white/35 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5"
          >
            <ArrowRight className="w-[17px] h-[17px] stroke-[2.4] text-white" />
          </span>
        </button>
      </div>
    </div>
  );
}
