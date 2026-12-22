import React, { useMemo, useState } from 'react';
import {
  CricketMatch,
  MatchInnings,
  InningsBatsman,
  InningsBowler,
} from '../../types';
import {
  ArrowRightLeft,
  Users,
  Shield,
  UserX,
  Share2,
  FileText,
  BarChart2,
  Info,
  X,
  RotateCw,
  Minimize2,
  Palette,
  Check,
  UserPlus,
  Compass,
  RefreshCw,
  Settings,
  Pencil,
  SlidersHorizontal,
  ChevronUp,
} from 'lucide-react';
import { CurrentOverDisplayPreset } from '../broadcast/graphics/CurrentOverDisplay';
import { cricketEngine } from '../../services/cricketEngine';
import { Back3DButton } from '../common/Back3DButton';
import { ScoringWagonWheel } from './CrickslabWagonWheel';
import { formatDeliveryBadge } from '../../utils/deliveryNotation';

export type ExtraType = 'wide' | 'noBall' | 'noball' | 'bye' | 'legBye' | 'legbye' | 'penalty';

export type ScoringThemeId =
  | 'pro_international'
  | 'pro_daylight'
  | 'classic'
  | 'broadcast'
  | 'clean'
  | 'green'
  | 'dark'
  | 'night'
  | 'premium'
  | 'stadium'
  | 'international'
  | 'minimal';

export interface ScoringThemeDefinition {
  id: ScoringThemeId;
  name: string;
  tagline: string;
  badge: string;
  isLight?: boolean;
  bgClass: string;
  navClass: string;
  scoreStripClass: string;
  playerBoxClass: string;
  tableHeaderClass: string;
  strikerRowClass: string;
  overStripClass: string;
  keypadBoxClass: string;
  btnRoundClass: string;
  btnNumberClass: string;
  btnFourClass: string;
  btnSixClass: string;
  scoreColor: string;
  wicketColor: string;
  oversColor: string;
  overPreset: CurrentOverDisplayPreset;
}

export const SCORING_THEMES: Record<ScoringThemeId, ScoringThemeDefinition> = {
  pro_international: {
    id: 'pro_international',
    name: 'ScoreKeeper Clean',
    tagline: 'Simple indigo match console with bright high-contrast 4x4 touch keypad',
    badge: 'DEFAULT',
    bgClass: 'bg-[#091233] text-white',
    navClass: 'bg-[#091233] border-white/10 text-white',
    scoreStripClass: 'bg-gradient-to-b from-[#0A1336] via-[#131D54] to-[#0D1640] border-white/10',
    playerBoxClass: 'bg-[#0D183B] border-white/10 text-white',
    tableHeaderClass: 'bg-[#091233] text-slate-400 border-white/10',
    strikerRowClass: 'bg-[#0F1B42] border-white/10 text-white',
    overStripClass: 'bg-[#08102C] border-white/10 text-white',
    keypadBoxClass: 'bg-[#E9EEF4] border-slate-300 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 active:bg-slate-100 border-slate-200/80 text-slate-900 shadow-sm',
    btnFourClass: 'bg-[#0288D1] hover:bg-[#0277BD] active:bg-[#01579B] border border-sky-400/35 text-white shadow-sm',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-[#0EA5E9]',
    oversColor: 'text-slate-200',
    overPreset: 'simple_balls',
  },
  pro_daylight: {
    id: 'pro_daylight',
    name: 'Outdoor Daylight',
    tagline: 'Crisp high-contrast white surface for bright outdoor sun',
    badge: 'DAYLIGHT',
    isLight: true,
    bgClass: 'bg-slate-100 text-slate-900',
    navClass: 'bg-[#0B1539] border-slate-800 text-white',
    scoreStripClass: 'bg-gradient-to-b from-[#0B1539] to-[#15225A] border-slate-800 text-white',
    playerBoxClass: 'bg-[#101C47] border-slate-800 text-white',
    tableHeaderClass: 'bg-slate-100 text-slate-600 border-slate-200',
    strikerRowClass: 'bg-slate-900 border-slate-800 text-white',
    overStripClass: 'bg-[#0A1334] border-slate-800 text-white',
    keypadBoxClass: 'bg-[#E9EEF4] border-slate-300 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-300 text-slate-900 shadow-sm',
    btnFourClass: 'bg-[#0288D1] hover:bg-[#0277BD] text-white shadow-sm',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-[#38BDF8]',
    oversColor: 'text-slate-200',
    overPreset: 'simple_balls',
  },
  classic: {
    id: 'classic',
    name: 'Midnight Dark Pad',
    tagline: 'All-dark scoring surface for night floodlight matches',
    badge: 'NIGHT',
    bgClass: 'bg-[#050A18] text-white',
    navClass: 'bg-[#070F24] border-slate-800 text-white',
    scoreStripClass: 'bg-gradient-to-b from-[#08122C] to-[#0D1A3D] border-slate-800',
    playerBoxClass: 'bg-[#0A1530] border-slate-800 text-white',
    tableHeaderClass: 'bg-[#060D20] text-slate-400 border-slate-800',
    strikerRowClass: 'bg-[#0F1E42] border-slate-800 text-white',
    overStripClass: 'bg-[#070F24] border-slate-800',
    keypadBoxClass: 'bg-[#0C1429] border-slate-800 text-white',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-[#152242] hover:bg-[#1C2D56] border-slate-700 text-white',
    btnFourClass: 'bg-[#0288D1] hover:bg-[#0277BD] text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-sky-400',
    oversColor: 'text-slate-300',
    overPreset: 'simple_balls',
  },
  broadcast: {
    id: 'broadcast',
    name: 'TV Broadcast 4K',
    tagline: 'Television broadcast blue & gold scoreboard style',
    badge: 'TV 4K',
    bgClass: 'bg-[#060B18] text-slate-100',
    navClass: 'bg-[#0B132B] border-sky-900/50 text-slate-100',
    scoreStripClass: 'bg-gradient-to-b from-sky-950 via-[#0E1A38] to-slate-950 border-sky-700/50',
    playerBoxClass: 'bg-[#0B132B] border-sky-900/50 text-slate-100',
    tableHeaderClass: 'bg-[#081024] text-sky-300/70 border-sky-900/50',
    strikerRowClass: 'bg-sky-500/15 border-sky-500/30 text-white',
    overStripClass: 'bg-[#091228] border-sky-900/50',
    keypadBoxClass: 'bg-[#E9EEF4] border-sky-900/40 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900 shadow-sm',
    btnFourClass: 'bg-sky-600 hover:bg-sky-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-yellow-300',
    wicketColor: 'text-sky-300',
    oversColor: 'text-sky-200',
    overPreset: 'broadcast_capsules',
  },
  clean: {
    id: 'clean',
    name: 'Crisp Ivory',
    tagline: 'Bright clean layout for outdoor scorers',
    badge: 'CLEAN',
    isLight: true,
    bgClass: 'bg-slate-100 text-slate-900',
    navClass: 'bg-[#0A1334] border-slate-800 text-white',
    scoreStripClass: 'bg-gradient-to-b from-[#0A1334] to-[#142050] border-slate-800 text-white',
    playerBoxClass: 'bg-[#0E1940] border-slate-800 text-white',
    tableHeaderClass: 'bg-slate-50 text-slate-500 border-slate-200',
    strikerRowClass: 'bg-sky-950 border-sky-800 text-white',
    overStripClass: 'bg-[#0A1334] border-slate-800 text-white',
    keypadBoxClass: 'bg-slate-100 border-slate-300 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-300 text-slate-900',
    btnFourClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-sky-400',
    oversColor: 'text-slate-200',
    overPreset: 'simple_balls',
  },
  green: {
    id: 'green',
    name: 'Emerald Turf',
    tagline: 'Classic grass turf dark green console',
    badge: 'TURF',
    bgClass: 'bg-[#041910] text-emerald-50',
    navClass: 'bg-[#062417] border-emerald-800/60 text-emerald-100',
    scoreStripClass: 'bg-gradient-to-b from-[#062E1D] to-[#042014] border-emerald-700/60',
    playerBoxClass: 'bg-[#062417] border-emerald-800/60 text-emerald-100',
    tableHeaderClass: 'bg-[#041A10] text-emerald-400/70 border-emerald-800/60',
    strikerRowClass: 'bg-emerald-500/15 border-emerald-500/35 text-white',
    overStripClass: 'bg-[#051E13] border-emerald-800/60',
    keypadBoxClass: 'bg-[#E9EEF4] border-emerald-800/40 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900',
    btnFourClass: 'bg-sky-600 hover:bg-sky-500 active:bg-sky-700 border border-sky-400/35 text-white shadow-sm',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-emerald-300',
    oversColor: 'text-emerald-200',
    overPreset: 'team_colour',
  },
  dark: {
    id: 'dark',
    name: 'OLED Black',
    tagline: 'Pure OLED black console for battery efficiency',
    badge: 'OLED',
    bgClass: 'bg-black text-white',
    navClass: 'bg-[#070B14] border-slate-800 text-slate-200',
    scoreStripClass: 'bg-[#060913] border-slate-800',
    playerBoxClass: 'bg-[#090E1D] border-slate-800 text-slate-200',
    tableHeaderClass: 'bg-[#04070F] text-slate-400 border-slate-800',
    strikerRowClass: 'bg-emerald-500/10 border-emerald-500/30 text-white',
    overStripClass: 'bg-[#050811] border-slate-800',
    keypadBoxClass: 'bg-[#0D1322] border-slate-800 text-white',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-[#172033] hover:bg-slate-800 border-slate-700 text-white',
    btnFourClass: 'bg-sky-600 hover:bg-sky-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-sky-400',
    oversColor: 'text-slate-300',
    overPreset: 'simple_balls',
  },
  night: {
    id: 'night',
    name: 'Floodlight Navy',
    tagline: 'Midnight sapphire with cyan highlights',
    badge: 'FLOODLIGHT',
    bgClass: 'bg-[#030718] text-slate-100',
    navClass: 'bg-[#08112C] border-cyan-900/50 text-cyan-100',
    scoreStripClass: 'bg-gradient-to-b from-[#0B1A40] to-[#040A1E] border-cyan-700/50',
    playerBoxClass: 'bg-[#07102A] border-cyan-900/50 text-slate-200',
    tableHeaderClass: 'bg-[#050B1E] text-cyan-300/70 border-cyan-900/50',
    strikerRowClass: 'bg-cyan-500/15 border-cyan-500/30 text-white',
    overStripClass: 'bg-[#060D24] border-cyan-900/50',
    keypadBoxClass: 'bg-[#E9EEF4] border-cyan-900/40 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900',
    btnFourClass: 'bg-cyan-600 hover:bg-cyan-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-cyan-400',
    oversColor: 'text-cyan-200',
    overPreset: 'broadcast_capsules',
  },
  premium: {
    id: 'premium',
    name: 'Championship Gold',
    tagline: 'Finals presentation with championship gold accents',
    badge: 'FINALS',
    bgClass: 'bg-[#08070E] text-amber-50',
    navClass: 'bg-[#121020] border-amber-800/40 text-amber-100',
    scoreStripClass: 'bg-gradient-to-b from-[#1A152C] to-[#0D0B17] border-amber-600/40',
    playerBoxClass: 'bg-[#131122] border-amber-800/40 text-amber-50',
    tableHeaderClass: 'bg-[#0D0B17] text-amber-300/70 border-amber-800/40',
    strikerRowClass: 'bg-amber-500/15 border-amber-500/30 text-white',
    overStripClass: 'bg-[#0E0C1A] border-amber-800/40',
    keypadBoxClass: 'bg-[#E9EEF4] border-amber-700/40 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900',
    btnFourClass: 'bg-sky-600 hover:bg-sky-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-amber-300',
    wicketColor: 'text-white',
    oversColor: 'text-amber-200',
    overPreset: 'premium_animated',
  },
  stadium: {
    id: 'stadium',
    name: 'Stadium Jumbotron',
    tagline: 'High-contrast jumbo screen lettering',
    badge: 'JUMBO',
    bgClass: 'bg-[#060913] text-white',
    navClass: 'bg-[#0B1224] border-slate-700 text-white',
    scoreStripClass: 'bg-gradient-to-b from-[#0A132B] to-[#09152E] border-blue-600/50',
    playerBoxClass: 'bg-[#0B1224] border-slate-700 text-white',
    tableHeaderClass: 'bg-[#070C1A] text-slate-400 border-slate-700',
    strikerRowClass: 'bg-yellow-500/15 border-yellow-500/30 text-white',
    overStripClass: 'bg-[#0A1020] border-slate-700',
    keypadBoxClass: 'bg-[#E9EEF4] border-slate-400 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900',
    btnFourClass: 'bg-blue-600 hover:bg-blue-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-yellow-300',
    wicketColor: 'text-sky-400',
    oversColor: 'text-slate-200',
    overPreset: 'simple_balls',
  },
  international: {
    id: 'international',
    name: 'ICC Tour',
    tagline: 'International series emerald & crimson broadcast',
    badge: 'TOUR',
    bgClass: 'bg-[#06131C] text-white',
    navClass: 'bg-[#0A1E2B] border-teal-800/50 text-white',
    scoreStripClass: 'bg-gradient-to-b from-[#0A2536] to-[#071622] border-teal-500/40',
    playerBoxClass: 'bg-[#0A1E2B] border-teal-800/50 text-white',
    tableHeaderClass: 'bg-[#061520] text-teal-300/70 border-teal-800/50',
    strikerRowClass: 'bg-teal-500/15 border-teal-500/30 text-white',
    overStripClass: 'bg-[#081924] border-teal-800/50',
    keypadBoxClass: 'bg-[#E9EEF4] border-teal-800/40 text-slate-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900',
    btnFourClass: 'bg-teal-600 hover:bg-teal-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-teal-300',
    oversColor: 'text-teal-100',
    overPreset: 'broadcast_capsules',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal Mono',
    tagline: 'Clean distraction-free scoring interface',
    badge: 'MINIMAL',
    bgClass: 'bg-zinc-950 text-zinc-100',
    navClass: 'bg-zinc-900 border-zinc-800 text-zinc-200',
    scoreStripClass: 'bg-zinc-900 border-zinc-800',
    playerBoxClass: 'bg-zinc-900 border-zinc-800 text-zinc-200',
    tableHeaderClass: 'bg-zinc-950 text-zinc-400 border-zinc-800',
    strikerRowClass: 'bg-zinc-800 border-zinc-700 text-white',
    overStripClass: 'bg-zinc-900 border-zinc-800',
    keypadBoxClass: 'bg-[#E9EEF4] border-zinc-300 text-zinc-900',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-900',
    btnFourClass: 'bg-sky-600 hover:bg-sky-500 text-white',
    btnSixClass: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border border-emerald-400/40 text-white shadow-sm',
    scoreColor: 'text-white',
    wicketColor: 'text-sky-400',
    oversColor: 'text-zinc-300',
    overPreset: 'minimal_ticker',
  },
};

const SCORING_THEME_STORAGE_KEY = 'cricsphere_scoring_theme_v2';
const SHOT_MAP_STORAGE_KEY = 'cricsphere_scoring_shot_map_v1';

interface ProScoringConsoleProps {
  match: CricketMatch;
  currentInnings: MatchInnings;
  striker?: InningsBatsman;
  nonStriker?: InningsBatsman;
  currentBowler?: InningsBowler;
  crr: string;
  rrr: string;
  runsNeeded: number;
  ballsRemaining: number;
  onScoreBall: (
    batterRuns: number,
    extraType?: ExtraType,
    extraRuns?: number,
    extraOptions?: { byeRuns?: number; legByeRuns?: number; isBoundary?: boolean; shotZone?: string }
  ) => void;
  onUndoLastBall: () => void;
  onManualSwapStrike: () => void;
  onOpenWicketModal: () => void;
  onOpenPartnershipModal: () => void;
  onOpenExtrasModal: () => void;
  onOpenMoreOptions: () => void;
  onOpenChangeBowler?: () => void;
  onOpenRetireModal: () => void;
  onOpenScorecard: () => void;
  onOpenCommentary: () => void;
  onOpenInfo: () => void;
  onOpenAddPlayerModal?: () => void;
  onAwardPenalty?: (runs: number) => void;
  onManualRefresh?: () => void;
  isRefreshing?: boolean;
  onBackToDashboard?: () => void;
  onMinimizeScoring?: () => void;
  onShareMatch?: () => void;
  activeScorersCount?: number;
  isCoScorerMode?: boolean;
  alertMsg?: { type: 'error' | 'success'; text: string } | null;
  onDismissAlert?: () => void;
  strikeSwapNotice?: string | null;
  onDismissStrikeSwapNotice?: () => void;
}

type EssentialOptionsTab = 'actions' | 'views' | 'settings';

export const ProScoringConsole: React.FC<ProScoringConsoleProps> = ({
  match,
  currentInnings,
  striker,
  nonStriker,
  currentBowler,
  crr,
  rrr,
  runsNeeded,
  ballsRemaining,
  onScoreBall,
  onUndoLastBall,
  onManualSwapStrike,
  onOpenWicketModal,
  onOpenPartnershipModal,
  onOpenExtrasModal,
  onOpenMoreOptions,
  onOpenChangeBowler,
  onOpenRetireModal,
  onOpenScorecard,
  onOpenCommentary,
  onOpenInfo,
  onOpenAddPlayerModal,
  onAwardPenalty,
  onManualRefresh,
  isRefreshing = false,
  onBackToDashboard,
  onMinimizeScoring,
  onShareMatch,
  activeScorersCount = 1,
  isCoScorerMode = false,
  alertMsg,
  onDismissAlert,
  strikeSwapNotice,
  onDismissStrikeSwapNotice,
}) => {
  const [activeExtraModal, setActiveExtraModal] = useState<'wide' | 'noball' | 'bye' | 'legbye' | null>(null);
  const [showFiveSevenModal, setShowFiveSevenModal] = useState(false);
  const [isOptionsSheetOpen, setIsOptionsSheetOpen] = useState(false);
  const [optionsTab, setOptionsTab] = useState<EssentialOptionsTab>('actions');
  const [pendingShotRuns, setPendingShotRuns] = useState<number | null>(null);
  const [shotMapEnabled, setShotMapEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(SHOT_MAP_STORAGE_KEY) === 'true';
    }
    return false;
  });

  const [activeThemeId, setActiveThemeId] = useState<ScoringThemeId>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(SCORING_THEME_STORAGE_KEY) as ScoringThemeId;
      if (saved && SCORING_THEMES[saved]) return saved;
    }
    return 'pro_international';
  });
  const [showThemeModal, setShowThemeModal] = useState(false);

  const currentTheme = SCORING_THEMES[activeThemeId] || SCORING_THEMES.pro_international;

  const handleSelectTheme = (id: ScoringThemeId) => {
    setActiveThemeId(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(SCORING_THEME_STORAGE_KEY, id);
    }
    setShowThemeModal(false);
  };

  const toggleShotMap = () => {
    setShotMapEnabled((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem(SHOT_MAP_STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  const handlePrimaryRunTap = (runs: number) => {
    if (shotMapEnabled && runs > 0) {
      setPendingShotRuns(runs);
      return;
    }
    onScoreBall(runs);
  };

  const thisOverBalls = useMemo(
    () => cricketEngine.getThisOverDeliveriesFromInnings(match, currentInnings),
    [match, currentInnings]
  );

  const lastBall =
    currentInnings.balls && currentInnings.balls.length > 0
      ? currentInnings.balls[currentInnings.balls.length - 1]
      : undefined;

  const isFreeHitActive = Boolean(lastBall && lastBall.extraType === 'noball');

  const ballsPerOver = match.rules?.ballsPerOver || 6;
  const oversProgressPct = useMemo(() => {
    const parts = String(currentInnings.oversBowled || '0.0').split('.');
    const completedOvers = parseInt(parts[0] || '0', 10) || 0;
    const remBalls = parseInt(parts[1] || '0', 10) || 0;
    const totalLegalBalls = completedOvers * ballsPerOver + remBalls;
    const maxBalls = Math.max(1, (currentInnings.maxOvers || 20) * ballsPerOver);
    return Math.min(100, Math.max(0, (totalLegalBalls / maxBalls) * 100));
  }, [currentInnings.oversBowled, currentInnings.maxOvers, ballsPerOver]);

  const numericCrr = parseFloat(crr);
  const projectedScore =
    match.currentInningsNumber === 1 && numericCrr > 0 && currentInnings.maxOvers > 0 && oversProgressPct > 0
      ? Math.round(numericCrr * currentInnings.maxOvers)
      : null;

  const lastBallUndoLabel = lastBall
    ? formatDeliveryBadge(lastBall, {
        widePenalty: match.rules?.wideRuns || 1,
        noBallPenalty: match.rules?.noBallRuns || 1,
      }).label
    : null;

  const activePartnership = currentInnings.partnerships?.find((p) => p.isCurrent) || {
    runs: 0,
    balls: 0,
  };

  const isDarkKeypad = activeThemeId === 'classic' || activeThemeId === 'dark';

  return (
    <div
      data-theme-lock="dark"
      className={`w-full max-w-6xl mx-auto min-h-[100dvh] lg:h-[calc(100dvh-1rem)] lg:max-h-[920px] lg:my-2 lg:rounded-3xl lg:overflow-hidden lg:border lg:border-white/10 lg:shadow-2xl flex flex-col justify-between select-none transition-colors duration-150 ${currentTheme.bgClass}`}
    >
      {/* 1. COMPACT SMART TOP BAR */}
      <header
        className={`flex items-center justify-between gap-2.5 px-3 sm:px-4 pt-[max(0.4rem,env(safe-area-inset-top))] pb-2 border-b flex-shrink-0 ${currentTheme.navClass}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {onBackToDashboard && (
            <Back3DButton onClick={onBackToDashboard} label="Back" size="sm" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-sm sm:text-base font-black uppercase tracking-wide text-white truncate">
                {currentInnings.battingTeamName || 'MY TEAM'}
              </h1>
              {match.format && (
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-sky-300 shrink-0">
                  {match.format}
                </span>
              )}
            </div>
            {(activeScorersCount > 1 || isCoScorerMode) && (
              <p className="text-[10px] text-emerald-400 font-semibold leading-none mt-0.5 tabular-nums">
                {activeScorersCount > 1 ? `${activeScorersCount} Scorers Synced` : '2nd Scorer Active'}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleShotMap}
            title={shotMapEnabled ? 'Shot Map ON (tap to turn off)' : 'Shot Map OFF (tap to turn on)'}
            aria-label="Toggle Shot Map"
            aria-pressed={shotMapEnabled}
            className={`min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-bold border transition active:scale-95 ${
              shotMapEnabled
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-white/[0.06] border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Shot Map</span>
          </button>
          <button
            type="button"
            onClick={() => setShowThemeModal(true)}
            title="Change Scoring Theme"
            aria-label="Change Scoring Theme"
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-white/[0.06] border border-white/10 text-slate-200 hover:text-white hover:bg-white/10 transition active:scale-95"
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setOptionsTab('actions');
              setIsOptionsSheetOpen(true);
            }}
            aria-label="Match settings and tabs"
            title="Match Settings & Essential Tabs"
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center bg-white/[0.06] border border-white/10 text-white hover:bg-white/15 transition active:scale-95"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* NOTICES */}
      {(alertMsg || strikeSwapNotice) && (
        <div className="px-3 pt-1.5 space-y-1 flex-shrink-0">
          {alertMsg && (
            <div
              role="status"
              className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                alertMsg.type === 'error'
                  ? 'bg-rose-950/80 border-rose-500/40 text-rose-200'
                  : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
              }`}
            >
              <span className="truncate">{alertMsg.text}</span>
              <button onClick={onDismissAlert} className="p-1 hover:opacity-80 shrink-0" aria-label="Dismiss notice">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {strikeSwapNotice && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-amber-950/75 border border-amber-500/40 text-amber-200 text-xs font-semibold">
              <div className="flex items-center gap-2 truncate">
                <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{strikeSwapNotice}</span>
              </div>
              <button onClick={onDismissStrikeSwapNotice} className="p-1 text-amber-300 hover:text-white shrink-0" aria-label="Dismiss swap notice">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. BALANCED RESPONSIVE SCORING WORKSPACE */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-3.5 lg:p-3.5 justify-between lg:items-stretch overflow-y-auto lg:overflow-hidden">
        {/* TOP (MOBILE) / LEFT (DESKTOP): SLEEK MATCH HUD */}
        <div className="lg:col-span-6 flex flex-col lg:justify-between lg:gap-2.5 min-w-0 min-h-0 flex-shrink-0 lg:flex-shrink">
          {/* CLEAN FLAT HERO SCOREBOARD (NO 3D BACKGROUND) */}
          <section
            aria-label="Live Match Scoreboard"
            className={`relative overflow-hidden px-4 py-3 sm:py-4 lg:py-5 lg:flex-1 lg:rounded-2xl lg:border text-center flex flex-col items-center justify-center ${currentTheme.scoreStripClass}`}
          >
            {/* Subtle flat radial glow for crisp visual depth */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.14),transparent_65%)]"
            />

            <div className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center justify-center">
              <div className="flex items-center justify-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  {match.currentInningsNumber === 1 ? '1ST INNINGS' : '2ND INNINGS'}
                </span>
                {isFreeHitActive && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-sm">
                    Free Hit
                  </span>
                )}
              </div>

              <div className="font-mono font-black leading-none tracking-tight tabular-nums flex items-baseline justify-center">
                <span className={`text-5xl sm:text-6xl lg:text-7xl ${currentTheme.scoreColor}`}>
                  {currentInnings.totalRuns}
                </span>
                <span className={`text-3xl sm:text-4xl lg:text-5xl ml-0.5 ${currentTheme.wicketColor}`}>
                  /{currentInnings.wickets}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 tabular-nums">
                <span className={`px-2.5 py-1 rounded-lg bg-white/[0.08] border border-white/10 text-[11px] sm:text-xs font-bold font-mono ${currentTheme.oversColor}`}>
                  {currentInnings.oversBowled} / {currentInnings.maxOvers} OV
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.08] border border-white/10 text-[11px] sm:text-xs font-bold font-mono text-slate-100">
                  CRR {crr}
                </span>
                {projectedScore !== null && !currentInnings.target && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] sm:text-xs font-bold font-mono text-emerald-200">
                    PROJ {projectedScore}
                  </span>
                )}
                {currentInnings.target && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-[11px] sm:text-xs font-bold font-mono text-amber-200">
                    Need {runsNeeded > 0 ? runsNeeded : 0} ({ballsRemaining}b) · RRR {rrr}
                  </span>
                )}
              </div>

              {/* Clean Overs Progress Bar */}
              <div className="mt-3 w-full max-w-[240px] sm:max-w-[280px] h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-emerald-500 transition-all duration-300"
                  style={{ width: `${oversProgressPct}%` }}
                />
              </div>

              {/* Compact Partnership & Extras Row */}
              <div className="mt-2.5 flex items-center justify-center gap-3 text-[11px] text-slate-300/90 tabular-nums">
                <span>
                  P&apos;ship <strong className="text-white font-mono">{activePartnership.runs}</strong>
                  <span className="text-slate-400"> ({activePartnership.balls})</span>
                </span>
                <span className="text-white/20">•</span>
                <span>
                  Extras <strong className="text-white font-mono">{currentInnings.extras.total}</strong>
                </span>
              </div>
            </div>
          </section>

          {/* STACKED LIVE CARDS (BATTERS + BOWLER + THIS OVER) */}
          <div className="flex flex-col lg:rounded-2xl lg:overflow-hidden lg:border lg:border-white/10 flex-shrink-0">
            {/* STRIKER & NON-STRIKER DUAL STRIP */}
            <section
              aria-label="Batters at Crease"
              className={`grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 lg:border-t-0 ${currentTheme.playerBoxClass}`}
            >
              {/* Striker */}
              <div className="px-3 py-2 sm:px-3.5 sm:py-2.5 flex flex-col justify-between min-w-0 bg-white/[0.04]">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[8px] font-black shrink-0" aria-hidden="true">
                      ▶
                    </span>
                    <span>STRIKER</span>
                  </div>
                  <button
                    type="button"
                    onClick={onManualSwapStrike}
                    title="Swap Strike"
                    aria-label="Swap Strike"
                    className="p-1 -m-1 rounded-md text-sky-400 hover:bg-white/10 transition active:scale-95"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {striker?.name || 'Select Batter'}
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-1 tabular-nums font-mono">
                  <div>
                    <span className="text-sm sm:text-base font-black text-[#38BDF8]">{striker?.runs ?? 0}</span>{' '}
                    <span className="text-[11px] text-slate-400">({striker?.balls ?? 0})</span>
                  </div>
                  <span className="hidden sm:inline text-[10px] text-slate-400">
                    SR {striker ? striker.strikeRate.toFixed(0) : 0}
                  </span>
                </div>
              </div>

              {/* Non-Striker */}
              <div className="px-3 py-2 sm:px-3.5 sm:py-2.5 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    NON-STRIKER
                  </span>
                  {nonStriker && (nonStriker.fours > 0 || nonStriker.sixes > 0) && (
                    <span className="hidden sm:inline text-[9px] font-mono text-slate-400 tabular-nums">
                      {nonStriker.fours}×4 {nonStriker.sixes}×6
                    </span>
                  )}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {nonStriker?.name || 'Select Batter'}
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-1 tabular-nums font-mono">
                  <div>
                    <span className="text-sm sm:text-base font-black text-slate-200">{nonStriker?.runs ?? 0}</span>{' '}
                    <span className="text-[11px] text-slate-400">({nonStriker?.balls ?? 0})</span>
                  </div>
                  <span className="hidden sm:inline text-[10px] text-slate-400">
                    SR {nonStriker ? nonStriker.strikeRate.toFixed(0) : 0}
                  </span>
                </div>
              </div>
            </section>

            {/* BOWLER CARD ROW */}
            <section
              aria-label="Current Bowler"
              className={`px-3 py-1.5 sm:py-2 border-t border-white/10 ${currentTheme.playerBoxClass}`}
            >
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.06] border border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-6 h-6 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0"
                  >
                    <span className="w-3 h-3 rounded-full bg-rose-500 border border-rose-200/60 block" />
                  </span>
                  <div className="min-w-0 flex items-baseline gap-2">
                    <span className="text-xs sm:text-sm font-bold text-white truncate">
                      {currentBowler?.name || 'Select Bowler'}
                    </span>
                    {currentBowler && (
                      <span className="text-[11px] sm:text-xs font-mono font-bold text-[#38BDF8] shrink-0 tabular-nums">
                        {currentBowler.wickets ?? 0}-{currentBowler.runs ?? 0} ({currentBowler.overs || '0.0'})
                      </span>
                    )}
                    {currentBowler && (
                      <span className="hidden sm:inline text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                        ECON {currentBowler.economy.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenChangeBowler || onOpenMoreOptions}
                  aria-label="Change Bowler"
                  title="Change Bowler"
                  className="min-h-[34px] px-2.5 rounded-lg flex items-center gap-1 text-[11px] font-bold text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/15 border border-white/10 transition shrink-0 active:scale-95"
                >
                  <Pencil className="w-3 h-3" />
                  <span className="hidden sm:inline">Change</span>
                </button>
              </div>
            </section>

            {/* THIS OVER CIRCLES TIMELINE */}
            <section
              aria-label="This Over Deliveries"
              className={`px-3 py-2 border-t border-white/10 flex items-center gap-2.5 ${currentTheme.overStripClass}`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap shrink-0">
                THIS OVER
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 py-0.5">
                {thisOverBalls.length === 0 ? (
                  <span className="text-xs text-slate-300/80 italic">New over</span>
                ) : (
                  thisOverBalls.map((b, idx) => {
                    const fmt = formatDeliveryBadge(b, {
                      widePenalty: match.rules?.wideRuns || 1,
                      noBallPenalty: match.rules?.noBallRuns || 1,
                    });
                    let badgeStyle = 'bg-[#4B586E] text-white';
                    if (fmt.kind === 'four') {
                      badgeStyle = 'bg-[#0288D1] text-white';
                    } else if (fmt.kind === 'six') {
                      badgeStyle = 'bg-emerald-600 text-white';
                    } else if (fmt.kind === 'wicket') {
                      badgeStyle = 'bg-[#EF233C] text-white';
                    } else if (fmt.kind === 'wide' || fmt.kind === 'noball' || fmt.kind === 'bye' || fmt.kind === 'legbye') {
                      badgeStyle = 'bg-[#FFB300] text-slate-950 font-black';
                    } else if (fmt.kind === 'dot') {
                      badgeStyle = 'bg-[#5A6577] text-slate-100';
                    }

                    const shortText = fmt.label === '•' ? '0' : fmt.label;

                    return (
                      <span
                        key={b.id || idx}
                        title={fmt.tooltip}
                        className={`min-w-[26px] h-[26px] px-1.5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shrink-0 tabular-nums shadow-sm ${badgeStyle}`}
                      >
                        {shortText}
                      </span>
                    );
                  })
                )}
              </div>
              {currentInnings.lastBallCompletedOver && (
                <button
                  type="button"
                  onClick={onOpenChangeBowler || onOpenMoreOptions}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-wide whitespace-nowrap shrink-0 transition active:scale-95 shadow-sm"
                >
                  Next Bowler
                </button>
              )}
            </section>
          </div>
        </div>

        {/* BOTTOM (MOBILE) / RIGHT (DESKTOP): SMART 4x4 TACTILE KEYPAD */}
        <section
          aria-label="Live Scoring Keypad"
          className={`lg:col-span-6 flex-1 min-h-0 p-2.5 sm:p-3.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] lg:rounded-2xl lg:border flex flex-col gap-2 ${currentTheme.keypadBoxClass}`}
        >
          <div className="grid grid-cols-4 grid-rows-4 gap-2 sm:gap-2.5 flex-1 min-h-0">
            {/* ROW 1: 0, 1, 2, UNDO */}
            {[
              { run: 0, label: 'DOT' },
              { run: 1, label: 'SINGLE' },
              { run: 2, label: 'DOUBLE' },
            ].map(({ run, label }) => (
              <button
                key={run}
                type="button"
                onClick={() => handlePrimaryRunTap(run)}
                className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} ${currentTheme.btnNumberClass} border flex flex-col items-center justify-center gap-0.5 transition active:scale-[0.96] active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500`}
              >
                <span className="font-black text-2xl sm:text-3xl font-mono leading-none tabular-nums">
                  {run}
                </span>
                <span className="text-[9px] font-bold tracking-widest opacity-55 leading-none">
                  {label}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={onUndoLastBall}
              title={lastBallUndoLabel ? `Undo ${lastBallUndoLabel}` : 'Undo last ball'}
              className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} bg-[#64748B] hover:bg-[#526072] active:scale-[0.96] active:translate-y-[1px] text-white font-extrabold flex flex-col items-center justify-center gap-0.5 shadow-sm border border-white/10 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400`}
            >
              <span className="text-xs sm:text-sm tracking-wider leading-none">UNDO</span>
              <span className="text-[9px] font-mono opacity-85 leading-none">
                {lastBallUndoLabel ? `LAST: ${lastBallUndoLabel}` : 'REVERT'}
              </span>
            </button>

            {/* ROW 2: 3, 4 (BLUE), 6 (GREEN), 5/7/P */}
            <button
              type="button"
              onClick={() => handlePrimaryRunTap(3)}
              className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} ${currentTheme.btnNumberClass} border flex flex-col items-center justify-center gap-0.5 transition active:scale-[0.96] active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500`}
            >
              <span className="font-black text-2xl sm:text-3xl font-mono leading-none tabular-nums">
                3
              </span>
              <span className="text-[9px] font-bold tracking-widest opacity-55 leading-none">
                TRIPLE
              </span>
            </button>
            <button
              type="button"
              onClick={() => handlePrimaryRunTap(4)}
              className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} ${currentTheme.btnFourClass} flex flex-col items-center justify-center gap-0.5 transition active:scale-[0.96] active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300`}
            >
              <span className="font-black text-2xl sm:text-3xl font-mono leading-none tabular-nums">
                4
              </span>
              <span className="text-[9px] font-bold tracking-widest opacity-85 leading-none">
                FOUR
              </span>
            </button>
            <button
              type="button"
              onClick={() => handlePrimaryRunTap(6)}
              className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} ${currentTheme.btnSixClass} flex flex-col items-center justify-center gap-0.5 transition active:scale-[0.96] active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300`}
            >
              <span className="font-black text-2xl sm:text-3xl font-mono leading-none tabular-nums">
                6
              </span>
              <span className="text-[9px] font-bold tracking-widest opacity-90 leading-none">
                SIX
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowFiveSevenModal(true)}
              title="Score 5 runs, 7 runs, or Penalty runs"
              className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-[0.96] active:translate-y-[1px] text-white border border-violet-300/30 flex flex-col items-center justify-center gap-0.5 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300`}
            >
              <span className="font-black text-sm sm:text-base font-mono leading-none">5/7/P</span>
              <span className="text-[9px] font-bold tracking-widest opacity-80 leading-none">
                OTHER
              </span>
            </button>

            {/* ROW 3: WD, NB, BYE, LB */}
            {[
              { type: 'wide' as const, short: 'WD', sub: 'WIDE' },
              { type: 'noball' as const, short: 'NB', sub: 'NO BALL' },
              { type: 'bye' as const, short: 'BYE', sub: 'BYE RUN' },
              { type: 'legbye' as const, short: 'LB', sub: 'LEG BYE' },
            ].map(({ type, short, sub }) => (
              <button
                key={type}
                type="button"
                onClick={() => setActiveExtraModal(type)}
                className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} bg-[#FFB300] hover:bg-[#FFA000] active:scale-[0.96] active:translate-y-[1px] text-slate-950 border border-amber-300/60 flex flex-col items-center justify-center gap-0.5 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300`}
              >
                <span className="font-black text-sm sm:text-base tracking-wide leading-none">
                  {short}
                </span>
                <span className="text-[9px] font-extrabold tracking-wider opacity-70 leading-none">
                  {sub}
                </span>
              </button>
            ))}

            {/* ROW 4: OUT + MATCH OPTIONS (3 cols) */}
            <button
              type="button"
              onClick={onOpenWicketModal}
              className={`min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} bg-[#E11D48] hover:bg-[#BE123C] active:scale-[0.96] active:translate-y-[1px] text-white border ${
                isFreeHitActive ? 'border-amber-300 ring-2 ring-amber-400/70' : 'border-rose-300/30'
              } flex flex-col items-center justify-center gap-0.5 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300`}
            >
              <span className="font-black text-sm sm:text-base tracking-wider leading-none">
                OUT
              </span>
              <span className="text-[9px] font-bold tracking-widest opacity-85 leading-none">
                {isFreeHitActive ? 'RUN OUT' : 'WICKET'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOptionsTab('actions');
                setIsOptionsSheetOpen(true);
              }}
              className={`col-span-3 min-h-[54px] sm:min-h-[64px] lg:min-h-0 ${currentTheme.btnRoundClass} ${
                isDarkKeypad
                  ? 'bg-[#17254D] hover:bg-[#1E3063] border border-white/10'
                  : 'bg-gradient-to-r from-[#091334] via-[#121F52] to-[#1A2A6A] hover:brightness-110 border border-white/10'
              } active:scale-[0.985] text-white flex items-center justify-center gap-2.5 shadow-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400`}
            >
              <SlidersHorizontal className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="flex flex-col items-start leading-tight">
                <span className="font-extrabold text-xs sm:text-sm tracking-wider uppercase">
                  MATCH OPTIONS
                </span>
                <span className="text-[9px] font-semibold text-slate-300/80 tracking-wide">
                  Scorecard · Swap · Retire · Extras · Share
                </span>
              </div>
              <ChevronUp className="w-4 h-4 text-slate-300 shrink-0 ml-1" />
            </button>
          </div>
        </section>
      </div>

      {/* ======================== ORGANIZED ESSENTIAL TABS & OPTIONS SHEET ======================== */}
      {isOptionsSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Match Options and Essential Tabs"
        >
          <div className="bg-[#0B1432] border border-white/15 w-full max-w-md rounded-3xl p-4 text-white shadow-2xl space-y-4 max-h-[88dvh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <h2 className="text-sm font-black tracking-wide">Match Controls &amp; Views</h2>
                <p className="text-[11px] text-slate-400">
                  {currentInnings.battingTeamName} · {currentInnings.totalRuns}/{currentInnings.wickets} ({currentInnings.oversBowled} ov)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOptionsSheetOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="Close match options"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean 3-Tab Segmented Switch */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/30 border border-white/10 text-xs font-bold">
              <button
                type="button"
                onClick={() => setOptionsTab('actions')}
                className={`min-h-[38px] rounded-lg transition whitespace-nowrap ${
                  optionsTab === 'actions'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Actions
              </button>
              <button
                type="button"
                onClick={() => setOptionsTab('views')}
                className={`min-h-[38px] rounded-lg transition whitespace-nowrap ${
                  optionsTab === 'views'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Score &amp; Stats
              </button>
              <button
                type="button"
                onClick={() => setOptionsTab('settings')}
                className={`min-h-[38px] rounded-lg transition whitespace-nowrap ${
                  optionsTab === 'settings'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Share &amp; Style
              </button>
            </div>

            {/* Tab Content */}
            <div className="overflow-y-auto pr-0.5 space-y-2">
              {optionsTab === 'actions' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsSheetOpen(false);
                      onManualSwapStrike();
                    }}
                    className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                  >
                    <ArrowRightLeft className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Swap Strike</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsSheetOpen(false);
                      (onOpenChangeBowler || onOpenMoreOptions)();
                    }}
                    className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                  >
                    <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Change Bowler</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsSheetOpen(false);
                      onOpenRetireModal();
                    }}
                    className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                  >
                    <UserX className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Retire Batter</span>
                  </button>

                  {onOpenAddPlayerModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onOpenAddPlayerModal();
                      }}
                      className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <UserPlus className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Manage Squad</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsSheetOpen(false);
                      onOpenMoreOptions();
                    }}
                    className="col-span-2 min-h-[48px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Custom Runs &amp; Match Operations</span>
                  </button>
                </div>
              )}

              {optionsTab === 'views' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onOpenScorecard();
                      }}
                      className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>Full Scorecard</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onOpenCommentary();
                      }}
                      className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <BarChart2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Ball-by-Ball Log</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onOpenPartnershipModal();
                      }}
                      className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <Users className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span>Partnerships</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onOpenExtrasModal();
                      }}
                      className="min-h-[52px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Extras ({currentInnings.extras.total})</span>
                    </button>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Shot Map Prompt</span>
                      </span>
                      <button
                        type="button"
                        onClick={toggleShotMap}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          shotMapEnabled
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {shotMapEnabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <ScoringWagonWheel balls={currentInnings.balls} mode="viewer" compact />
                  </div>
                </div>
              )}

              {optionsTab === 'settings' && (
                <div className="grid grid-cols-1 gap-2 text-xs">
                  {onShareMatch && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onShareMatch();
                      }}
                      className="min-h-[48px] p-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <Share2 className="w-4 h-4 shrink-0" />
                      <span>Share Live Match &amp; 2nd Scorer Link</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsSheetOpen(false);
                      setShowThemeModal(true);
                    }}
                    className="min-h-[48px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                  >
                    <Palette className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Display Theme ({currentTheme.name})</span>
                  </button>

                  {onManualRefresh && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onManualRefresh();
                      }}
                      className="min-h-[48px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <RotateCw className={`w-4 h-4 text-sky-400 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                      <span>Sync Latest Match State</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsSheetOpen(false);
                      onOpenInfo();
                    }}
                    className="min-h-[48px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                  >
                    <Info className="w-4 h-4 text-slate-300 shrink-0" />
                    <span>Match Details &amp; Rules</span>
                  </button>

                  {onMinimizeScoring && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOptionsSheetOpen(false);
                        onMinimizeScoring();
                      }}
                      className="min-h-[48px] p-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-left font-bold flex items-center gap-2.5 transition"
                    >
                      <Minimize2 className="w-4 h-4 text-slate-300 shrink-0" />
                      <span>Switch to Match Overview</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================== 5 / 7 / PENALTY QUICK SHEET ======================== */}
      {showFiveSevenModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="5, 7, or Penalty Runs"
        >
          <div className="bg-[#0B1432] border border-white/15 w-full max-w-sm rounded-3xl p-4 text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h3 className="text-sm font-black tracking-wide">5 / 7 / Penalty Runs</h3>
              <button
                type="button"
                onClick={() => setShowFiveSevenModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-sm font-black font-mono">
              <button
                type="button"
                onClick={() => {
                  setShowFiveSevenModal(false);
                  handlePrimaryRunTap(5);
                }}
                className="min-h-[56px] rounded-2xl bg-purple-600 hover:bg-purple-500 text-white flex flex-col items-center justify-center"
              >
                <span>5 Runs</span>
                <span className="text-[10px] font-sans font-medium opacity-80">Ran / Overthrow</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFiveSevenModal(false);
                  handlePrimaryRunTap(7);
                }}
                className="min-h-[56px] rounded-2xl bg-purple-700 hover:bg-purple-600 text-white flex flex-col items-center justify-center"
              >
                <span>7 Runs</span>
                <span className="text-[10px] font-sans font-medium opacity-80">Boundary + Ran</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFiveSevenModal(false);
                  if (onAwardPenalty) {
                    onAwardPenalty(5);
                  } else {
                    onScoreBall(0, 'penalty', 5);
                  }
                }}
                className="col-span-2 min-h-[52px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center gap-2 font-sans text-xs font-black"
              >
                <Shield className="w-4 h-4" />
                <span>+5 Penalty Runs (Fielding / Ball Tampering)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFiveSevenModal(false);
                  onOpenMoreOptions();
                }}
                className="col-span-2 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-sans text-xs font-bold"
              >
                Other Custom Runs...
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================== WAGON WHEEL SHOT ZONE PICKER ======================== */}
      {pendingShotRuns !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Select Shot Zone"
        >
          <div className="bg-[#0B172B] border border-emerald-500/40 w-full max-w-sm rounded-3xl p-4 text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <h3 className="text-sm font-black tracking-tight">
                  Log {pendingShotRuns} {pendingShotRuns === 1 ? 'Run' : 'Runs'} Shot Zone
                </h3>
                <p className="text-[11px] text-slate-400">
                  Tap field sector for {striker?.name || 'Batter'} or skip
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingShotRuns(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Cancel shot logging"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ScoringWagonWheel
              mode="picker"
              pendingRuns={pendingShotRuns}
              onSelectZone={(zoneLabel) => {
                onScoreBall(pendingShotRuns, undefined, 0, { shotZone: zoneLabel });
                setPendingShotRuns(null);
              }}
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingShotRuns(null)}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onScoreBall(pendingShotRuns);
                  setPendingShotRuns(null);
                }}
                className="min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition"
              >
                Skip Zone &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================== EXTRAS SELECTION OVERLAY SHEET ======================== */}
      {activeExtraModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Extras Options"
        >
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-4 text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                {activeExtraModal === 'wide' && 'Wide Delivery Options'}
                {activeExtraModal === 'noball' && 'No Ball Options (+1 Extra Run)'}
                {activeExtraModal === 'bye' && 'Byes Options (Legal Delivery)'}
                {activeExtraModal === 'legbye' && 'Leg Byes Options (Off the Pads)'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveExtraModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close extras dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeExtraModal === 'wide' && (
              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                {[
                  { total: 1, badge: 'WD', label: '1 Wide', desc: '0 ran · Strike stays' },
                  { total: 2, badge: 'WD+1', label: '2 Wides', desc: '1 ran · Strike swaps' },
                  { total: 3, badge: 'WD+2', label: '3 Wides', desc: '2 ran · Strike stays' },
                  { total: 4, badge: 'WD+3', label: '4 Wides', desc: '3 ran · Strike swaps' },
                  { total: 5, badge: 'WD+4', label: '5 Wides', desc: '4 boundary · Stays', isBoundary: true },
                  { total: 6, badge: 'WD+5', label: '6 Wides', desc: '5 ran · Strike swaps' },
                ].map((opt) => (
                  <button
                    key={opt.total}
                    type="button"
                    onClick={() => {
                      onScoreBall(0, 'wide', opt.total, opt.isBoundary ? { isBoundary: true } : undefined);
                      setActiveExtraModal(null);
                    }}
                    className="min-h-[54px] p-2.5 rounded-xl bg-slate-800 hover:bg-sky-950/60 border border-slate-700 hover:border-sky-500 text-left transition active:scale-95 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-sky-300 font-mono">{opt.badge}</span>
                      <span className="text-[11px] font-semibold text-sky-300">{opt.label}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</span>
                  </button>
                ))}
              </div>
            )}

            {activeExtraModal === 'noball' && (
              <div className="space-y-2.5 tabular-nums">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    { runs: 0, badge: 'NB', desc: '1 total · Strike stays' },
                    { runs: 1, badge: 'NB+1', desc: '2 total · Strike swaps' },
                    { runs: 2, badge: 'NB+2', desc: '3 total · Strike stays' },
                    { runs: 3, badge: 'NB+3', desc: '4 total · Strike swaps' },
                    { runs: 4, badge: 'NB+4', desc: 'FOUR · Strike stays' },
                    { runs: 5, badge: 'NB+5', desc: '6 total · Strike swaps' },
                    { runs: 6, badge: 'NB+6', desc: 'SIX · Strike stays' },
                  ].map((opt) => (
                    <button
                      key={opt.runs}
                      type="button"
                      onClick={() => {
                        onScoreBall(opt.runs, 'noball', 1);
                        setActiveExtraModal(null);
                      }}
                      className="min-h-[52px] p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-500 text-left transition active:scale-95 flex flex-col justify-between"
                    >
                      <span className="font-black text-sm text-indigo-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</span>
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    No Ball + Byes / Leg Byes
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    {[
                      { label: 'NB+1B', byeRuns: 1, desc: '2 total · Swaps' },
                      { label: 'NB+2B', byeRuns: 2, desc: '3 total · Stays' },
                      { label: 'NB+4B', byeRuns: 4, desc: '5 total · Boundary', isBoundary: true },
                      { label: 'NB+1LB', legByeRuns: 1, desc: '2 total · Swaps' },
                      { label: 'NB+2LB', legByeRuns: 2, desc: '3 total · Stays' },
                      { label: 'NB+4LB', legByeRuns: 4, desc: '5 total · Boundary', isBoundary: true },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          onScoreBall(0, 'noball', 1, {
                            byeRuns: opt.byeRuns,
                            legByeRuns: opt.legByeRuns,
                            isBoundary: opt.isBoundary,
                          });
                          setActiveExtraModal(null);
                        }}
                        className="min-h-[46px] p-2 rounded-xl bg-slate-800/80 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-400 text-left transition active:scale-95"
                      >
                        <div className="font-black text-xs text-indigo-200 font-mono">{opt.label}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeExtraModal === 'bye' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs tabular-nums">
                {[
                  { runs: 1, badge: '1B', label: '1 Bye', desc: 'Strike swaps' },
                  { runs: 2, badge: '2B', label: '2 Byes', desc: 'Strike stays' },
                  { runs: 3, badge: '3B', label: '3 Byes', desc: 'Strike swaps' },
                  { runs: 4, badge: '4B', label: '4 Byes', desc: 'Boundary · Stays', isBoundary: true },
                  { runs: 5, badge: '5B', label: '5 Byes', desc: 'Strike swaps' },
                  { runs: 6, badge: '6B', label: '6 Byes', desc: 'Strike stays' },
                ].map((opt) => (
                  <button
                    key={opt.runs}
                    type="button"
                    onClick={() => {
                      onScoreBall(0, 'bye', opt.runs, opt.isBoundary ? { isBoundary: true } : undefined);
                      setActiveExtraModal(null);
                    }}
                    className="min-h-[54px] p-2.5 rounded-xl bg-slate-800 hover:bg-amber-950/60 border border-slate-700 hover:border-amber-500 text-left transition active:scale-95 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-amber-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] font-semibold text-amber-200/80">{opt.label}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1">{opt.desc}</span>
                  </button>
                ))}
              </div>
            )}

            {activeExtraModal === 'legbye' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs tabular-nums">
                {[
                  { runs: 1, badge: '1LB', label: '1 Leg Bye', desc: 'Strike swaps' },
                  { runs: 2, badge: '2LB', label: '2 Leg Byes', desc: 'Strike stays' },
                  { runs: 3, badge: '3LB', label: '3 Leg Byes', desc: 'Strike swaps' },
                  { runs: 4, badge: '4LB', label: '4 Leg Byes', desc: 'Boundary · Stays', isBoundary: true },
                  { runs: 5, badge: '5LB', label: '5 Leg Byes', desc: 'Strike swaps' },
                  { runs: 6, badge: '6LB', label: '6 Leg Byes', desc: 'Strike stays' },
                ].map((opt) => (
                  <button
                    key={opt.runs}
                    type="button"
                    onClick={() => {
                      onScoreBall(0, 'legbye', opt.runs, opt.isBoundary ? { isBoundary: true } : undefined);
                      setActiveExtraModal(null);
                    }}
                    className="min-h-[54px] p-2.5 rounded-xl bg-slate-800 hover:bg-teal-950/60 border border-slate-700 hover:border-teal-500 text-left transition active:scale-95 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-teal-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] font-semibold text-teal-200/80">{opt.label}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1">{opt.desc}</span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveExtraModal(null)}
              className="w-full min-h-[44px] py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ======================== SCORING DISPLAY STYLE MODAL ======================== */}
      {showThemeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Select Scoring Console Display Style"
        >
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-3xl p-5 text-white shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Scoring Console Display Style
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Choose between clean light pad, night mode, or broadcast styles
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowThemeModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close style selector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1">
              {(Object.values(SCORING_THEMES) as ScoringThemeDefinition[]).map((thm) => {
                const isSelected = activeThemeId === thm.id;
                return (
                  <button
                    key={thm.id}
                    type="button"
                    onClick={() => handleSelectTheme(thm.id)}
                    className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-950/40 ring-1 ring-emerald-400'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-xs text-white truncate">{thm.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-semibold text-slate-400">{thm.badge}</span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-snug">{thm.tagline}</p>

                    <div className="flex items-center justify-between pt-1 border-t border-white/10 font-mono text-[10px] tabular-nums">
                      <span className="font-semibold text-slate-400">Sample</span>
                      <span className={`font-black text-xs ${thm.scoreColor}`}>
                        184/3 <span className="text-[10px] font-normal opacity-75">(18.2 ov)</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>Style preference is saved locally on your device</span>
              <button
                type="button"
                onClick={() => setShowThemeModal(false)}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
