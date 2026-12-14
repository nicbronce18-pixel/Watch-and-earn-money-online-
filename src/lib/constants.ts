export const DEFAULT_AVATAR_URL =
  '/src/assets/images/user_profile_avatar_1796697766122.jpg';

export interface AvatarPreset {
  id: string;
  label: string;
  url: string;
}

export const PROFILE_AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'studio-classic',
    label: 'Classic',
    url: '/src/assets/images/user_profile_avatar_1796697766122.jpg',
  },
  {
    id: 'studio-warm',
    label: 'Warm',
    url: '/src/assets/images/avatar_woman_studio_1797045117910.jpg',
  },
  {
    id: 'slate-modern',
    label: 'Modern',
    url: '/src/assets/images/avatar_creative_man_1797045118675.jpg',
  },
  {
    id: 'azure-minimal',
    label: 'Minimal',
    url: '/src/assets/images/avatar_woman_modern_1797045119501.jpg',
  },
];

export const PRIVACY_POLICY_SECTIONS = [
  {
    heading: '1. Information We Collect',
    body: 'When you sign in with Google, BlueVault stores your display name, email address, unique User ID, and profile photo to synchronize your reward wallet across devices. When you configure payouts, we store your UPI ID or Bank Account details exclusively inside your private account record.',
  },
  {
    heading: '2. How Your Payout Data Is Protected',
    body: 'Sensitive payout details (UPI handle, bank account number, IFSC code, and email) are isolated from public collections and protected by owner-only Firestore security rules. Only your authenticated, verified account can read or update your payout details.',
  },
  {
    heading: '3. Leaderboard Visibility',
    body: 'To keep rankings transparent without exposing private information, the Leaderboard displays only your chosen display name, profile photo, completed ad count, and total reward earnings. Your email, UPI ID, and bank information never appear on the Leaderboard.',
  },
  {
    heading: '4. Your Choices & Support',
    body: 'You can edit your profile name, change your profile photo, update or replace payout methods, or sign out at any time from the Profile tab. For data deletion or privacy requests, reach out via Help and Support (24x7 Customer Care).',
  },
];

export const TERMS_CONDITIONS_SECTIONS = [
  {
    heading: '1. Account Eligibility',
    body: 'By using BlueVault, you agree to maintain accurate account details and use a verified Google account to synchronize rewards and submit withdrawal requests. Each individual is permitted one active reward account.',
  },
  {
    heading: '2. Watch Ads Rewards',
    body: 'Sponsored ad rewards are credited to your BlueVault virtual card upon completing the full ad preview countdown. Automated scripts, ad-skipping tools, or fraudulent activity may result in reward reversal or account suspension.',
  },
  {
    heading: '3. UPI & Bank Account Withdrawals',
    body: 'The minimum withdrawal amount is ₹100 for both UPI and Bank Account (IMPS/NEFT) payouts. A standard 5% withdrawal processing fee is deducted from the gross amount, and the net payable amount is sent after admin approval and UTR verification.',
  },
  {
    heading: '4. Service Updates & Support',
    body: 'Reward rates, sponsored campaigns, and payout windows may be updated periodically. If you encounter any delay or discrepancy with a transaction, contact our 24x7 Help and Support team with your User ID.',
  },
];

export interface SponsoredAd {
  id: string;
  brand: string;
  title: string;
  subtitle: string;
  durationSeconds: number;
  rewardInr: number;
  imageUrl: string;
  category: string;
}

export const SPONSORED_ADS: SponsoredAd[] = [
  {
    id: 'ad-audio-cobalt',
    brand: 'Nordic Acoustic',
    title: 'Cobalt Studio Pro ANC',
    subtitle: '48-hour lossless wireless audio crafted in anodized cobalt aluminum.',
    durationSeconds: 5,
    rewardInr: 12.5,
    imageUrl: '/src/assets/images/ad_banner_audio_1796697766992.jpg',
    category: 'Consumer Audio',
  },
  {
    id: 'ad-mobility-ev',
    brand: 'VeloCity Mobility',
    title: 'Urban S2 Electric Commuter',
    subtitle: 'Zero-emission city range up to 110 km with instant regenerative braking.',
    durationSeconds: 5,
    rewardInr: 15.0,
    imageUrl: '/src/assets/images/ad_banner_mobility_1796697765891.jpg',
    category: 'Smart Mobility',
  },
  {
    id: 'ad-travel-alpine',
    brand: 'Aurelia Retreats',
    title: 'Lakefront Glass Villas',
    subtitle: 'Weekend hillside escapes with private heated infinity pools across India.',
    durationSeconds: 5,
    rewardInr: 18.0,
    imageUrl: '/src/assets/images/ad_banner_travel_1796697766472.jpg',
    category: 'Luxury Travel',
  },
];

export interface LeaderboardItem {
  uid: string;
  displayName: string;
  photoURL: string;
  totalEarned: number;
  adsWatched: number;
}

export const DEMO_LEADERBOARD_ENTRIES: LeaderboardItem[] = [
  {
    uid: 'demo-leader-1',
    displayName: 'Aarav Sharma',
    photoURL: '/src/assets/images/avatar_creative_man_1797045118675.jpg',
    totalEarned: 4820.0,
    adsWatched: 312,
  },
  {
    uid: 'demo-leader-2',
    displayName: 'Ananya Verma',
    photoURL: '/src/assets/images/avatar_woman_studio_1797045117910.jpg',
    totalEarned: 3945.5,
    adsWatched: 258,
  },
  {
    uid: 'demo-leader-3',
    displayName: 'Rohan Kulkarni',
    photoURL: '/src/assets/images/user_profile_avatar_1796697766122.jpg',
    totalEarned: 3210.0,
    adsWatched: 214,
  },
  {
    uid: 'demo-leader-4',
    displayName: 'Priya Nair',
    photoURL: '/src/assets/images/avatar_woman_modern_1797045119501.jpg',
    totalEarned: 2680.5,
    adsWatched: 178,
  },
  {
    uid: 'demo-leader-5',
    displayName: 'Kabir Deshmukh',
    photoURL: '',
    totalEarned: 2140.0,
    adsWatched: 142,
  },
  {
    uid: 'demo-leader-6',
    displayName: 'Meera Iyer',
    photoURL: '',
    totalEarned: 1565.0,
    adsWatched: 104,
  },
  {
    uid: 'demo-leader-7',
    displayName: 'Vikram Patel',
    photoURL: '',
    totalEarned: 1090.5,
    adsWatched: 72,
  },
  {
    uid: 'demo-leader-8',
    displayName: 'Sneha Reddy',
    photoURL: '',
    totalEarned: 625.0,
    adsWatched: 41,
  },
];

export const POPULAR_INDIAN_BANKS = [
  'HDFC Bank',
  'State Bank of India (SBI)',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Yes Bank',
];

export const ADMIN_EMAIL = 'nicbronce18@gmail.com';

export const SUPPORT_FAQS = [
  {
    question: 'How fast do UPI and Bank withdrawals arrive?',
    answer:
      'Once your request is approved by an admin and payment is verified, your Transaction ID / UTR is recorded in the Withdrawal Tracker and funds arrive promptly.',
  },
  {
    question: 'What is the minimum withdrawal amount and fee?',
    answer:
      'The minimum withdrawal is ₹100 for both UPI and Bank Account payouts. A 5% processing fee applies, and you see the exact gross amount, fee, and net payable amount before submitting.',
  },
  {
    question: 'When is my Watch Ads reward credited?',
    answer:
      'Rewards are added instantly to your BlueVault card balance the moment the ad countdown finishes.',
  },
  {
    question: 'Can I update my UPI ID or Bank Account later?',
    answer:
      'Yes, open the Wallet tab anytime to switch between UPI and Bank Account or edit your saved details.',
  },
];
