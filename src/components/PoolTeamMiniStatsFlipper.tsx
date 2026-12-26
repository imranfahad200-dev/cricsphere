import React, { useEffect, useState } from 'react';
import { TrendingUp, Trophy } from 'lucide-react';

export interface PoolTeamMiniStats {
  position: number;
  qualifiersCount: number;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
}

interface PoolTeamMiniStatsFlipperProps {
  stats: PoolTeamMiniStats;
  /** Offset index so neighboring teams flip gently in staggered rhythm. */
  staggerIndex?: number;
}

export const PoolTeamMiniStatsFlipper: React.FC<PoolTeamMiniStatsFlipperProps> = ({
  stats,
  staggerIndex = 0,
}) => {
  const [slideIndex, setSlideIndex] = useState<0 | 1 | 2>(0);
  const [paused, setPaused] = useState(false);

  // Staggered smooth auto-flip every 2.8s between PTS, NRR, and Record
  useEffect(() => {
    if (paused) return;
    let intervalId: number | undefined;
    const startDelay = (staggerIndex % 6) * 420;

    const timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setSlideIndex((prev) => (((prev + 1) % 3) as 0 | 1 | 2));
      }, 2800);
    }, startDelay);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [paused, staggerIndex]);

  const isQualified = stats.position <= stats.qualifiersCount;
  const formattedNRR = `${stats.netRunRate > 0 ? '+' : ''}${stats.netRunRate.toFixed(3)}`;
  const nrrColorCls =
    stats.netRunRate > 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : stats.netRunRate < 0
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-[var(--cs-text-secondary)]';

  const handleManualFlip = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSlideIndex((prev) => (((prev + 1) % 3) as 0 | 1 | 2));
  };

  return (
    <button
      type="button"
      onClick={handleManualFlip}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      title="Tap to flip between Points, NRR & Match Record"
      className="cs-mini-flip-stage inline-flex items-center mb-1 rounded-lg bg-[var(--cs-surface)] border border-[var(--cs-border-strong)]/70 shadow-sm hover:border-[var(--cs-accent)]/60 px-2 py-0.5 transition cursor-pointer select-none overflow-hidden max-w-full"
    >
      <div
        key={`${slideIndex}-${stats.points}-${stats.netRunRate}-${stats.played}`}
        className="cs-mini-flip-face flex items-center gap-1.5 min-w-0"
      >
        {/* Rank Chip */}
        <span
          className={`px-1.5 py-[1px] rounded text-[9px] font-black font-mono tabular-nums leading-tight shrink-0 ${
            isQualified
              ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
              : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)]'
          }`}
        >
          #{stats.position}
        </span>

        {slideIndex === 0 && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Trophy className="w-2.5 h-2.5 text-[var(--cs-gold)] shrink-0" />
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[var(--cs-text-muted)]">
              PTS
            </span>
            <span className="text-[11px] font-black font-mono tabular-nums text-[var(--cs-accent)]">
              {stats.points}
            </span>
            <span className="text-[9px] font-mono tabular-nums text-[var(--cs-text-muted)]">
              · P{stats.played}
            </span>
          </span>
        )}

        {slideIndex === 1 && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <TrendingUp className={`w-2.5 h-2.5 shrink-0 ${nrrColorCls}`} />
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[var(--cs-text-muted)]">
              NRR
            </span>
            <span className={`text-[11px] font-black font-mono tabular-nums ${nrrColorCls}`}>
              {formattedNRR}
            </span>
          </span>
        )}

        {slideIndex === 2 && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono tabular-nums text-[10px] font-extrabold">
            <span className="text-[9px] uppercase tracking-wider text-[var(--cs-text-muted)] font-sans">
              REC
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">W{stats.won}</span>
            <span className="text-[var(--cs-text-muted)]">·</span>
            <span className="text-rose-600 dark:text-rose-400">L{stats.lost}</span>
            {(stats.tied > 0 || stats.noResult > 0) && (
              <>
                <span className="text-[var(--cs-text-muted)]">·</span>
                <span className="text-[var(--cs-gold)]">
                  T{stats.tied + stats.noResult}
                </span>
              </>
            )}
          </span>
        )}

        {/* Tiny slide indicator dots */}
        <span className="inline-flex items-center gap-0.5 ml-0.5 shrink-0">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className={`rounded-full transition-all duration-300 ${
                slideIndex === dot
                  ? 'w-2 h-1 bg-[var(--cs-accent)]'
                  : 'w-1 h-1 bg-[var(--cs-border-strong)]'
              }`}
            />
          ))}
        </span>
      </div>
    </button>
  );
};
