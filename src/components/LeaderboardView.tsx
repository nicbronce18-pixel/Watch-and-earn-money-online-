import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import type { LeaderboardItem } from '../lib/constants';
import {
  computeRankIn10000,
  getLeaderboardWindow,
  TOTAL_LEADERBOARD_RANKS,
} from '../lib/leaderboard';
import { formatINR } from '../lib/validation';

interface LeaderboardViewProps {
  currentUser: LeaderboardItem;
  loading: boolean;
  onRefresh: () => void;
  formatAmount?: (amountInr: number) => string;
}

const PAGE_SIZE = 50;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function formatRankNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function LeaderboardView({
  currentUser,
  loading,
  onRefresh,
  formatAmount = formatINR,
}: LeaderboardViewProps) {
  const [pageStart, setPageStart] = useState(1);

  const userRank = useMemo(
    () => computeRankIn10000(currentUser.totalEarned, currentUser.adsWatched),
    [currentUser.totalEarned, currentUser.adsWatched]
  );

  const topThree = useMemo(
    () => getLeaderboardWindow(1, 3, currentUser, userRank),
    [currentUser, userRank]
  );

  const podiumOrder = [topThree[1], topThree[0], topThree[2]];

  const pageEnd = Math.min(TOTAL_LEADERBOARD_RANKS, pageStart + PAGE_SIZE - 1);

  const visibleEntries = useMemo(
    () => getLeaderboardWindow(pageStart, pageEnd, currentUser, userRank),
    [pageStart, pageEnd, currentUser, userRank]
  );

  const canGoPrev = pageStart > 1;
  const canGoNext = pageEnd < TOTAL_LEADERBOARD_RANKS;

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <section className="glass-panel rounded-[24px] p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-[#081c44]">
            Leaderboard
          </h2>
          <p className="text-xs text-[#3b5682] mt-0.5 truncate">
            Your rank:{' '}
            <span className="font-mono tabular-nums font-bold text-[#1d5bd6]">
              #{formatRankNumber(userRank)}
            </span>{' '}
            ·{' '}
            <span className="font-mono tabular-nums font-semibold">
              {formatRankNumber(TOTAL_LEADERBOARD_RANKS)}
            </span>{' '}
            ranks
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh leaderboard"
          className="min-h-[42px] px-3.5 rounded-xl glass-surface text-xs font-semibold text-[#13326b] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </section>

      {/* Top 3 3D Podium */}
      <section className="grid grid-cols-3 gap-2.5 items-end">
        {podiumOrder.map((entry) => {
          const isFirst = entry.rank === 1;
          return (
            <div
              key={entry.uid}
              className={`history-3d-card rounded-[22px] p-3 text-center flex flex-col items-center ${
                isFirst ? 'pt-4 pb-4 ring-1 ring-amber-300/60' : 'pt-3.5 pb-3.5'
              }`}
            >
              {isFirst && (
                <Crown
                  className="w-4 h-4 text-amber-500 fill-amber-400/30 mb-1.5"
                  aria-hidden="true"
                />
              )}
              <div
                className={`rounded-full overflow-hidden flex items-center justify-center font-display font-bold border-2 border-white shadow-sm ${
                  isFirst
                    ? 'w-13 h-13 bg-sky-100 text-[#1d5bd6] text-sm'
                    : 'w-10 h-10 bg-sky-100 text-[#1d5bd6] text-xs'
                }`}
              >
                {entry.photoURL ? (
                  <img
                    src={entry.photoURL}
                    alt={entry.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{getInitials(entry.displayName)}</span>
                )}
              </div>
              <p className="font-mono tabular-nums text-[11px] font-bold text-[#1d5bd6] mt-2">
                #{entry.rank}
              </p>
              <p className="font-display text-[12.5px] font-bold text-[#081c44] truncate w-full mt-0.5">
                {entry.displayName}
                {entry.isCurrentUser ? ' (You)' : ''}
              </p>
              <p className="font-mono tabular-nums text-[11.5px] font-bold text-[#0f172a] mt-0.5">
                {formatAmount(entry.totalEarned)}
              </p>
              <p className="text-[10.5px] text-[#526582] mt-0.5 font-mono tabular-nums">
                {formatRankNumber(entry.adsWatched)} ads
              </p>
            </div>
          );
        })}
      </section>

      {/* Clean Ranked List (1 - 10,000) */}
      <section className="glass-panel rounded-[24px] p-4">
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-1 border-b border-sky-200/60">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#1d5bd6]" />
            <h3 className="font-display text-sm font-bold text-[#081c44]">
              Top Earners
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums font-semibold text-[#476085]">
            <Users className="w-3.5 h-3.5" />
            {formatRankNumber(TOTAL_LEADERBOARD_RANKS)}
          </span>
        </div>

        <div className="space-y-2.5 pt-2">
          {visibleEntries.map((entry) => {
            const rank = entry.rank;
            return (
              <div
                key={`${entry.uid}-${rank}`}
                className={`history-3d-card rounded-[18px] px-3.5 py-3 flex items-center justify-between gap-2.5 ${
                  entry.isCurrentUser ? 'ring-2 ring-[#2563eb]/50' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono tabular-nums text-[11px] font-extrabold min-w-[34px] h-6 px-1.5 rounded-full flex items-center justify-center shrink-0 ${
                      rank === 1
                        ? 'bg-amber-100 text-amber-700'
                        : rank === 2
                          ? 'bg-sky-100 text-[#1d5bd6]'
                          : rank === 3
                            ? 'bg-blue-100 text-[#1e40af]'
                            : entry.isCurrentUser
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-[#475569]'
                    }`}
                  >
                    {rank <= 999 ? `#${rank}` : formatRankNumber(rank)}
                  </span>

                  <div className="w-9 h-9 rounded-full overflow-hidden bg-sky-100 border-2 border-white shadow-xs flex items-center justify-center font-display text-xs font-bold text-[#1d5bd6] shrink-0">
                    {entry.photoURL ? (
                      <img
                        src={entry.photoURL}
                        alt={entry.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(entry.displayName)}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[#0f172a] truncate">
                      {entry.displayName}
                      {entry.isCurrentUser ? ' · You' : ''}
                    </p>
                    <p className="text-[11px] font-medium text-[#5a6d8a] font-mono tabular-nums">
                      {formatRankNumber(entry.adsWatched)}{' '}
                      {entry.adsWatched === 1 ? 'ad' : 'ads'} watched
                    </p>
                  </div>
                </div>

                <p className="font-mono tabular-nums text-[13px] font-bold text-[#0f172a] shrink-0">
                  {formatAmount(entry.totalEarned)}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom Range Navigation */}
        <div className="pt-3 mt-3 flex items-center justify-between gap-2 border-t border-sky-200/60">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => setPageStart((prev) => Math.max(1, prev - PAGE_SIZE))}
            className="h-9 px-3 rounded-xl glass-surface text-xs font-semibold text-[#13326b] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>

          <span className="text-[11px] font-mono tabular-nums font-semibold text-[#476085] text-center">
            #{formatRankNumber(pageStart)} – #{formatRankNumber(pageEnd)}
          </span>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() =>
              setPageStart((prev) =>
                Math.min(TOTAL_LEADERBOARD_RANKS - PAGE_SIZE + 1, prev + PAGE_SIZE)
              )
            }
            className="h-9 px-3 rounded-xl glass-surface text-xs font-semibold text-[#13326b] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
