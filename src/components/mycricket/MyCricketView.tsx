import React, { useState, useEffect } from 'react';
import { UserAccount, CricketMatch, Tournament, League, TournamentTeam, Player } from '../../types';
import { db } from '../../services/db';
import { cricketEngine } from '../../services/cricketEngine';
import { authService } from '../../services/authService';
import {
  User,
  Trophy,
  Layers,
  Users,
  Award,
  Activity,
  Calendar,
  Sparkles,
  Play,
  TrendingUp,
  Target,
  FileText,
  Shield,
  Clock,
  ChevronRight,
  ExternalLink,
  Plus,
  Edit3,
} from 'lucide-react';
import { Back3DButton } from '../common/Back3DButton';
import { ReferralRewardTargetsCard } from '../broadcast/ReferralRewardTargetsCard';
import {
  BoardOfficialBadges,
  useUserBoardOfficialAppointments,
} from '../common/BoardOfficialBadges';

interface MyCricketViewProps {
  user: UserAccount | null;
  onOpenCreateMatch: () => void;
  onOpenCreateTournament: () => void;
  onOpenCreateLeague: () => void;
  onOpenRegisterTeam: () => void;
  onScoreMatch: (matchId: string) => void;
  onViewPublicScoreboard: (matchId: string) => void;
  onSelectTournament: (tournamentId: string) => void;
  onSelectPlayer: (playerId: string) => void;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onOpenAiCoach?: () => void;
  onOpenShareApp?: () => void;
  onOpenBroadcastCenter?: () => void;
  onSelectBoard?: (boardId: string) => void;
  onBack?: () => void;
}

export type MyCricketTab =
  | 'matches'
  | 'tournaments'
  | 'leagues'
  | 'teams'
  | 'profile'
  | 'academy'
  | 'activity';

export const MyCricketView: React.FC<MyCricketViewProps> = ({
  user,
  onOpenCreateMatch,
  onOpenCreateTournament,
  onOpenCreateLeague,
  onOpenRegisterTeam,
  onScoreMatch,
  onViewPublicScoreboard,
  onSelectTournament,
  onSelectPlayer,
  onOpenAuth,
  onOpenAiCoach,
  onOpenShareApp,
  onOpenBroadcastCenter,
  onSelectBoard,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<MyCricketTab>('matches');
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const officialAppointments = useUserBoardOfficialAppointments(user);
  const isBoardOfficial = officialAppointments.length > 0;

  const refreshData = () => {
    setMatches(cricketEngine.getMatches());
    setTournaments(cricketEngine.getTournaments());
    setLeagues(cricketEngine.getLeagues());
    setTeams(cricketEngine.getTeams());
    const academyState = db.getState();
    setPlayers(academyState.players || []);
  };

  useEffect(() => {
    refreshData();
    const unsub = cricketEngine.subscribe(refreshData);
    const unsubDb = db.subscribe(() => refreshData());
    return () => {
      unsub();
      unsubDb();
    };
  }, []);

  // Filter user's specific records
  const myMatches = user
    ? matches.filter((m) => m.createdBy === user.id || m.ownerId === user.id || (m as any).scorerId === user.id)
    : matches.slice(0, 3);

  const myTournaments = user
    ? tournaments.filter((t) => t.createdBy === user.id || t.ownerId === user.id)
    : tournaments.slice(0, 3);

  const myLeagues = user
    ? leagues.filter((l) => l.createdBy === user.id || l.ownerId === user.id)
    : leagues.slice(0, 3);

  const myTeams = user
    ? teams.filter((t) => t.createdBy === user.id || t.ownerId === user.id)
    : teams.slice(0, 4);

  // Link to user's matching player profile if exists
  const matchedPlayer = players.find(
    (p) => (p as any).email?.toLowerCase() === user?.email?.toLowerCase() || p.name?.toLowerCase() === user?.name?.toLowerCase()
  ) || players[0];

  const isAcademyMember =
    user?.role === 'coach' ||
    user?.role === 'admin' ||
    user?.role === 'super_admin' ||
    user?.role === 'player' ||
    !user;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-5">
      {onBack && (
        <div className="flex items-center">
          <Back3DButton onClick={onBack} label="Back" />
        </div>
      )}
      {/* 1. Profile Banner Card */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#09142B] via-[#101F44] to-[#1A1648] border border-cyan-400/35 p-4 sm:p-7 shadow-[0_20px_54px_rgba(2,6,23,0.65)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
            <div className="relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-cyan-400 via-sky-400 to-indigo-500 text-slate-950 font-black text-xl sm:text-2xl border-2 border-cyan-200/80 shadow-xl shrink-0">
              {user?.name
                ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
                : 'CC'}
              {isBoardOfficial && (
                <div
                  className="absolute -bottom-1.5 -right-1.5 w-6 h-6 bg-amber-400 rounded-full border-2 border-slate-950 flex items-center justify-center shadow"
                  title={`${officialAppointments[0].roleLabel} • ${officialAppointments[0].boardName}`}
                >
                  <Shield className="w-3.5 h-3.5 text-slate-950 fill-amber-200" />
                </div>
              )}
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h1 className="font-display text-lg sm:text-2xl font-extrabold text-white tracking-tight truncate">
                  {user ? user.name : 'Personal Cricket Hub'}
                </h1>
                <span className="text-xs font-bold uppercase text-cyan-300 shrink-0">
                  · {user?.role ? user.role.toUpperCase() : 'GUEST'}
                </span>
              </div>
              <BoardOfficialBadges
                user={user}
                variant="profile"
                onSelectBoard={onSelectBoard}
              />
              <p className="text-xs text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="truncate">{user?.organization || 'CricSphere Independent Cricket Member'}</span>
                {user?.phone && <span className="font-mono text-emerald-300">· {user.phone}</span>}
              </p>
              {user?.bio && <p className="text-xs text-slate-300 italic max-w-xl line-clamp-2">{user.bio}</p>}
            </div>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mt-5 sm:mt-6 pt-4 sm:pt-5 border-t border-white/12">
          <div className="bg-[#050A17]/90 rounded-2xl p-3 border border-white/12 text-center min-w-0">
            <div className="text-lg sm:text-xl font-black text-white tabular-nums">{myMatches.length}</div>
            <div className="text-[11px] font-bold text-slate-300 mt-0.5 truncate">My Matches</div>
          </div>
          <div className="bg-[#050A17]/90 rounded-2xl p-3 border border-white/12 text-center min-w-0">
            <div className="text-lg sm:text-xl font-black text-amber-300 tabular-nums">{myTournaments.length}</div>
            <div className="text-[11px] font-bold text-slate-300 mt-0.5 truncate">Tournaments</div>
          </div>
          <div className="bg-[#050A17]/90 rounded-2xl p-3 border border-white/12 text-center min-w-0">
            <div className="text-lg sm:text-xl font-black text-cyan-300 tabular-nums">{myTeams.length}</div>
            <div className="text-[11px] font-bold text-slate-300 mt-0.5 truncate">My Teams</div>
          </div>
          <div className="bg-[#050A17]/90 rounded-2xl p-3 border border-white/12 text-center min-w-0">
            <div className="text-lg sm:text-xl font-black text-emerald-300 tabular-nums">{matchedPlayer ? `${matchedPlayer.careerStats?.batting?.runs || (matchedPlayer as any).stats?.runs || 0}` : '0'}</div>
            <div className="text-[11px] font-bold text-slate-300 mt-0.5 truncate">Career Runs</div>
          </div>
        </div>
      </div>

      {/* 2. Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 cs-tab-rail p-1.5 rounded-2xl overflow-x-auto scrollbar-none max-w-full text-xs font-bold">
        <button
          onClick={() => setActiveTab('matches')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'matches'
              ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(34,211,238,0.35)]'
              : 'text-slate-200 hover:text-white hover:bg-white/10'
          }`}
        >
          <Play className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'matches' ? 'text-slate-950' : 'text-cyan-400'}`} />
          <span>My Matches ({myMatches.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('tournaments')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'tournaments'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(245,158,11,0.35)]'
              : 'text-slate-200 hover:text-white hover:bg-white/10'
          }`}
        >
          <Trophy className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'tournaments' ? 'text-slate-950' : 'text-amber-400'}`} />
          <span>My Tournaments ({myTournaments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('leagues')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'leagues'
              ? 'bg-gradient-to-r from-indigo-400 to-cyan-400 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(129,140,248,0.35)]'
              : 'text-slate-200 hover:text-white hover:bg-white/10'
          }`}
        >
          <Layers className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'leagues' ? 'text-slate-950' : 'text-indigo-300'}`} />
          <span>My Leagues ({myLeagues.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('teams')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'teams'
              ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(16,185,129,0.35)]'
              : 'text-slate-200 hover:text-white hover:bg-white/10'
          }`}
        >
          <Users className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'teams' ? 'text-slate-950' : 'text-emerald-400'}`} />
          <span>My Teams ({myTeams.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'profile'
              ? 'bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 font-extrabold shadow-[0_2px_14px_rgba(56,189,248,0.35)]'
              : 'text-slate-200 hover:text-white hover:bg-white/10'
          }`}
        >
          <User className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'profile' ? 'text-slate-950' : 'text-sky-400'}`} />
          <span>Player Profile &amp; Stats</span>
        </button>

        {isAcademyMember && (
          <button
            onClick={() => setActiveTab('academy')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'academy'
                ? 'bg-gradient-to-r from-rose-500 to-amber-400 text-white font-extrabold shadow-[0_2px_14px_rgba(244,63,94,0.35)]'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'academy' ? 'text-white' : 'text-rose-400'}`} />
            <span>My Academy</span>
          </button>
        )}
      </div>

      {/* 3. Tab Content */}

      {/* TAB: MY MATCHES */}
      {activeTab === 'matches' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Matches Created &amp; Scored by You
            </h3>
            <button
              onClick={onOpenCreateMatch}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Match</span>
            </button>
          </div>

          {myMatches.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-2xl space-y-2">
              <Play className="w-8 h-8 text-slate-600 mx-auto" />
              <div className="text-sm font-bold text-slate-300">No matches created yet</div>
              <p className="text-xs text-slate-500">
                Start your first match to keep ball-by-ball scorecards and wagon wheels.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myMatches.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col justify-between space-y-3 shadow-lg min-w-0"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-bold text-slate-400 uppercase text-[10px]">{m.format || 'T20'}</span>
                    <span className="text-cyan-400 font-bold text-[11px]">{m.status}</span>
                  </div>

                  <div className="min-w-0">
                    <div className="font-bold text-white text-sm truncate">
                      {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'} vs {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 truncate">
                      Venue: {m.venue || 'Sanctioned Pitch'} • {m.date ? new Date(m.date).toLocaleDateString() : 'Active'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
                    <button
                      onClick={() => onScoreMatch(m.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-bold transition hover:bg-cyan-400 whitespace-nowrap"
                    >
                      Open Match Workspace
                    </button>
                    <button
                      onClick={() => onViewPublicScoreboard(m.id)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition whitespace-nowrap"
                    >
                      Scorecard
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MY TOURNAMENTS */}
      {activeTab === 'tournaments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Your Tournaments
            </h3>
            <button
              onClick={onOpenCreateTournament}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Tournament</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myTournaments.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTournament(t.id)}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 hover:border-amber-500/40 transition cursor-pointer flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-400 text-[10px] uppercase">
                      {t.competitionStructure || 'Tournament'}
                    </span>
                    <span className="text-slate-400 text-[11px]">{t.format}</span>
                  </div>
                  <h4 className="font-bold text-white text-sm mt-1">{t.name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {t.teamIds?.length || 0} Participating Teams • Season: {t.season || '2026'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-amber-400 font-semibold">
                  <span>Open Tournament Control Center</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MY LEAGUES */}
      {activeTab === 'leagues' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Your Cricket Leagues
            </h3>
            <button
              onClick={onOpenCreateLeague}
              className="px-3 py-1.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs transition flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create League</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myLeagues.map((l) => (
              <div
                key={l.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  <h4 className="font-bold text-white text-sm">{l.name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Season: {l.season || '2026'} • Format: {l.format}
                  </p>
                </div>
                <div className="text-[11px] text-cyan-400 font-medium">Standings &amp; Fixtures Managed</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MY TEAMS */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Registered Teams &amp; Squads
            </h3>
            <button
              onClick={onOpenRegisterTeam}
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Team</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myTeams.map((team) => (
              <div
                key={team.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col justify-between space-y-2 shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-950 text-emerald-400 font-bold flex items-center justify-center border border-emerald-800">
                    {team.name?.[0] || 'T'}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{team.name}</h4>
                    <p className="text-[11px] text-slate-400">{team.location || team.clubName || 'Club Squad'}</p>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800 flex items-center justify-between">
                  <span>Squad Size</span>
                  <span className="font-bold text-white">{team.squadPlayerIds?.length || (team as any).playerIds?.length || 11} Players</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PLAYER PROFILE, REWARDS & STATS (Section 11) */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <ReferralRewardTargetsCard
            user={user}
            onOpenAuth={onOpenAuth}
            onOpenShareApp={onOpenShareApp}
            onOpenBroadcastCenter={onOpenBroadcastCenter}
          />

          {matchedPlayer && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-white">{matchedPlayer.name}</h3>
                  <p className="text-xs text-slate-400">
                    {matchedPlayer.primaryRole || (matchedPlayer as any).role || 'All-Rounder'} • {matchedPlayer.battingStyle || 'Right-hand bat'} • {matchedPlayer.bowlingStyle || 'Right-arm medium'}
                  </p>
                </div>
                <button
                  onClick={() => onSelectPlayer(matchedPlayer.id)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs transition flex items-center gap-1 self-start sm:self-auto"
                >
                  <span>Full Career View</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Career Numbers */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-xl font-black text-white">{matchedPlayer.careerStats?.batting?.runs || (matchedPlayer as any).stats?.runs || 0}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Total Runs</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-xl font-black text-cyan-400">{matchedPlayer.careerStats?.bowling?.wickets || (matchedPlayer as any).stats?.wickets || 0}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Wickets</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-xl font-black text-emerald-400">{matchedPlayer.careerStats?.batting?.highestScore || (matchedPlayer as any).stats?.highestScore || 0}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Highest Score</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <div className="text-xl font-black text-amber-400">{matchedPlayer.careerStats?.batting?.matches || (matchedPlayer as any).stats?.matches || 0}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Matches Played</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: ACADEMY (Section 13) */}
      {activeTab === 'academy' && isAcademyMember && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>CRICSPHERE High-Performance Cricket Academy Portal</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  PCB Level-2 certified coaching, drill sessions, and biomechanical flaw tracking.
                </p>
              </div>

              {onOpenAiCoach && (
                <button
                  onClick={onOpenAiCoach}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Coach</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs font-bold text-slate-300">Registered Trainees</div>
                <div className="text-2xl font-black text-white mt-1">{players.length}</div>
                <div className="text-[10px] text-slate-500 mt-1">Across 4 skill divisions</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs font-bold text-slate-300">Active Drills</div>
                <div className="text-2xl font-black text-cyan-400 mt-1">12</div>
                <div className="text-[10px] text-slate-500 mt-1">Batting &amp; Pace bowling</div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs font-bold text-slate-300">Correction Plans</div>
                <div className="text-2xl font-black text-emerald-400 mt-1">6 Active</div>
                <div className="text-[10px] text-slate-500 mt-1">Biomechanics &amp; Run-up</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
