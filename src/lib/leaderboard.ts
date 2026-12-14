import type { LeaderboardItem } from './constants';

export const TOTAL_LEADERBOARD_RANKS = 10000;

export interface RankedLeaderboardEntry extends LeaderboardItem {
  rank: number;
  isCurrentUser?: boolean;
}

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Priya', 'Kabir', 'Meera', 'Vikram', 'Sneha',
  'Aditya', 'Kavya', 'Arjun', 'Diya', 'Siddharth', 'Neha', 'Vivaan', 'Ishita',
  'Karan', 'Pooja', 'Dev', 'Riya', 'Pranav', 'Shreya', 'Rahul', 'Tanvi',
  'Nikhil', 'Anjali', 'Varun', 'Nisha', 'Harsh', 'Simran', 'Manish', 'Aarti',
  'Gaurav', 'Swati', 'Deepak', 'Komal', 'Suresh', 'Bhavna', 'Amit', 'Divya',
  'Rajesh', 'Pallavi', 'Akash', 'Sakshi', 'Mohit', 'Kritika', 'Vishal', 'Aditi',
  'Yash', 'Mansi', 'Tushar', 'Payal', 'Abhishek', 'Roshni', 'Pankaj', 'Sonal',
  'Tarun', 'Garima', 'Shubham', 'Nandini', 'Kunal', 'Megha', 'Rishabh', 'Prachi',
  'Mayank', 'Richa', 'Ayush', 'Shruti', 'Saurabh', 'Preeti', 'Ankit', 'Jyoti',
  'Chetan', 'Madhu', 'Sumit', 'Rekha', 'Naveen', 'Kiran', 'Piyush', 'Smita',
  'Sandeep', 'Kajal', 'Dinesh', 'Shikha', 'Prashant', 'Vandana', 'Lalit', 'Seema',
  'Hemant', 'Alka', 'Rakesh', 'Chitra', 'Mukesh', 'Geeta', 'Alok', 'Sunita',
  'Vikas', 'Meenakshi', 'Ashish', 'Lakshmi',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Kulkarni', 'Nair', 'Deshmukh', 'Iyer', 'Patel', 'Reddy',
  'Mehta', 'Gupta', 'Singh', 'Joshi', 'Agarwal', 'Bhatia', 'Choudhary', 'Rao',
  'Malhotra', 'Kapoor', 'Khanna', 'Bansal', 'Jain', 'Tiwari', 'Mishra', 'Pandey',
  'Dubey', 'Shukla', 'Saxena', 'Srivastava', 'Trivedi', 'Chatterjee', 'Banerjee', 'Mukherjee',
  'Sen', 'Bose', 'Das', 'Dutta', 'Ghosh', 'Roy', 'Menon', 'Pillai',
  'Kurian', 'Varma', 'Shetty', 'Hegde', 'Kamath', 'Pai', 'Bhat', 'Gowda',
  'Naidu', 'Raju', 'Chandra', 'Prasad', 'Sinha', 'Thakur', 'Chauhan', 'Rathore',
  'Rajput', 'Yadav', 'Garg', 'Mittal', 'Goel', 'Singhal', 'Arora', 'Sethi',
  'Gill', 'Sandhu', 'Dhillon', 'Grewal', 'Saini', 'Ahuja', 'Chopra', 'Bajaj',
  'Soni', 'Khatri', 'Mahajan', 'Tandon', 'Kohli', 'Vohra', 'Sood', 'Narang',
  'Pawar', 'Jadhav', 'Shinde', 'Patil', 'More', 'Sawant', 'Gokhale', 'Chavan',
  'Solanki', 'Parmar', 'Desai', 'Shah', 'Parikh', 'Modi', 'Bhatt', 'Dave',
  'Raval', 'Kamble', 'Gaikwad', 'Kale',
];

const FEATURED_TOP_LEADERS: LeaderboardItem[] = [
  {
    uid: 'rank-leader-1',
    displayName: 'Aarav Sharma',
    photoURL: '/src/assets/images/avatar_creative_man_1797045118675.jpg',
    totalEarned: 18450.0,
    adsWatched: 1182,
  },
  {
    uid: 'rank-leader-2',
    displayName: 'Ananya Verma',
    photoURL: '/src/assets/images/avatar_woman_studio_1797045117910.jpg',
    totalEarned: 16920.5,
    adsWatched: 1094,
  },
  {
    uid: 'rank-leader-3',
    displayName: 'Rohan Kulkarni',
    photoURL: '/src/assets/images/user_profile_avatar_1796697766122.jpg',
    totalEarned: 15640.0,
    adsWatched: 1012,
  },
  {
    uid: 'rank-leader-4',
    displayName: 'Priya Nair',
    photoURL: '/src/assets/images/avatar_woman_modern_1797045119501.jpg',
    totalEarned: 14510.5,
    adsWatched: 940,
  },
];

/**
 * Deterministic, strictly non-increasing earnings curve across 10,000 ranks.
 * Rank 1 = ₹18,450.00 -> Rank 100 ≈ ₹5,990 -> Rank 1,000 ≈ ₹1,455 -> Rank 10,000 = ₹12.50.
 */
export function getBaseEarnedForRank(rank: number): number {
  const clamped = Math.max(1, Math.min(TOTAL_LEADERBOARD_RANKS, Math.floor(rank)));
  if (clamped <= FEATURED_TOP_LEADERS.length) {
    return FEATURED_TOP_LEADERS[clamped - 1].totalEarned;
  }

  // Smooth power-law curve anchored between rank 5 (₹13,850) and rank 10,000 (₹12.50)
  const t = (clamped - 5) / (TOTAL_LEADERBOARD_RANKS - 5); // 0..1
  const raw = 12.5 + 13837.5 * Math.pow(1 - t, 3.35);
  return Math.round(raw * 2) / 2; // clean ₹0.50 increments
}

export function getBaseAdsForRank(rank: number, earned?: number): number {
  const clamped = Math.max(1, Math.min(TOTAL_LEADERBOARD_RANKS, Math.floor(rank)));
  if (clamped <= FEATURED_TOP_LEADERS.length) {
    return FEATURED_TOP_LEADERS[clamped - 1].adsWatched;
  }
  const amount = earned ?? getBaseEarnedForRank(clamped);
  return Math.max(1, Math.round(amount / 15.4));
}

export function getBaseMemberAtRank(rank: number): LeaderboardItem {
  const clamped = Math.max(1, Math.min(TOTAL_LEADERBOARD_RANKS, Math.floor(rank)));
  if (clamped <= FEATURED_TOP_LEADERS.length) {
    return FEATURED_TOP_LEADERS[clamped - 1];
  }

  // Bijective-feeling permutation over 100 x 100 = 10,000 unique Indian names
  const zeroBased = clamped - 1;
  const firstIdx = (zeroBased * 37 + 11) % FIRST_NAMES.length;
  const lastIdx =
    (Math.floor(zeroBased / FIRST_NAMES.length) * 19 + zeroBased * 7 + 3) %
    LAST_NAMES.length;
  const totalEarned = getBaseEarnedForRank(clamped);
  const adsWatched = getBaseAdsForRank(clamped, totalEarned);

  return {
    uid: `rank-leader-${clamped}`,
    displayName: `${FIRST_NAMES[firstIdx]} ${LAST_NAMES[lastIdx]}`,
    photoURL: '',
    totalEarned,
    adsWatched,
  };
}

/**
 * Computes the user's exact rank (1..10000) in O(log N) via binary search
 * against the deterministic 10,000-rank earnings curve.
 */
export function computeRankIn10000(
  totalEarned: number,
  adsWatched: number
): number {
  const safeEarned = Number.isFinite(totalEarned) ? Math.max(0, totalEarned) : 0;
  const safeAds = Number.isFinite(adsWatched) ? Math.max(0, adsWatched) : 0;

  if (safeEarned > getBaseEarnedForRank(1)) {
    return 1;
  }
  if (safeEarned <= 0 && safeAds <= 0) {
    return TOTAL_LEADERBOARD_RANKS;
  }

  let lo = 1;
  let hi = TOTAL_LEADERBOARD_RANKS;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const midEarned = getBaseEarnedForRank(mid);
    const midAds = getBaseAdsForRank(mid, midEarned);
    const userAhead =
      safeEarned > midEarned ||
      (safeEarned === midEarned && safeAds >= midAds);
    if (userAhead) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}

/**
 * Returns the exact ranked entry at position `rank` (1..10000),
 * seamlessly placing the current user at `userRank` and shifting lower base entries by 1.
 */
export function getRankedEntryAt(
  rank: number,
  currentUser: LeaderboardItem,
  userRank: number
): RankedLeaderboardEntry {
  const clamped = Math.max(1, Math.min(TOTAL_LEADERBOARD_RANKS, Math.floor(rank)));

  if (clamped === userRank) {
    return {
      ...currentUser,
      rank: clamped,
      isCurrentUser: true,
    };
  }

  const baseRank = clamped < userRank ? clamped : clamped - 1;
  const base = getBaseMemberAtRank(baseRank);
  return {
    ...base,
    rank: clamped,
    isCurrentUser: false,
  };
}

/**
 * Returns a paginated window [startRank..endRank] (inclusive, 1-indexed)
 * out of the 10,000-rank leaderboard.
 */
export function getLeaderboardWindow(
  startRank: number,
  endRank: number,
  currentUser: LeaderboardItem,
  userRank: number
): RankedLeaderboardEntry[] {
  const start = Math.max(1, Math.min(TOTAL_LEADERBOARD_RANKS, Math.floor(startRank)));
  const end = Math.max(start, Math.min(TOTAL_LEADERBOARD_RANKS, Math.floor(endRank)));
  const result: RankedLeaderboardEntry[] = [];
  for (let r = start; r <= end; r += 1) {
    result.push(getRankedEntryAt(r, currentUser, userRank));
  }
  return result;
}
