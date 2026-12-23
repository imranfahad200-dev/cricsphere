import React, { useMemo, useState } from 'react';
import {
  BoardCompetition,
  BoardSeason,
  CricketBoard,
  CricketMatch,
  Player,
  TournamentTeam,
  UserAccount,
} from '../types';
import { boardService } from '../services/boardService';
import {
  BoardAllRounderRankingEntry,
  BoardBatsmanRankingEntry,
  BoardBowlerRankingEntry,
  BoardKeeperRankingEntry,
  BoardTeamRankingEntry,
  computeBoardSeasonRankings,
} from '../services/boardSeasonRankingsService';
import {
  AllRankingsEmblem,
  AllRounderPostureSign,
  BatsmanPostureSign,
  BowlerPostureSign,
  KeeperPostureSign,
  TeamRankingSign,
} from './common/CricketRankingSigns';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Crown,
  Plus,
  Search,
  X,
} from 'lucide-react';

export type RankingCategoryTab =
  | 'ALL'
  | 'TEAMS'
  | 'BATSMEN'
  | 'BOWLERS'
  | 'ALL_ROUNDERS'
  | 'KEEPERS';

interface BoardSeasonsTabProps {
  seasons: BoardSeason[];
  competitions: BoardCompetition[];
  board: CricketBoard;
  teams?: TournamentTeam[];
  players?: Player[];
  matches?: CricketMatch[];
  user?: UserAccount | null;
  isAuthorizedAdmin?: boolean;
  onSelectTeam?: (teamId: string) => void;
  onSelectPlayer?: (playerId: string) => void;
}

const AvatarWithFallback: React.FC<{
  src?: string;
  name: string;
  accentClass: string;
  shape?: 'circle' | 'square';
  sizeClass?: string;
}> = ({ src, name, accentClass, shape = 'circle', sizeClass = 'w-9 h-9' }) => {
  const [failed, setFailed] = useState(false);
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'CR';

  const radius = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} ${radius} ${accentClass} flex items-center justify-center font-black text-xs text-white shrink-0 border border-white/15`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${radius} object-cover shrink-0 border border-white/20 bg-slate-900`}
    />
  );
};

const RankBadge: React.FC<{ rank: number; isRanked: boolean }> = ({ rank, isRanked }) => {
  if (!isRanked) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-800/80 text-slate-500 font-mono tabular-nums text-xs font-bold">
        —
      </span>
    );
  }

  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 text-slate-950 font-mono tabular-nums text-xs font-black shadow-md shadow-amber-500/25">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-slate-100 via-slate-300 to-slate-400 text-slate-950 font-mono tabular-nums text-xs font-black">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 via-amber-600 to-amber-800 text-white font-mono tabular-nums text-xs font-black">
        3
      </span>
    );
  }

  return (
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-800/90 text-slate-200 font-mono tabular-nums text-xs font-bold">
      {rank}
    </span>
  );
};

const RatingCell: React.FC<{
  rating: number;
  maxScale?: number;
  barGradient: string;
  textClass: string;
}> = ({ rating, maxScale = 1000, barGradient, textClass }) => {
  const pct =
    rating > 0 ? Math.min(100, Math.max(8, Math.round((rating / maxScale) * 100))) : 0;
  return (
    <div className="flex flex-col items-end gap-1 min-w-[78px]">
      <span
        className={`font-mono tabular-nums font-black text-sm ${
          rating > 0 ? textClass : 'text-slate-500'
        }`}
      >
        {rating > 0 ? rating : '—'}
      </span>
      <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${barGradient}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const BoardSeasonsTab: React.FC<BoardSeasonsTabProps> = ({
  seasons,
  competitions,
  board,
  teams,
  players,
  matches,
  user,
  isAuthorizedAdmin = false,
  onSelectTeam,
  onSelectPlayer,
}) => {
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('ALL');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [categoryTab, setCategoryTab] = useState<RankingCategoryTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCalendarDrawer, setShowCalendarDrawer] = useState(seasons.length > 0);
  const [isAddSeasonOpen, setIsAddSeasonOpen] = useState(false);

  // New Season Form State
  const [newSeasonName, setNewSeasonName] = useState('');
  const [newSeasonYear, setNewSeasonYear] = useState(
    `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
  );
  const [newSeasonStart, setNewSeasonStart] = useState(`${new Date().getFullYear()}-01-01`);
  const [newSeasonEnd, setNewSeasonEnd] = useState(`${new Date().getFullYear()}-12-31`);
  const [newSeasonDesc, setNewSeasonDesc] = useState('');
  const [seasonError, setSeasonError] = useState<string | null>(null);

  const resolvedTeams = useMemo(
    () => teams ?? boardService.getTeamsByBoardId(board.id),
    [teams, board.id]
  );
  const resolvedPlayers = useMemo(
    () => players ?? boardService.getPlayersByBoardId(board.id),
    [players, board.id]
  );
  const resolvedMatches = useMemo(
    () => matches ?? boardService.getMatchesByBoardId(board.id),
    [matches, board.id]
  );

  const rankings = useMemo(
    () =>
      computeBoardSeasonRankings({
        boardId: board.id,
        teams: resolvedTeams,
        players: resolvedPlayers,
        competitions,
        seasons,
        matches: resolvedMatches,
        seasonId: selectedSeasonId,
        formatFilter,
      }),
    [
      board.id,
      resolvedTeams,
      resolvedPlayers,
      competitions,
      seasons,
      resolvedMatches,
      selectedSeasonId,
      formatFilter,
    ]
  );

  const queryLower = searchQuery.trim().toLowerCase();

  const filteredTeams = useMemo(() => {
    if (!queryLower) return rankings.teamRankings;
    return rankings.teamRankings.filter(
      (t) =>
        t.teamName.toLowerCase().includes(queryLower) ||
        t.shortName.toLowerCase().includes(queryLower)
    );
  }, [rankings.teamRankings, queryLower]);

  const filteredBatsmen = useMemo(() => {
    if (!queryLower) return rankings.batsmanRankings;
    return rankings.batsmanRankings.filter(
      (b) =>
        b.name.toLowerCase().includes(queryLower) ||
        b.teamName.toLowerCase().includes(queryLower)
    );
  }, [rankings.batsmanRankings, queryLower]);

  const filteredBowlers = useMemo(() => {
    if (!queryLower) return rankings.bowlerRankings;
    return rankings.bowlerRankings.filter(
      (bw) =>
        bw.name.toLowerCase().includes(queryLower) ||
        bw.teamName.toLowerCase().includes(queryLower)
    );
  }, [rankings.bowlerRankings, queryLower]);

  const filteredAllRounders = useMemo(() => {
    if (!queryLower) return rankings.allRounderRankings;
    return rankings.allRounderRankings.filter(
      (ar) =>
        ar.name.toLowerCase().includes(queryLower) ||
        ar.teamName.toLowerCase().includes(queryLower)
    );
  }, [rankings.allRounderRankings, queryLower]);

  const filteredKeepers = useMemo(() => {
    if (!queryLower) return rankings.keeperRankings;
    return rankings.keeperRankings.filter(
      (wk) =>
        wk.name.toLowerCase().includes(queryLower) ||
        wk.teamName.toLowerCase().includes(queryLower)
    );
  }, [rankings.keeperRankings, queryLower]);

  const topTeam: BoardTeamRankingEntry | undefined = rankings.teamRankings.find((t) => t.isRanked);
  const topBatsman: BoardBatsmanRankingEntry | undefined = rankings.batsmanRankings.find((b) => b.isRanked);
  const topBowler: BoardBowlerRankingEntry | undefined = rankings.bowlerRankings.find((bw) => bw.isRanked);
  const topAllRounder: BoardAllRounderRankingEntry | undefined = rankings.allRounderRankings.find((ar) => ar.isRanked);
  const topKeeper: BoardKeeperRankingEntry | undefined = rankings.keeperRankings.find((wk) => wk.isRanked);

  const handleCreateSeason = (e: React.FormEvent) => {
    e.preventDefault();
    setSeasonError(null);
    if (!user || !isAuthorizedAdmin) {
      setSeasonError('Only authorized App Administrators can add board seasons.');
      return;
    }
    if (!newSeasonName.trim() || !newSeasonYear.trim()) {
      setSeasonError('Season name and year are required.');
      return;
    }
    try {
      const created = boardService.createSeason(
        board.id,
        {
          name: newSeasonName.trim(),
          year: newSeasonYear.trim(),
          startDate: newSeasonStart,
          endDate: newSeasonEnd,
          description: newSeasonDesc.trim() || undefined,
        },
        user
      );
      setSelectedSeasonId(created.id);
      setNewSeasonName('');
      setNewSeasonDesc('');
      setIsAddSeasonOpen(false);
    } catch (err: any) {
      setSeasonError(err?.message || 'Unable to create season');
    }
  };

  const overviewLimit = categoryTab === 'ALL' ? 5 : 50;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. MODERN INTERNATIONAL BROADCAST HEADER & SEASON CONTROL */}
      <section data-theme-lock="dark" className="relative overflow-hidden rounded-3xl border border-sky-400/25 bg-gradient-to-br from-[#061124] via-[#0B1F40] to-[#0E2E58] p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/25">
              <Crown className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xl sm:text-2xl font-display font-black text-white tracking-tight">
                Board Season Records &amp; Official Rankings
              </h3>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-sky-200/80 mt-1">
                <span className="font-semibold text-white">{board.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {rankings.registeredTeamsCount} Teams
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {rankings.registeredPlayersCount} Players
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {rankings.matchesCount} Matches
                </span>
              </div>
            </div>
          </div>

          {/* Season & Format Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select Board Season"
              value={selectedSeasonId}
              onChange={(e) => setSelectedSeasonId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#050D1D] border border-sky-400/30 text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="ALL">All Seasons (Combined Records)</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.year}){s.isActive || s.status === 'Active' ? ' · Active' : ''}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Match Format"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#050D1D] border border-sky-400/30 text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="ALL">All Formats</option>
              <option value="T20">T20</option>
              <option value="T10">T10</option>
              <option value="ODI">ODI / 50-Over</option>
              <option value="TEST">Multi-Day / Test</option>
            </select>

            <button
              type="button"
              onClick={() => setShowCalendarDrawer((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span>Seasons ({seasons.length})</span>
              {showCalendarDrawer ? (
                <ChevronUp className="w-3.5 h-3.5 text-sky-200" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-sky-200" />
              )}
            </button>

            {isAuthorizedAdmin && (
              <button
                type="button"
                onClick={() => setIsAddSeasonOpen((prev) => !prev)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Season</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline Add Season Form (App Admin) */}
        {isAuthorizedAdmin && isAddSeasonOpen && (
          <form
            onSubmit={handleCreateSeason}
            className="p-4 rounded-2xl bg-[#050E1E]/90 border border-amber-400/35 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-amber-300 tracking-wide">
                Create Official Cricket Season Window
              </h4>
              <button
                type="button"
                onClick={() => setIsAddSeasonOpen(false)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close Add Season Form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {seasonError && (
              <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/30 rounded-xl px-3 py-2">
                {seasonError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Season Name (e.g. Premier Season 2027)"
                value={newSeasonName}
                onChange={(e) => setNewSeasonName(e.target.value)}
                required
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              />
              <input
                type="text"
                placeholder="Year (e.g. 2026-2027)"
                value={newSeasonYear}
                onChange={(e) => setNewSeasonYear(e.target.value)}
                required
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
              />
              <input
                type="date"
                value={newSeasonStart}
                onChange={(e) => setNewSeasonStart(e.target.value)}
                required
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
              />
              <input
                type="date"
                value={newSeasonEnd}
                onChange={(e) => setNewSeasonEnd(e.target.value)}
                required
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <input
                type="text"
                placeholder="Optional description or calendar notes..."
                value={newSeasonDesc}
                onChange={(e) => setNewSeasonDesc(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black whitespace-nowrap shrink-0"
              >
                Save Season
              </button>
            </div>
          </form>
        )}

        {/* Collapsible Season Windows Strip */}
        {showCalendarDrawer && (
          <div className="pt-4 border-t border-white/10">
            {seasons.length === 0 ? (
              <div className="text-xs text-sky-200/75 flex items-center justify-between gap-3">
                <span>
                  No separate season windows defined yet — displaying calculated records for all registered teams and players in {board.name}.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {seasons.map((season) => {
                  const isSelected = selectedSeasonId === season.id;
                  const seasonComps = competitions.filter(
                    (c) =>
                      c.seasonId === season.id ||
                      c.season === season.year ||
                      season.competitionIds?.includes(c.id)
                  );

                  return (
                    <button
                      key={season.id}
                      type="button"
                      onClick={() =>
                        setSelectedSeasonId((prev) => (prev === season.id ? 'ALL' : season.id))
                      }
                      className={`text-left p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border-cyan-400/70 shadow-lg shadow-cyan-500/10'
                          : 'bg-[#050E1E]/85 border-white/10 hover:border-sky-400/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="font-mono font-black text-sm text-white tabular-nums">
                          {season.year}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            season.isActive || season.status === 'Active'
                              ? 'text-emerald-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {season.isActive || season.status === 'Active'
                            ? 'Active Season'
                            : season.status}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white truncate">{season.name}</div>
                        <div className="text-[11px] text-sky-200/70 font-mono tabular-nums mt-0.5">
                          {season.startDate} to {season.endDate} · {seasonComps.length} Competitions
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. INTERNATIONAL #1 CHAMPIONS SPOTLIGHT PODIUM (WITH CRICKET POSTURES & SIGNS) */}
      <section data-theme-lock="dark" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* #1 Team */}
        <button
          type="button"
          onClick={() => setCategoryTab('TEAMS')}
          className={`text-left rounded-2xl p-4 bg-gradient-to-br from-[#0D325E] via-[#134B8E] to-[#0891B2] border transition-all duration-200 shadow-lg group flex flex-col justify-between gap-3 hover:-translate-y-0.5 ${
            categoryTab === 'TEAMS'
              ? 'border-cyan-200 ring-2 ring-cyan-400/50'
              : 'border-cyan-400/35 hover:border-cyan-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[11px] font-extrabold text-cyan-100 tracking-wide">
              #1 Team Ranking
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
              <TeamRankingSign className="w-5 h-5" />
            </span>
          </div>
          {topTeam ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarWithFallback
                  src={topTeam.logo}
                  name={topTeam.teamName}
                  accentClass="bg-blue-700"
                  shape="square"
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate group-hover:text-amber-200 transition">
                    {topTeam.teamName}
                  </div>
                  <div className="text-[11px] text-cyan-100/85 font-mono tabular-nums">
                    {topTeam.won}W-{topTeam.lost}L · NRR{' '}
                    {topTeam.netRunRate >= 0
                      ? `+${topTeam.netRunRate.toFixed(3)}`
                      : topTeam.netRunRate.toFixed(3)}
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-white/15 w-full">
                <span className="text-[11px] text-cyan-100/80">Rating Points</span>
                <span className="text-lg font-mono font-black text-amber-300 tabular-nums">
                  {topTeam.rating}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-cyan-100/85 py-2">
              Awaiting match results · {rankings.registeredTeamsCount} teams registered
            </div>
          )}
        </button>

        {/* #1 Batsman */}
        <button
          type="button"
          onClick={() => setCategoryTab('BATSMEN')}
          className={`text-left rounded-2xl p-4 bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#B45309] border transition-all duration-200 shadow-lg group flex flex-col justify-between gap-3 hover:-translate-y-0.5 ${
            categoryTab === 'BATSMEN'
              ? 'border-emerald-200 ring-2 ring-emerald-400/50'
              : 'border-emerald-400/35 hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[11px] font-extrabold text-emerald-100 tracking-wide">
              #1 Batsman Ranking
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
              <BatsmanPostureSign className="w-5 h-5" />
            </span>
          </div>
          {topBatsman ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarWithFallback
                  src={topBatsman.photoUrl}
                  name={topBatsman.name}
                  accentClass="bg-emerald-700"
                  shape="circle"
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate group-hover:text-amber-200 transition">
                    {topBatsman.name}
                  </div>
                  <div className="text-[11px] text-emerald-100/85 font-mono tabular-nums truncate">
                    {topBatsman.runs} Runs · Avg {topBatsman.average}
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-white/15 w-full">
                <span className="text-[11px] text-emerald-100/80">Rating Points</span>
                <span className="text-lg font-mono font-black text-amber-300 tabular-nums">
                  {topBatsman.rating}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-emerald-100/85 py-2">
              Awaiting batting scores · {rankings.registeredPlayersCount} players registered
            </div>
          )}
        </button>

        {/* #1 Bowler */}
        <button
          type="button"
          onClick={() => setCategoryTab('BOWLERS')}
          className={`text-left rounded-2xl p-4 bg-gradient-to-br from-[#6D1029] via-[#9F1239] to-[#C2410C] border transition-all duration-200 shadow-lg group flex flex-col justify-between gap-3 hover:-translate-y-0.5 ${
            categoryTab === 'BOWLERS'
              ? 'border-rose-200 ring-2 ring-rose-400/50'
              : 'border-rose-400/35 hover:border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[11px] font-extrabold text-rose-100 tracking-wide">
              #1 Bowler Ranking
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
              <BowlerPostureSign className="w-5 h-5" />
            </span>
          </div>
          {topBowler ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarWithFallback
                  src={topBowler.photoUrl}
                  name={topBowler.name}
                  accentClass="bg-rose-700"
                  shape="circle"
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate group-hover:text-amber-200 transition">
                    {topBowler.name}
                  </div>
                  <div className="text-[11px] text-rose-100/85 font-mono tabular-nums truncate">
                    {topBowler.wickets} Wkts · Econ {topBowler.economy}
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-white/15 w-full">
                <span className="text-[11px] text-rose-100/80">Rating Points</span>
                <span className="text-lg font-mono font-black text-amber-300 tabular-nums">
                  {topBowler.rating}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-rose-100/85 py-2">
              Awaiting bowling spells · {rankings.registeredPlayersCount} players registered
            </div>
          )}
        </button>

        {/* #1 All-Rounder */}
        <button
          type="button"
          onClick={() => setCategoryTab('ALL_ROUNDERS')}
          className={`text-left rounded-2xl p-4 bg-gradient-to-br from-[#31105E] via-[#4C1D95] to-[#B45309] border transition-all duration-200 shadow-lg group flex flex-col justify-between gap-3 hover:-translate-y-0.5 ${
            categoryTab === 'ALL_ROUNDERS'
              ? 'border-violet-200 ring-2 ring-violet-400/50'
              : 'border-violet-400/35 hover:border-violet-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[11px] font-extrabold text-violet-100 tracking-wide">
              #1 All-Rounder
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
              <AllRounderPostureSign className="w-5 h-5" />
            </span>
          </div>
          {topAllRounder ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarWithFallback
                  src={topAllRounder.photoUrl}
                  name={topAllRounder.name}
                  accentClass="bg-indigo-700"
                  shape="circle"
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate group-hover:text-amber-200 transition">
                    {topAllRounder.name}
                  </div>
                  <div className="text-[11px] text-violet-100/85 font-mono tabular-nums truncate">
                    {topAllRounder.runs} Runs · {topAllRounder.wickets} Wkts
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-white/15 w-full">
                <span className="text-[11px] text-violet-100/80">Rating Points</span>
                <span className="text-lg font-mono font-black text-amber-300 tabular-nums">
                  {topAllRounder.rating}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-violet-100/85 py-2">
              Awaiting all-round stats · {rankings.allRounderRankings.length} candidates
            </div>
          )}
        </button>

        {/* #1 Wicketkeeper */}
        <button
          type="button"
          onClick={() => setCategoryTab('KEEPERS')}
          className={`text-left rounded-2xl p-4 bg-gradient-to-br from-[#0F3D4C] via-[#0F766E] to-[#0284C7] border transition-all duration-200 shadow-lg group flex flex-col justify-between gap-3 hover:-translate-y-0.5 ${
            categoryTab === 'KEEPERS'
              ? 'border-teal-200 ring-2 ring-teal-400/50'
              : 'border-teal-400/35 hover:border-teal-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-[11px] font-extrabold text-teal-100 tracking-wide">
              #1 Keeper Ranking
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
              <KeeperPostureSign className="w-5 h-5" />
            </span>
          </div>
          {topKeeper ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarWithFallback
                  src={topKeeper.photoUrl}
                  name={topKeeper.name}
                  accentClass="bg-teal-700"
                  shape="circle"
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate group-hover:text-amber-200 transition">
                    {topKeeper.name}
                  </div>
                  <div className="text-[11px] text-teal-100/85 font-mono tabular-nums truncate">
                    {topKeeper.dismissals} Dism · {topKeeper.stumpings} St
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-white/15 w-full">
                <span className="text-[11px] text-teal-100/80">Rating Points</span>
                <span className="text-lg font-mono font-black text-amber-300 tabular-nums">
                  {topKeeper.rating}
                </span>
              </div>
            </>
          ) : (
            <div className="text-xs text-teal-100/85 py-2">
              Awaiting keeper dismissals · {rankings.keeperRankings.length} keepers
            </div>
          )}
        </button>
      </section>

      {/* 3. FUTURISTIC CATEGORY TAB BAR WITH MATCHING CRICKET SIGNS & SEARCH */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-[#050C1A] border border-slate-800/90 p-2.5 rounded-2xl shadow-lg">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0">
          <button
            type="button"
            onClick={() => setCategoryTab('ALL')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition flex items-center gap-2 ${
              categoryTab === 'ALL'
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <AllRankingsEmblem className="w-4 h-4 shrink-0" />
            <span>All 5 Rankings</span>
          </button>

          <button
            type="button"
            onClick={() => setCategoryTab('TEAMS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition flex items-center gap-2 ${
              categoryTab === 'TEAMS'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <TeamRankingSign className="w-4 h-4 shrink-0" />
            <span>Team Ranking ({rankings.teamRankings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCategoryTab('BATSMEN')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition flex items-center gap-2 ${
              categoryTab === 'BATSMEN'
                ? 'bg-gradient-to-r from-emerald-400 to-amber-400 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BatsmanPostureSign className="w-4 h-4 shrink-0" />
            <span>Batsman Ranking ({rankings.batsmanRankings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCategoryTab('BOWLERS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition flex items-center gap-2 ${
              categoryTab === 'BOWLERS'
                ? 'bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-md shadow-rose-500/25'
                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BowlerPostureSign className="w-4 h-4 shrink-0" />
            <span>Bowler Ranking ({rankings.bowlerRankings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCategoryTab('ALL_ROUNDERS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition flex items-center gap-2 ${
              categoryTab === 'ALL_ROUNDERS'
                ? 'bg-gradient-to-r from-violet-500 to-amber-400 text-white shadow-md shadow-violet-500/25'
                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <AllRounderPostureSign className="w-4 h-4 shrink-0" />
            <span>All-Rounder Ranking ({rankings.allRounderRankings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCategoryTab('KEEPERS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition flex items-center gap-2 ${
              categoryTab === 'KEEPERS'
                ? 'bg-gradient-to-r from-teal-400 to-sky-400 text-slate-950 shadow-md shadow-teal-500/20'
                : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <KeeperPostureSign className="w-4 h-4 shrink-0" />
            <span>Keeper Ranking ({rankings.keeperRankings.length})</span>
          </button>
        </div>

        <div className="relative min-w-[230px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search team or player..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
      </div>

      {/* 4. OFFICIAL TEAM RANKINGS TABLE */}
      {(categoryTab === 'ALL' || categoryTab === 'TEAMS') && (
        <section className="rounded-3xl border border-cyan-500/30 bg-[#081326] overflow-hidden shadow-xl">
          <div data-theme-lock="dark" className="px-5 py-4 bg-gradient-to-r from-[#0F3460] via-[#134E90] to-[#0891B2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
                <TeamRankingSign className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Official Team Rankings
                </h4>
                <p className="text-xs text-cyan-100/85">
                  Calculated from {board.name} team wins, competition points, and net run rate · {rankings.seasonLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {categoryTab === 'ALL' && filteredTeams.length > 5 && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('TEAMS')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  View All ({filteredTeams.length})
                </button>
              )}
              {categoryTab === 'TEAMS' && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('ALL')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  All 5 Rankings
                </button>
              )}
            </div>
          </div>

          {filteredTeams.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <TeamRankingSign className="w-9 h-9 text-cyan-400/75 mx-auto" />
              <div className="font-bold text-white text-sm">No Registered Teams Found</div>
              <p>Register clubs in this Cricket Board and score matches to generate official Team Rankings.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#060E1D] text-[11px] font-bold text-cyan-200/80">
                    <th className="py-3 px-4 w-14 text-center">Pos</th>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-3 text-center">P</th>
                    <th className="py-3 px-3 text-center">W</th>
                    <th className="py-3 px-3 text-center">L</th>
                    <th className="py-3 px-3 text-center">T/NR</th>
                    <th className="py-3 px-3 text-center">PTS</th>
                    <th className="py-3 px-3 text-right">NRR</th>
                    <th className="py-3 px-3 text-right hidden sm:table-cell">Win%</th>
                    <th className="py-3 px-4 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredTeams.slice(0, overviewLimit).map((row) => (
                    <tr key={row.teamId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 text-center">
                        <RankBadge rank={row.rank} isRanked={row.isRanked} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithFallback
                            src={row.logo}
                            name={row.teamName}
                            accentClass="bg-blue-700"
                            shape="square"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectTeam?.(row.teamId)}
                              className="font-bold text-white hover:text-cyan-300 transition text-left truncate block"
                            >
                              {row.teamName}
                            </button>
                            <span className="text-[11px] text-slate-400">
                              {row.shortName} · {row.status === 'ACTIVE' ? 'Active Club' : row.status}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-200 font-semibold">
                        {row.played}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-emerald-400 font-bold">
                        {row.won}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-rose-400">
                        {row.lost}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">
                        {row.tied + row.noResult}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-black text-white">
                        {row.points}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                        <span className={row.netRunRate >= 0 ? 'text-cyan-300' : 'text-rose-400'}>
                          {row.netRunRate >= 0
                            ? `+${row.netRunRate.toFixed(3)}`
                            : row.netRunRate.toFixed(3)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 hidden sm:table-cell">
                        {row.played > 0 ? `${row.winRate}%` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <RatingCell
                          rating={row.rating}
                          maxScale={260}
                          barGradient="bg-gradient-to-r from-cyan-400 to-blue-400"
                          textClass="text-cyan-300"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 5. OFFICIAL BATSMAN RANKINGS TABLE */}
      {(categoryTab === 'ALL' || categoryTab === 'BATSMEN') && (
        <section className="rounded-3xl border border-emerald-500/30 bg-[#081326] overflow-hidden shadow-xl">
          <div data-theme-lock="dark" className="px-5 py-4 bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#B45309] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
                <BatsmanPostureSign className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Official Batsman Rankings
                </h4>
                <p className="text-xs text-emerald-100/85">
                  Calculated from runs, batting average, strike rate, 50s, 100s, and boundary impact
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {categoryTab === 'ALL' && filteredBatsmen.length > 5 && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('BATSMEN')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  View All ({filteredBatsmen.length})
                </button>
              )}
              {categoryTab === 'BATSMEN' && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('ALL')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  All 5 Rankings
                </button>
              )}
            </div>
          </div>

          {filteredBatsmen.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <BatsmanPostureSign className="w-9 h-9 text-emerald-400/75 mx-auto" />
              <div className="font-bold text-white text-sm">No Batsman Records in This Selection</div>
              <p>Register batters and record innings in board matches to populate calculated Batsman Rankings.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#060E1D] text-[11px] font-bold text-emerald-200/80">
                    <th className="py-3 px-4 w-14 text-center">Pos</th>
                    <th className="py-3 px-4">Batsman</th>
                    <th className="py-3 px-3 text-center">M / Inn</th>
                    <th className="py-3 px-3 text-right">Runs</th>
                    <th className="py-3 px-3 text-right">HS</th>
                    <th className="py-3 px-3 text-right">Avg</th>
                    <th className="py-3 px-3 text-right">SR</th>
                    <th className="py-3 px-3 text-center hidden sm:table-cell">50 / 100</th>
                    <th className="py-3 px-3 text-center hidden md:table-cell">4s / 6s</th>
                    <th className="py-3 px-4 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredBatsmen.slice(0, overviewLimit).map((row) => (
                    <tr key={row.playerId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 text-center">
                        <RankBadge rank={row.rank} isRanked={row.isRanked} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithFallback
                            src={row.photoUrl}
                            name={row.name}
                            accentClass="bg-emerald-700"
                            shape="circle"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectPlayer?.(row.playerId)}
                              className="font-bold text-white hover:text-emerald-300 transition text-left truncate block"
                            >
                              {row.name}
                            </button>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {row.teamName} · {row.primaryRole}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">
                        {row.matches}/{row.innings}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-black text-emerald-300">
                        {row.runs}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.highestScore}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300 font-semibold">
                        {row.average.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.strikeRate.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300 hidden sm:table-cell">
                        {row.fifties} / {row.hundreds}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300 hidden md:table-cell">
                        {row.fours} / {row.sixes}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <RatingCell
                          rating={row.rating}
                          maxScale={1000}
                          barGradient="bg-gradient-to-r from-emerald-400 to-amber-400"
                          textClass="text-emerald-300"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 6. OFFICIAL BOWLER RANKINGS TABLE */}
      {(categoryTab === 'ALL' || categoryTab === 'BOWLERS') && (
        <section className="rounded-3xl border border-rose-500/30 bg-[#081326] overflow-hidden shadow-xl">
          <div data-theme-lock="dark" className="px-5 py-4 bg-gradient-to-r from-[#6D1029] via-[#9F1239] to-[#C2410C] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
                <BowlerPostureSign className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Official Bowler Rankings
                </h4>
                <p className="text-xs text-rose-100/85">
                  Calculated from wickets taken, economy rate, bowling average, maidens, and 4W/5W hauls
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {categoryTab === 'ALL' && filteredBowlers.length > 5 && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('BOWLERS')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  View All ({filteredBowlers.length})
                </button>
              )}
              {categoryTab === 'BOWLERS' && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('ALL')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  All 5 Rankings
                </button>
              )}
            </div>
          </div>

          {filteredBowlers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <BowlerPostureSign className="w-9 h-9 text-rose-400/75 mx-auto" />
              <div className="font-bold text-white text-sm">No Bowler Records in This Selection</div>
              <p>Register bowlers and score match spells to populate calculated Bowler Rankings.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#060E1D] text-[11px] font-bold text-rose-200/80">
                    <th className="py-3 px-4 w-14 text-center">Pos</th>
                    <th className="py-3 px-4">Bowler</th>
                    <th className="py-3 px-3 text-center">M / Inn</th>
                    <th className="py-3 px-3 text-right">Overs</th>
                    <th className="py-3 px-3 text-right">Wkts</th>
                    <th className="py-3 px-3 text-center">Best</th>
                    <th className="py-3 px-3 text-right">Econ</th>
                    <th className="py-3 px-3 text-right hidden sm:table-cell">Avg</th>
                    <th className="py-3 px-3 text-center hidden md:table-cell">4W / 5W</th>
                    <th className="py-3 px-4 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredBowlers.slice(0, overviewLimit).map((row) => (
                    <tr key={row.playerId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 text-center">
                        <RankBadge rank={row.rank} isRanked={row.isRanked} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithFallback
                            src={row.photoUrl}
                            name={row.name}
                            accentClass="bg-rose-700"
                            shape="circle"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectPlayer?.(row.playerId)}
                              className="font-bold text-white hover:text-rose-300 transition text-left truncate block"
                            >
                              {row.name}
                            </button>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {row.teamName} · {row.primaryRole}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">
                        {row.matches}/{row.innings}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.overs}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-black text-rose-300">
                        {row.wickets}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-amber-300 font-semibold">
                        {row.bestBowling}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.economy.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 hidden sm:table-cell">
                        {row.wickets > 0 ? row.average.toFixed(2) : '—'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300 hidden md:table-cell">
                        {row.fourWickets} / {row.fiveWickets}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <RatingCell
                          rating={row.rating}
                          maxScale={1000}
                          barGradient="bg-gradient-to-r from-rose-500 to-orange-400"
                          textClass="text-rose-300"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 7. OFFICIAL ALL-ROUNDER RANKINGS TABLE */}
      {(categoryTab === 'ALL' || categoryTab === 'ALL_ROUNDERS') && (
        <section className="rounded-3xl border border-violet-500/30 bg-[#081326] overflow-hidden shadow-xl">
          <div data-theme-lock="dark" className="px-5 py-4 bg-gradient-to-r from-[#31105E] via-[#4C1D95] to-[#B45309] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
                <AllRounderPostureSign className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Official All-Rounder Rankings
                </h4>
                <p className="text-xs text-violet-100/85">
                  Combined performance index balancing batting output, bowling wickets/economy, and fielding impact
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {categoryTab === 'ALL' && filteredAllRounders.length > 5 && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('ALL_ROUNDERS')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  View All ({filteredAllRounders.length})
                </button>
              )}
              {categoryTab === 'ALL_ROUNDERS' && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('ALL')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  All 5 Rankings
                </button>
              )}
            </div>
          </div>

          {filteredAllRounders.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <AllRounderPostureSign className="w-9 h-9 text-violet-400/75 mx-auto" />
              <div className="font-bold text-white text-sm">No All-Rounder Records in This Selection</div>
              <p>Players with All-Rounder roles or dual runs + wickets contributions appear here automatically.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#060E1D] text-[11px] font-bold text-violet-200/80">
                    <th className="py-3 px-4 w-14 text-center">Pos</th>
                    <th className="py-3 px-4">All-Rounder</th>
                    <th className="py-3 px-3 text-center">M</th>
                    <th className="py-3 px-3 text-right">Runs</th>
                    <th className="py-3 px-3 text-right">Bat Avg</th>
                    <th className="py-3 px-3 text-right">Wkts</th>
                    <th className="py-3 px-3 text-right">Econ</th>
                    <th className="py-3 px-3 text-center hidden sm:table-cell">Bat / Bowl Index</th>
                    <th className="py-3 px-4 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredAllRounders.slice(0, overviewLimit).map((row) => (
                    <tr key={row.playerId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 text-center">
                        <RankBadge rank={row.rank} isRanked={row.isRanked} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithFallback
                            src={row.photoUrl}
                            name={row.name}
                            accentClass="bg-indigo-700"
                            shape="circle"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectPlayer?.(row.playerId)}
                              className="font-bold text-white hover:text-violet-300 transition text-left truncate block"
                            >
                              {row.name}
                            </button>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {row.teamName} · {row.primaryRole}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">
                        {row.matches}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-300">
                        {row.runs}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.battingAverage.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-rose-300">
                        {row.wickets}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.bowlingEconomy > 0 ? row.bowlingEconomy.toFixed(2) : '—'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-amber-200/90 hidden sm:table-cell">
                        {row.battingRating} / {row.bowlingRating}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <RatingCell
                          rating={row.rating}
                          maxScale={1000}
                          barGradient="bg-gradient-to-r from-violet-400 to-amber-400"
                          textClass="text-violet-300"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 8. OFFICIAL WICKETKEEPER RANKINGS TABLE */}
      {(categoryTab === 'ALL' || categoryTab === 'KEEPERS') && (
        <section className="rounded-3xl border border-teal-500/30 bg-[#081326] overflow-hidden shadow-xl">
          <div data-theme-lock="dark" className="px-5 py-4 bg-gradient-to-r from-[#0F3D4C] via-[#0F766E] to-[#0284C7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
                <KeeperPostureSign className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base sm:text-lg font-display font-black text-white tracking-tight">
                  Official Wicketkeeper Rankings
                </h4>
                <p className="text-xs text-teal-100/85">
                  Calculated from total dismissals (catches + stumpings), run-outs, and keeper batting runs
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {categoryTab === 'ALL' && filteredKeepers.length > 5 && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('KEEPERS')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  View All ({filteredKeepers.length})
                </button>
              )}
              {categoryTab === 'KEEPERS' && (
                <button
                  type="button"
                  onClick={() => setCategoryTab('ALL')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/85 border border-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 transition"
                >
                  All 5 Rankings
                </button>
              )}
            </div>
          </div>

          {filteredKeepers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <KeeperPostureSign className="w-9 h-9 text-teal-400/75 mx-auto" />
              <div className="font-bold text-white text-sm">No Wicketkeeper Records in This Selection</div>
              <p>Designated wicketkeepers and stumping/catch dismissals from matches appear here automatically.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#060E1D] text-[11px] font-bold text-teal-200/80">
                    <th className="py-3 px-4 w-14 text-center">Pos</th>
                    <th className="py-3 px-4">Wicketkeeper</th>
                    <th className="py-3 px-3 text-center">M</th>
                    <th className="py-3 px-3 text-right">Dismissals</th>
                    <th className="py-3 px-3 text-right">Catches</th>
                    <th className="py-3 px-3 text-right">Stumpings</th>
                    <th className="py-3 px-3 text-right hidden sm:table-cell">Run Outs</th>
                    <th className="py-3 px-3 text-right hidden sm:table-cell">Runs</th>
                    <th className="py-3 px-4 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredKeepers.slice(0, overviewLimit).map((row) => (
                    <tr key={row.playerId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 text-center">
                        <RankBadge rank={row.rank} isRanked={row.isRanked} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithFallback
                            src={row.photoUrl}
                            name={row.name}
                            accentClass="bg-teal-700"
                            shape="circle"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectPlayer?.(row.playerId)}
                              className="font-bold text-white hover:text-teal-300 transition text-left truncate block"
                            >
                              {row.name}
                            </button>
                            <span className="text-[11px] text-slate-400 truncate block">
                              {row.teamName} · {row.primaryRole}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">
                        {row.matches}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-black text-teal-300">
                        {row.dismissals}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200">
                        {row.catches}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-300 font-bold">
                        {row.stumpings}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 hidden sm:table-cell">
                        {row.runOuts}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-200 hidden sm:table-cell">
                        {row.runs}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <RatingCell
                          rating={row.rating}
                          maxScale={1000}
                          barGradient="bg-gradient-to-r from-teal-400 to-sky-400"
                          textClass="text-teal-300"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
