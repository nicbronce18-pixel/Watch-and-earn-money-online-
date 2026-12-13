import { Crown, RefreshCw } from 'lucide-react';
import type { LeaderboardItem } from '../lib/constants';
import { formatINR } from '../lib/validation';

interface LeaderboardViewProps {
  items: LeaderboardItem[];
  currentUserId: string;
  loading: boolean;
  onRefresh: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function LeaderboardView({
  items,
  currentUserId,
  loading,
  onRefresh,
}: LeaderboardViewProps) {
  const topThree = items.slice(0, 3);
  const podiumOrder = [topThree[1], topThree[0], topThree[2]].filter(
    Boolean
  ) as LeaderboardItem[];
  const userRank = items.findIndex((item) => item.uid === currentUserId) + 1;

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <section className="glass-panel rounded-[24px] p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-white">
            Top Earners
          </h2>
          <p className="text-xs text-sky-200/75 mt-0.5 truncate">
            Your rank:{' '}
            <span className="font-mono tabular-nums font-semibold text-sky-300">
              #{userRank > 0 ? userRank : '-'}
            </span>{' '}
            · Live updates
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh leaderboard"
          className="min-h-[42px] px-3.5 rounded-xl glass-surface text-xs font-semibold text-sky-100 hover:text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </section>

      {/* Top 3 Podium */}
      {podiumOrder.length > 0 && (
        <section className="grid grid-cols-3 gap-2.5 items-end">
          {podiumOrder.map((entry) => {
            const rank = items.findIndex((i) => i.uid === entry.uid) + 1;
            const isFirst = rank === 1;
            const isCurrent = entry.uid === currentUserId;
            return (
              <div
                key={entry.uid}
                className={`glass-panel rounded-[22px] p-3 text-center flex flex-col items-center ${
                  isFirst
                    ? 'border-sky-300/45 pt-4 pb-4'
                    : 'pt-3.5 pb-3.5'
                }`}
              >
                {isFirst && (
                  <Crown
                    className="w-4 h-4 text-amber-300 mb-1.5"
                    aria-hidden="true"
                  />
                )}
                <div
                  className={`rounded-full overflow-hidden flex items-center justify-center font-display font-bold border ${
                    isFirst
                      ? 'w-12 h-12 border-sky-300/60 bg-sky-500/25 text-white text-sm'
                      : 'w-10 h-10 border-sky-300/30 bg-blue-500/20 text-sky-100 text-xs'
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
                <p className="font-mono tabular-nums text-[11px] font-semibold text-sky-300 mt-2">
                  #{rank}
                </p>
                <p className="font-display text-xs font-semibold text-white truncate w-full mt-0.5">
                  {entry.displayName}
                  {isCurrent ? ' (You)' : ''}
                </p>
                <p className="font-mono tabular-nums text-[11.5px] font-bold text-sky-100 mt-0.5">
                  {formatINR(entry.totalEarned)}
                </p>
                <p className="text-[10.5px] text-sky-200/65 mt-0.5">
                  {entry.adsWatched} ads
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* Ranked List */}
      <section className="glass-panel rounded-[24px] p-4">
        <div className="divide-y divide-sky-200/10">
          {items.map((entry, idx) => {
            const rank = idx + 1;
            const isCurrent = entry.uid === currentUserId;
            return (
              <div
                key={entry.uid}
                className={`py-3 px-2.5 -mx-2.5 rounded-2xl flex items-center justify-between gap-2.5 ${
                  isCurrent ? 'bg-sky-500/16' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono tabular-nums text-xs font-bold text-sky-300 w-5 text-center shrink-0">
                    {rank}
                  </span>
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-blue-500/20 border border-sky-300/25 flex items-center justify-center font-display text-xs font-bold text-sky-100 shrink-0">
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
                    <p className="text-[13.5px] font-semibold text-white truncate">
                      {entry.displayName}
                      {isCurrent ? ' · You' : ''}
                    </p>
                    <p className="text-[11px] text-sky-200/65">
                      {entry.adsWatched} ads watched
                    </p>
                  </div>
                </div>

                <p className="font-mono tabular-nums text-xs font-bold text-white shrink-0">
                  {formatINR(entry.totalEarned)}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
