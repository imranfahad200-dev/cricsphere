import React, { useState, useEffect } from 'react';
import { UserAccount, CricketMatch, Tournament, League, TournamentTeam } from '../../types';
import { cricketEngine } from '../../services/cricketEngine';
import { boardService } from '../../services/boardService';
import { appFunctionsService } from '../../services/appFunctionsService';
import { isAppAdmin } from '../../utils/rbac';
import {
  Radio,
  Play,
  Calendar,
  Trophy,
  Users,
  Plus,
  ArrowRight,
  ExternalLink,
  Clock,
  Sparkles,
  ChevronRight,
  Activity,
  Layers,
  CheckCircle2,
  Building,
  Target,
  SlidersHorizontal,
} from 'lucide-react';

interface HomeDashboardViewProps {
  user: UserAccount | null;
  onOpenCreateMatch: () => void;
  onOpenCreateTournament: () => void;
  onOpenCreateLeague: () => void;
  onOpenRegisterTeam: () => void;
  onScoreMatch: (matchId: string) => void;
  onViewPublicScoreboard: (matchId: string) => void;
  onNavigateToMatches: () => void;
  onNavigateToCompetitions: () => void;
  onNavigateToMyCricket: () => void;
  onNavigateToBoards: () => void;
  onSelectTournament: (tournamentId: string) => void;
  onSelectBoard: (boardId: string) => void;
  onNavigateToAiCommand?: () => void;
  onNavigateToAppFunctions?: () => void;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  user,
  onOpenCreateMatch,
  onOpenCreateTournament,
  onOpenCreateLeague,
  onOpenRegisterTeam,
  onScoreMatch,
  onViewPublicScoreboard,
  onNavigateToMatches,
  onNavigateToCompetitions,
  onNavigateToMyCricket,
  onNavigateToBoards,
  onSelectTournament,
  onSelectBoard,
  onNavigateToAiCommand,
  onNavigateToAppFunctions,
}) => {
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [copiedMatchId, setCopiedMatchId] = useState<string | null>(null);
  const [, setFnRevision] = useState(0);

  const isTargetActive = (target: string) => appFunctionsService.isTargetEnabled(target).allowed;

  const refreshData = () => {
    setMatches(cricketEngine.getMatches());
    setTournaments(cricketEngine.getTournaments());
    setLeagues(cricketEngine.getLeagues());
    setTeams(cricketEngine.getTeams());
  };

  useEffect(() => {
    refreshData();
    const unsub = cricketEngine.subscribe(refreshData);
    const unsubFn = appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
    return () => {
      unsub();
      unsubFn();
    };
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // 1. Live Now matches
  const liveMatches = matches.filter(
    (m) => m.status === 'Live' || m.status === 'Innings Break' || m.status === 'Toss'
  );

  // 2. User's upcoming matches
  const upcomingMatches = matches
    .filter((m) => m.status === 'Fixture')
    .slice(0, 3);

  // 3. User's recent completed matches
  const recentCompletedMatches = matches
    .filter((m) => m.status === 'Completed' || m.status === 'Abandoned')
    .slice(0, 3);

  // 4. Competitions relevant to user or active
  const activeCompetitions = tournaments.slice(0, 3);

  // 5. Teams
  const userTeams = teams.slice(0, 4);

  const handleCopyLink = (mId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?view=live_match&matchId=${mId}&public=true`;
    navigator.clipboard.writeText(url);
    setCopiedMatchId(mId);
    setTimeout(() => setCopiedMatchId(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-5 space-y-6">
      {/* 1. Header Greeting & Status */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950/80 border border-slate-700/80 p-5 sm:p-7 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              CricSphere Unified Workspace
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {getGreeting()}, {user?.name ? user.name.split(' ')[0] : 'Cricket Official'}!
            </h1>
            <p className="text-xs text-slate-300">
              {user?.organization || 'Connected to the Global Cricket Technology Ecosystem'}
            </p>
          </div>

          {/* User Quick Badges */}
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700">
              {user?.role ? user.role.toUpperCase() : 'PUBLIC GUEST'}
            </span>
            {isTargetActive('players') && (
              <button
                onClick={onNavigateToMyCricket}
                className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition shadow flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>My Cricket Hub</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 1B. Quick Access Banner to AI Command Center & App Functions Control (App Admin Only) */}
      {isAppAdmin(user) && (onNavigateToAiCommand || onNavigateToAppFunctions) && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900 to-teal-950/90 border border-emerald-500/40 p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                  DEVELOPMENT INSPECTION
                </span>
                <span className="text-xs font-bold text-slate-100">
                  AI Command Center & Architecture Control Room
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Instant one-click access to inspect architecture, specialist agents, tasks, research, and system health.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigateToAppFunctions && (
              <button
                type="button"
                onClick={onNavigateToAppFunctions}
                className="px-4 py-2.5 rounded-xl border border-emerald-400/40 bg-slate-900 hover:bg-slate-800 text-emerald-200 font-bold text-xs tracking-wide transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                <span>App Functions Control</span>
              </button>
            )}
            {onNavigateToAiCommand && isTargetActive('ai_command_center') && (
              <button
                type="button"
                onClick={onNavigateToAiCommand}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs tracking-wide shadow-lg shadow-emerald-950/60 transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <span>OPEN AI COMMAND CENTER</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-200" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Primary Quick Actions Bar (Section 4) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {isTargetActive('live_match') && (
          <button
            onClick={onOpenCreateMatch}
            className="group p-3.5 rounded-2xl bg-gradient-to-br from-red-950/60 to-slate-900 border border-red-500/30 hover:border-red-400/60 transition flex items-center gap-3 text-left shadow-lg"
          >
            <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Play className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm text-white leading-tight">Start / Create Match</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Live ball-by-ball scoring</div>
            </div>
          </button>
        )}

        {isTargetActive('tournaments') && (
          <button
            onClick={onOpenCreateTournament}
            className="group p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/60 to-slate-900 border border-amber-500/30 hover:border-amber-400/60 transition flex items-center gap-3 text-left shadow-lg"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm text-white leading-tight">Create Tournament</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Pools, fixtures & NRR</div>
            </div>
          </button>
        )}

        {isTargetActive('tournaments') && (
          <button
            onClick={onOpenCreateLeague}
            className="group p-3.5 rounded-2xl bg-gradient-to-br from-blue-950/60 to-slate-900 border border-blue-500/30 hover:border-blue-400/60 transition flex items-center gap-3 text-left shadow-lg"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm text-white leading-tight">Create League</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Multi-tier standings</div>
            </div>
          </button>
        )}

        {isTargetActive('modal:register_team') && (
          <button
            onClick={onOpenRegisterTeam}
            className="group p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-500/30 hover:border-emerald-400/60 transition flex items-center gap-3 text-left shadow-lg"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm text-white leading-tight">Create Team</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Roster & playing squad</div>
            </div>
          </button>
        )}
      </div>

      {/* 3. LIVE NOW (Prominent match cards if any match is in progress) */}
      {liveMatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-red-400 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
              Live Now ({liveMatches.length})
            </h3>
            <button
              onClick={onNavigateToMatches}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition"
            >
              <span>View All Matches</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveMatches.map((m) => {
              const inn1 = m.innings1 || (m as any).innings?.[0];
              const inn2 = m.innings2 || (m as any).innings?.[1];
              return (
                <div
                  key={m.id}
                  className="rounded-2xl border border-red-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-red-950/20 p-4 shadow-xl flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2 py-0.5 rounded-md font-bold bg-red-500/20 text-red-300 border border-red-500/40 flex items-center gap-1">
                      <Radio className="w-3 h-3 text-red-400 animate-pulse" /> LIVE
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {m.format || 'T20'} • {m.venue || 'Stadium'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-black text-white">{m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'}</span>
                      <span className="font-mono font-bold text-amber-400">
                        {inn1 ? `${inn1.totalRuns}/${inn1.wickets} (${inn1.oversBowled || '0.0'})` : 'Yet to bat'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="font-black text-white">{m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}</span>
                      <span className="font-mono font-bold text-amber-400">
                        {inn2 ? `${inn2.totalRuns}/${inn2.wickets} (${inn2.oversBowled || '0.0'})` : 'Yet to bat'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                    <button
                      onClick={() => onScoreMatch(m.id)}
                      className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition flex items-center gap-1.5 shadow"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Live Scoring Console</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onViewPublicScoreboard(m.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[11px]"
                      >
                        Scorecard
                      </button>
                      <button
                        onClick={() => handleCopyLink(m.id)}
                        className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                        title="Copy Public Link"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Two Column Workspace Layout: Upcoming & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): My Upcoming & Recent Matches */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Matches */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-cyan-400" />
                Upcoming Matches
              </h3>
              <button
                onClick={onNavigateToMatches}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition"
              >
                <span>All Matches</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {upcomingMatches.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                No scheduled matches currently. Click "Start / Create Match" to schedule a fixture!
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingMatches.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 transition flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'} <span className="text-slate-500 font-normal">vs</span> {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>{m.format || 'T20'}</span>
                        <span>•</span>
                        <span>{m.venue || 'Sanctioned Ground'}</span>
                        <span>•</span>
                        <span>{m.date ? new Date(m.date).toLocaleDateString() : 'Today'}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => onScoreMatch(m.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition flex items-center gap-1 shrink-0"
                    >
                      <Play className="w-3 h-3 text-cyan-400" />
                      <span>Start</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Completed Matches */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Recent Results
              </h3>
              <button
                onClick={onNavigateToMatches}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition"
              >
                <span>View Results</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {recentCompletedMatches.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                No completed match results recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                {recentCompletedMatches.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => onViewPublicScoreboard(m.id)}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 transition flex items-center justify-between gap-3 text-xs cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'} vs {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                      </div>
                      <div className="text-[11px] text-emerald-400 font-medium mt-0.5">
                        {m.result?.summaryText || (m as any).resultSummary || m.statusNote || m.status}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">Scorecard →</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): My Competitions & Teams Snapshot */}
        <div className="space-y-6">
          {/* Active Competitions Snapshot */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                Competitions
              </h3>
              <button
                onClick={onNavigateToCompetitions}
                className="text-xs text-slate-400 hover:text-white transition"
              >
                All
              </button>
            </div>

            <div className="space-y-2">
              {activeCompetitions.map((t) => (
                <div
                  key={t.id}
                  onClick={() => onSelectTournament(t.id)}
                  className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 transition cursor-pointer flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-white">{t.name}</div>
                    <div className="text-[10px] text-slate-400">
                      {t.teamIds?.length || 0} Teams • {t.format}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </div>
              ))}

              <button
                onClick={onOpenCreateTournament}
                className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-amber-500/60 text-slate-400 hover:text-amber-300 text-xs font-semibold transition flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Tournament</span>
              </button>
            </div>
          </div>

          {/* Quick Hub Portals */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              Explore Ecosystem
            </div>

            <button
              onClick={onNavigateToBoards}
              className="w-full p-2.5 rounded-xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800 transition flex items-center justify-between text-xs text-left"
            >
              <div className="flex items-center gap-2 text-slate-200">
                <Building className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold">Cricket Boards & Governance</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            </button>

            <button
              onClick={onNavigateToMyCricket}
              className="w-full p-2.5 rounded-xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800 transition flex items-center justify-between text-xs text-left"
            >
              <div className="flex items-center gap-2 text-slate-200">
                <Users className="w-4 h-4 text-cyan-400" />
                <span className="font-semibold">My Cricket Player Profile</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
