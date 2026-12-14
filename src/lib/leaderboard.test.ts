import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeRankIn10000,
  getBaseEarnedForRank,
  getBaseMemberAtRank,
  getLeaderboardWindow,
  getRankedEntryAt,
  TOTAL_LEADERBOARD_RANKS,
} from './leaderboard.ts';

const SAMPLE_USER = {
  uid: 'user-me',
  displayName: 'Arjun Mehta',
  photoURL: '',
  totalEarned: 895.5,
  adsWatched: 58,
};

test('10,000-rank curve is monotonically non-increasing from rank 1 to 10,000', () => {
  assert.equal(TOTAL_LEADERBOARD_RANKS, 10000);
  let prev = Infinity;
  for (let r = 1; r <= TOTAL_LEADERBOARD_RANKS; r += 1) {
    const earned = getBaseEarnedForRank(r);
    assert.ok(
      earned <= prev,
      `Rank ${r} (${earned}) should not exceed rank ${r - 1} (${prev})`
    );
    prev = earned;
  }
  assert.equal(getBaseEarnedForRank(1), 18450);
  assert.equal(getBaseEarnedForRank(10000), 12.5);
});

test('computeRankIn10000 places user accurately at top, middle, and bottom', () => {
  assert.equal(computeRankIn10000(25000, 1500), 1);
  assert.equal(computeRankIn10000(0, 0), 10000);

  const midRank = computeRankIn10000(SAMPLE_USER.totalEarned, SAMPLE_USER.adsWatched);
  assert.ok(midRank > 100 && midRank < 9000, `Expected mid rank, got ${midRank}`);

  // Earning more improves (lowers) rank number
  const higherRank = computeRankIn10000(SAMPLE_USER.totalEarned + 500, SAMPLE_USER.adsWatched + 30);
  assert.ok(higherRank < midRank);
});

test('getLeaderboardWindow returns exact ranks including rank 10,000 and places current user', () => {
  const userRank = computeRankIn10000(SAMPLE_USER.totalEarned, SAMPLE_USER.adsWatched);
  const top3 = getLeaderboardWindow(1, 3, SAMPLE_USER, userRank);
  assert.equal(top3.length, 3);
  assert.deepEqual(
    top3.map((e) => e.rank),
    [1, 2, 3]
  );

  const userRow = getRankedEntryAt(userRank, SAMPLE_USER, userRank);
  assert.equal(userRow.isCurrentUser, true);
  assert.equal(userRow.uid, SAMPLE_USER.uid);
  assert.equal(userRow.rank, userRank);

  const tail = getLeaderboardWindow(9995, 10000, SAMPLE_USER, userRank);
  assert.equal(tail.length, 6);
  assert.equal(tail[tail.length - 1].rank, 10000);
  assert.ok(tail[tail.length - 1].displayName.includes(' '));

  const member10k = getBaseMemberAtRank(10000);
  assert.ok(member10k.displayName.length > 3);
  assert.equal(member10k.totalEarned, 12.5);
});
