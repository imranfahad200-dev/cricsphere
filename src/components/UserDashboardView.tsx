import React, { useState, useEffect } from 'react';
import { UserAccount, CricketMatch, Tournament, League, TournamentTeam, CricketBoard } from '../types';
import { authService } from '../services/authService';
import { canDeleteMatch, cricketEngine } from '../services/cricketEngine';
import { syncService } from '../services/syncService';
import { boardService } from '../services/boardService';
import { cloudPersistenceService, CloudBackupStatus } from '../services/cloudPersistenceService';
import {
  BoardOfficialBadges,
  useUserBoardOfficialAppointments,
} from './common/BoardOfficialBadges';
import {
  ShieldCheck,
  Trophy,
  Play,
  Crown,
  Users,
  Plus,
  Radio,
  ExternalLink,
  Trash2,
  Calendar,
  MapPin,
  Clock,
  Sparkles,
  Share2,
  CheckCircle2,
  RefreshCw,
  Eye,
  Activity,
  Layers,
  Building,
  ChevronRight,
  Cloud,
  CloudOff,
} from 'lucide-react';

interface UserDashboardViewProps {
  user: UserAccount | null;
  onOpenCreateMatch: () => void;
  onOpenCreateTournament: () => void;
  onOpenCreateLeague: () => void;
  onOpenRegisterTeam: () => void;
  onScoreMatch: (matchId: string) => void;
  onViewPublicScoreboard: (matchId: string) => void;
  onViewTournamentHub: (tournamentId: string) => void;
  onRequireAuth: () => void;
  onViewBoards?: () => void;
  onSelectBoard?: (boardId: string) => void;
  onOpenCreateBoard?: () => void;
}

export const UserDashboardView: React.FC<UserDashboardViewProps> = ({
  user,
  onOpenCreateMatch,
  onOpenCreateTournament,
  onOpenCreateLeague,
  onOpenRegisterTeam,
  onScoreMatch,
  onViewPublicScoreboard,
  onViewTournamentHub,
  onRequireAuth,
  onViewBoards,
  onSelectBoard,
  onOpenCreateBoard,
}) => {
  const [activeTab, setActiveTab] = useState<'matches' | 'tournaments' | 'leagues' | 'teams' | 'boards' | 'community'>('matches');
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [boards, setBoards] = useState<CricketBoard[]>(() => boardService.getUserBoards(user));
  const [copiedMatchId, setCopiedMatchId] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudBackupStatus>(() => cloudPersistenceService.getStatus());
  const officialAppointments = useUserBoardOfficialAppointments(user);
  const isBoardOfficial = officialAppointments.length > 0;

  const refreshData = () => {
    setMatches(cricketEngine.getMatches());
    setTournaments(cricketEngine.getTournaments());
    setLeagues(cricketEngine.getLeagues());
    setTeams(cricketEngine.getTeams());
    setBoards(boardService.getUserBoards(user));
  };

  useEffect(() => {
    refreshData();
    const unsub = cricketEngine.subscribe(refreshData);
    const unsubBoards = boardService.subscribe(refreshData);
    const unsubCloud = cloudPersistenceService.subscribe(setCloudStatus);
    return () => {
      unsub();
      unsubBoards();
      unsubCloud();
    };
  }, [user]);

  const handleConnectCloudBackup = async () => {
    const ok = await cloudPersistenceService.connectGoogleBackup(user);
    if (ok) {
      await cloudPersistenceService.flushBackupNow(cricketEngine.getMatches(), {
        tournaments: cricketEngine.getTournaments(),
        leagues: cricketEngine.getLeagues(),
        teams: cricketEngine.getTeams(),
        boards: boardService.getAllBoards(),
      });
    }
  };

  const handleManualCloudBackup = async () => {
    await cloudPersistenceService.flushBackupNow(cricketEngine.getMatches(), {
      tournaments: cricketEngine.getTournaments(),
      leagues: cricketEngine.getLeagues(),
      teams: cricketEngine.getTeams(),
      boards: boardService.getAllBoards(),
    });
  };

  const myMatches = user
    ? matches.filter((m) => m.createdBy === user.id || m.ownerId === user.id)
    : [];
  const myTournaments = user
    ? tournaments.filter((t) => t.createdBy === user.id || t.ownerId === user.id)
    : [];
  const myLeagues = user
    ? leagues.filter((l) => l.createdBy === user.id || l.ownerId === user.id)
    : [];
  const myTeams = user
    ? teams.filter((t) => t.createdBy === user.id || t.ownerId === user.id)
    : [];

  const handleCopyPublicLink = (matchId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?view=live_match&matchId=${matchId}&public=true`;
    navigator.clipboard.writeText(url);
    setCopiedMatchId(matchId);
    setTimeout(() => setCopiedMatchId(null), 2500);
  };

  const handleDeleteMatch = (matchId: string) => {
    if (!canDeleteMatch(user)) {
      return;
    }
    if (window.confirm('Are you sure you want to delete this match?')) {
      cricketEngine.deleteMatch(matchId, user);
      refreshData();
    }
  };

  const handleDeleteTournament = (tournamentId: string) => {
    if (window.confirm('Are you sure you want to delete this tournament and its fixtures?')) {
      cricketEngine.deleteTournament(tournamentId);
      refreshData();
    }
  };

  const handleDeleteLeague = (leagueId: string) => {
    if (window.confirm('Are you sure you want to delete this league?')) {
      cricketEngine.deleteLeague(leagueId);
      refreshData();
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Profile / Workspace Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border border-emerald-500/30 p-5 md:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start md:items-center gap-4">
            <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-slate-900 border border-emerald-400/40 shadow-lg text-amber-400 font-bold text-xl font-serif shrink-0">
              {user ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() : 'CC'}
              {isBoardOfficial ? (
                <div
                  className="absolute -bottom-1.5 -right-1.5 w-6 h-6 bg-amber-400 rounded-full border-2 border-slate-900 flex items-center justify-center shadow"
                  title={`${officialAppointments[0].roleLabel} • ${officialAppointments[0].boardName}`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
                </div>
              ) : (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-lg md:text-xl font-black text-white tracking-tight">
                  {user ? user.name : 'CricSphere Member'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {user?.role ? `${user.role.toUpperCase()}` : 'MEMBER'}
                </span>
                {user?.id && (
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                    ID: {user.id.substring(0, 14)}...
                  </span>
                )}
              </div>
              <BoardOfficialBadges
                user={user}
                variant="profile"
                onSelectBoard={onSelectBoard}
              />
              <p className="text-xs text-slate-300 flex items-center gap-2 mt-1">
                <span>{user?.organization || 'CRICSPHERE High-Performance Cricket Platform'}</span>
                {user?.email && <span className="text-slate-500">• {user.email}</span>}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <>
                <button
                  id="btn-quick-new-match"
                  onClick={onOpenCreateMatch}
                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-900/40 flex items-center gap-1.5 transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>+ New Match</span>
                </button>

                <button
                  id="btn-quick-new-tournament"
                  onClick={onOpenCreateTournament}
                  className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>+ Tournament</span>
                </button>

                <button
                  id="btn-quick-new-league"
                  onClick={onOpenCreateLeague}
                  className="px-3 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>+ League</span>
                </button>

                <button
                  id="btn-quick-new-team"
                  onClick={onOpenRegisterTeam}
                  className="px-3 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>+ Team</span>
                </button>

                <button
                  id="btn-quick-cricket-boards"
                  onClick={() => {
                    if (onViewBoards) {
                      onViewBoards();
                    } else {
                      setActiveTab('boards');
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>Cricket Boards</span>
                </button>
              </>
            ) : (
              <button
                onClick={onRequireAuth}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg flex items-center gap-2 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Log In / Sign Up to Create Matches</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5 pt-4 border-t border-slate-700/60">
          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">My Matches</span>
            <div className="text-xl font-extrabold text-white mt-0.5">{myMatches.length}</div>
          </div>
          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">My Tournaments</span>
            <div className="text-xl font-extrabold text-amber-400 mt-0.5">{myTournaments.length}</div>
          </div>
          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">My Leagues</span>
            <div className="text-xl font-extrabold text-purple-400 mt-0.5">{myLeagues.length}</div>
          </div>
          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">My Teams</span>
            <div className="text-xl font-extrabold text-blue-400 mt-0.5">{myTeams.length}</div>
          </div>
          <div
            onClick={() => {
              if (onViewBoards) onViewBoards();
              else setActiveTab('boards');
            }}
            className="p-3 bg-slate-900/60 hover:bg-slate-800/60 rounded-xl border border-slate-800 hover:border-emerald-500/40 cursor-pointer transition"
          >
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Cricket Boards</span>
            <div className="text-xl font-extrabold text-emerald-300 mt-0.5">{boards.length}</div>
          </div>
        </div>

        {/* Permanent Cloud Backup & Data Safety Bar */}
        <div className="mt-4 pt-3 border-t border-slate-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {cloudStatus.firebaseUser ? (
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              </div>
            ) : (
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
                <CloudOff className="w-3.5 h-3.5 text-amber-400" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100 truncate">
                {cloudStatus.firebaseUser
                  ? `Permanent Cloud Backup Active (${cloudStatus.firebaseUser.email || cloudStatus.firebaseUser.displayName || 'Connected'})`
                  : 'Local Safe Vault Active • Connect Google Cloud Backup'}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {cloudStatus.syncing
                  ? 'Syncing matches & records to cloud...'
                  : cloudStatus.lastError
                  ? cloudStatus.lastError
                  : cloudStatus.firebaseUser
                  ? `${cloudStatus.backedUpMatchesCount} matches protected across updates${cloudStatus.lastBackupAt ? ` • Last saved ${new Date(cloudStatus.lastBackupAt).toLocaleTimeString()}` : ''}`
                  : 'Your matches stay protected in browser vault & auto-sync permanently once connected.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {cloudStatus.firebaseUser ? (
              <>
                <button
                  onClick={() => void handleManualCloudBackup()}
                  disabled={cloudStatus.syncing}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${cloudStatus.syncing ? 'animate-spin' : ''}`} />
                  <span>Backup Now</span>
                </button>
                <button
                  onClick={() => void cloudPersistenceService.disconnectGoogleBackup()}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[11px] font-semibold transition"
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                onClick={() => void handleConnectCloudBackup()}
                disabled={cloudStatus.syncing}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>{cloudStatus.syncing ? 'Connecting...' : 'Connect Cloud Backup'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800">
        <button
          onClick={() => setActiveTab('matches')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
            activeTab === 'matches'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>My Matches ({myMatches.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('tournaments')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
            activeTab === 'tournaments'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>My Tournaments ({myTournaments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('leagues')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
            activeTab === 'leagues'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Crown className="w-3.5 h-3.5" />
          <span>My Leagues ({myLeagues.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('teams')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
            activeTab === 'teams'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>My Teams ({myTeams.length})</span>
        </button>

        <button
          onClick={() => {
            if (onViewBoards) {
              onViewBoards();
            } else {
              setActiveTab('boards');
            }
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
            activeTab === 'boards'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          <span>Cricket Boards ({boards.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('community')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
            activeTab === 'community'
              ? 'bg-slate-700 text-white shadow-sm'
              : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Community & Pre-Seeded ({matches.length})</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'matches' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">
              Matches Created by You
            </h3>
            <button
              onClick={onOpenCreateMatch}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Match</span>
            </button>
          </div>

          {myMatches.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600/10 text-emerald-400 flex items-center justify-center mx-auto">
                <Play className="w-6 h-6 fill-current" />
              </div>
              <h4 className="text-base font-bold text-white">No matches created yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Create your first single cricket match or tournament game. You can score ball-by-ball, switch strikers, and share live broadcast URLs!
              </p>
              <button
                onClick={onOpenCreateMatch}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Match Now</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myMatches.map((m) => {
                const isLive = m.status === 'Live' || m.status === 'Innings Break';
                const innings = m.currentInningsNumber === 1 ? m.innings1 : m.innings2;

                return (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 shadow-lg space-y-3 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isLive
                              ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                              : m.status === 'Completed'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {m.status}
                        </span>
                        <span className="text-xs text-slate-400">{m.format} • {m.totalOvers} Overs</span>
                      </div>

                      {m.tournamentName ? (
                        <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 truncate max-w-[150px]">
                          {m.tournamentName}
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                          Single Match
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white tracking-tight line-clamp-1">
                        {m.matchTitle}
                      </h4>
                      <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          {m.venue}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {m.date}
                        </span>
                      </p>
                    </div>

                    {/* Scores preview */}
                    <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-200">
                          {m.teamA.shortName}: {m.innings1 ? `${m.innings1.totalRuns}/${m.innings1.wickets} (${m.innings1.oversBowled})` : 'Yet to bat'}
                        </div>
                        <div className="font-semibold text-slate-200 mt-0.5">
                          {m.teamB.shortName}: {m.innings2 ? `${m.innings2.totalRuns}/${m.innings2.wickets} (${m.innings2.oversBowled})` : 'Yet to bat'}
                        </div>
                      </div>
                      {m.result ? (
                        <span className="text-[11px] font-bold text-emerald-400 text-right max-w-[140px] leading-tight">
                          {m.result.summaryText}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 text-right">
                          {m.statusNote || 'Match in progress'}
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onScoreMatch(m.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{m.status === 'Completed' ? 'View Card' : 'Score Match'}</span>
                        </button>

                        <button
                          onClick={() => onViewPublicScoreboard(m.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1 transition"
                          title="Open Broadcast Viewer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Viewer</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyPublicLink(m.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          title="Copy Public Sharing Link"
                        >
                          {copiedMatchId === m.id ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Share2 className="w-4 h-4" />
                          )}
                        </button>

                        {canDeleteMatch(user) && (
                          <button
                            onClick={() => handleDeleteMatch(m.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950/60 text-slate-400 hover:text-red-400 transition"
                            title="Delete Match (App Admin Only)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tournaments Tab */}
      {activeTab === 'tournaments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">
              Tournaments Managed by You
            </h3>
            <button
              onClick={onOpenCreateTournament}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Tournament</span>
            </button>
          </div>

          {myTournaments.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-600/10 text-amber-400 flex items-center justify-center mx-auto">
                <Trophy className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">No tournaments created yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Create a full championship tournament! Register club teams, auto-generate round robin / knockout fixtures, and maintain dynamic points tables.
              </p>
              <button
                onClick={onOpenCreateTournament}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Tournament Now</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myTournaments.map((t) => {
                const tourMatches = matches.filter((m) => m.tournamentId === t.id);

                return (
                  <div
                    key={t.id}
                    className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 shadow-lg space-y-3.5 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {t.status}
                        </span>
                        <h4 className="text-base font-bold text-white tracking-tight mt-1.5">
                          {t.name}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {t.edition} • {t.season} • {t.venueCity}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDeleteTournament(t.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition"
                          title="Delete Tournament"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-800 text-center">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase">Teams</span>
                        <div className="text-sm font-bold text-white">{t.teamIds.length}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase">Fixtures</span>
                        <div className="text-sm font-bold text-emerald-400">{tourMatches.length}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase">Format</span>
                        <div className="text-sm font-bold text-amber-400">{t.format}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => onViewTournamentHub(t.id)}
                        className="flex-1 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>View Tournament Hub & Points Table</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Leagues Tab */}
      {activeTab === 'leagues' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">
              Leagues Managed by You
            </h3>
            <button
              onClick={onOpenCreateLeague}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create League</span>
            </button>
          </div>

          {myLeagues.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-600/10 text-purple-400 flex items-center justify-center mx-auto">
                <Crown className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">No leagues created yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Organize multi-division league structures with seasons, divisional standings, and multiple tournaments under one governing umbrella.
              </p>
              <button
                onClick={onOpenCreateLeague}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create League Now</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myLeagues.map((l) => (
                <div
                  key={l.id}
                  className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 shadow-lg space-y-3 transition"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/40">
                        {l.status} League
                      </span>
                      <h4 className="text-base font-bold text-white tracking-tight mt-1.5">
                        {l.name}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {l.season} • {l.edition} • {l.organizer}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDeleteLeague(l.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Divisions:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {l.divisions.map((d) => (
                        <span key={d.id} className="text-xs bg-slate-900 px-2.5 py-1 rounded-md border border-slate-700 text-slate-300">
                          {d.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Teams Tab */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200">
              Teams Registered by You
            </h3>
            <button
              onClick={onOpenRegisterTeam}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Team</span>
            </button>
          </div>

          {myTeams.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-400 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">No teams registered yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Register club teams, assign squad members, captains, and coaching staff.
              </p>
              <button
                onClick={onOpenRegisterTeam}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register Team Now</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myTeams.map((tm) => (
                <div
                  key={tm.id}
                  className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 shadow-lg space-y-2.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white tracking-tight">
                        {tm.name} ({tm.shortName})
                      </h4>
                      <p className="text-xs text-slate-400">
                        {tm.clubName} • Manager: {tm.managerName}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/30">
                      {tm.squadPlayerIds.length} Players
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Cricket Boards Tab */}
      {activeTab === 'boards' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-200">
                My Cricket Boards & Governing Bodies
              </h3>
              <p className="text-xs text-slate-400">
                Official cricket associations, affiliate teams, player licensing, and sanctioned competitions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {onViewBoards && (
                <button
                  onClick={onViewBoards}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>All Boards</span>
                </button>
              )}
              {onOpenCreateBoard && (
                <button
                  onClick={onOpenCreateBoard}
                  className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-lg text-xs font-black flex items-center gap-1.5 transition shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Establish Board</span>
                </button>
              )}
            </div>
          </div>

          {boards.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3">
              <Building className="w-10 h-10 text-slate-500 mx-auto" />
              <h4 className="text-base font-bold text-white">No Cricket Boards Established</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Create your official Cricket Board to register clubs, manage player rosters, track active/deactive status, and sanction tournaments.
              </p>
              {onOpenCreateBoard && (
                <button
                  onClick={onOpenCreateBoard}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Establish First Board</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {boards.map((b) => {
                const bTeams = boardService.getTeamsByBoardId(b.id);
                const bActiveTeams = bTeams.filter((t) => t.status === 'ACTIVE');
                const bPlayers = boardService.getPlayersByBoardId(b.id);

                return (
                  <div
                    key={b.id}
                    className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 shadow-xl space-y-3 transition group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-3">
                          <img
                            src={b.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80'}
                            alt={b.name}
                            className="w-12 h-12 rounded-xl object-cover border border-emerald-500/30"
                          />
                          <div>
                            <span className="text-[10px] font-mono text-emerald-400 font-bold block">
                              {b.registrationNumber}
                            </span>
                            <h4 className="text-base font-black text-white group-hover:text-emerald-300 transition-colors">
                              {b.name}
                            </h4>
                            <span className="text-xs text-slate-400">
                              {b.city}, {b.region} • {b.country}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                            b.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-2.5 rounded-xl border border-slate-850 text-center my-3">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Teams</span>
                          <strong className="text-xs font-black text-white">{bTeams.length}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Active</span>
                          <strong className="text-xs font-black text-emerald-400">{bActiveTeams.length}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Players</span>
                          <strong className="text-xs font-black text-teal-300">{bPlayers.length}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        Admin: <strong className="text-slate-200">{b.contactPerson}</strong>
                      </span>
                      {onSelectBoard && (
                        <button
                          onClick={() => onSelectBoard(b.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold flex items-center gap-1 transition"
                        >
                          <span>Board Dashboard</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Community Tab */}
      {activeTab === 'community' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-200">
            All Matches & Championship Tournaments
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 shadow-lg space-y-3 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      m.status === 'Live' || m.status === 'Innings Break'
                        ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {m.status}
                  </span>
                  <span className="text-xs text-slate-400">{m.format}</span>
                </div>

                <h4 className="text-sm font-bold text-white tracking-tight line-clamp-1">
                  {m.matchTitle}
                </h4>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => onScoreMatch(m.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Open Match Scoring</span>
                  </button>

                  <button
                    onClick={() => onViewPublicScoreboard(m.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Live Viewer</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
