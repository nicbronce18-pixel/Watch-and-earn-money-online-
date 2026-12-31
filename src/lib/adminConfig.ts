export interface AppConfig {
  dailyBonusCoins: number;
  refRewardReferrer: number;
  refRewardReferee: number;
  streakCoins: string;
  spinReward: number;
  spinDailyLimit: number;
  scratchReward: number;
  scratchDailyLimit: number;
  videoReward: number;
  videoDailyLimit: number;
  coinsPerInr: number;
  telegramUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  allAdsEnabled: boolean;
  unityAdsEnabled: boolean;
}

export interface AdminBanner {
  id: string;
  imageUrl: string;
  targetLink: string;
  active: boolean;
  createdAtMs: number;
}

export interface AdminCustomOffer {
  id: string;
  title: string;
  url: string;
  rewardCoins: number;
  timerSeconds: number;
  active: boolean;
  createdAtMs: number;
}

export interface AdminPaymentMethod {
  id: string;
  name: string;
  minWithdrawInr: number;
  active: boolean;
  createdAtMs: number;
}

export interface AdminBroadcastNotification {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  createdAtMs: number;
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  dailyBonusCoins: 20,
  refRewardReferrer: 50,
  refRewardReferee: 25,
  streakCoins: '10,20,30,40,50,60,100',
  spinReward: 10,
  spinDailyLimit: 5,
  scratchReward: 15,
  scratchDailyLimit: 5,
  videoReward: 10,
  videoDailyLimit: 20,
  coinsPerInr: 100,
  telegramUrl: '',
  youtubeUrl: '',
  instagramUrl: '',
  allAdsEnabled: true,
  unityAdsEnabled: true,
};

export const MAX_STREAK_LENGTH = 80;
export const MAX_SOCIAL_URL_LENGTH = 300;
export const MAX_BANNER_URL_LENGTH = 500;
export const MAX_OFFER_TITLE_LENGTH = 100;
export const MAX_PAYMENT_NAME_LENGTH = 60;
export const MAX_NOTIF_TITLE_LENGTH = 100;
export const MAX_NOTIF_BODY_LENGTH = 500;

export function isValidOptionalHttpUrl(raw: string, maxLen = 500): boolean {
  const val = raw.trim();
  if (!val) return true;
  if (val.length > maxLen) return false;
  return /^https?:\/\/\S+$/i.test(val);
}

export function isValidRequiredHttpUrl(raw: string, maxLen = 500): boolean {
  const val = raw.trim();
  if (!val || val.length > maxLen) return false;
  return /^https?:\/\/\S+$/i.test(val);
}

export function isValidStreakCsv(raw: string): boolean {
  const cleaned = raw.trim();
  if (!cleaned || cleaned.length > MAX_STREAK_LENGTH) return false;
  const parts = cleaned.split(',').map((p) => p.trim());
  if (parts.length !== 7) return false;
  return parts.every((p) => /^\d{1,5}$/.test(p) && Number(p) >= 0 && Number(p) <= 10000);
}

export function sanitizeNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function validateAppConfig(cfg: AppConfig): string | null {
  if (!Number.isFinite(cfg.coinsPerInr) || cfg.coinsPerInr < 1 || cfg.coinsPerInr > 100000) {
    return 'Coin to Rupee rate must be between 1 and 100,000.';
  }
  if (!isValidStreakCsv(cfg.streakCoins)) {
    return 'Daily Streak Coins must be 7 comma-separated whole numbers (e.g. 10,20,30,40,50,60,100).';
  }
  if (cfg.dailyBonusCoins < 0 || cfg.dailyBonusCoins > 100000) {
    return 'Daily bonus coins must be between 0 and 100,000.';
  }
  if (cfg.videoReward < 0 || cfg.videoReward > 10000) {
    return 'Video earn reward must be between 0 and 10,000 coins.';
  }
  if (cfg.videoDailyLimit < 0 || cfg.videoDailyLimit > 1000) {
    return 'Video daily limit must be between 0 and 1,000.';
  }
  if (cfg.refRewardReferrer < 0 || cfg.refRewardReferrer > 100000) {
    return 'Referrer reward must be between 0 and 100,000 coins.';
  }
  if (cfg.refRewardReferee < 0 || cfg.refRewardReferee > 100000) {
    return 'Referee reward must be between 0 and 100,000 coins.';
  }
  if (!isValidOptionalHttpUrl(cfg.telegramUrl, MAX_SOCIAL_URL_LENGTH)) {
    return 'Telegram link must start with https:// or http://.';
  }
  if (!isValidOptionalHttpUrl(cfg.youtubeUrl, MAX_SOCIAL_URL_LENGTH)) {
    return 'YouTube link must start with https:// or http://.';
  }
  if (!isValidOptionalHttpUrl(cfg.instagramUrl, MAX_SOCIAL_URL_LENGTH)) {
    return 'Instagram link must start with https:// or http://.';
  }
  return null;
}

export function validateBannerInput(imageUrl: string, targetLink: string): string | null {
  if (!isValidRequiredHttpUrl(imageUrl, MAX_BANNER_URL_LENGTH)) {
    return 'Banner Image URL must be a valid https:// or http:// URL.';
  }
  if (!isValidOptionalHttpUrl(targetLink, MAX_BANNER_URL_LENGTH)) {
    return 'Target Link must start with https:// or http:// (or leave blank).';
  }
  return null;
}

export function validateCustomOfferInput(input: {
  title: string;
  url: string;
  rewardCoins: number;
  timerSeconds: number;
}): string | null {
  const title = input.title.trim();
  if (!title || title.length > MAX_OFFER_TITLE_LENGTH) {
    return `Offer title is required (max ${MAX_OFFER_TITLE_LENGTH} characters).`;
  }
  if (!isValidRequiredHttpUrl(input.url, MAX_BANNER_URL_LENGTH)) {
    return 'Offer URL must be a valid https:// or http:// URL.';
  }
  if (!Number.isFinite(input.rewardCoins) || input.rewardCoins < 1 || input.rewardCoins > 100000) {
    return 'Reward coins must be between 1 and 100,000.';
  }
  if (!Number.isFinite(input.timerSeconds) || input.timerSeconds < 5 || input.timerSeconds > 600) {
    return 'Timer must be between 5 and 600 seconds.';
  }
  return null;
}

export function validatePaymentMethodInput(name: string, minWithdrawInr: number): string | null {
  const clean = name.trim();
  if (!clean || clean.length > MAX_PAYMENT_NAME_LENGTH) {
    return `Method name is required (max ${MAX_PAYMENT_NAME_LENGTH} characters).`;
  }
  if (!Number.isFinite(minWithdrawInr) || minWithdrawInr < 1 || minWithdrawInr > 500000) {
    return 'Minimum withdrawal amount must be between ₹1 and ₹500,000.';
  }
  return null;
}

export function validateBroadcastNotificationInput(
  title: string,
  body: string,
  imageUrl: string
): string | null {
  const cleanTitle = title.trim();
  const cleanBody = body.trim();
  if (!cleanTitle || cleanTitle.length > MAX_NOTIF_TITLE_LENGTH) {
    return `Notification title is required (max ${MAX_NOTIF_TITLE_LENGTH} characters).`;
  }
  if (!cleanBody || cleanBody.length > MAX_NOTIF_BODY_LENGTH) {
    return `Message body is required (max ${MAX_NOTIF_BODY_LENGTH} characters).`;
  }
  if (!isValidOptionalHttpUrl(imageUrl, MAX_BANNER_URL_LENGTH)) {
    return 'Optional Image URL must start with https:// or http://.';
  }
  return null;
}

export function normalizeAppConfig(raw: Record<string, unknown> | undefined): AppConfig {
  if (!raw) return { ...DEFAULT_APP_CONFIG };
  const streakRaw = typeof raw.streakCoins === 'string' ? raw.streakCoins.trim() : '';
  return {
    dailyBonusCoins: sanitizeNumber(raw.dailyBonusCoins, 0, 100000, DEFAULT_APP_CONFIG.dailyBonusCoins),
    refRewardReferrer: sanitizeNumber(raw.refRewardReferrer, 0, 100000, DEFAULT_APP_CONFIG.refRewardReferrer),
    refRewardReferee: sanitizeNumber(raw.refRewardReferee, 0, 100000, DEFAULT_APP_CONFIG.refRewardReferee),
    streakCoins: isValidStreakCsv(streakRaw) ? streakRaw : DEFAULT_APP_CONFIG.streakCoins,
    spinReward: sanitizeNumber(raw.spinReward, 0, 10000, DEFAULT_APP_CONFIG.spinReward),
    spinDailyLimit: sanitizeNumber(raw.spinDailyLimit, 0, 1000, DEFAULT_APP_CONFIG.spinDailyLimit),
    scratchReward: sanitizeNumber(raw.scratchReward, 0, 10000, DEFAULT_APP_CONFIG.scratchReward),
    scratchDailyLimit: sanitizeNumber(raw.scratchDailyLimit, 0, 1000, DEFAULT_APP_CONFIG.scratchDailyLimit),
    videoReward: sanitizeNumber(raw.videoReward, 0, 10000, DEFAULT_APP_CONFIG.videoReward),
    videoDailyLimit: sanitizeNumber(raw.videoDailyLimit, 0, 1000, DEFAULT_APP_CONFIG.videoDailyLimit),
    coinsPerInr: sanitizeNumber(raw.coinsPerInr, 1, 100000, DEFAULT_APP_CONFIG.coinsPerInr),
    telegramUrl: typeof raw.telegramUrl === 'string' ? raw.telegramUrl.slice(0, MAX_SOCIAL_URL_LENGTH) : '',
    youtubeUrl: typeof raw.youtubeUrl === 'string' ? raw.youtubeUrl.slice(0, MAX_SOCIAL_URL_LENGTH) : '',
    instagramUrl: typeof raw.instagramUrl === 'string' ? raw.instagramUrl.slice(0, MAX_SOCIAL_URL_LENGTH) : '',
    allAdsEnabled: typeof raw.allAdsEnabled === 'boolean' ? raw.allAdsEnabled : DEFAULT_APP_CONFIG.allAdsEnabled,
    unityAdsEnabled: typeof raw.unityAdsEnabled === 'boolean' ? raw.unityAdsEnabled : DEFAULT_APP_CONFIG.unityAdsEnabled,
  };
}
