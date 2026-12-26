import React, { useState, useEffect, useRef } from 'react';
import {
  CricketBoard,
  TournamentTeam,
  Player,
  UserAccount,
  PlayerRegistrationStatus,
  TeamRegistrationStatus,
  CricketMatch,
  BoardCompetition,
  BoardSeason,
  BoardPool,
  BoardOfficial,
} from '../types';
import {
  boardService,
  maskCnic,
  BoardReachResponse,
  sanitizeBoardForPublicDisplay,
  sanitizeTeamForPublicDisplay,
  sanitizePlayerForPublicDisplay,
} from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { getPlayerLocationLabel, getPlayerMapUrl, formatAreaLabel } from '../utils/locationUtils';
import { cricketEngine } from '../services/cricketEngine';
import { RegisterBoardTeamModal } from './RegisterBoardTeamModal';
import { RegisterBoardPlayerModal } from './RegisterBoardPlayerModal';
import { TransferBoardTeamsModal } from './TransferBoardTeamsModal';
import { ShareBoardModal } from './ShareBoardModal';
import { CreateBoardModal } from './CreateBoardModal';
import { CreateBoardMatchModal } from './CreateBoardMatchModal';
import { CreateBoardCompetitionModal } from './CreateBoardCompetitionModal';
import { BoardStandingsTable } from './BoardStandingsTable';
import { BoardMatchesTab } from './BoardMatchesTab';
import { BoardCompetitionsTab } from './BoardCompetitionsTab';
import { BoardSeasonsTab } from './BoardSeasonsTab';
import { BoardOfficialsTab } from './BoardOfficialsTab';
import { BoardPoolsManager } from './BoardPoolsManager';
import { BoardReachCard } from './BoardReachCard';
import { ClubAreaGoogleMap } from './boards/ClubAreaGoogleMap';
import { BoardBoundaryFrontCard, BoardBoundaryEditorModal } from './boards/BoardBoundaryMap';
import { ClubBoundaryEditorModal } from './boards/ClubBoundaryEditorModal';
import { BoardPresentationView } from './boards/BoardPresentationView';
import { ScorecardView } from './ScorecardView';
import { Back3DButton } from './common/Back3DButton';
import { PlayerAvatar } from './common/PlayerAvatar';
import {
  Building,
  Shield,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Users,
  UserCheck,
  UserX,
  AlertCircle,
  Plus,
  ArrowLeft,
  Eye,
  EyeOff,
  Edit2,
  Trophy,
  Sun,
  Activity,
  Award,
  CheckCircle2,
  XCircle,
  Filter,
  Search,
  Lock,
  Radio,
  Play,
  Layers,
  Scissors,
  Share2,
  X,
  ExternalLink,
  Pentagon,
  BookOpen,
} from 'lucide-react';

interface BoardDashboardViewProps {
  boardId: string;
  user: UserAccount | null;
  isSharedView?: boolean;
  onExitSharedView?: () => void;
  onBack: () => void;
  onSelectTeam?: (teamId: string) => void;
  onSelectPlayer?: (playerId: string) => void;
  onOpenScoring?: (matchId: string) => void;
  onOpenPublicScorecard?: (matchId: string) => void;
}

export const BoardDashboardView: React.FC<BoardDashboardViewProps> = ({
  boardId,
  user,
  isSharedView = false,
  onExitSharedView,
  onBack,
  onSelectTeam,
  onSelectPlayer,
  onOpenScoring,
  onOpenPublicScorecard,
}) => {
  const [board, setBoard] = useState<CricketBoard | undefined>(() => boardService.getBoardById(boardId));
  const [teams, setTeams] = useState<TournamentTeam[]>(() => boardService.getTeamsByBoardId(boardId));
  const [players, setPlayers] = useState<Player[]>(() => boardService.getPlayersByBoardId(boardId));
  const [competitions, setCompetitions] = useState<BoardCompetition[]>(() => boardService.getCompetitionsByBoardId(boardId));
  const [seasons, setSeasons] = useState<BoardSeason[]>(() => boardService.getSeasonsByBoardId(boardId));
  const [officials, setOfficials] = useState<BoardOfficial[]>(() => boardService.getOfficialsByBoardId(boardId));
  const [pools, setPools] = useState<BoardPool[]>(() => boardService.getPoolsByBoardId(boardId, false));
  const [matches, setMatches] = useState<CricketMatch[]>(() => cricketEngine.getMatchesByBoardId(boardId));
  const [loadingPublicBundle, setLoadingPublicBundle] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<
    'matches' | 'tournaments' | 'teams' | 'players' | 'map' | 'officials' | 'stats' | 'seasons' | 'guide'
  >('matches');
  const [selectedCompetitionIdForPools, setSelectedCompetitionIdForPools] = useState<string | undefined>(undefined);
  const [teamFilter, setTeamFilter] = useState<'ALL' | 'ACTIVE' | 'DEACTIVE'>('ALL');
  const [playerFilter, setPlayerFilter] = useState<'ALL' | PlayerRegistrationStatus>('ALL');
  const [playerRoleFilter, setPlayerRoleFilter] = useState<'ALL' | 'BATTER' | 'ALL_ROUNDER' | 'BOWLER' | 'WICKETKEEPER'>('ALL');
  const [selectedTeamId, setSelectedTeamId] = useState<string | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Privacy: Administrator toggle to unmask CNIC
  const [revealSensitiveCnic, setRevealSensitiveCnic] = useState(false);

  // Modals
  const [isRegisterTeamOpen, setIsRegisterTeamOpen] = useState(false);
  const [isRegisterPlayerOpen, setIsRegisterPlayerOpen] = useState(false);
  const [isEditBoardOpen, setIsEditBoardOpen] = useState(false);
  const [isCreateMatchOpen, setIsCreateMatchOpen] = useState(false);
  const [isCreateCompetitionOpen, setIsCreateCompetitionOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharedPlayerPreview, setSharedPlayerPreview] = useState<Player | null>(null);
  const [targetCompetitionIdForMatch, setTargetCompetitionIdForMatch] = useState<string | undefined>(undefined);
  const [targetPoolIdForMatch, setTargetPoolIdForMatch] = useState<string | undefined>(undefined);
  const [selectedCompetitionForStandings, setSelectedCompetitionForStandings] = useState<string | null>(null);
  const [viewingScorecardMatch, setViewingScorecardMatch] = useState<CricketMatch | null>(null);

  const [editingTeam, setEditingTeam] = useState<TournamentTeam | undefined>(undefined);
  const [editingPlayer, setEditingPlayer] = useState<Player | undefined>(undefined);
  const [isTransferTeamsOpen, setIsTransferTeamsOpen] = useState(false);
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const [boardReach, setBoardReach] = useState<BoardReachResponse | null>(null);
  const [loadingReach, setLoadingReach] = useState(false);
  const lastRecordedBoardRef = useRef<string | null>(null);

  // Board Boundary & Appointed Official permission state (server-authoritative)
  const [boundaryPermission, setBoundaryPermission] = useState<{
    canEditBoundary: boolean;
    canManageMatches: boolean;
    editRole: 'APP_ADMIN' | 'BOARD_OFFICIAL' | null;
    officialRole: string | null;
  }>({ canEditBoundary: false, canManageMatches: false, editRole: null, officialRole: null });
  const [isBoundaryModalOpen, setIsBoundaryModalOpen] = useState(false);
  const [boundaryStartInEditMode, setBoundaryStartInEditMode] = useState(false);
  const [editingBoundaryTeam, setEditingBoundaryTeam] = useState<TournamentTeam | null>(null);

  const loadBoardReach = async () => {
    setLoadingReach(true);
    try {
      const data = await boardService.fetchBoardReach(boardId);
      if (data) setBoardReach(data);
    } finally {
      setLoadingReach(false);
    }
  };

  // Reload data on changes
  useEffect(() => {
    const syncLocalState = () => {
      setBoard(boardService.getBoardById(boardId));
      setTeams(boardService.getTeamsByBoardId(boardId));
      setPlayers(boardService.getPlayersByBoardId(boardId));
      setCompetitions(boardService.getCompetitionsByBoardId(boardId));
      setSeasons(boardService.getSeasonsByBoardId(boardId));
      setOfficials(boardService.getOfficialsByBoardId(boardId));
      setPools(boardService.getPoolsByBoardId(boardId, false));
    };
    syncLocalState();
    const unsubBoard = boardService.subscribe(syncLocalState);
    const unsubEngine = cricketEngine.subscribe(() => {
      setMatches(cricketEngine.getMatchesByBoardId(boardId));
    });
    return () => {
      unsubBoard();
      unsubEngine();
    };
  }, [boardId]);

  useEffect(() => {
    let cancelled = false;
    const hydratePublicAndReach = async () => {
      await cricketEngine.refreshMatchesFromServer().catch(() => {});
      const localHasBoard = Boolean(boardService.getBoardById(boardId));
      if (!localHasBoard || isSharedView || !isAppAdmin(user)) {
        setLoadingPublicBundle(!localHasBoard);
        try {
          const bundle = await boardService.fetchPublicBoardBundle(boardId);
          if (!cancelled && bundle) {
            setBoard(bundle.board);
            setTeams(bundle.teams);
            setPlayers(bundle.players);
            setCompetitions(bundle.competitions);
            setSeasons(bundle.seasons);
            const localOffMap = new Map(
              boardService.getOfficialsByBoardId(boardId).map((o) => [o.officialId, o])
            );
            const mergedOfficials = bundle.officials.map((ro) => {
              const loc = localOffMap.get(ro.officialId);
              if (!loc) return ro;
              return {
                ...ro,
                linkedUserId: ro.linkedUserId || loc.linkedUserId,
                linkedUserEmail: ro.linkedUserEmail || loc.linkedUserEmail,
                isAppointedAccount: Boolean(
                  ro.isAppointedAccount || loc.isAppointedAccount || loc.linkedUserId || loc.linkedUserEmail
                ),
              };
            });
            setOfficials(mergedOfficials);
            setPools(bundle.pools.filter((p) => p.status === 'ACTIVE'));
            cricketEngine.pruneDeletedMatches(bundle.deletedMatchIds || [], {
              boardId,
              authoritativeBoardMatchIds: bundle.matches.map((m) => m.id).filter(Boolean),
              deletedCompetitionIds: bundle.deletedCompetitionIds,
            });
            setMatches(bundle.matches);
          }
        } finally {
          if (!cancelled) setLoadingPublicBundle(false);
        }
      }

      if (lastRecordedBoardRef.current !== boardId) {
        lastRecordedBoardRef.current = boardId;
        await boardService.recordBoardView(boardId);
      }
      if (!cancelled) {
        await loadBoardReach();
      }

      const boundaryStatus = await boardService.fetchBoardBoundaryStatus(boardId);
      if (!cancelled && boundaryStatus) {
        setBoundaryPermission({
          canEditBoundary: boundaryStatus.canEditBoundary,
          canManageMatches: boundaryStatus.canManageMatches,
          editRole: boundaryStatus.editRole,
          officialRole: boundaryStatus.officialRole,
        });
        if (boundaryStatus.boundary) {
          setBoard((prev) => {
            if (!prev) return prev;
            const prevUpdated = prev.boundary?.updatedAt || '';
            if (prevUpdated && prevUpdated > boundaryStatus.boundary!.updatedAt) {
              return prev;
            }
            return { ...prev, boundary: boundaryStatus.boundary! };
          });
        }
      }
    };
    hydratePublicAndReach();
    return () => {
      cancelled = true;
    };
  }, [boardId, user?.id, isSharedView]);

  useEffect(() => {
    let cancelled = false;
    const syncBoardLiveData = async () => {
      await cricketEngine.refreshMatchesFromServer().catch(() => {});
      if (!isAppAdmin(user)) {
        const bundle = await boardService.fetchPublicBoardBundle(boardId).catch(() => null);
        if (!cancelled && bundle) {
          setCompetitions(bundle.competitions);
          setPools(bundle.pools.filter((p) => p.status === 'ACTIVE'));
          setMatches(bundle.matches);
        }
      }
    };
    if (activeTab === 'matches' || activeTab === 'tournaments' || activeTab === 'stats') {
      void syncBoardLiveData();
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncBoardLiveData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [activeTab, boardId, user?.id]);

  if (!board) {
    if (loadingPublicBundle) {
      return (
        <div className="cs-panel p-8 text-center border border-white/12 rounded-3xl">
          <Building className="w-10 h-10 text-emerald-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white mb-1">Loading Cricket Board...</h2>
          <p className="text-xs text-slate-300">Fetching official board teams, matches, and standings.</p>
        </div>
      );
    }
    return (
      <div className="cs-panel p-8 text-center border border-white/12 rounded-3xl">
        <Building className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white mb-2">Cricket Board Not Found</h2>
        <p className="text-sm text-slate-300 mb-4">The requested Cricket Board could not be located.</p>
        {!isSharedView && (
          <div className="flex justify-center">
            <Back3DButton onClick={onBack} label="Back" />
          </div>
        )}
      </div>
    );
  }

  // STRICT ROLE-BASED BOARD GOVERNANCE: Derive every action flag from the user's actual role inside THIS board
  const isAuthorizedAdmin = isAppAdmin(user);
  const boardPerms = boardService.getUserBoardPermissions(boardId, user);
  const canManageGovernance = isAuthorizedAdmin && !isSharedView; // Strictly App Admin (officials, transfers, delete tournaments, global controls)
  const canViewSensitivePii = !isSharedView && boardPerms.canViewSensitivePii; // Strictly App Admin

  const canEditBoardProfile = !isSharedView && boardPerms.canEditBoardProfile;
  const canManageTeams = !isSharedView && boardPerms.canManageTeams;
  const canTransferTeams = !isSharedView && boardPerms.canTransferTeams; // App Admin only
  const canManagePlayers = !isSharedView && boardPerms.canManagePlayers;
  const canCreateTournaments = !isSharedView && boardPerms.canCreateTournaments;
  const canDeleteTournaments = !isSharedView && boardPerms.canDeleteTournaments; // App Admin only
  const canManageTournamentPools = !isSharedView && boardPerms.canManagePools;
  const canScheduleBoardMatches = !isSharedView && boardPerms.canScheduleMatches;
  const canScoreBoardMatches = !isSharedView && boardPerms.canScoreMatches;
  const canManageSeasons = !isSharedView && boardPerms.canManageSeasons;

  // Boundary editing respects the user's role matrix AND the official's explicit boundary toggle
  const canEditBoundary =
    !isSharedView &&
    (isAuthorizedAdmin ||
      (boardPerms.canEditBoundary && boundaryPermission.canEditBoundary) ||
      boardPerms.canEditBoundary);
  const effectiveBoundaryRole: 'APP_ADMIN' | 'BOARD_OFFICIAL' | null = isAuthorizedAdmin
    ? 'APP_ADMIN'
    : canEditBoundary
    ? 'BOARD_OFFICIAL'
    : null;

  // Backwards-compatible flag for scoring/scheduling checks
  const canManageBoardMatches = canScheduleBoardMatches || canScoreBoardMatches;

  if (typeof window !== 'undefined') {
    (window as any).__csBoardOfficialCheck = (bId: string, u: UserAccount | null) => {
      if (bId === boardId && canManageBoardMatches) return true;
      const p = boardService.getUserBoardPermissions(bId, u);
      return p.canScheduleMatches || p.canScoreMatches;
    };
  }

  const displayBoard = canViewSensitivePii ? board : sanitizeBoardForPublicDisplay(board);
  const displayTeams = canViewSensitivePii ? teams : teams.map(sanitizeTeamForPublicDisplay);
  const displayPlayers = canViewSensitivePii ? players : players.map(sanitizePlayerForPublicDisplay);

  const activeTeamsCount = displayTeams.filter((t) => t.status === 'ACTIVE').length;
  const activePlayersCount = displayPlayers.filter((p) => p.status === 'ACTIVE').length;

  const filteredTeams = displayTeams.filter((t) => {
    if (teamFilter === 'ACTIVE') return t.status === 'ACTIVE';
    if (teamFilter === 'DEACTIVE') return t.status === 'DEACTIVE';
    return true;
  });

  const filteredPlayers = displayPlayers.filter((p) => {
    if (selectedTeamId !== 'ALL' && p.teamId !== selectedTeamId) return false;
    if (playerFilter !== 'ALL' && p.status !== playerFilter) return false;
    if (playerRoleFilter !== 'ALL') {
      const roleStr = (p.primaryRole || '').toLowerCase();
      if (playerRoleFilter === 'BATTER' && !roleStr.includes('batter')) return false;
      if (playerRoleFilter === 'ALL_ROUNDER' && !roleStr.includes('all-rounder')) return false;
      if (playerRoleFilter === 'BOWLER' && !roleStr.includes('bowler')) return false;
      if (playerRoleFilter === 'WICKETKEEPER' && !p.isWicketkeeper && !roleStr.includes('wicketkeeper')) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const playerTeamName = displayTeams.find((t) => t.id === p.teamId)?.name?.toLowerCase() || '';
      return (
        p.name.toLowerCase().includes(q) ||
        (p.fatherName && p.fatherName.toLowerCase().includes(q)) ||
        (p.registrationNumber && p.registrationNumber.toLowerCase().includes(q)) ||
        (p.primaryRole && p.primaryRole.toLowerCase().includes(q)) ||
        playerTeamName.includes(q)
      );
    }
    return true;
  });

  const handleToggleTeamStatus = (teamId: string) => {
    if (!canManageTeams || !user) return;
    boardService.toggleTeamStatus(teamId, user);
  };

  const handleUpdatePlayerStatus = (playerId: string, newStatus: PlayerRegistrationStatus) => {
    if (!canManagePlayers || !user) return;
    boardService.updatePlayerStatus(playerId, newStatus, user);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Navigation */}
      <div className="cs-panel flex flex-wrap items-center justify-between gap-3 border border-white/12 p-4 rounded-2xl">
        <div className="flex items-center gap-3 min-w-0">
          {!isSharedView && (
            <>
              <Back3DButton onClick={onBack} label="Back" />
              <div className="h-4 w-px bg-white/15 hidden sm:block" />
            </>
          )}
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="text-slate-300 shrink-0">
              {isSharedView ? 'Shared Cricket Board' : 'Cricket Board'}
            </span>
            <span className="text-slate-500">/</span>
            <span className="font-bold text-white truncate max-w-xs">{displayBoard.name}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
              activeTab === 'guide'
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-black'
                : 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/40 text-amber-200'
            }`}
            title="Open Simple Step-by-Step Board Guide"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Guide</span>
          </button>
          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Share this Cricket Board"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-300" />
            <span>Share Board</span>
          </button>
          {canEditBoardProfile ? (
            <button
              onClick={() => setIsEditBoardOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>Edit Profile</span>
            </button>
          ) : null}
          {!isSharedView && boardPerms.isActiveOfficial && !isAuthorizedAdmin && (
            <span
              className="px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center gap-1.5"
              title={boardPerms.summary}
            >
              <Shield className="w-3.5 h-3.5 text-amber-300" />
              <span>{boardPerms.roleLabel}</span>
            </span>
          )}
          {!canEditBoardProfile && !boardPerms.isActiveOfficial && (
            <span className="px-3 py-1.5 rounded-xl bg-[#050A17] border border-white/12 text-slate-200 text-xs font-semibold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-300" />
              <span>{isSharedView ? 'Single Board Public View' : 'Read-Only View'}</span>
            </span>
          )}
          {isSharedView && isAuthorizedAdmin && onExitSharedView && (
            <button
              type="button"
              onClick={onExitSharedView}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/15"
            >
              Exit Preview
            </button>
          )}
          <span
            className={`px-3 py-1 rounded-lg text-xs font-black tracking-wider uppercase ${
              displayBoard.status === 'ACTIVE'
                ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/35'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
            }`}
          >
            {displayBoard.status}
          </span>
        </div>
      </div>

      {/* Board Profile Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#09142B] via-[#101F42] to-[#0B262B] border border-emerald-400/35 p-6 sm:p-8 shadow-[0_20px_54px_rgba(2,6,23,0.65)]">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative group">
              {displayBoard.logo ? (
                <img
                  src={displayBoard.logo}
                  alt={displayBoard.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-emerald-400/40 shadow-lg"
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/20 border-2 border-emerald-400/40 flex items-center justify-center shadow-lg">
                  <Building className="w-10 h-10 text-emerald-300" />
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 p-1 rounded-lg bg-[#050A17] border border-emerald-400/50 text-emerald-300">
                <Shield className="w-4 h-4" />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-400/20 text-emerald-200 text-[11px] font-mono font-bold border border-emerald-400/35">
                  {displayBoard.registrationNumber}
                </span>
                <span className="text-xs text-slate-200 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  {displayBoard.city}, {displayBoard.region} • {displayBoard.country}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{displayBoard.name}</h1>
              {displayBoard.description && (
                <p className="text-xs sm:text-sm text-slate-200/90 mt-2 max-w-2xl leading-relaxed">
                  {displayBoard.description}
                </p>
              )}
            </div>
          </div>

          {/* Contact Person Card */}
          <div className="w-full md:w-auto bg-[#050A17]/90 border border-white/12 p-4 rounded-2xl space-y-2 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-400/20 flex items-center justify-center text-emerald-300">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-300 block tracking-wider">
                  Board Governance
                </span>
                <span className="text-xs font-bold text-white">{displayBoard.contactPerson || 'Board Office'}</span>
              </div>
            </div>
            {canViewSensitivePii ? (
              <div className="grid grid-cols-1 gap-1 text-[11px] text-slate-300">
                <span className="flex items-center gap-1.5 truncate">
                  <Phone className="w-3 h-3 text-emerald-400" />
                  {displayBoard.mobile}
                </span>
                {displayBoard.email && (
                  <span className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3 h-3 text-emerald-400" />
                    {displayBoard.email}
                  </span>
                )}
                {displayBoard.address && (
                  <span className="flex items-center gap-1.5 truncate text-[10px] text-slate-300">
                    <Building className="w-3 h-3 text-emerald-400" />
                    {displayBoard.address}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-200 bg-emerald-400/10 border border-emerald-400/25 rounded-xl px-2.5 py-1.5">
                <Lock className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>Private phone, email &amp; address protected</span>
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-6 border-t border-white/10">
          <div className="bg-[#050A17]/90 p-3.5 rounded-2xl border border-white/12">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Registered Teams
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-white">{teams.length}</span>
              <span className="text-xs text-emerald-300 font-bold">{activeTeamsCount} Active</span>
            </div>
          </div>
          <div className="bg-[#050A17]/90 p-3.5 rounded-2xl border border-white/12">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Active Teams
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-emerald-300">{activeTeamsCount}</span>
              <span className="text-[11px] text-slate-300">Match Ready</span>
            </div>
          </div>
          <div className="bg-[#050A17]/90 p-3.5 rounded-2xl border border-white/12">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Registered Players
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-cyan-300">{players.length}</span>
              <span className="text-xs text-emerald-300 font-bold">{activePlayersCount} Active</span>
            </div>
          </div>
          <div className="bg-[#050A17]/90 p-3.5 rounded-2xl border border-white/12">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Tournaments
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-amber-300">{competitions.length}</span>
              <span className="text-[11px] text-slate-300">
                {pools.length} {pools.length === 1 ? 'Pool' : 'Pools'}
              </span>
            </div>
          </div>
          <div className="bg-[#050A17]/90 p-3.5 rounded-2xl border border-white/12">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Board Officials
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-indigo-300">{officials.length}</span>
              <span className="text-[11px] text-slate-300">Executive &amp; Panels</span>
            </div>
          </div>
          <div className="bg-[#050A17]/90 p-3.5 rounded-2xl border border-white/12 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Board Matches
            </span>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-white">{matches.length}</span>
              {matches.filter((m) => m.status === 'Live').length > 0 ? (
                <span className="text-xs text-rose-300 font-black flex items-center gap-1">
                  <Radio className="w-2.5 h-2.5" />
                  {matches.filter((m) => m.status === 'Live').length} Live
                </span>
              ) : (
                <span className="text-xs text-slate-300 font-semibold">
                  {matches.filter((m) => m.status === 'Fixture').length} Fixtures
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Board Official Jurisdiction Boundary Map (Front Page) */}
      <BoardBoundaryFrontCard
        board={displayBoard}
        teams={displayTeams}
        boundary={displayBoard.boundary}
        canEditBoundary={canEditBoundary}
        editRole={effectiveBoundaryRole}
        onOpenFullMap={(startInEdit) => {
          setBoundaryStartInEditMode(startInEdit && canEditBoundary);
          setIsBoundaryModalOpen(true);
        }}
      />

      {/* CricSlab Real Board Reach & Viewership Box */}
      <BoardReachCard
        boardName={displayBoard.name}
        reach={boardReach}
        loading={loadingReach}
        isAppAdmin={canManageGovernance}
        onRefresh={loadBoardReach}
      />

      {/* Tabs Navigation */}
      <div className="cs-tab-rail p-1.5 rounded-2xl flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('matches')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'matches'
              ? 'bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-lg shadow-rose-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Matches &amp; Scoring ({matches.length})</span>
          {matches.filter((m) => m.status === 'Live').length > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-400" />
          )}
        </button>

        <button
          onClick={() => {
            setSelectedCompetitionIdForPools(undefined);
            setSelectedCompetitionForStandings(null);
            setActiveTab('tournaments');
          }}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'tournaments'
              ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-lg shadow-amber-400/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Tournaments ({competitions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('teams')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'teams'
              ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Registered Teams ({displayTeams.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('players')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'players'
              ? 'bg-gradient-to-r from-teal-400 to-emerald-300 text-slate-950 shadow-lg shadow-teal-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Players Registration ({displayPlayers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('map')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'map'
              ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Area Map</span>
        </button>

        <button
          onClick={() => setActiveTab('officials')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'officials'
              ? 'bg-gradient-to-r from-indigo-400 to-cyan-300 text-slate-950 shadow-lg shadow-indigo-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Shield className={`w-4 h-4 ${activeTab === 'officials' ? 'text-slate-950' : 'text-indigo-300'}`} />
          <span>Board Officials ({officials.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('stats')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'stats'
              ? 'bg-gradient-to-r from-sky-400 to-blue-400 text-slate-950 shadow-lg shadow-sky-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Points Table &amp; Standings</span>
        </button>

        <button
          onClick={() => setActiveTab('seasons')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'seasons'
              ? 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/25'
              : 'text-slate-100/90 hover:text-white hover:bg-white/10'
          }`}
        >
          <Sun className="w-4 h-4" />
          <span>Seasons &amp; Rankings ({seasons.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('guide')}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold tracking-wider transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
            activeTab === 'guide'
              ? 'bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 shadow-lg shadow-amber-500/25'
              : 'text-amber-200 hover:text-white hover:bg-white/10'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Board Guide</span>
        </button>
      </div>

      {/* TAB: INTERACTIVE BOARD PRESENTATION & GUIDE */}
      {activeTab === 'guide' && (
        <BoardPresentationView
          boardName={displayBoard.name}
          defaultLang="ur"
          onNavigateTarget={(target) => {
            if (target === 'boundary_modal') {
              setBoundaryStartInEditMode(canEditBoundary);
              setIsBoundaryModalOpen(true);
              return;
            }
            if (target === 'competitions' || target === 'pools') {
              setSelectedCompetitionIdForPools(undefined);
              setSelectedCompetitionForStandings(null);
              setActiveTab('tournaments');
              return;
            }
            setActiveTab(target);
          }}
        />
      )}

      {/* TAB: AREA MAP (REAL GOOGLE MAPS VIEW) */}
      {activeTab === 'map' && (
        <ClubAreaGoogleMap
          board={displayBoard}
          teams={displayTeams}
          players={displayPlayers}
          selectedTeamId={selectedTeamId}
          onSelectTeamFilter={setSelectedTeamId}
          onSelectPlayer={isSharedView ? undefined : onSelectPlayer}
          isSharedView={isSharedView}
          canEditBoundaries={canEditBoundary}
          onEditClubBoundary={(targetTeam) => setEditingBoundaryTeam(targetTeam)}
        />
      )}

      {/* TAB 1: REGISTERED TEAMS */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 p-4 rounded-2xl border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filter:</span>
              <div className="flex gap-1.5">
                {(['ALL', 'ACTIVE', 'DEACTIVE'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setTeamFilter(filter)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      teamFilter === filter
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {filter === 'ALL' ? 'All Teams' : filter}
                  </button>
                ))}
              </div>
            </div>

            {(canTransferTeams || canManageTeams) && (
              <div className="flex flex-wrap items-center gap-2">
                {canTransferTeams && (
                  <button
                    onClick={() => setIsTransferTeamsOpen(true)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-750 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Cut & Move Clubs</span>
                  </button>
                )}
                {canManageTeams && (
                  <button
                    onClick={() => {
                      setEditingTeam(undefined);
                      setIsRegisterTeamOpen(true);
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md hover:from-emerald-400 hover:to-teal-400 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Register Team</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {transferNotice && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{transferNotice}</span>
              </div>
              <button
                onClick={() => setTransferNotice(null)}
                className="text-slate-400 hover:text-white text-xs font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {filteredTeams.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-3xl">
              <Users className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-1">No Registered Teams</h3>
              <p className="text-xs text-slate-400 mb-4">
                No teams registered under this filter. Register clubs or move existing clubs from another Cricket Board.
              </p>
              {(canTransferTeams || canManageTeams) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {canTransferTeams && (
                    <button
                      onClick={() => setIsTransferTeamsOpen(true)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-750 border border-emerald-500/30 text-emerald-300 text-xs font-bold rounded-xl inline-flex items-center gap-1.5"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>Cut & Move Clubs Here</span>
                    </button>
                  )}
                  {canManageTeams && (
                    <button
                      onClick={() => {
                        setEditingTeam(undefined);
                        setIsRegisterTeamOpen(true);
                      }}
                      className="px-4 py-2 bg-emerald-500 text-slate-950 text-xs font-bold rounded-xl"
                    >
                      + Register First Team
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTeams.map((team) => {
                const teamPlayers = players.filter((p) => p.teamId === team.id);
                const isTeamActive = team.status === 'ACTIVE';

                return (
                  <div
                    key={team.id}
                    className="bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 transition-all flex flex-col justify-between group shadow-md"
                  >
                    <div>
                      {/* Top Team Header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={team.logo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80'}
                            alt={team.name}
                            className="w-12 h-12 rounded-xl object-cover border border-emerald-500/30"
                          />
                          <div>
                            <span className="text-[10px] font-mono text-emerald-400 font-bold block">
                              {team.registrationNumber || 'REG-PENDING'}
                            </span>
                            <h4 className="text-base font-black text-white leading-snug group-hover:text-emerald-300 transition-colors">
                              {team.name}
                            </h4>
                            <span className="text-[11px] text-slate-400">{team.location || board.city}</span>
                          </div>
                        </div>

                        {/* Status Badge & Toggle Button */}
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isTeamActive
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {team.status || 'ACTIVE'}
                          </span>
                        </div>
                      </div>

                      {/* Club & Captain Details */}
                      <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 space-y-1.5 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Captain:</span>
                          <span className="font-bold text-slate-200 text-right">{team.captainName || 'Not Assigned'}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Captain Mobile:</span>
                          {canViewSensitivePii ? (
                            <span className="font-mono text-emerald-400 text-right">{team.captainMobile || team.contactNumber || 'N/A'}</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                              <Lock className="w-2.5 h-2.5 text-emerald-400" />
                              Protected
                            </span>
                          )}
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Location:</span>
                          <span className="font-semibold text-slate-200 text-right">{team.location || board.city}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Registered Players:</span>
                          <span className="font-bold text-white tabular-nums">{teamPlayers.length} Players</span>
                        </div>
                        {team.boundary && team.boundary.points?.length >= 3 && (
                          <div className="flex justify-between items-center gap-2 pt-1 border-t border-slate-800/70">
                            <span className="text-slate-400">Club Range:</span>
                            <span
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border tabular-nums"
                              style={{
                                borderColor: `${team.boundary.color || '#06b6d4'}88`,
                                backgroundColor: `${team.boundary.color || '#06b6d4'}1A`,
                                color: team.boundary.color || '#22d3ee',
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full inline-block"
                                style={{ backgroundColor: team.boundary.color || '#06b6d4' }}
                              />
                              {team.boundary.mode === 'circle' && team.boundary.radiusKm
                                ? `${team.boundary.radiusKm} km radius`
                                : formatAreaLabel(team.boundary.areaSqKm)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Club Players Exact Home Locations (Direct Google Maps) */}
                      {(() => {
                        const visibleTeamPlayers = canViewSensitivePii
                          ? teamPlayers
                          : teamPlayers.map(sanitizePlayerForPublicDisplay);
                        const locatedPlayers = visibleTeamPlayers
                          .map((pl) => ({
                            player: pl,
                            label: getPlayerLocationLabel(pl),
                            mapUrl: getPlayerMapUrl(pl),
                          }))
                          .filter((item) => Boolean(item.mapUrl));

                        if (locatedPlayers.length === 0) return null;

                        return (
                          <div className="mt-3 p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-500/20 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-emerald-400" />
                                Player Locations
                              </span>
                              <span className="text-slate-400 tabular-nums">{locatedPlayers.length}</span>
                            </div>
                            <div className="space-y-1">
                              {locatedPlayers.slice(0, 4).map(({ player: pl, label, mapUrl }) => (
                                <a
                                  key={pl.id}
                                  href={mapUrl!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition text-[11px] group/loc"
                                >
                                  <span className="text-slate-200 font-semibold truncate">
                                    {pl.name}
                                    {label && (
                                      <span className="text-slate-400 font-normal"> • {label}</span>
                                    )}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 group-hover/loc:text-cyan-200 shrink-0">
                                    <span>Map</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </span>
                                </a>
                              ))}
                              {locatedPlayers.length > 4 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTeamId(team.id);
                                    setActiveTab('players');
                                  }}
                                  className="w-full text-center text-[10px] font-bold text-emerald-300 hover:text-emerald-200 pt-0.5"
                                >
                                  +{locatedPlayers.length - 4} more locations in squad →
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Eligibility Notice */}
                      <div className="mt-3">
                        {isTeamActive ? (
                          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Eligible for all board matches</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[11px] text-rose-400 font-medium">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>DEACTIVE — Cannot play in tournaments</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedTeamId(team.id);
                            setActiveTab('players');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-xs font-bold text-slate-300 hover:text-white transition-colors"
                        >
                          View Squad ({teamPlayers.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeamId(team.id);
                            setActiveTab('map');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-bold text-cyan-200 flex items-center gap-1 transition-colors"
                          title="View Club & Players on Area Map"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Map</span>
                        </button>
                        {canEditBoundary && (
                          <button
                            type="button"
                            onClick={() => setEditingBoundaryTeam(team)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-cyan-400/50 text-xs font-bold text-cyan-200 flex items-center gap-1 transition-colors"
                            title="Set or Edit Club Boundary Range"
                          >
                            <Pentagon className="w-3.5 h-3.5" />
                            <span>{team.boundary ? 'Range' : 'Set Range'}</span>
                          </button>
                        )}
                        {canManageTeams && (
                          <button
                            onClick={() => {
                              setEditingTeam(team);
                              setIsRegisterTeamOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-white transition-colors"
                            title="Edit Team"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {canManageTeams && (
                        <button
                          onClick={() => handleToggleTeamStatus(team.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            isTeamActive
                              ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {isTeamActive ? 'Deactivate' : 'Activate'}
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

      {/* TAB 2: REGISTERED PLAYERS */}
      {activeTab === 'players' && (() => {
        const clubScopedPlayers =
          selectedTeamId === 'ALL'
            ? displayPlayers
            : displayPlayers.filter((p) => p.teamId === selectedTeamId);
        const scopedActiveCount = clubScopedPlayers.filter((p) => p.status === 'ACTIVE').length;
        const scopedInactiveCount = clubScopedPlayers.length - scopedActiveCount;
        const hasActiveFilters =
          selectedTeamId !== 'ALL' ||
          playerFilter !== 'ALL' ||
          playerRoleFilter !== 'ALL' ||
          searchQuery.trim().length > 0;
        const activeClub =
          selectedTeamId !== 'ALL' ? displayTeams.find((t) => t.id === selectedTeamId) : undefined;

        const clearPlayerFilters = () => {
          setSelectedTeamId('ALL');
          setPlayerFilter('ALL');
          setPlayerRoleFilter('ALL');
          setSearchQuery('');
        };

        const getStatusLabelClass = (st?: string) =>
          st === 'ACTIVE'
            ? 'text-emerald-400'
            : st === 'SUSPENDED'
            ? 'text-amber-400'
            : 'text-rose-400';

        return (
          <div className="space-y-4">
            {/* Registry Header + Unboxed Summary Metrics */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    {activeClub ? activeClub.name : 'Player Registration Registry'}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 tabular-nums">
                    <span>
                      <strong className="text-white font-semibold">{clubScopedPlayers.length}</strong> Registered
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-emerald-400 font-semibold">{scopedActiveCount}</strong> Eligible
                    </span>
                    {scopedInactiveCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="text-amber-400 font-semibold">{scopedInactiveCount}</strong> Hold / Inactive
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-slate-200 font-semibold">{displayTeams.length}</strong> Clubs
                    </span>
                    {activeClub?.captainName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Captain: <strong className="text-slate-200 font-medium">{activeClub.captainName}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {activeClub && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('map')}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Area Map</span>
                    </button>
                  )}

                  {canViewSensitivePii && (
                    <button
                      type="button"
                      onClick={() => setRevealSensitiveCnic(!revealSensitiveCnic)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition whitespace-nowrap ${
                        revealSensitiveCnic
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {revealSensitiveCnic ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Hide CNIC</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Show CNIC</span>
                        </>
                      )}
                    </button>
                  )}

                  {canManagePlayers && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlayer(undefined);
                        setIsRegisterPlayerOpen(true);
                      }}
                      className="min-h-[38px] px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>Register Player</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
                <div className="relative lg:col-span-4">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search name, ID, father, club, role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="lg:col-span-3 min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="ALL">All Clubs ({displayTeams.length})</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={playerRoleFilter}
                  onChange={(e) => setPlayerRoleFilter(e.target.value as any)}
                  className="lg:col-span-2 min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="ALL">All Roles</option>
                  <option value="BATTER">Batters</option>
                  <option value="ALL_ROUNDER">All-rounders</option>
                  <option value="BOWLER">Bowlers</option>
                  <option value="WICKETKEEPER">Wicketkeepers</option>
                </select>

                <select
                  value={playerFilter}
                  onChange={(e) => setPlayerFilter(e.target.value as any)}
                  className="lg:col-span-2 min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active (Eligible)</option>
                  <option value="DEACTIVE">Deactive</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="TRANSFERRED">Transferred</option>
                  <option value="RETIRED">Retired</option>
                </select>

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearPlayerFilters}
                    className="lg:col-span-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-300 transition whitespace-nowrap"
                  >
                    Reset
                  </button>
                ) : (
                  <div className="hidden lg:flex lg:col-span-1 items-center justify-end text-xs text-slate-400 tabular-nums">
                    {filteredPlayers.length} shown
                  </div>
                )}
              </div>

              {/* Quiet privacy line */}
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  CNIC and phone numbers stay private in public views and are visible only to App Administrators.
                </span>
              </div>
            </div>

            {filteredPlayers.length === 0 ? (
              <div className="p-10 text-center bg-slate-900 border border-slate-800 rounded-2xl">
                <UserCheck className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white mb-1">No Matching Players</h3>
                <p className="text-xs text-slate-400 mb-4">
                  {hasActiveFilters
                    ? 'Try adjusting your search or clearing the active filters.'
                    : 'No players have been registered under this board yet.'}
                </p>
                <div className="flex items-center justify-center gap-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearPlayerFilters}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-700 text-slate-200 text-xs font-medium hover:bg-slate-800 transition"
                    >
                      Clear Filters
                    </button>
                  )}
                  {canManagePlayers && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlayer(undefined);
                        setIsRegisterPlayerOpen(true);
                      }}
                      className="min-h-[38px] px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg transition"
                    >
                      Register Player
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                {/* Desktop Structured Registry Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold text-slate-400">
                        <th className="py-3 px-4">Player</th>
                        <th className="py-3 px-4">Club</th>
                        <th className="py-3 px-4">Role &amp; Style</th>
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4">Private Details</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 text-xs">
                      {filteredPlayers.map((player) => {
                        const playerTeam = displayTeams.find((t) => t.id === player.teamId);
                        const isEligible = player.status === 'ACTIVE';
                        const locLabel = getPlayerLocationLabel(player);
                        const mapUrl = getPlayerMapUrl(player);
                        const fatherLabel = player.fatherName || player.guardianName || '';

                        return (
                          <tr key={player.id} className="hover:bg-slate-800/40 transition-colors">
                            {/* Player Identity */}
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSharedView) {
                                    setSharedPlayerPreview(player);
                                  } else if (onSelectPlayer) {
                                    onSelectPlayer(player.id);
                                  }
                                }}
                                className="flex items-center gap-3 text-left group min-w-0"
                              >
                                <PlayerAvatar
                                  src={player.photoUrl}
                                  name={player.name}
                                  className="w-9 h-9 rounded-full border border-slate-700 shrink-0 group-hover:border-emerald-400 transition"
                                  textClassName="text-xs"
                                />
                                <div className="min-w-0">
                                  <span className="text-sm font-semibold text-white block truncate group-hover:text-emerald-300 transition">
                                    {player.name}
                                  </span>
                                  <div className="text-xs text-slate-400 truncate tabular-nums">
                                    <span className="font-mono">{player.registrationNumber || player.id}</span>
                                    {fatherLabel && (
                                      <>
                                        <span aria-hidden="true"> · </span>
                                        <span>S/O {fatherLabel}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </button>
                            </td>

                            {/* Club */}
                            <td className="py-3 px-4 text-slate-200 font-medium whitespace-nowrap">
                              {playerTeam ? playerTeam.name : 'Independent'}
                            </td>

                            {/* Role & Style */}
                            <td className="py-3 px-4">
                              <span className="font-medium text-slate-100 block">
                                {player.primaryRole}
                                {player.isWicketkeeper ? ' (WK)' : ''}
                              </span>
                              <span className="text-xs text-slate-400">
                                {player.battingStyle} · {player.bowlingStyle}
                              </span>
                            </td>

                            {/* Location */}
                            <td className="py-3 px-4 max-w-[200px]">
                              {!mapUrl && !locLabel ? (
                                <span className="text-slate-500">Not set</span>
                              ) : (
                                <div className="space-y-0.5">
                                  {locLabel && (
                                    <span className="text-slate-200 block truncate" title={locLabel}>
                                      {locLabel}
                                    </span>
                                  )}
                                  {mapUrl && (
                                    <a
                                      href={mapUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition"
                                    >
                                      <MapPin className="w-3 h-3 shrink-0" />
                                      <span>Open Map</span>
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Private Details */}
                            <td className="py-3 px-4 tabular-nums">
                              {canViewSensitivePii ? (
                                <div className="space-y-0.5 font-mono text-xs">
                                  <div className="text-slate-200">{player.phone || '—'}</div>
                                  <div className={revealSensitiveCnic ? 'text-amber-300' : 'text-slate-400'}>
                                    {revealSensitiveCnic ? player.cnic || 'No CNIC' : maskCnic(player.cnic)}
                                  </div>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-slate-400">
                                  <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span>Protected</span>
                                </span>
                              )}
                            </td>

                            {/* Status & Eligibility */}
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="space-y-0.5">
                                {canManagePlayers ? (
                                  <select
                                    value={player.status || 'ACTIVE'}
                                    onChange={(e) =>
                                      handleUpdatePlayerStatus(player.id, e.target.value as PlayerRegistrationStatus)
                                    }
                                    className={`px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-xs font-semibold focus:outline-none focus:border-emerald-500 ${getStatusLabelClass(player.status)}`}
                                  >
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="DEACTIVE">DEACTIVE</option>
                                    <option value="SUSPENDED">SUSPENDED</option>
                                    <option value="TRANSFERRED">TRANSFERRED</option>
                                    <option value="RETIRED">RETIRED</option>
                                  </select>
                                ) : (
                                  <span className={`font-semibold block ${getStatusLabelClass(player.status)}`}>
                                    {player.status || 'ACTIVE'}
                                  </span>
                                )}
                                <span className={`text-[11px] block ${isEligible ? 'text-slate-400' : 'text-rose-400'}`}>
                                  {isEligible ? 'Eligible for XI' : 'Not eligible'}
                                </span>
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {(isSharedView || onSelectPlayer) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isSharedView) {
                                        setSharedPlayerPreview(player);
                                      } else if (onSelectPlayer) {
                                        onSelectPlayer(player.id);
                                      }
                                    }}
                                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-medium transition"
                                  >
                                    Profile
                                  </button>
                                )}
                                {canManagePlayers && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPlayer(player);
                                      setIsRegisterPlayerOpen(true);
                                    }}
                                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium inline-flex items-center gap-1 transition"
                                    title="Edit Player"
                                  >
                                    <Edit2 className="w-3 h-3 shrink-0" />
                                    <span>Edit</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Clean Record List (no horizontal overflow) */}
                <div className="md:hidden divide-y divide-slate-800">
                  {filteredPlayers.map((player) => {
                    const playerTeam = displayTeams.find((t) => t.id === player.teamId);
                    const isEligible = player.status === 'ACTIVE';
                    const locLabel = getPlayerLocationLabel(player);
                    const mapUrl = getPlayerMapUrl(player);
                    const fatherLabel = player.fatherName || player.guardianName || '';

                    return (
                      <div key={player.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              if (isSharedView) {
                                setSharedPlayerPreview(player);
                              } else if (onSelectPlayer) {
                                onSelectPlayer(player.id);
                              }
                            }}
                            className="flex items-center gap-3 text-left min-w-0 flex-1"
                          >
                            <PlayerAvatar
                              src={player.photoUrl}
                              name={player.name}
                              className="w-10 h-10 rounded-full border border-slate-700 shrink-0"
                              textClassName="text-xs"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-white truncate">
                                {player.name}
                              </div>
                              <div className="text-xs text-slate-400 truncate tabular-nums">
                                <span className="font-mono">{player.registrationNumber || player.id}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{playerTeam ? playerTeam.name : 'Independent'}</span>
                              </div>
                            </div>
                          </button>

                          <span className={`text-xs font-semibold shrink-0 ${getStatusLabelClass(player.status)}`}>
                            {player.status || 'ACTIVE'}
                          </span>
                        </div>

                        <div className="text-xs text-slate-300 space-y-1 pl-[52px]">
                          <div>
                            {player.primaryRole}
                            {player.isWicketkeeper ? ' (WK)' : ''}
                            <span className="text-slate-500"> · </span>
                            <span className="text-slate-400">{player.battingStyle}</span>
                          </div>
                          {fatherLabel && (
                            <div className="text-slate-400">Father: {fatherLabel}</div>
                          )}
                          {(locLabel || mapUrl) && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-400">
                              {locLabel && <span className="truncate max-w-[200px]">{locLabel}</span>}
                              {mapUrl && (
                                <a
                                  href={mapUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium"
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span>Map</span>
                                </a>
                              )}
                            </div>
                          )}
                          {canViewSensitivePii ? (
                            <div className="font-mono text-slate-300 tabular-nums">
                              {player.phone || '—'} ·{' '}
                              <span className={revealSensitiveCnic ? 'text-amber-300' : 'text-slate-400'}>
                                {revealSensitiveCnic ? player.cnic || 'No CNIC' : maskCnic(player.cnic)}
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 text-slate-400">
                              <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                              <span>CNIC &amp; phone protected</span>
                              <span aria-hidden="true">·</span>
                              <span className={isEligible ? 'text-emerald-400' : 'text-rose-400'}>
                                {isEligible ? 'Eligible' : 'Ineligible'}
                              </span>
                            </div>
                          )}
                        </div>

                        {canManagePlayers && (
                          <div className="flex items-center justify-between gap-2 pl-[52px] pt-1">
                            <select
                              value={player.status || 'ACTIVE'}
                              onChange={(e) =>
                                handleUpdatePlayerStatus(player.id, e.target.value as PlayerRegistrationStatus)
                              }
                              className={`min-h-[34px] px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold ${getStatusLabelClass(player.status)}`}
                            >
                              <option value="ACTIVE">ACTIVE</option>
                              <option value="DEACTIVE">DEACTIVE</option>
                              <option value="SUSPENDED">SUSPENDED</option>
                              <option value="TRANSFERRED">TRANSFERRED</option>
                              <option value="RETIRED">RETIRED</option>
                            </select>

                            <div className="flex items-center gap-1.5">
                              {(isSharedView || onSelectPlayer) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isSharedView) setSharedPlayerPreview(player);
                                    else if (onSelectPlayer) onSelectPlayer(player.id);
                                  }}
                                  className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-700 text-slate-200 text-xs font-medium"
                                >
                                  Profile
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPlayer(player);
                                  setIsRegisterPlayerOpen(true);
                                }}
                                className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                              >
                                <Edit2 className="w-3 h-3 shrink-0" />
                                <span>Edit</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB: MATCHES & LIVE SCORING */}
      {activeTab === 'matches' && (
        <BoardMatchesTab
          matches={matches}
          board={displayBoard}
          competitions={competitions}
          isAuthorizedAdmin={canManageGovernance}
          canManageMatches={canScheduleBoardMatches}
          canScoreMatches={canScoreBoardMatches}
          onOpenScoring={canScoreBoardMatches ? onOpenScoring : undefined}
          onOpenScorecard={(m) => setViewingScorecardMatch(m)}
          onScheduleMatch={() => {
            if (!canScheduleBoardMatches) return;
            setTargetCompetitionIdForMatch(undefined);
            setTargetPoolIdForMatch(undefined);
            setIsCreateMatchOpen(true);
          }}
          onScheduleMatchForPool={(compId, poolId) => {
            if (!canScheduleBoardMatches) return;
            setTargetCompetitionIdForMatch(compId);
            setTargetPoolIdForMatch(poolId);
            setIsCreateMatchOpen(true);
          }}
        />
      )}

      {/* TAB: TOURNAMENTS (WITH INTEGRATED POOLS & TEAM MANAGEMENT) */}
      {activeTab === 'tournaments' && (
        selectedCompetitionForStandings ? (
          <div className="space-y-4">
            <Back3DButton
              onClick={() => setSelectedCompetitionForStandings(null)}
              label="Back to Tournaments"
            />
            <BoardStandingsTable
              competitionId={selectedCompetitionForStandings}
              onSelectTeam={onSelectTeam}
              onOpenScorecard={(m) => setViewingScorecardMatch(m)}
            />
          </div>
        ) : selectedCompetitionIdForPools ? (
          <div className="space-y-4">
            <Back3DButton
              onClick={() => setSelectedCompetitionIdForPools(undefined)}
              label="Back to Tournaments"
            />
            <BoardPoolsManager
              boardId={displayBoard.id}
              board={displayBoard}
              competitions={competitions}
              teams={displayTeams}
              user={user}
              isAuthorizedAdmin={canManageTournamentPools}
              embeddedInTournament={true}
              initialCompetitionId={selectedCompetitionIdForPools}
              onSelectTeam={onSelectTeam}
              onScheduleMatch={(compId, poolId) => {
                if (!canScheduleBoardMatches) return;
                setTargetCompetitionIdForMatch(compId);
                setTargetPoolIdForMatch(poolId);
                setIsCreateMatchOpen(true);
              }}
            />
          </div>
        ) : (
          <BoardCompetitionsTab
            competitions={competitions}
            board={displayBoard}
            isAuthorizedAdmin={canManageGovernance}
            canCreateTournament={canCreateTournaments}
            canScheduleMatch={canScheduleBoardMatches}
            canDeleteTournament={canDeleteTournaments}
            onScheduleMatchForCompetition={(compId) => {
              if (!canScheduleBoardMatches) return;
              setTargetCompetitionIdForMatch(compId);
              setTargetPoolIdForMatch(undefined);
              setIsCreateMatchOpen(true);
            }}
            onCreateCompetition={() => {
              if (!canCreateTournaments) return;
              setIsCreateCompetitionOpen(true);
            }}
            onViewStandings={(compId) => setSelectedCompetitionForStandings(compId)}
            onManagePools={(compId) => setSelectedCompetitionIdForPools(compId)}
            onDeleteCompetition={
              canDeleteTournaments && user
                ? (comp) => {
                    boardService.deleteCompetition(comp.id, user);
                    if (selectedCompetitionForStandings === comp.id) {
                      setSelectedCompetitionForStandings(null);
                    }
                    if (selectedCompetitionIdForPools === comp.id) {
                      setSelectedCompetitionIdForPools(undefined);
                    }
                  }
                : undefined
            }
          />
        )
      )}

      {/* TAB 3: TEAM STATISTICS & POINTS TABLE */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="bg-[var(--cs-surface)] border border-[var(--cs-border)] p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div>
              <h3 className="text-sm font-black text-[var(--cs-text)] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--cs-accent)]" />
                <span>Official Pool-Wise Points Table & Results</span>
              </h3>
              <p className="text-xs text-[var(--cs-text-secondary)]">
                Separate standings, match results, and net run rate (NRR) for each tournament pool.
              </p>
            </div>

            {competitions.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--cs-text-secondary)] uppercase tracking-wider">Tournament:</span>
                <select
                  value={selectedCompetitionForStandings || competitions[0]?.id || ''}
                  onChange={(e) => setSelectedCompetitionForStandings(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-xs font-bold text-[var(--cs-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.format})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <BoardStandingsTable
            competitionId={selectedCompetitionForStandings || competitions[0]?.id || ''}
            onSelectTeam={onSelectTeam}
            onOpenScorecard={(m) => setViewingScorecardMatch(m)}
          />
        </div>
      )}

      {/* TAB 4: SEASONS & OFFICIAL RANKINGS */}
      {activeTab === 'seasons' && (
        <BoardSeasonsTab
          seasons={seasons}
          competitions={competitions}
          board={displayBoard}
          teams={displayTeams}
          players={displayPlayers}
          matches={matches}
          user={user}
          isAuthorizedAdmin={canManageSeasons}
          onSelectTeam={(tid) => {
            if (onSelectTeam) {
              onSelectTeam(tid);
            } else {
              setSelectedTeamId(tid);
              setActiveTab('players');
            }
          }}
          onSelectPlayer={(pid) => {
            const matchedPlayer = displayPlayers.find((p) => p.id === pid);
            if (isSharedView && matchedPlayer) {
              setSharedPlayerPreview(matchedPlayer);
            } else if (onSelectPlayer) {
              onSelectPlayer(pid);
            }
          }}
        />
      )}

      {/* TAB 5: BOARD OFFICIALS */}
      {activeTab === 'officials' && (
        <BoardOfficialsTab
          board={displayBoard}
          user={user}
          isAuthorizedAdmin={canManageGovernance}
        />
      )}

      {/* SHARE BOARD MODAL (Available to all users) */}
      <ShareBoardModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        board={displayBoard}
        user={user}
      />

      {/* IN-BOARD READ-ONLY PLAYER PROFILE MODAL FOR SHARED VIEW (ZERO CNIC / ZERO PHONE) */}
      {sharedPlayerPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSharedPlayerPreview(null);
          }}
        >
          <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <PlayerAvatar
                  src={sharedPlayerPreview.photoUrl}
                  name={sharedPlayerPreview.name}
                  className="w-16 h-16 rounded-2xl border-2 border-emerald-500/40 shrink-0"
                  textClassName="text-lg"
                />
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold">
                    {sharedPlayerPreview.registrationNumber || sharedPlayerPreview.id}
                  </span>
                  <h3 className="text-lg font-black text-white">{sharedPlayerPreview.name}</h3>
                  <p className="text-xs text-slate-300 font-semibold">
                    {sharedPlayerPreview.primaryRole} • {sharedPlayerPreview.battingStyle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSharedPlayerPreview(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Club / Team</span>
                <span className="font-bold text-white">
                  {displayTeams.find((t) => t.id === sharedPlayerPreview.teamId)?.name || 'Independent'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Bowling Style</span>
                <span className="font-bold text-white">{sharedPlayerPreview.bowlingStyle}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Status</span>
                <span className="font-bold text-emerald-400">{sharedPlayerPreview.status || 'ACTIVE'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase block">Rating</span>
                <span className="font-bold text-amber-400">{sharedPlayerPreview.overallRating || 82} / 100</span>
              </div>
            </div>

            {sharedPlayerPreview.careerStats && (
              <div className="grid grid-cols-3 gap-2 bg-slate-950/60 p-3 rounded-2xl border border-slate-800 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Matches</span>
                  <strong className="text-sm font-black text-white">
                    {sharedPlayerPreview.careerStats.batting?.matches ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Runs</span>
                  <strong className="text-sm font-black text-emerald-400">
                    {sharedPlayerPreview.careerStats.batting?.runs ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Wickets</span>
                  <strong className="text-sm font-black text-teal-300">
                    {sharedPlayerPreview.careerStats.bowling?.wickets ?? 0}
                  </strong>
                </div>
              </div>
            )}

            {/* Home Location (Direct Google Maps) */}
            {(() => {
              const locLabel = getPlayerLocationLabel(sharedPlayerPreview);
              const mapUrl = getPlayerMapUrl(sharedPlayerPreview);
              if (!mapUrl) return null;
              return (
                <div className="flex items-center justify-between gap-3 bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-3">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-400" />
                      Home Location
                    </span>
                    <span className="text-xs font-bold text-white block truncate mt-0.5">
                      {locLabel || 'Exact Location Pin'}
                    </span>
                  </div>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold shrink-0 transition"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              );
            })()}

            <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2">
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>CNIC and personal phone numbers are hidden in shared view.</span>
            </div>
          </div>
        </div>
      )}

      {/* MODALS (App Admin Only) */}
      {/* SCHEDULE BOARD MATCH MODAL (App Admin & Roles with Schedule Permission) */}
      {canScheduleBoardMatches && isCreateMatchOpen && (
        <CreateBoardMatchModal
          isOpen={isCreateMatchOpen}
          onClose={() => {
            setIsCreateMatchOpen(false);
            setTargetPoolIdForMatch(undefined);
          }}
          board={board}
          competitions={competitions}
          initialCompetitionId={targetCompetitionIdForMatch}
          defaultCompetitionId={targetCompetitionIdForMatch}
          initialPoolId={targetPoolIdForMatch}
          onMatchCreated={(newMatchId) => {
            setMatches(cricketEngine.getMatchesByBoardId(board.id));
            if (canScoreBoardMatches && onOpenScoring) {
              onOpenScoring(newMatchId);
            }
          }}
        />
      )}

      {/* CREATE TOURNAMENT MODAL (App Admin & Authorized Executive / Tournament Roles) */}
      {canCreateTournaments && isCreateCompetitionOpen && user && (
        <CreateBoardCompetitionModal
          isOpen={isCreateCompetitionOpen}
          onClose={() => setIsCreateCompetitionOpen(false)}
          board={board}
          user={user}
          onCompetitionCreated={() => {
            setCompetitions(boardService.getCompetitionsByBoardId(board.id));
          }}
        />
      )}

      {/* DETAILED SCORECARD MODAL */}
      {viewingScorecardMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl p-4 sm:p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl text-[var(--cs-text)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cs-border)] pb-3">
              <div className="min-w-0">
                <h3 className="text-lg font-black text-[var(--cs-text)]">
                  Official Match Scorecard
                </h3>
                <p className="text-xs text-[var(--cs-text-secondary)] truncate">
                  {viewingScorecardMatch.competitionName || viewingScorecardMatch.tournamentName}
                  {viewingScorecardMatch.poolName ? ` · ${viewingScorecardMatch.poolName}` : ''}
                  {` · Match #${viewingScorecardMatch.matchNumber}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {canScoreBoardMatches && onOpenScoring && (
                  canManageGovernance || String(viewingScorecardMatch.status || '').toLowerCase() !== 'completed'
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const matchId = viewingScorecardMatch.id;
                      setViewingScorecardMatch(null);
                      onOpenScoring(matchId);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-extrabold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Open Scoring Console</span>
                  </button>
                )}
                <Back3DButton
                  onClick={() => setViewingScorecardMatch(null)}
                  label="Back"
                  size="sm"
                />
              </div>
            </div>

            <ScorecardView match={viewingScorecardMatch} />
          </div>
        </div>
      )}

      {canManageTeams && isRegisterTeamOpen && (
        <RegisterBoardTeamModal
          isOpen={isRegisterTeamOpen}
          onClose={() => setIsRegisterTeamOpen(false)}
          board={board}
          user={user}
          initialData={editingTeam}
          onTeamRegistered={(newTeam) => {
            setTeams(boardService.getTeamsByBoardId(board.id));
          }}
        />
      )}

      {canManagePlayers && isRegisterPlayerOpen && (
        <RegisterBoardPlayerModal
          isOpen={isRegisterPlayerOpen}
          onClose={() => setIsRegisterPlayerOpen(false)}
          team={
            (editingPlayer && teams.find((t) => t.id === editingPlayer.teamId)) ||
            teams.find((t) => t.id === selectedTeamId) ||
            teams[0] || {
              id: 'team-temp',
              name: 'Board Independent Squad',
              shortName: 'BIS',
              logo: '',
              squadPlayerIds: [],
              stats: {
                matchesPlayed: 0,
                matchesWon: 0,
                matchesLost: 0,
                matchesTied: 0,
                noResult: 0,
                points: 0,
                netRunRate: 0,
                runsScored: 0,
                oversFaced: 0,
                runsConceded: 0,
                oversBowled: 0,
              },
            }
          }
          allTeams={teams}
          board={board}
          user={user}
          initialData={editingPlayer}
          onPlayerRegistered={() => {
            setPlayers(boardService.getPlayersByBoardId(board.id));
            setTeams(boardService.getTeamsByBoardId(board.id));
          }}
        />
      )}

      {canTransferTeams && isTransferTeamsOpen && (
        <TransferBoardTeamsModal
          isOpen={isTransferTeamsOpen}
          onClose={() => setIsTransferTeamsOpen(false)}
          currentBoard={board}
          user={user}
          onTransferComplete={({ movedCount, playersMoved, sourceBoard, targetBoard }) => {
            setBoard(boardService.getBoardById(board.id));
            setTeams(boardService.getTeamsByBoardId(board.id));
            setPlayers(boardService.getPlayersByBoardId(board.id));
            setTransferNotice(
              `${movedCount} club(s) and ${playersMoved} player record(s) moved cleanly from ${sourceBoard.name} to ${targetBoard.name} (no duplicate copies).`
            );
          }}
        />
      )}

      {canEditBoardProfile && isEditBoardOpen && (
        <CreateBoardModal
          isOpen={isEditBoardOpen}
          onClose={() => setIsEditBoardOpen(false)}
          user={user}
          initialData={board}
          onBoardCreated={(updated) => {
            setBoard(updated);
          }}
        />
      )}

      {/* FULL-SCREEN INTERACTIVE BOARD BOUNDARY MAP MODAL (View for all, Edit for App Admin & Board Officials) */}
      {isBoundaryModalOpen && (
        <BoardBoundaryEditorModal
          isOpen={isBoundaryModalOpen}
          onClose={() => setIsBoundaryModalOpen(false)}
          board={displayBoard}
          teams={displayTeams}
          initialBoundary={displayBoard.boundary}
          canEditBoundary={canEditBoundary}
          startInEditMode={boundaryStartInEditMode}
          editRole={effectiveBoundaryRole}
          officialRole={boundaryPermission.officialRole}
          onBoundarySaved={(nextBoundary) => {
            setBoard((prev) => (prev ? { ...prev, boundary: nextBoundary } : prev));
          }}
        />
      )}

      {/* FULL-SCREEN INTERACTIVE CLUB BOUNDARY / RANGE EDITOR MODAL (App Admin & Board Officials) */}
      {editingBoundaryTeam && (
        <ClubBoundaryEditorModal
          isOpen={Boolean(editingBoundaryTeam)}
          onClose={() => setEditingBoundaryTeam(null)}
          board={displayBoard}
          team={teams.find((t) => t.id === editingBoundaryTeam.id) || editingBoundaryTeam}
          allTeams={displayTeams}
          canEdit={!isSharedView && canEditBoundary}
          editRole={
            isAuthorizedAdmin
              ? 'APP_ADMIN'
              : canEditBoundary
              ? boundaryPermission.editRole || 'BOARD_OFFICIAL'
              : null
          }
          officialRole={boundaryPermission.officialRole}
          onSaved={(teamId, nextBoundary) => {
            setTeams((prev) =>
              prev.map((t) => (t.id === teamId ? { ...t, boundary: nextBoundary } : t))
            );
          }}
        />
      )}
    </div>
  );
};
