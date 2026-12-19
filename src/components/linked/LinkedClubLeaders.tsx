import React, { useMemo, useState } from 'react';
import { Award, Crown, Hand, Target, Trophy } from 'lucide-react';
import { LinkedClubPlayerRecord } from '../../types';

type LeaderCategory = 'all' | 'batsmen' | 'bowlers' | 'fielders';

interface LinkedClubLeadersProps {
  players: LinkedClubPlayerRecord[];
  clubName: string;
  fieldingMatchesCompiled?: number;
  defaultCategory?: LeaderCategory;
  onViewFullSquad?: (sort: 'runs' | 'wickets' | 'catches') => void;
}

interface PlayerAvatarProps {
  player: LinkedClubPlayerRecord;
  size: 'lg' | 'sm';
  accentClass: string;
}

const PlayerAvatar: React.FC<PlayerAvatarProps> = ({ player, size, accentClass }) => {
  const [failed, setFailed] = useState(false);
  const initials = player.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const dim = size === 'lg' ? 'w-14 h-14 text-base rounded-2xl' : 'w-9 h-9 text-xs rounded-xl';

  if (player.photoUrl && !failed) {
    return (
      <img
        src={player.photoUrl}
        alt={player.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dim} object-cover bg-slate-900 border border-white/15 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} ${accentClass} font-black flex items-center justify-center shrink-0 tracking-tight border border-white/10`}
      aria-hidden="true"
    >
      {initials || player.name.slice(0, 2).toUpperCase()}
    </div>
  );
};

interface LeaderTheme {
  id: 'batsmen' | 'bowlers' | 'fielders';
  title: string;
  subtitle: string;
  metricUnit: string;
  heroBg: string;
  headerBorder: string;
  accentText: string;
  rankColor: string;
  avatarFallback: string;
  barGradient: string;
  trackBg: string;
  crownText: string;
  buttonActive: string;
  icon: React.ReactNode;
}

const LEADER_THEMES: Record<'batsmen' | 'bowlers' | 'fielders', LeaderTheme> = {
  batsmen: {
    id: 'batsmen',
    title: 'Top 5 Batsmen',
    subtitle: 'Most runs scored',
    metricUnit: 'Runs',
    heroBg: 'bg-gradient-to-br from-amber-500/20 via-orange-500/8 to-slate-950/90',
    headerBorder: 'border-amber-400/30',
    accentText: 'text-amber-300',
    rankColor: 'text-amber-400',
    avatarFallback: 'bg-gradient-to-br from-amber-500/30 to-orange-600/25 text-amber-100',
    barGradient: 'bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-300',
    trackBg: 'bg-amber-950/60',
    crownText: 'text-amber-300',
    buttonActive: 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20',
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  bowlers: {
    id: 'bowlers',
    title: 'Top 5 Bowlers',
    subtitle: 'Most wickets taken',
    metricUnit: 'Wkts',
    heroBg: 'bg-gradient-to-br from-emerald-500/20 via-teal-500/8 to-slate-950/90',
    headerBorder: 'border-emerald-400/30',
    accentText: 'text-emerald-300',
    rankColor: 'text-emerald-400',
    avatarFallback: 'bg-gradient-to-br from-emerald-500/30 to-teal-600/25 text-emerald-100',
    barGradient: 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-300',
    trackBg: 'bg-emerald-950/60',
    crownText: 'text-emerald-300',
    buttonActive: 'bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20',
    icon: <Target className="w-4 h-4 text-emerald-300 shrink-0" />,
  },
  fielders: {
    id: 'fielders',
    title: 'Top 5 Fielders',
    subtitle: 'Most catches taken',
    metricUnit: 'Catches',
    heroBg: 'bg-gradient-to-br from-sky-500/20 via-blue-500/8 to-slate-950/90',
    headerBorder: 'border-sky-400/30',
    accentText: 'text-sky-300',
    rankColor: 'text-sky-400',
    avatarFallback: 'bg-gradient-to-br from-sky-500/30 to-indigo-600/25 text-sky-100',
    barGradient: 'bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-300',
    trackBg: 'bg-sky-950/60',
    crownText: 'text-sky-300',
    buttonActive: 'bg-sky-400 text-slate-950 shadow-md shadow-sky-500/20',
    icon: <Hand className="w-4 h-4 text-sky-300 shrink-0" />,
  },
};

function buildBatterMeta(p: LinkedClubPlayerRecord): string {
  const parts: string[] = [];
  if (p.matches !== undefined && p.matches > 0) parts.push(`${p.matches} Mat`);
  if (p.highScore) parts.push(`HS ${p.highScore}`);
  if (p.average !== undefined) parts.push(`Avg ${p.average.toFixed(1)}`);
  if (p.strikeRate !== undefined) parts.push(`SR ${p.strikeRate.toFixed(1)}`);
  return parts.join(' · ') || p.role || 'Batter';
}

function buildBatterExtra(p: LinkedClubPlayerRecord): string {
  const parts: string[] = [];
  if (p.fours !== undefined || p.sixes !== undefined) parts.push(`${p.fours ?? 0} fours · ${p.sixes ?? 0} sixes`);
  if ((p.hundreds ?? 0) > 0) parts.push(`${p.hundreds}×100`);
  if ((p.fifties ?? 0) > 0) parts.push(`${p.fifties}×50`);
  return parts.join(' · ');
}

function buildBowlerMeta(p: LinkedClubPlayerRecord): string {
  const parts: string[] = [];
  if (p.overs) parts.push(`${p.overs} Ov`);
  if (p.economy !== undefined) parts.push(`Econ ${p.economy.toFixed(2)}`);
  if (p.bowlingAverage !== undefined) parts.push(`Avg ${p.bowlingAverage.toFixed(1)}`);
  return parts.join(' · ') || p.role || 'Bowler';
}

function buildBowlerExtra(p: LinkedClubPlayerRecord): string {
  const parts: string[] = [];
  if (p.matches !== undefined && p.matches > 0) parts.push(`${p.matches} Mat`);
  if ((p.maidens ?? 0) > 0) parts.push(`${p.maidens} Mdn`);
  if ((p.fivePlusWickets ?? 0) > 0) parts.push(`${p.fivePlusWickets}×5w`);
  else if ((p.twoPlusWickets ?? 0) > 0) parts.push(`${p.twoPlusWickets}×2w+`);
  if (p.bestBowling) parts.push(`BB ${p.bestBowling}`);
  return parts.join(' · ');
}

function buildFielderMeta(p: LinkedClubPlayerRecord): string {
  const parts: string[] = [];
  if ((p.caughtBehind ?? 0) > 0) parts.push(`${p.caughtBehind} caught behind`);
  if ((p.stumpings ?? 0) > 0) parts.push(`${p.stumpings} st`);
  if ((p.runOuts ?? 0) > 0) parts.push(`${p.runOuts} RO`);
  if (p.isWicketKeeper) parts.push('WK');
  if (parts.length === 0 && p.role) parts.push(p.role);
  return parts.join(' · ') || 'Outfield catches';
}

function buildFielderExtra(p: LinkedClubPlayerRecord): string {
  const total = p.totalDismissals ?? (p.catches ?? 0) + (p.stumpings ?? 0) + (p.runOuts ?? 0);
  if (total > (p.catches ?? 0)) return `${total} total dismissals`;
  if (p.matches !== undefined && p.matches > 0) return `${p.matches} career mat`;
  return '';
}

interface DisciplineCardProps {
  theme: LeaderTheme;
  list: LinkedClubPlayerRecord[];
  getPrimaryValue: (p: LinkedClubPlayerRecord) => number;
  getMeta: (p: LinkedClubPlayerRecord) => string;
  getExtra: (p: LinkedClubPlayerRecord) => string;
  emptyText: string;
  footnote?: string;
  onViewAll?: () => void;
  expanded?: boolean;
}

const DisciplineLeaderboardCard: React.FC<DisciplineCardProps> = ({
  theme,
  list,
  getPrimaryValue,
  getMeta,
  getExtra,
  emptyText,
  footnote,
  onViewAll,
  expanded,
}) => {
  const leader = list[0];
  const leaderVal = leader ? Math.max(getPrimaryValue(leader), 1) : 1;
  const runnersUp = list.slice(1, 5);

  return (
    <article
      className={`rounded-2xl bg-slate-950/85 border ${theme.headerBorder} overflow-hidden flex flex-col h-full shadow-[0_12px_36px_rgba(2,6,23,0.45)]`}
    >
      {/* Top Broadcast Header */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          {theme.icon}
          <div className="min-w-0">
            <h4 className="text-sm font-extrabold text-white leading-tight truncate">
              {theme.title}
            </h4>
            <p className="text-[11px] text-slate-400 truncate">{theme.subtitle}</p>
          </div>
        </div>
        {onViewAll && list.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className={`text-[11px] font-bold ${theme.accentText} hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          >
            Full table
          </button>
        )}
      </div>

      {!leader ? (
        <div className="flex-1 p-6 flex items-center justify-center text-center">
          <p className="text-xs text-slate-400 max-w-xs leading-relaxed">{emptyText}</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          {/* #1 Champion Spotlight */}
          <div className={`${theme.heroBg} p-4 border-b border-white/10 space-y-3`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <PlayerAvatar player={leader} size="lg" accentClass={theme.avatarFallback} />
                  <span
                    className={`absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-950 border ${theme.headerBorder} flex items-center justify-center shadow`}
                    title="Rank #1"
                  >
                    <Crown className={`w-3.5 h-3.5 ${theme.crownText}`} />
                  </span>
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className={`text-[11px] font-extrabold ${theme.rankColor} tracking-wide`}>
                    01 · Leader
                  </div>
                  <div className="text-base font-black text-white leading-tight truncate">
                    {leader.name}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {getMeta(leader)}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0 tabular-nums pl-2">
                <div className={`text-3xl font-black leading-none tracking-tight ${theme.accentText}`}>
                  {getPrimaryValue(leader).toLocaleString()}
                </div>
                <div className="text-[10px] font-bold text-slate-400 mt-1">
                  {theme.metricUnit}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className={`w-full h-1.5 rounded-full ${theme.trackBg} overflow-hidden`}>
                <div
                  className={`h-full rounded-full ${theme.barGradient}`}
                  style={{ width: '100%' }}
                />
              </div>
              {getExtra(leader) && (
                <p className="text-[11px] text-slate-300/90 tabular-nums truncate">
                  {getExtra(leader)}
                </p>
              )}
            </div>
          </div>

          {/* Ranks #2 to #5 */}
          <div className="divide-y divide-white/8 flex-1">
            {runnersUp.map((p, idx) => {
              const val = getPrimaryValue(p);
              const pct = Math.max(8, Math.min(100, Math.round((val / leaderVal) * 100)));
              const rank = `0${idx + 2}`;

              return (
                <div
                  key={`${theme.id}_${p.id}_${idx}`}
                  className={`px-4 ${expanded ? 'py-3.5' : 'py-2.5'} hover:bg-white/[0.04] transition-colors space-y-1.5`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono font-bold text-slate-400 w-5 shrink-0 tabular-nums">
                        {rank}
                      </span>
                      <PlayerAvatar player={p} size="sm" accentClass={theme.avatarFallback} />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-[13px] font-bold text-white truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                          {getMeta(p)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-sm sm:text-base font-black text-white leading-tight">
                        {val.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {theme.metricUnit}
                      </div>
                    </div>
                  </div>

                  <div className="pl-7 flex items-center gap-2.5">
                    <div className={`flex-1 h-1 rounded-full ${theme.trackBg} overflow-hidden`}>
                      <div
                        className={`h-full rounded-full ${theme.barGradient} opacity-85`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {expanded && getExtra(p) && (
                      <span className="text-[10px] text-slate-400 tabular-nums shrink-0 hidden sm:inline">
                        {getExtra(p)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {footnote && (
        <div className="px-4 py-2 border-t border-white/8 bg-slate-950/95 text-[10px] text-slate-400">
          {footnote}
        </div>
      )}
    </article>
  );
};

export const LinkedClubLeaders: React.FC<LinkedClubLeadersProps> = ({
  players,
  clubName,
  fieldingMatchesCompiled,
  defaultCategory = 'all',
  onViewFullSquad,
}) => {
  const [category, setCategory] = useState<LeaderCategory>(defaultCategory);

  const topBatsmen = useMemo(
    () =>
      [...players]
        .filter((p) => (p.runs ?? 0) > 0)
        .sort(
          (a, b) =>
            (b.runs ?? 0) - (a.runs ?? 0) ||
            (b.average ?? 0) - (a.average ?? 0) ||
            (b.strikeRate ?? 0) - (a.strikeRate ?? 0)
        )
        .slice(0, 5),
    [players]
  );

  const topBowlers = useMemo(
    () =>
      [...players]
        .filter((p) => (p.wickets ?? 0) > 0)
        .sort(
          (a, b) =>
            (b.wickets ?? 0) - (a.wickets ?? 0) ||
            (a.economy ?? 99) - (b.economy ?? 99) ||
            (a.bowlingAverage ?? 999) - (b.bowlingAverage ?? 999)
        )
        .slice(0, 5),
    [players]
  );

  const topFielders = useMemo(
    () =>
      [...players]
        .filter((p) => (p.catches ?? 0) > 0)
        .sort(
          (a, b) =>
            (b.catches ?? 0) - (a.catches ?? 0) ||
            (b.totalDismissals ?? 0) - (a.totalDismissals ?? 0) ||
            (b.runOuts ?? 0) - (a.runOuts ?? 0) ||
            a.name.localeCompare(b.name)
        )
        .slice(0, 5),
    [players]
  );

  const hasAnyLeaders = topBatsmen.length > 0 || topBowlers.length > 0 || topFielders.length > 0;
  if (!hasAnyLeaders) return null;

  const fieldingFootnote =
    fieldingMatchesCompiled && fieldingMatchesCompiled > 0
      ? `Compiled from ${fieldingMatchesCompiled} publicly published match scorecards`
      : undefined;

  const tabs: { id: LeaderCategory; label: string; activeClass: string }[] = [
    {
      id: 'all',
      label: 'All Leaders',
      activeClass: 'bg-white text-slate-950 shadow-sm',
    },
    {
      id: 'batsmen',
      label: 'Top 5 Batsmen',
      activeClass: LEADER_THEMES.batsmen.buttonActive,
    },
    {
      id: 'bowlers',
      label: 'Top 5 Bowlers',
      activeClass: LEADER_THEMES.bowlers.buttonActive,
    },
    {
      id: 'fielders',
      label: 'Top 5 Fielders',
      activeClass: LEADER_THEMES.fielders.buttonActive,
    },
  ];

  const isExpanded = category !== 'all';

  return (
    <section className="cs-panel rounded-2xl border border-white/15 p-4 sm:p-5 space-y-4">
      {/* Header Row + Interactive Discipline Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h3 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-300 shrink-0" />
            <span>Performance Leaders</span>
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-400 truncate">
            {clubName} · Batting, Bowling &amp; Fielding Rankings
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-white/10"
          role="tablist"
          aria-label="Filter leaderboards"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              onClick={() => setCategory(tab.id)}
              className={`min-h-[34px] px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                category === tab.id
                  ? tab.activeClass
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Broadcast Grid */}
      <div
        className={
          isExpanded
            ? 'grid grid-cols-1 max-w-2xl'
            : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch'
        }
      >
        {(category === 'all' || category === 'batsmen') && (
          <DisciplineLeaderboardCard
            theme={LEADER_THEMES.batsmen}
            list={topBatsmen}
            getPrimaryValue={(p) => p.runs ?? 0}
            getMeta={buildBatterMeta}
            getExtra={buildBatterExtra}
            emptyText="No batting run records published yet on this source."
            onViewAll={onViewFullSquad ? () => onViewFullSquad('runs') : undefined}
            expanded={isExpanded}
          />
        )}

        {(category === 'all' || category === 'bowlers') && (
          <DisciplineLeaderboardCard
            theme={LEADER_THEMES.bowlers}
            list={topBowlers}
            getPrimaryValue={(p) => p.wickets ?? 0}
            getMeta={buildBowlerMeta}
            getExtra={buildBowlerExtra}
            emptyText="No bowling wicket records published yet on this source."
            onViewAll={onViewFullSquad ? () => onViewFullSquad('wickets') : undefined}
            expanded={isExpanded}
          />
        )}

        {(category === 'all' || category === 'fielders') && (
          <DisciplineLeaderboardCard
            theme={LEADER_THEMES.fielders}
            list={topFielders}
            getPrimaryValue={(p) => p.catches ?? 0}
            getMeta={buildFielderMeta}
            getExtra={buildFielderExtra}
            emptyText="No catch or dismissal records were exposed by the linked source scorecards."
            footnote={fieldingFootnote}
            onViewAll={onViewFullSquad ? () => onViewFullSquad('catches') : undefined}
            expanded={isExpanded}
          />
        )}
      </div>
    </section>
  );
};
