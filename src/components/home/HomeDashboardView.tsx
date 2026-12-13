import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  Building,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  ExternalLink,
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
import { cricketEngine } from '../../services/cricketEngine';
import { boardService } from '../../services/boardService';
import { db } from '../../services/db';
import { appFunctionsService } from '../../services/appFunctionsService';
import { canAccessFunctionTarget, isAppAdmin } from '../../utils/rbac';
import {
  buildBoardShowcaseSlides,
  buildOfficialShowcaseSlides,
  buildTopPerformerShowcaseSlides,
} from '../../utils/homeShowcase';
import {
  HeroBoardsSlider,
  HomeShowcaseCarousels,
  loadSavedSlidePreset,
  SlideDesignPreset,
} from './HomeShowcaseCarousels';
import heroStadiumImg from '../../assets/images/crickslab_hero_stadium_1796539309678.jpg';
import scoringArtworkImg from '../../assets/images/crickslab_scoring_artwork_1796539310111.jpg';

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
  const [playersCount, setPlayersCount] = useState(0);
  const [selectedBoardFilter, setSelectedBoardFilter] = useState<string | 'ALL'>('ALL');
  const [slidePreset, setSlidePreset] = useState<SlideDesignPreset>(loadSavedSlidePreset);

  const [functionCategory, setFunctionCategory] = useState<FunctionCategoryFilter>('all');
  const [scheduleTab, setScheduleTab] = useState<'upcoming' | 'results'>('upcoming');
  const [copiedMatchId, setCopiedMatchId] = useState<string | null>(null);
  const [fnRevision, setFnRevision] = useState(0);

  const [heroImgError, setHeroImgError] = useState(false);
  const [scoringImgError, setScoringImgError] = useState(false);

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
    boardService.syncWithServer().catch(() => {});
    const unsub = cricketEngine.subscribe(refreshData);
    const unsubBoards = boardService.subscribe(refreshData);
    const unsubDb = db.subscribe((next) => setPlayersCount((next.players || []).length));
    const unsubFn = appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
    return () => {
      unsub();
      unsubBoards();
      unsubDb();
      unsubFn();
    };
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const liveMatches = matches.filter(
    (m) => m.status === 'Live' || m.status === 'Innings Break' || m.status === 'Toss'
  );
  const upcomingMatches = matches.filter((m) => m.status === 'Fixture').slice(0, 4);
  const recentCompletedMatches = matches
    .filter((m) => m.status === 'Completed' || m.status === 'Abandoned')
    .slice(0, 4);
  const activeCompetitions = tournaments.slice(0, 4);
  const activeBoards = useMemo(() => boardsList.slice(0, 3), [boardsList]);

  const boardSlides = useMemo(
    () =>
      buildBoardShowcaseSlides({
        boards: boardsList,
        teams: boardTeams,
        players: boardPlayers,
        officials: boardOfficials,
        competitions: boardCompetitions,
      }),
    [boardsList, boardTeams, boardPlayers, boardOfficials, boardCompetitions],
  );

  const topPerformerSlides = useMemo(
    () =>
      buildTopPerformerShowcaseSlides({
        boards: boardsList,
        players: boardPlayers,
        teams: boardTeams,
        selectedBoardId: selectedBoardFilter,
      }),
    [boardsList, boardPlayers, boardTeams, selectedBoardFilter],
  );

  const officialSlides = useMemo(
    () =>
      buildOfficialShowcaseSlides({
        boards: boardsList,
        officials: boardOfficials,
        selectedBoardId: selectedBoardFilter,
      }),
    [boardsList, boardOfficials, selectedBoardFilter],
  );

  const mergedBoardsCount = boardsList.length;
  const mergedPlayersCount = Math.max(playersCount, boardPlayers.length);

  const handleCopyLink = (mId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?view=live_match&matchId=${mId}&public=true`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedMatchId(mId);
    setTimeout(() => setCopiedMatchId(null), 2000);
  };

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
          <div className="lg:col-span-7 space-y-2.5 sm:space-y-3 min-w-0">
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

          {/* Right Cricket Boards Slideshow */}
          <div className="lg:col-span-5 w-full min-w-0">
            <HeroBoardsSlider
              boardSlides={boardSlides}
              onSelectBoard={onSelectBoard}
              onNavigateToBoards={onNavigateToBoards}
              onNavigateToMatches={onNavigateToMatches}
              canOpenBoards={isTargetActive('boards')}
              canOpenMatches={isTargetActive('matches')}
              slidePreset={slidePreset}
            />
          </div>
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

      {/* ==================== 2. ORGANIZED CRICKET FUNCTIONS & HUB GRID ==================== */}
      <section className="rounded-3xl border border-slate-800 bg-[#071128]/90 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-800/90">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-xl font-bold text-white">
              Cricket Modules &amp; Functions
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Quick access to scoring, leagues, teams, player stats &amp; boards
            </p>
          </div>

          {/* Interactive Category Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#04091A] border border-slate-800 overflow-x-auto scrollbar-none max-w-full">
            {categoryTabs.map((tab) => {
              const active = functionCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFunctionCategory(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {organizedFunctions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400 border border-dashed border-slate-800 rounded-2xl">
            No active modules available in this category right now.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {organizedFunctions.map((fn) => (
              <button
                key={fn.id}
                type="button"
                onClick={fn.onClick}
                className={`group min-h-[68px] sm:min-h-[78px] p-3 sm:p-4 rounded-2xl bg-[#0B1733]/90 border border-slate-800 ${fn.accentClass} hover:bg-[#0F1F44] transition text-left flex items-center justify-between gap-2 sm:gap-3 min-w-0`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${fn.iconBgClass}`}
                  >
                    {fn.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold text-white truncate">{fn.title}</div>
                    <div className="text-[10px] sm:text-[11px] text-slate-400 truncate mt-0.5">
                      {fn.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRight className="hidden sm:block w-4 h-4 text-slate-500 group-hover:text-cyan-300 shrink-0 transition-colors" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ==================== 3. LIVE MATCH CENTER ==================== */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Live Match Center
            </h2>
            <p className="text-xs text-slate-400">
              {liveMatches.length > 0
                ? `${liveMatches.length} active match(es) streaming scores live`
                : 'Real-time scorecards & ball-by-ball console'}
            </p>
          </div>
          {isTargetActive('matches') && (
            <button
              type="button"
              onClick={onNavigateToMatches}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-cyan-300 hover:text-cyan-200 hover:bg-slate-800/70 flex items-center gap-1 transition whitespace-nowrap shrink-0"
            >
              <span>View All Matches</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {liveMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveMatches.map((m) => {
              const inn1 = m.innings1 || (m as any).innings?.[0];
              const inn2 = m.innings2 || (m as any).innings?.[1];
              const teamAName = m.teamA?.teamName || (m.teamA as any)?.name || 'Team A';
              const teamBName = m.teamB?.teamName || (m.teamB as any)?.name || 'Team B';
              return (
                <div
                  key={m.id}
                  className="rounded-3xl border border-rose-500/35 bg-gradient-to-br from-[#0B1733] via-[#071128] to-rose-950/25 p-5 shadow-xl space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-rose-400 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5" />
                      <span>LIVE MATCH</span>
                    </span>
                    <span className="text-slate-400 font-mono text-[11px] truncate">
                      {m.format || 'T20'} · {m.venue || 'Stadium Ground'}
                    </span>
                  </div>

                  <div className="space-y-2.5 py-1">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {teamAName.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-bold text-sm sm:text-base text-white truncate">{teamAName}</span>
                      </div>
                      <span className="font-mono font-extrabold text-base text-amber-300 tabular-nums shrink-0">
                        {inn1 ? `${inn1.totalRuns}/${inn1.wickets} (${inn1.oversBowled || '0.0'})` : 'Yet to bat'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/35 text-cyan-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {teamBName.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-bold text-sm sm:text-base text-white truncate">{teamBName}</span>
                      </div>
                      <span className="font-mono font-extrabold text-base text-cyan-300 tabular-nums shrink-0">
                        {inn2 ? `${inn2.totalRuns}/${inn2.wickets} (${inn2.oversBowled || '0.0'})` : 'Yet to bat'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onScoreMatch(m.id)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Open Scoring Console</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewPublicScoreboard(m.id)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition whitespace-nowrap"
                      >
                        Scorecard
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(m.id)}
                        aria-label="Copy public match link"
                        className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
                      >
                        {copiedMatchId === m.id ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <ExternalLink className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch rounded-3xl border border-slate-800 bg-[#071128] overflow-hidden shadow-xl">
            <div className="md:col-span-5 relative min-h-[190px] bg-[#04091A]">
              {!scoringImgError ? (
                <img
                  src={scoringArtworkImg}
                  alt="Colorful cricket LED stumps and match ball"
                  referrerPolicy="no-referrer"
                  onError={() => setScoringImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-[#071128] to-cyan-950 flex items-center justify-center">
                  <Radio className="w-10 h-10 text-emerald-400" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#071128]/70 pointer-events-none" />
            </div>

            <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-center space-y-3">
              <div className="text-xs font-bold text-emerald-400">Live Scoring</div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                No Match Live Right Now
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                No matches are live right now. Start a new match for instant ball-by-ball scoring, live commentary, and a shareable public scorecard link.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                {isTargetActive('live_match') && (
                  <button
                    type="button"
                    onClick={onOpenCreateMatch}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm transition flex items-center gap-2 whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start New Match</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ==================== 4. FIXTURES, RESULTS & COMPETITIONS / BOARDS ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left 7 Cols: Upcoming Fixtures & Recent Results with Segmented Tabs */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-800 bg-[#071128] p-4 sm:p-6 space-y-4 shadow-xl min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-800">
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-xl bg-[#04091A] border border-slate-800">
              <button
                type="button"
                onClick={() => setScheduleTab('upcoming')}
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  scheduleTab === 'upcoming'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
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
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  scheduleTab === 'results'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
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
                className="text-xs font-semibold text-slate-300 hover:text-cyan-300 flex items-center gap-1 transition whitespace-nowrap ml-auto sm:ml-0"
              >
                <span>All Matches</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {scheduleTab === 'upcoming' ? (
            upcomingMatches.length === 0 ? (
              <div className="py-10 text-center space-y-3 text-xs text-slate-400">
                <p>No upcoming fixtures scheduled yet.</p>
                {isTargetActive('live_match') && (
                  <button
                    type="button"
                    onClick={onOpenCreateMatch}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold transition"
                  >
                    Schedule a Match
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {upcomingMatches.map((m) => (
                  <div key={m.id} className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">
                        {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'}{' '}
                        <span className="text-slate-500 font-normal">vs</span>{' '}
                        {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 truncate">
                        {m.format || 'T20'} · {m.venue || 'Sanctioned Ground'} ·{' '}
                        {m.date ? new Date(m.date).toLocaleDateString() : 'Scheduled'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onScoreMatch(m.id)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-100 font-bold text-xs transition flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start</span>
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : recentCompletedMatches.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Completed match results will appear here automatically after matches finish.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {recentCompletedMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onViewPublicScoreboard(m.id)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 text-left flex items-center justify-between gap-3 hover:bg-white/[0.02] transition"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">
                      {m.teamA?.teamName || (m.teamA as any)?.name || 'Team A'} vs{' '}
                      {m.teamB?.teamName || (m.teamB as any)?.name || 'Team B'}
                    </div>
                    <div className="text-xs text-emerald-400 font-medium mt-0.5 truncate">
                      {m.result?.summaryText || (m as any).resultSummary || m.statusNote || m.status}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-cyan-300 shrink-0 whitespace-nowrap">
                    Scorecard →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right 5 Cols: Active Competitions & Cricket Boards */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-800 bg-[#071128] p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Competitions &amp; Boards</span>
            </h3>
            {isTargetActive('tournaments') && (
              <button
                type="button"
                onClick={onNavigateToCompetitions}
                className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition whitespace-nowrap"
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

      {/* ==================== 5. TOP PERFORMERS & OFFICIALS SLIDERS ==================== */}
      <HomeShowcaseCarousels
        boards={boardsList}
        selectedBoardFilter={selectedBoardFilter}
        onChangeBoardFilter={setSelectedBoardFilter}
        topPerformerSlides={topPerformerSlides}
        officialSlides={officialSlides}
        onSelectBoard={onSelectBoard}
        onSelectPlayer={onSelectPlayer}
        onNavigateToBoards={onNavigateToBoards}
        onNavigateToPlayers={onNavigateToPlayers || onNavigateToMyCricket}
        onNavigateToCompetitions={onNavigateToCompetitions}
        onNavigateToMatches={onNavigateToMatches}
        onOpenCreateMatch={onOpenCreateMatch}
        canOpenBoards={isTargetActive('boards')}
        canOpenPlayers={isTargetActive('players') || isTargetActive('my_cricket')}
        canOpenCompetitions={isTargetActive('tournaments')}
        canOpenMatches={isTargetActive('matches')}
        canOpenLiveMatch={isTargetActive('live_match')}
        slidePreset={slidePreset}
        onChangeSlidePreset={setSlidePreset}
      />
    </div>
  );
};
