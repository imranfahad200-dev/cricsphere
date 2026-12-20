import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  Building,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Layers,
  Palette,
  Play,
  Plus,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Terminal,
  Trophy,
  Tv,
  Users,
  Cpu,
  Link2,
  Pencil,
  Trash2,
  Eye,
} from 'lucide-react';
import {
  BoardCompetition,
  BoardOfficial,
  CricketBoard,
  CricketMatch,
  League,
  Player,
  Tournament,
  TournamentTeam,
  UserAccount,
} from '../../types';
import {
  canDeleteMatch,
  canManageMatch,
  cricketEngine,
  isMatchActivelyLive,
} from '../../services/cricketEngine';
import { EditMatchModal } from '../matches/EditMatchModal';
import { boardService } from '../../services/boardService';
import { linkedClubService } from '../../services/linkedClubService';
import { db } from '../../services/db';
import { appFunctionsService } from '../../services/appFunctionsService';
import type { LinkedClubMirror } from '../../types/linkedClubTypes';
import { canAccessFunctionTarget, isAppAdmin } from '../../utils/rbac';
import {
  buildBoardShowcaseSlides,
  buildLinkedClubBoardSlides,
  buildLinkedClubPerformerSlides,
  buildOfficialShowcaseSlides,
  buildTopPerformerShowcaseSlides,
} from '../../utils/homeShowcase';
import {
  HeroBoardsSlider,
  HomeShowcaseCarousels,
  loadSavedSlidePreset,
  SlideDesignPreset,
} from './HomeShowcaseCarousels';
import { HomeLinkedClubTickerPanel } from '../linked/HomeLinkedClubTickerPanel';
import heroStadiumImg from '../../assets/images/crickslab_hero_stadium_1796539309678.jpg';

type FunctionCategoryFilter = 'all' | 'matches' | 'leagues' | 'academy' | 'admin';

interface HomeFunctionCard {
  id: string;
  target: string;
  category: Exclude<FunctionCategoryFilter, 'all'>;
  title: string;
  subtitle: string;
  accentClass: string;
  iconBgClass: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
  onClick: () => void;
}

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
  onNavigateToLinkedClubs?: () => void;
  onSelectTournament: (tournamentId: string) => void;
  onSelectBoard: (boardId: string) => void;
  onSelectPlayer?: (playerId: string) => void;
  onNavigateToAiCommand?: () => void;
  onNavigateToAppFunctions?: () => void;
  onNavigateToPlayers?: () => void;
  onNavigateToSessions?: () => void;
  onNavigateToPlans?: () => void;
  onNavigateToAiCoach?: () => void;
  onNavigateToAdvertising?: () => void;
  onNavigateToBroadcast?: () => void;
  onOpenSecurityCenter?: () => void;
  onOpenThemeManager?: () => void;
  onOpenPayments?: () => void;
  onOpenAdminAccess?: () => void;
  onNavigateToAdminHub?: () => void;
  onNavigateToArchitecture3D?: () => void;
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
  onNavigateToLinkedClubs,
  onSelectTournament,
  onSelectBoard,
  onSelectPlayer,
  onNavigateToAiCommand,
  onNavigateToAppFunctions,
  onNavigateToPlayers,
  onNavigateToSessions,
  onNavigateToPlans,
  onNavigateToAiCoach,
  onNavigateToAdvertising,
  onNavigateToBroadcast,
  onOpenSecurityCenter,
  onOpenThemeManager,
  onOpenPayments,
  onOpenAdminAccess,
  onNavigateToAdminHub,
  onNavigateToArchitecture3D,
}) => {
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [teams, setTeams] = useState<TournamentTeam[]>([]);
  const [boardsList, setBoardsList] = useState<CricketBoard[]>([]);
  const [boardTeams, setBoardTeams] = useState<TournamentTeam[]>([]);
  const [boardPlayers, setBoardPlayers] = useState<Player[]>([]);
  const [boardOfficials, setBoardOfficials] = useState<BoardOfficial[]>([]);
  const [boardCompetitions, setBoardCompetitions] = useState<BoardCompetition[]>([]);
  const [linkedClubs, setLinkedClubs] = useState<LinkedClubMirror[]>([]);
  const [playersCount, setPlayersCount] = useState(0);
  const [selectedBoardFilter, setSelectedBoardFilter] = useState<string | 'ALL'>('ALL');
  const [slidePreset, setSlidePreset] = useState<SlideDesignPreset>(loadSavedSlidePreset);

  const [functionCategory, setFunctionCategory] = useState<FunctionCategoryFilter>('all');
  const [scheduleTab, setScheduleTab] = useState<'upcoming' | 'results'>('upcoming');
  const [editingMatch, setEditingMatch] = useState<CricketMatch | null>(null);
  const [confirmDeleteMatchId, setConfirmDeleteMatchId] = useState<string | null>(null);
  const [matchActionError, setMatchActionError] = useState<string | null>(null);
  const [fnRevision, setFnRevision] = useState(0);

  const [heroImgError, setHeroImgError] = useState(false);

  const isTargetActive = (target: string) => appFunctionsService.isTargetEnabled(target).allowed;
  const userIsAdmin = isAppAdmin(user);

  const refreshData = () => {
    setMatches(cricketEngine.getMatches());
    setTournaments(cricketEngine.getTournaments());
    setLeagues(cricketEngine.getLeagues());
    setTeams(cricketEngine.getTeams());

    const currentBoards = boardService.getAllBoards();
    setBoardsList(currentBoards);
    setBoardTeams(boardService.getAllTeams());
    setBoardPlayers(boardService.getAllPlayers());
    setBoardOfficials(boardService.getAllOfficials());
    setBoardCompetitions(boardService.getAllCompetitions());
    setPlayersCount((db.getState().players || []).length);
  };

  useEffect(() => {
    refreshData();
    cricketEngine.refreshMatchesFromServer().catch(() => {});
    boardService.syncWithServer().catch(() => {});
    const unsub = cricketEngine.subscribe(refreshData);
    const unsubBoards = boardService.subscribe(refreshData);
    const unsubDb = db.subscribe((next) => setPlayersCount((next.players || []).length));
    const unsubFn = appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));

    const handleSyncMatches = () => {
      if (document.visibilityState === 'visible') {
        cricketEngine.refreshMatchesFromServer().catch(() => {});
      }
    };
    window.addEventListener('focus', handleSyncMatches);
    document.addEventListener('visibilitychange', handleSyncMatches);
    const livePollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        cricketEngine.refreshMatchesFromServer().catch(() => {});
      }
    }, 8000);

    let mounted = true;
    linkedClubService
      .fetchLinkedClubs()
      .then((list) => {
        if (mounted) setLinkedClubs(list);
      })
      .catch(() => {});
    const disconnectLinked = linkedClubService.connectLiveStream((event) => {
      if (!mounted) return;
      if (event.type === 'LINKED_CLUBS_INITIAL') {
        setLinkedClubs(event.clubs);
      } else if (event.type === 'LINKED_CLUB_LINKED') {
        setLinkedClubs((prev) => {
          const exists = prev.some((c) => c.id === event.club.id);
          return exists
            ? prev.map((c) => (c.id === event.club.id ? event.club : c))
            : [event.club, ...prev];
        });
      } else if (event.type === 'LINKED_CLUB_UPDATED' || event.type === 'LINKED_CLUB_CHECKED') {
        setLinkedClubs((prev) => prev.map((c) => (c.id === event.club.id ? event.club : c)));
      } else if (event.type === 'LINKED_CLUB_REMOVED') {
        setLinkedClubs((prev) => prev.filter((c) => c.id !== event.clubId));
      }
    });

    return () => {
      mounted = false;
      window.clearInterval(livePollTimer);
      window.removeEventListener('focus', handleSyncMatches);
      document.removeEventListener('visibilitychange', handleSyncMatches);
      unsub();
      unsubBoards();
      unsubDb();
      unsubFn();
      disconnectLinked();
    };
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const liveMatches = useMemo(
    () =>
      matches
        .filter((m) => isMatchActivelyLive(m))
        .sort((a, b) => {
          const aTs = new Date(a.lastUpdated || a.date || 0).getTime() || 0;
          const bTs = new Date(b.lastUpdated || b.date || 0).getTime() || 0;
          return bTs - aTs;
        }),
    [matches],
  );

  const headingLiveBoxes = useMemo(() => {
    const localItems = liveMatches.map((m) => {
      const inn1 = m.innings1 || (m as any).innings?.[0];
      const inn2 = m.innings2 || (m as any).innings?.[1];
      const teamAName = m.teamA?.teamName || (m.teamA as any)?.name || 'Team A';
      const teamBName = m.teamB?.teamName || (m.teamB as any)?.name || 'Team B';
      const scoreA = inn1 ? `${inn1.totalRuns}/${inn1.wickets} (${inn1.oversBowled || '0.0'})` : 'Yet to bat';
      const scoreB = inn2 ? `${inn2.totalRuns}/${inn2.wickets} (${inn2.oversBowled || '0.0'})` : 'Yet to bat';
      const statusLabel =
        m.status === 'Innings Break' ? 'Break' : m.status === 'Toss' ? 'Toss' : 'LIVE';
      const detail = [m.format || 'T20', m.venue].filter(Boolean).join(' · ');
      return {
        id: `local:${m.id}`,
        statusLabel,
        detail,
        teamAName,
        teamBName,
        scoreA,
        scoreB,
        note: '',
        onClick: () => onViewPublicScoreboard(m.id),
      };
    });

    const linkedItems = linkedClubs.flatMap((club) =>
      (club.matches || [])
        .filter((cm) => cm.status === 'Live')
        .map((cm) => ({
          id: `linked:${club.id}:${cm.id}`,
          statusLabel: 'LIVE',
          detail: [cm.format, cm.venue].filter(Boolean).join(' · ') || club.clubName,
          teamAName: cm.teamA,
          teamBName: cm.teamB,
          scoreA: cm.scoreA || 'Live',
          scoreB: cm.scoreB || '—',
          note: cm.resultText || club.clubName,
          onClick: () => onNavigateToLinkedClubs?.(),
        })),
    );

    return [...localItems, ...linkedItems];
  }, [liveMatches, linkedClubs, onViewPublicScoreboard, onNavigateToLinkedClubs]);
  const upcomingMatches = matches
    .filter((m) => m.status === 'Fixture' && !isMatchActivelyLive(m))
    .slice(0, 4);
  const recentCompletedMatches = matches
    .filter((m) => m.status === 'Completed' || m.status === 'Abandoned')
    .slice(0, 4);
  const activeCompetitions = tournaments.slice(0, 4);
  const activeBoards = useMemo(() => boardsList.slice(0, 3), [boardsList]);

  const boardSlides = useMemo(() => {
    const registered = buildBoardShowcaseSlides({
      boards: boardsList,
      teams: boardTeams,
      players: boardPlayers,
      officials: boardOfficials,
      competitions: boardCompetitions,
    });
    const linked = buildLinkedClubBoardSlides(linkedClubs);
    return [...registered, ...linked];
  }, [boardsList, boardTeams, boardPlayers, boardOfficials, boardCompetitions, linkedClubs]);

  const showcaseFilterSources = useMemo(() => {
    const activeBoards = boardsList
      .filter((b) => b && b.status !== 'INACTIVE')
      .map((b) => ({ id: b.id, name: b.name, status: b.status }));
    const activeLinked = linkedClubs
      .filter((c) => c && c.players && c.players.some((p) => (p.runs ?? 0) > 0 || (p.wickets ?? 0) > 0 || (p.catches ?? 0) > 0))
      .map((c) => ({ id: `linked:${c.id}`, name: c.clubName, status: 'ACTIVE' }));
    return [...activeBoards, ...activeLinked];
  }, [boardsList, linkedClubs]);

  const topPerformerSlides = useMemo(() => {
    const isLinkedOnlyFilter = selectedBoardFilter.startsWith('linked:');
    const boardPerf = isLinkedOnlyFilter
      ? []
      : buildTopPerformerShowcaseSlides({
          boards: boardsList,
          players: boardPlayers,
          teams: boardTeams,
          selectedBoardId: selectedBoardFilter,
        });
    const linkedPerf =
      selectedBoardFilter !== 'ALL' && !isLinkedOnlyFilter
        ? []
        : buildLinkedClubPerformerSlides({
            clubs: linkedClubs,
            selectedFilter: selectedBoardFilter,
            maxPerDiscipline: 5,
          });
    return [...boardPerf, ...linkedPerf];
  }, [boardsList, boardPlayers, boardTeams, linkedClubs, selectedBoardFilter]);

  const officialSlides = useMemo(
    () =>
      selectedBoardFilter.startsWith('linked:')
        ? []
        : buildOfficialShowcaseSlides({
            boards: boardsList,
            officials: boardOfficials,
            selectedBoardId: selectedBoardFilter,
          }),
    [boardsList, boardOfficials, selectedBoardFilter],
  );

  const mergedBoardsCount = boardsList.length;
  const mergedPlayersCount = Math.max(playersCount, boardPlayers.length);

  // Organized Functions Catalog — filtered by AppFunctions state AND RBAC role separation
  const organizedFunctions = useMemo(() => {
    const catalog: HomeFunctionCard[] = [
      // 1. Matches & Live Scoring
      {
        id: 'start_match',
        target: 'live_match',
        category: 'matches',
        title: 'Start Live Match',
        subtitle: 'New match & ball-by-ball scoring',
        accentClass: 'hover:border-rose-400/50',
        iconBgClass: 'bg-rose-500/15 text-rose-400 border-rose-400/30',
        icon: <Play className="w-5 h-5 fill-current" />,
        onClick: onOpenCreateMatch,
      },
      {
        id: 'matches_center',
        target: 'matches',
        category: 'matches',
        title: 'Matches Center',
        subtitle: 'Live, upcoming & completed matches',
        accentClass: 'hover:border-cyan-400/50',
        iconBgClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-400/30',
        icon: <Radio className="w-5 h-5" />,
        onClick: onNavigateToMatches,
      },
      // 2. Tournaments, Leagues, Teams & Boards
      {
        id: 'tournaments_hub',
        target: 'tournaments',
        category: 'leagues',
        title: 'Leagues & Points Table',
        subtitle: 'Tournaments, standings & NRR',
        accentClass: 'hover:border-amber-400/50',
        iconBgClass: 'bg-amber-500/15 text-amber-400 border-amber-400/30',
        icon: <Trophy className="w-5 h-5" />,
        onClick: onNavigateToCompetitions,
      },
      {
        id: 'create_tournament',
        target: 'tournaments',
        category: 'leagues',
        title: 'New Tournament',
        subtitle: 'Create tournament & fixtures',
        accentClass: 'hover:border-amber-400/50',
        iconBgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
        icon: <Plus className="w-5 h-5" />,
        onClick: onOpenCreateTournament,
      },
      {
        id: 'create_league',
        target: 'tournaments',
        category: 'leagues',
        title: 'Create League',
        subtitle: 'Multi-division cricket league',
        accentClass: 'hover:border-sky-400/50',
        iconBgClass: 'bg-sky-500/15 text-sky-400 border-sky-400/30',
        icon: <Layers className="w-5 h-5" />,
        onClick: onOpenCreateLeague,
      },
      {
        id: 'register_team',
        target: 'modal:register_team',
        category: 'leagues',
        title: 'Teams & Squads',
        subtitle: 'Team registration & squad lists',
        accentClass: 'hover:border-emerald-400/50',
        iconBgClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30',
        icon: <Users className="w-5 h-5" />,
        onClick: onOpenRegisterTeam,
      },
      {
        id: 'cricket_boards',
        target: 'boards',
        category: 'leagues',
        title: 'Clubs & Boards',
        subtitle: 'Cricket boards & registered clubs',
        accentClass: 'hover:border-emerald-400/50',
        iconBgClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
        icon: <Building className="w-5 h-5" />,
        onClick: onNavigateToBoards,
      },
      {
        id: 'linked_clubs',
        target: 'linked_clubs',
        category: 'leagues',
        title: 'Linked Clubs',
        subtitle: 'Real-time external club mirrors',
        accentClass: 'hover:border-cyan-400/60',
        iconBgClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
        icon: <Link2 className="w-5 h-5" />,
        onClick: onNavigateToLinkedClubs || onNavigateToBoards,
      },
      // 3. My Cricket, Academy & Training
      {
        id: 'my_cricket',
        target: 'my_cricket',
        category: 'academy',
        title: 'My Cricket & Stats',
        subtitle: 'Personal records & career profile',
        accentClass: 'hover:border-cyan-400/50',
        iconBgClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
        icon: <Award className="w-5 h-5" />,
        onClick: onNavigateToMyCricket,
      },
      {
        id: 'players_registry',
        target: 'players',
        category: 'academy',
        title: 'Players Directory',
        subtitle: 'Player profiles & performance cards',
        accentClass: 'hover:border-sky-400/50',
        iconBgClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
        icon: <Users className="w-5 h-5" />,
        onClick: onNavigateToPlayers || onNavigateToMyCricket,
      },
      {
        id: 'training_sessions',
        target: 'sessions',
        category: 'academy',
        title: 'Training Sessions',
        subtitle: 'Practice nets & skill drills',
        accentClass: 'hover:border-emerald-400/50',
        iconBgClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30',
        icon: <CalendarDays className="w-5 h-5" />,
        onClick: onNavigateToSessions || onNavigateToMyCricket,
      },
      {
        id: 'plans_targets',
        target: 'plans',
        category: 'academy',
        title: 'Targets & Bowling Plans',
        subtitle: 'Skill targets & improvement plans',
        accentClass: 'hover:border-amber-400/50',
        iconBgClass: 'bg-amber-500/15 text-amber-400 border-amber-400/30',
        icon: <Target className="w-5 h-5" />,
        onClick: onNavigateToPlans || onNavigateToMyCricket,
      },
      {
        id: 'ai_coach',
        target: 'ai_coach',
        category: 'academy',
        title: 'Coach Lab & Analysis',
        subtitle: 'Bowling & batting technique analysis',
        accentClass: 'hover:border-teal-400/50',
        iconBgClass: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
        icon: <Activity className="w-5 h-5" />,
        onClick: onNavigateToAiCoach || onNavigateToMyCricket,
      },
      {
        id: 'live_ads',
        target: 'advertising',
        category: 'academy',
        title: 'Sponsor & Ad Hub',
        subtitle: 'Sponsorships & live broadcast ads',
        accentClass: 'hover:border-amber-400/50',
        iconBgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
        icon: <Sparkles className="w-5 h-5" />,
        onClick: onNavigateToAdvertising || onNavigateToMatches,
      },
      // 4. App Admin Controls (Strictly Visible Only to App Admin)
      ...(userIsAdmin
        ? [
            {
              id: 'admin_hub',
              target: 'admin_hub',
              category: 'admin' as const,
              title: 'App Admin System',
              subtitle: 'Unified platform admin console',
              accentClass: 'hover:border-emerald-400/60',
              iconBgClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
              icon: <ShieldCheck className="w-5 h-5" />,
              adminOnly: true,
              onClick: onNavigateToAdminHub || onNavigateToAppFunctions || (() => {}),
            },
            {
              id: 'broadcast_center',
              target: 'broadcast_center',
              category: 'admin' as const,
              title: 'Broadcast Studio',
              subtitle: 'OBS / vMix live graphics overlay',
              accentClass: 'hover:border-rose-400/50',
              iconBgClass: 'bg-rose-500/15 text-rose-400 border-rose-400/30',
              icon: <Tv className="w-5 h-5" />,
              adminOnly: true,
              onClick: onNavigateToBroadcast || onNavigateToMatches,
            },
            {
              id: 'app_functions_control',
              target: 'app_functions',
              category: 'admin' as const,
              title: 'Functions Control',
              subtitle: 'Manage, toggle & organize modules',
              accentClass: 'hover:border-emerald-400/50',
              iconBgClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30',
              icon: <SlidersHorizontal className="w-5 h-5" />,
              adminOnly: true,
              onClick: onNavigateToAppFunctions || (() => {}),
            },
            {
              id: 'ai_command_center',
              target: 'ai_command_center',
              category: 'admin' as const,
              title: 'AI Command Center',
              subtitle: 'Architecture & system diagnostics',
              accentClass: 'hover:border-cyan-400/50',
              iconBgClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-400/30',
              icon: <Terminal className="w-5 h-5" />,
              adminOnly: true,
              onClick: onNavigateToAiCommand || (() => {}),
            },
            {
              id: 'architecture_3d',
              target: 'architecture_3d',
              category: 'admin' as const,
              title: '3D Architecture Lab',
              subtitle: 'Live workflow, overloads & weak pinpoint',
              accentClass: 'hover:border-sky-400/60',
              iconBgClass: 'bg-sky-500/15 text-sky-400 border-sky-400/30',
              icon: <Cpu className="w-5 h-5" />,
              adminOnly: true,
              onClick: onNavigateToArchitecture3D || (() => {}),
            },
            {
              id: 'security_center',
              target: 'modal:security',
              category: 'admin' as const,
              title: 'Security & RBAC',
              subtitle: 'Users, sessions & audit logs',
              accentClass: 'hover:border-cyan-400/50',
              iconBgClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
              icon: <ShieldCheck className="w-5 h-5" />,
              adminOnly: true,
              onClick: onOpenSecurityCenter || (() => {}),
            },
            {
              id: 'payments_hub',
              target: 'modal:payments',
              category: 'admin' as const,
              title: 'Payments & Plans',
              subtitle: 'Pro plans & payment operations',
              accentClass: 'hover:border-amber-400/50',
              iconBgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
              icon: <CreditCard className="w-5 h-5" />,
              adminOnly: true,
              onClick: onOpenPayments || (() => {}),
            },
            {
              id: 'theme_manager',
              target: 'modal:themes',
              category: 'admin' as const,
              title: 'Stadium Themes',
              subtitle: 'Global app colors & appearance',
              accentClass: 'hover:border-emerald-400/50',
              iconBgClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
              icon: <Palette className="w-5 h-5" />,
              adminOnly: true,
              onClick: onOpenThemeManager || (() => {}),
            },
          ]
        : []),
    ];

    const filtered = catalog
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (item.adminOnly && !userIsAdmin) return false;
        if (!isTargetActive(item.target)) return false;
        if (!canAccessFunctionTarget(user, item.target).allowed) return false;
        return functionCategory === 'all' || item.category === functionCategory;
      })
      .sort((a, b) => {
        const orderA = appFunctionsService.getFunctionByViewTarget(a.item.target)?.order ?? (1000 + a.idx);
        const orderB = appFunctionsService.getFunctionByViewTarget(b.item.target)?.order ?? (1000 + b.idx);
        if (orderA !== orderB) return orderA - orderB;
        return a.idx - b.idx;
      })
      .map(({ item }) => item);

    return filtered;
  }, [
    user,
    userIsAdmin,
    functionCategory,
    fnRevision,
    onOpenCreateMatch,
    onNavigateToMatches,
    onNavigateToCompetitions,
    onOpenCreateTournament,
    onOpenCreateLeague,
    onOpenRegisterTeam,
    onNavigateToBoards,
    onNavigateToMyCricket,
    onNavigateToPlayers,
    onNavigateToSessions,
    onNavigateToPlans,
    onNavigateToAiCoach,
    onNavigateToAdvertising,
    onNavigateToBroadcast,
    onNavigateToAppFunctions,
    onNavigateToAiCommand,
    onOpenSecurityCenter,
    onOpenPayments,
    onOpenThemeManager,
    onNavigateToAdminHub,
  ]);

  const categoryTabs: { id: FunctionCategoryFilter; label: string }[] = [
    { id: 'all', label: 'All Functions' },
    { id: 'matches', label: 'Matches & Scoring' },
    { id: 'leagues', label: 'Leagues & Clubs' },
    { id: 'academy', label: 'My Cricket & Training' },
    ...(userIsAdmin ? [{ id: 'admin' as const, label: 'Admin Studio' }] : []),
  ];

  const firstName = user?.name ? user.name.split(' ')[0] : 'Player';

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-7">
      {/* ==================== 1. STADIUM HERO + KPI STRIP ==================== */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-[#04091A] shadow-2xl">
        {/* Background Stadium Visual */}
        {!heroImgError ? (
          <img
            src={heroStadiumImg}
            alt="CricSphere stadium under floodlights"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
        ) : null}

        {/* Measured Contrast Scrim */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 12% 18%, rgba(6, 182, 212, 0.28), transparent 44%), radial-gradient(circle at 86% 24%, rgba(245, 158, 11, 0.22), transparent 42%), linear-gradient(90deg, rgba(4, 9, 26, 0.94) 0%, rgba(4, 9, 26, 0.78) 55%, rgba(4, 9, 26, 0.88) 100%)',
          }}
        />

        <div className="relative z-10 p-4 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-5 lg:gap-6">
          <div className={`${boardSlides.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-2.5 sm:space-y-3 min-w-0`}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-cyan-300">
              <span>{getGreeting()}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[180px] sm:max-w-none">{user?.organization || 'CricSphere'}</span>
              {user?.localMobile && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-emerald-300 tabular-nums">{user.localMobile}</span>
                </>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
              Welcome, {firstName}
            </h1>

            <p className="text-xs sm:text-base font-medium text-emerald-300 leading-relaxed">
              Cricket boards, top performers, board officials, live ball-by-ball scoring &amp; tournaments
            </p>

            {/* Compact Live Match Boxes inside Heading Area — strictly hidden when no match is live */}
            {headingLiveBoxes.length > 0 && (
              <div
                aria-label="Live matches summary"
                className="flex flex-wrap items-stretch gap-2.5 pt-1.5"
              >
                {headingLiveBoxes.map((box, idx) => {
                  const isBreakOrToss = box.statusLabel === 'Break' || box.statusLabel === 'Toss';
                  const palette = isBreakOrToss
                    ? {
                        shell:
                          'border-amber-400/60 shadow-[0_10px_28px_rgba(245,158,11,0.22)] hover:border-amber-300 hover:shadow-[0_14px_34px_rgba(245,158,11,0.34)]',
                        bg: 'radial-gradient(circle at 90% 10%, rgba(251,191,36,0.28), transparent 52%), linear-gradient(145deg, #211504 0%, #091326 60%, #050a18 100%)',
                        topRail: 'from-amber-400 via-yellow-300 to-orange-400',
                        headerBg: 'bg-amber-950/50 border-amber-400/25',
                        statusText: 'text-amber-300',
                        iconText: 'text-amber-300',
                        monoA: 'bg-amber-400/20 border-amber-300/45 text-amber-200',
                        monoB: 'bg-cyan-400/20 border-cyan-300/45 text-cyan-200',
                        scoreA: 'text-amber-300',
                        scoreB: 'text-cyan-300',
                        ctaText: 'text-amber-200 group-hover:text-white',
                      }
                    : idx % 3 === 1
                    ? {
                        shell:
                          'border-emerald-400/60 shadow-[0_10px_28px_rgba(16,185,129,0.22)] hover:border-emerald-300 hover:shadow-[0_14px_34px_rgba(16,185,129,0.34)]',
                        bg: 'radial-gradient(circle at 90% 10%, rgba(16,185,129,0.30), transparent 52%), linear-gradient(145deg, #04211a 0%, #07162a 60%, #040a18 100%)',
                        topRail: 'from-emerald-400 via-teal-300 to-cyan-400',
                        headerBg: 'bg-emerald-950/55 border-emerald-400/25',
                        statusText: 'text-emerald-300',
                        iconText: 'text-emerald-300',
                        monoA: 'bg-emerald-400/20 border-emerald-300/45 text-emerald-200',
                        monoB: 'bg-amber-400/20 border-amber-300/45 text-amber-200',
                        scoreA: 'text-emerald-300',
                        scoreB: 'text-amber-300',
                        ctaText: 'text-emerald-200 group-hover:text-white',
                      }
                    : idx % 3 === 2
                    ? {
                        shell:
                          'border-sky-400/60 shadow-[0_10px_28px_rgba(56,189,248,0.24)] hover:border-sky-300 hover:shadow-[0_14px_34px_rgba(56,189,248,0.36)]',
                        bg: 'radial-gradient(circle at 90% 10%, rgba(56,189,248,0.30), transparent 52%), radial-gradient(circle at 10% 95%, rgba(217,70,239,0.18), transparent 45%), linear-gradient(145deg, #0c1738 0%, #150e2f 62%, #050a18 100%)',
                        topRail: 'from-sky-400 via-indigo-400 to-fuchsia-400',
                        headerBg: 'bg-sky-950/50 border-sky-400/25',
                        statusText: 'text-sky-300',
                        iconText: 'text-sky-300',
                        monoA: 'bg-sky-400/20 border-sky-300/45 text-sky-200',
                        monoB: 'bg-fuchsia-400/20 border-fuchsia-300/45 text-fuchsia-200',
                        scoreA: 'text-yellow-300',
                        scoreB: 'text-sky-300',
                        ctaText: 'text-sky-200 group-hover:text-white',
                      }
                    : {
                        shell:
                          'border-rose-400/65 shadow-[0_10px_30px_rgba(244,63,94,0.26)] hover:border-rose-300 hover:shadow-[0_14px_36px_rgba(244,63,94,0.38)]',
                        bg: 'radial-gradient(circle at 90% 10%, rgba(244,63,94,0.32), transparent 52%), radial-gradient(circle at 8% 95%, rgba(245,158,11,0.16), transparent 46%), linear-gradient(145deg, #280917 0%, #091229 62%, #050a18 100%)',
                        topRail: 'from-rose-500 via-orange-400 to-amber-300',
                        headerBg: 'bg-rose-950/55 border-rose-400/25',
                        statusText: 'text-rose-200',
                        iconText: 'text-rose-400',
                        monoA: 'bg-amber-400/20 border-amber-300/45 text-amber-200',
                        monoB: 'bg-cyan-400/20 border-cyan-300/45 text-cyan-200',
                        scoreA: 'text-amber-300',
                        scoreB: 'text-cyan-300',
                        ctaText: 'text-rose-200 group-hover:text-white',
                      };

                  const getMono = (name: string) => {
                    const parts = String(name || 'TM').trim().split(/\s+/).filter(Boolean);
                    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
                    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
                  };

                  return (
                    <button
                      key={box.id}
                      type="button"
                      onClick={box.onClick}
                      style={{ background: palette.bg }}
                      className={`group relative overflow-hidden w-full sm:w-auto sm:min-w-[235px] sm:max-w-[330px] text-left rounded-2xl border ${palette.shell} transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between`}
                    >
                      {/* Vibrant Top Accent Rail */}
                      <div
                        className={`h-[3px] w-full bg-gradient-to-r ${palette.topRail}`}
                        aria-hidden="true"
                      />

                      {/* Status Ribbon */}
                      <div
                        className={`px-3 py-1.5 border-b ${palette.headerBg} flex items-center justify-between gap-2 text-[10px]`}
                      >
                        <span
                          className={`font-black flex items-center gap-1 tracking-wider uppercase shrink-0 ${palette.statusText}`}
                        >
                          <Radio className={`w-3 h-3 shrink-0 ${palette.iconText}`} />
                          <span>{box.statusLabel}</span>
                        </span>
                        {box.detail && (
                          <span className="text-slate-100/90 font-semibold leading-tight break-words text-right">
                            {box.detail}
                          </span>
                        )}
                      </div>

                      {/* Micro Scoreboard Rows */}
                      <div className="px-3 py-2 space-y-1.5 text-[11px] leading-snug tabular-nums">
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className={`w-5 h-5 rounded-md border text-[9px] font-black flex items-center justify-center shrink-0 ${palette.monoA}`}
                              aria-hidden="true"
                            >
                              {getMono(box.teamAName)}
                            </span>
                            <span className="font-extrabold text-white break-words min-w-0">
                              {box.teamAName}
                            </span>
                          </div>
                          <span className={`font-mono font-black text-xs shrink-0 ${palette.scoreA}`}>
                            {box.scoreA}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className={`w-5 h-5 rounded-md border text-[9px] font-black flex items-center justify-center shrink-0 ${palette.monoB}`}
                              aria-hidden="true"
                            >
                              {getMono(box.teamBName)}
                            </span>
                            <span className="font-extrabold text-slate-100 break-words min-w-0">
                              {box.teamBName}
                            </span>
                          </div>
                          <span className={`font-mono font-black text-xs shrink-0 ${palette.scoreB}`}>
                            {box.scoreB}
                          </span>
                        </div>
                      </div>

                      {/* Crisp Footer Note + Action Hint */}
                      <div className="px-3 py-1.5 border-t border-white/10 bg-black/30 flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-200/90 font-medium leading-tight break-words min-w-0">
                          {box.note || 'Tap for live scorecard'}
                        </span>
                        <span className={`font-bold flex items-center gap-0.5 shrink-0 transition-colors ${palette.ctaText}`}>
                          <span>Open</span>
                          <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-1.5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              {isTargetActive('live_match') && (
                <button
                  type="button"
                  onClick={onOpenCreateMatch}
                  className="min-h-[44px] sm:min-h-[48px] px-4 sm:px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm transition flex items-center gap-2 shadow-lg whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Live Match</span>
                </button>
              )}

              {isTargetActive('boards') && (
                <button
                  type="button"
                  onClick={onNavigateToBoards}
                  className="min-h-[44px] sm:min-h-[48px] px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs sm:text-sm transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Explore Boards</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right Real Boards & Linked Clubs Slideshow */}
          {boardSlides.length > 0 && (
            <div className="lg:col-span-5 w-full min-w-0">
              <HeroBoardsSlider
                boardSlides={boardSlides}
                onSelectBoard={onSelectBoard}
                onNavigateToLinkedClubs={onNavigateToLinkedClubs}
                canOpenBoards={isTargetActive('boards')}
                slidePreset={slidePreset}
              />
            </div>
          )}
        </div>

        {/* Unified 4-Column Stadium KPI Strip */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 border-t border-white/10 bg-[#071128]/90">
          <button
            type="button"
            onClick={onNavigateToMatches}
            className="p-3.5 sm:p-4 text-left hover:bg-white/5 transition flex items-center justify-between gap-2 min-w-0 border-b border-r sm:border-b-0 border-white/10"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400 truncate">Live Matches</div>
              <div className="text-lg sm:text-2xl font-extrabold text-rose-400 tabular-nums mt-0.5">
                {liveMatches.length}
              </div>
            </div>
            <Radio className="w-4 h-4 text-rose-400/80 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onNavigateToCompetitions}
            className="p-3.5 sm:p-4 text-left hover:bg-white/5 transition flex items-center justify-between gap-2 min-w-0 border-b sm:border-b-0 sm:border-r border-white/10"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400 truncate">Tournaments &amp; Leagues</div>
              <div className="text-lg sm:text-2xl font-extrabold text-amber-400 tabular-nums mt-0.5">
                {tournaments.length + leagues.length}
              </div>
            </div>
            <Trophy className="w-4 h-4 text-amber-400/80 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenRegisterTeam}
            className="p-3.5 sm:p-4 text-left hover:bg-white/5 transition flex items-center justify-between gap-2 min-w-0 border-r border-white/10"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400 truncate">Teams &amp; Clubs</div>
              <div className="text-lg sm:text-2xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
                {Math.max(teams.length, boardTeams.length)}
              </div>
            </div>
            <Users className="w-4 h-4 text-emerald-400/80 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onNavigateToMyCricket}
            className="p-3.5 sm:p-4 text-left hover:bg-white/5 transition flex items-center justify-between gap-2 min-w-0"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400 truncate">Players &amp; Boards</div>
              <div className="text-lg sm:text-2xl font-extrabold text-cyan-400 tabular-nums mt-0.5">
                {mergedPlayersCount + mergedBoardsCount}
              </div>
            </div>
            <Award className="w-4 h-4 text-cyan-400/80 shrink-0" />
          </button>
        </div>
      </section>

      {/* ==================== 1A. LIVE MATCHES LIST (ALL USER-CREATED MATCHES + ADMIN CONTROLS) ==================== */}
      {liveMatches.length > 0 && (
        <section
          aria-label="Live Matches"
          className="rounded-3xl border border-rose-500/35 cs-panel p-4 sm:p-6 space-y-4 shadow-[0_20px_54px_rgba(2,6,23,0.55)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
                <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
                  <span>Live Matches</span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-black tabular-nums">
                    {liveMatches.length}
                  </span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-300">
                  Real-time user &amp; board matches with live ball-by-ball scoring
                </p>
              </div>
            </div>

            {isTargetActive('matches') && (
              <button
                type="button"
                onClick={onNavigateToMatches}
                className="text-xs font-bold text-rose-300 hover:text-rose-200 flex items-center gap-1 transition whitespace-nowrap"
              >
                <span>Open Match Center</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {matchActionError && (
            <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200">
              {matchActionError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {liveMatches.map((m) => {
              const inn1 = m.innings1 || (m as any).innings?.[0];
              const inn2 = m.innings2 || (m as any).innings?.[1];
              const teamAName = m.teamA?.teamName || (m.teamA as any)?.name || 'Team A';
              const teamBName = m.teamB?.teamName || (m.teamB as any)?.name || 'Team B';
              const statusLabel =
                m.status === 'Innings Break'
                  ? 'INNINGS BREAK'
                  : m.status === 'Toss'
                    ? 'TOSS'
                    : 'LIVE';
              const canManage = canManageMatch(m, user);
              const canDelete = canDeleteMatch(user);

              return (
                <div
                  key={m.id}
                  className="rounded-2xl cs-panel-elevated border border-rose-400/35 hover:border-rose-400/60 p-4 flex flex-col justify-between gap-3 transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/40 text-rose-300 font-black tracking-wider uppercase text-[10px] flex items-center gap-1 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                        {statusLabel}
                      </span>
                      <span className="font-semibold text-slate-300 truncate">
                        {[m.format || 'T20', m.venue].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    {(m.ownerName || (userIsAdmin && m.ownerMobile)) && (
                      <span className="text-[10px] font-semibold text-cyan-300 truncate max-w-[210px]">
                        Scorer: {m.ownerName || 'User'}
                        {userIsAdmin && m.ownerMobile ? ` (${m.ownerMobile})` : ''}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 text-sm tabular-nums">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-bold text-white truncate">{teamAName}</span>
                      <span className="font-mono font-black text-amber-300 shrink-0">
                        {inn1 ? `${inn1.totalRuns}/${inn1.wickets}` : '0/0'}
                        <span className="text-[11px] font-normal text-slate-300 ml-1">
                          ({inn1?.oversBowled || '0.0'})
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-bold text-slate-200 truncate">{teamBName}</span>
                      <span className="font-mono font-black text-cyan-300 shrink-0">
                        {inn2 && ((inn2.balls?.length || 0) > 0 || inn2.totalRuns > 0 || inn2.wickets > 0)
                          ? `${inn2.totalRuns}/${inn2.wickets}`
                          : 'Yet to bat'}
                        {inn2 && ((inn2.balls?.length || 0) > 0 || inn2.totalRuns > 0 || inn2.wickets > 0) && (
                          <span className="text-[11px] font-normal text-slate-300 ml-1">
                            ({inn2.oversBowled || '0.0'})
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {m.statusNote && (
                    <div className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                      {m.statusNote}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewPublicScoreboard(m.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Live Scorecard</span>
                      </button>

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => onScoreMatch(m.id)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs transition flex items-center gap-1.5 whitespace-nowrap shadow"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{userIsAdmin ? 'Admin Score' : 'Score Match'}</span>
                        </button>
                      )}
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {confirmDeleteMatchId === m.id && canDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                try {
                                  cricketEngine.deleteMatch(m.id, user);
                                  setConfirmDeleteMatchId(null);
                                  setMatchActionError(null);
                                  refreshData();
                                } catch (err: any) {
                                  setMatchActionError(err?.message || 'Unable to delete match.');
                                  setConfirmDeleteMatchId(null);
                                }
                              }}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[11px] transition whitespace-nowrap"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMatchId(null)}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-[11px] transition whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingMatch(m)}
                              aria-label="Edit live match"
                              title="Edit Match"
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 transition flex items-center justify-center"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMatchId(m.id)}
                                aria-label="Delete live match"
                                title="Delete Match (App Admin Only)"
                                className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 transition flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== 1B. LINKED CLUB TOP 5 SMART SLIDER (IN-FLOW, ZERO OVERLAP) ==================== */}
      {isTargetActive('linked_clubs') && onNavigateToLinkedClubs && (
        <HomeLinkedClubTickerPanel onOpenLinkedClubs={onNavigateToLinkedClubs} />
      )}

      {/* ==================== 2. ORGANIZED CRICKET FUNCTIONS & HUB GRID ==================== */}
      <section className="rounded-3xl border border-white/12 cs-panel p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-[0_20px_54px_rgba(2,6,23,0.6)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-xl font-extrabold text-white tracking-tight">
              Cricket Modules &amp; Functions
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              Quick access to scoring, leagues, teams, player stats &amp; boards
            </p>
          </div>

          {/* Smart Translucent Category Tabs — subtle at rest, crisp on hover/focus/tap */}
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-950/22 border border-white/10 backdrop-blur-md opacity-55 hover:opacity-100 focus-within:opacity-100 active:opacity-100 transition-all duration-300 ease-out overflow-x-auto scrollbar-none max-w-full">
            {categoryTabs.map((tab) => {
              const active = functionCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFunctionCategory(tab.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-400/90 text-slate-950 font-extrabold shadow-[0_2px_12px_rgba(16,185,129,0.28)]'
                      : 'text-slate-200/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {organizedFunctions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-300 border border-dashed border-white/15 rounded-2xl">
            No active modules available in this category right now.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {organizedFunctions.map((fn) => (
              <button
                key={fn.id}
                type="button"
                onClick={fn.onClick}
                className={`group min-h-[70px] sm:min-h-[80px] p-3 sm:p-4 rounded-2xl cs-panel-elevated border border-white/10 ${fn.accentClass} hover:bg-[#162548] hover:-translate-y-0.5 transition-all text-left flex items-center justify-between gap-2 sm:gap-3 min-w-0`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${fn.iconBgClass}`}
                  >
                    {fn.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-extrabold text-white truncate">{fn.title}</div>
                    <div className="text-[10px] sm:text-[11px] text-slate-300 truncate mt-0.5">
                      {fn.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRight className="hidden sm:block w-4 h-4 text-slate-400 group-hover:text-cyan-300 shrink-0 transition-colors" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ==================== 3. FIXTURES, RESULTS & COMPETITIONS / BOARDS ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left 7 Cols: Upcoming Fixtures & Recent Results with Segmented Tabs */}
        <div className="lg:col-span-7 rounded-3xl border border-white/12 cs-panel p-4 sm:p-6 space-y-4 shadow-[0_20px_54px_rgba(2,6,23,0.55)] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-white/10">
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-2xl bg-slate-950/22 border border-white/10 backdrop-blur-md opacity-55 hover:opacity-100 focus-within:opacity-100 active:opacity-100 transition-all duration-300 ease-out">
              <button
                type="button"
                onClick={() => setScheduleTab('upcoming')}
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  scheduleTab === 'upcoming'
                    ? 'bg-cyan-400/90 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-200/85 hover:text-white hover:bg-white/10'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Upcoming<span className="hidden sm:inline"> Fixtures</span> ({upcomingMatches.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleTab('results')}
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  scheduleTab === 'results'
                    ? 'bg-emerald-400/90 text-slate-950 font-extrabold shadow-sm'
                    : 'text-slate-200/85 hover:text-white hover:bg-white/10'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <span className="hidden sm:inline">Recent </span>Results ({recentCompletedMatches.length})
                </span>
              </button>
            </div>

            {isTargetActive('matches') && (
              <button
                type="button"
                onClick={onNavigateToMatches}
                className="text-xs font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 transition whitespace-nowrap ml-auto sm:ml-0"
              >
                <span>All Matches</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {scheduleTab === 'upcoming' ? (
            upcomingMatches.length === 0 ? (
              <div className="py-10 text-center space-y-3 text-xs text-slate-300">
                <p>No upcoming fixtures scheduled yet.</p>
                {isTargetActive('live_match') && (
                  <button
                    type="button"
                    onClick={onOpenCreateMatch}
                    className="min-h-[42px] px-4 py-2 rounded-xl cs-panel-elevated hover:bg-white/10 text-cyan-300 font-bold transition border border-cyan-400/30"
                  >
                    Schedule a Match
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {matchActionError && (
                  <div className="mb-2 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200">
                    {matchActionError}
                  </div>
                )}
                {upcomingMatches.map((m) => (
                  <div key={m.id} className="py-3.5 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-white leading-snug break-words">
                        {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'}{' '}
                        <span className="text-slate-400 font-normal">vs</span>{' '}
                        {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5 leading-snug break-words">
                        {m.format || 'T20'} · {m.venue || 'Sanctioned Ground'} ·{' '}
                        {m.date ? new Date(m.date).toLocaleDateString() : 'Scheduled'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {canManageMatch(m, user) && (
                        confirmDeleteMatchId === m.id && canDeleteMatch(user) ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                try {
                                  cricketEngine.deleteMatch(m.id, user);
                                  setConfirmDeleteMatchId(null);
                                  setMatchActionError(null);
                                } catch (err: any) {
                                  setMatchActionError(err?.message || 'Unable to delete match.');
                                  setConfirmDeleteMatchId(null);
                                }
                              }}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[11px] transition whitespace-nowrap"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMatchId(null)}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-[11px] transition whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingMatch(m)}
                              aria-label="Edit scheduled match"
                              title="Edit Match"
                              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 transition flex items-center justify-center"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {canDeleteMatch(user) && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMatchId(m.id)}
                                aria-label="Delete scheduled match"
                                title="Delete Match (App Admin Only)"
                                className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 transition flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => onScoreMatch(m.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-400 hover:text-slate-950 text-white font-bold text-xs transition flex items-center gap-1.5 shrink-0 whitespace-nowrap border border-white/10"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : recentCompletedMatches.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-300">
              Completed match results will appear here automatically after matches finish.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {recentCompletedMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onViewPublicScoreboard(m.id)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 text-left flex items-center justify-between gap-3 hover:bg-white/[0.04] rounded-xl px-2 transition"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">
                      {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'} vs{' '}
                      {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                    </div>
                    <div className="text-xs text-emerald-300 font-semibold mt-0.5 truncate">
                      {m.result?.summaryText || (m as any).resultSummary || m.statusNote || m.status}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-cyan-300 shrink-0 whitespace-nowrap">
                    Scorecard →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right 5 Cols: Active Competitions & Cricket Boards */}
        <div className="lg:col-span-5 rounded-3xl border border-white/12 cs-panel p-5 sm:p-6 space-y-5 shadow-[0_20px_54px_rgba(2,6,23,0.55)]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Competitions &amp; Boards</span>
            </h3>
            {isTargetActive('tournaments') && (
              <button
                type="button"
                onClick={onNavigateToCompetitions}
                className="text-xs font-bold text-cyan-300 hover:text-cyan-200 transition whitespace-nowrap"
              >
                Open All
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-800/80">
            {activeCompetitions.length === 0 ? (
              <div className="py-5 text-xs text-slate-400 text-center">
                No active tournaments yet. Create a tournament to manage pools and points tables.
              </div>
            ) : (
              activeCompetitions.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTournament(t.id)}
                  className="w-full py-3 first:pt-0 text-left flex items-center justify-between gap-2 hover:bg-white/[0.02] transition"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">{t.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {t.teamIds?.length || 0} Teams · {t.format}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                </button>
              ))
            )}
          </div>

          {activeBoards.length > 0 && isTargetActive('boards') && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Cricket Boards &amp; Clubs</span>
                <button
                  type="button"
                  onClick={onNavigateToBoards}
                  className="text-emerald-400 hover:text-emerald-300 transition"
                >
                  Explore →
                </button>
              </div>
              <div className="divide-y divide-slate-800/80">
                {activeBoards.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => onSelectBoard(board.id)}
                    className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:bg-white/[0.02] transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Building className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-semibold text-slate-200 truncate">{board.name}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {isTargetActive('tournaments') && (
            <button
              type="button"
              onClick={onOpenCreateTournament}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-dashed border-amber-500/40 hover:border-amber-400 hover:bg-amber-500/10 text-amber-300 font-semibold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Tournament</span>
            </button>
          )}
        </div>
      </section>

      {/* ==================== 5. REAL TOP PERFORMERS & OFFICIALS SLIDERS ==================== */}
      <HomeShowcaseCarousels
        boards={showcaseFilterSources}
        selectedBoardFilter={selectedBoardFilter}
        onChangeBoardFilter={setSelectedBoardFilter}
        topPerformerSlides={topPerformerSlides}
        officialSlides={officialSlides}
        onSelectBoard={onSelectBoard}
        onSelectPlayer={onSelectPlayer}
        onNavigateToLinkedClubs={onNavigateToLinkedClubs}
        canOpenBoards={isTargetActive('boards')}
        canOpenPlayers={isTargetActive('players') || isTargetActive('my_cricket')}
        slidePreset={slidePreset}
        onChangeSlidePreset={setSlidePreset}
      />
      <EditMatchModal
        match={editingMatch}
        user={user}
        onClose={() => setEditingMatch(null)}
        onSaved={() => {
          setMatchActionError(null);
          refreshData();
        }}
      />
    </div>
  );
};
