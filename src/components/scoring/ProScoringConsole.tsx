import React, { useState } from 'react';
import {
  CricketMatch,
  MatchInnings,
  InningsBatsman,
  InningsBowler,
} from '../../types';
import {
  RotateCcw,
  ArrowRightLeft,
  Users,
  Shield,
  UserX,
  Share2,
  FileText,
  BarChart2,
  Info,
  X,
  Radio,
  ChevronRight,
  Zap,
  RotateCw,
  Minimize2,
  ArrowLeft,
  Palette,
  Check,
  UserPlus,
} from 'lucide-react';
import { CurrentOverDisplay, CurrentOverDisplayPreset } from '../broadcast/graphics/CurrentOverDisplay';
import { cricketEngine } from '../../services/cricketEngine';

export type ExtraType = 'wide' | 'noBall' | 'noball' | 'bye' | 'legBye' | 'legbye' | 'penalty';

export type ScoringThemeId =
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
  bgClass: string;
  navClass: string;
  scoreStripClass: string;
  playerBoxClass: string;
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
  classic: {
    id: 'classic',
    name: 'CricSphere Classic',
    tagline: 'The original reliable tournament scoring console layout',
    badge: 'DEFAULT',
    bgClass: 'bg-transparent text-slate-100',
    navClass: 'bg-slate-900/90 border-slate-800 text-slate-100',
    scoreStripClass: 'bg-gradient-to-r from-[#0c142b] via-[#111e42] to-[#0d1730] border-slate-800',
    playerBoxClass: 'bg-slate-900/90 border-slate-800 text-slate-100',
    overStripClass: 'bg-slate-900/70 border-slate-800',
    keypadBoxClass: 'bg-slate-900/95 border-slate-800',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-slate-800 hover:bg-slate-750 active:bg-slate-700 border-slate-700 text-white',
    btnFourClass: 'bg-[#0284c7] hover:bg-[#0369a1] text-white',
    btnSixClass: 'bg-[#ea580c] hover:bg-[#c2410c] text-white',
    scoreColor: 'text-white',
    wicketColor: 'text-slate-400',
    oversColor: 'text-slate-300',
    overPreset: 'broadcast_capsules',
  },
  broadcast: {
    id: 'broadcast',
    name: 'CricSphere Broadcast',
    tagline: 'Television broadcast HUD inspired by Star Sports and Crickslab TV',
    badge: 'TV 4K',
    bgClass: 'bg-[#060B18] text-slate-100',
    navClass: 'bg-[#0D152A] border-sky-900/60 text-slate-100 shadow-lg shadow-sky-950/40',
    scoreStripClass: 'bg-gradient-to-r from-sky-950 via-[#0E1A38] to-slate-950 border-sky-700/60 shadow-xl shadow-sky-950/60',
    playerBoxClass: 'bg-[#0B132B]/95 border-sky-900/50 text-slate-100',
    overStripClass: 'bg-[#0D1630] border-sky-900/60',
    keypadBoxClass: 'bg-[#091124]/95 border-sky-800/50 shadow-2xl shadow-sky-950/80',
    btnRoundClass: 'rounded-xl',
    btnNumberClass: 'bg-[#101D38] hover:bg-sky-900/60 active:bg-sky-800 border-sky-800/60 text-white',
    btnFourClass: 'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-sky-500/30 shadow-md',
    btnSixClass: 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black shadow-orange-500/30 shadow-md',
    scoreColor: 'text-yellow-300 drop-shadow-[0_2px_10px_rgba(253,224,71,0.3)]',
    wicketColor: 'text-sky-300',
    oversColor: 'text-sky-400',
    overPreset: 'broadcast_capsules',
  },
  clean: {
    id: 'clean',
    name: 'CricSphere Clean',
    tagline: 'High-contrast crisp ivory daylight mode engineered for blazing sunlight',
    badge: 'DAYLIGHT',
    bgClass: 'bg-slate-100 text-slate-900',
    navClass: 'bg-white border-slate-300 text-slate-800 shadow-sm',
    scoreStripClass: 'bg-white border-slate-300 shadow-md text-slate-900',
    playerBoxClass: 'bg-white border-slate-300 text-slate-800 shadow-sm',
    overStripClass: 'bg-slate-50 border-slate-300 text-slate-800',
    keypadBoxClass: 'bg-white border-slate-300 shadow-lg',
    btnRoundClass: 'rounded-xl',
    btnNumberClass: 'bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border-slate-300 text-slate-900 font-black',
    btnFourClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    btnSixClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    scoreColor: 'text-slate-950 font-black',
    wicketColor: 'text-rose-600 font-bold',
    oversColor: 'text-slate-700',
    overPreset: 'simple_balls',
  },
  green: {
    id: 'green',
    name: 'CricSphere Green',
    tagline: 'Traditional grass cricket turf with emerald gradients & championship trophy gold',
    badge: 'TURF',
    bgClass: 'bg-[#03150D] text-emerald-50',
    navClass: 'bg-[#062417] border-emerald-800/60 text-emerald-100',
    scoreStripClass: 'bg-gradient-to-r from-[#062E1D] via-[#083D27] to-[#042014] border-emerald-700/60 shadow-lg',
    playerBoxClass: 'bg-[#062417]/95 border-emerald-800/60 text-emerald-100',
    overStripClass: 'bg-[#051E13] border-emerald-800/60',
    keypadBoxClass: 'bg-[#051F14]/95 border-emerald-800/60',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-[#0A3321] hover:bg-emerald-800/70 border-emerald-700/60 text-emerald-100',
    btnFourClass: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/50 shadow-md',
    btnSixClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-amber-900/50 shadow-md',
    scoreColor: 'text-amber-300 drop-shadow',
    wicketColor: 'text-emerald-300',
    oversColor: 'text-emerald-400',
    overPreset: 'team_colour',
  },
  dark: {
    id: 'dark',
    name: 'CricSphere Dark',
    tagline: 'Deep OLED pitch black with tactical neon lime accents for battery efficiency',
    badge: 'OLED',
    bgClass: 'bg-[#020408] text-white',
    navClass: 'bg-[#070D18] border-slate-800 text-slate-200',
    scoreStripClass: 'bg-gradient-to-r from-[#03060C] via-[#091122] to-[#03060C] border-slate-800',
    playerBoxClass: 'bg-[#060B16] border-slate-800 text-slate-200',
    overStripClass: 'bg-[#040810] border-slate-850',
    keypadBoxClass: 'bg-[#050A14] border-slate-800',
    btnRoundClass: 'rounded-xl',
    btnNumberClass: 'bg-[#0D1526] hover:bg-slate-800 border-slate-700 text-white',
    btnFourClass: 'bg-sky-600 hover:bg-sky-500 text-white',
    btnSixClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black',
    scoreColor: 'text-white',
    wicketColor: 'text-rose-400',
    oversColor: 'text-slate-400',
    overPreset: 'simple_balls',
  },
  night: {
    id: 'night',
    name: 'CricSphere Night',
    tagline: 'Midnight Lord’s sapphire navy with electric cyan floodlight presence',
    badge: 'FLOODLIGHT',
    bgClass: 'bg-[#030718] text-slate-100',
    navClass: 'bg-[#08112C] border-cyan-900/50 text-cyan-100 shadow-md shadow-cyan-950/30',
    scoreStripClass: 'bg-gradient-to-r from-[#0B1A40] via-[#081432] to-[#040A1E] border-cyan-700/50 shadow-xl shadow-cyan-950/50',
    playerBoxClass: 'bg-[#07102A]/95 border-cyan-900/50 text-slate-200',
    overStripClass: 'bg-[#060D24] border-cyan-900/50',
    keypadBoxClass: 'bg-[#060E26]/95 border-cyan-800/50',
    btnRoundClass: 'rounded-2xl',
    btnNumberClass: 'bg-[#0F1E48] hover:bg-cyan-900/50 border-cyan-800/50 text-white',
    btnFourClass: 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/30 shadow-md',
    btnSixClass: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 shadow-md',
    scoreColor: 'text-cyan-300 drop-shadow-[0_2px_10px_rgba(6,182,212,0.4)]',
    wicketColor: 'text-cyan-400',
    oversColor: 'text-cyan-500',
    overPreset: 'broadcast_capsules',
  },
  premium: {
    id: 'premium',
    name: 'CricSphere Premium',
    tagline: 'Imperial gold and obsidian velvet with prestige championship typography',
    badge: 'LUXURY',
    bgClass: 'bg-[#0C0A09] text-stone-100',
    navClass: 'bg-[#1C1917] border-amber-500/40 text-amber-200 shadow-md shadow-amber-950/30',
    scoreStripClass: 'bg-gradient-to-r from-[#1C1917] via-[#292524] to-[#141210] border-amber-500/60 shadow-xl shadow-amber-950/50',
    playerBoxClass: 'bg-[#1C1917]/95 border-amber-500/40 text-stone-200',
    overStripClass: 'bg-[#141210] border-amber-500/40',
    keypadBoxClass: 'bg-[#171412]/95 border-amber-500/40',
    btnRoundClass: 'rounded-xl',
    btnNumberClass: 'bg-[#292524] hover:bg-stone-700 border-amber-600/40 text-stone-100',
    btnFourClass: 'bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-stone-950 font-black shadow-amber-500/20 shadow-md',
    btnSixClass: 'bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-stone-950 font-black shadow-yellow-500/30 shadow-md',
    scoreColor: 'text-amber-300 drop-shadow-[0_2px_10px_rgba(245,158,11,0.4)]',
    wicketColor: 'text-stone-300',
    oversColor: 'text-amber-400',
    overPreset: 'premium_animated',
  },
  stadium: {
    id: 'stadium',
    name: 'CricSphere Stadium',
    tagline: 'Gigantic Jumbotron digital matrix numbers with radiant green LED diodes',
    badge: 'JUMBOTRON',
    bgClass: 'bg-black text-emerald-400',
    navClass: 'bg-[#050D08] border-emerald-500/50 text-emerald-300',
    scoreStripClass: 'bg-black border-2 border-emerald-500 shadow-[0_0_20px_rgba(34,197,94,0.25)]',
    playerBoxClass: 'bg-black border border-emerald-500/50 text-emerald-100',
    overStripClass: 'bg-[#030805] border-emerald-500/50',
    keypadBoxClass: 'bg-black border-2 border-emerald-500/60 shadow-[0_0_25px_rgba(34,197,94,0.2)]',
    btnRoundClass: 'rounded-lg',
    btnNumberClass: 'bg-[#05130A] hover:bg-emerald-950 border-emerald-500/60 text-emerald-300 font-mono font-black',
    btnFourClass: 'bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-black shadow-[0_0_15px_rgba(34,197,94,0.5)]',
    btnSixClass: 'bg-cyan-400 hover:bg-cyan-300 text-black font-mono font-black shadow-[0_0_15px_rgba(6,182,212,0.5)]',
    scoreColor: 'text-emerald-400 drop-shadow-[0_0_15px_rgba(34,197,94,0.7)]',
    wicketColor: 'text-rose-400',
    oversColor: 'text-emerald-300',
    overPreset: 'team_colour',
  },
  international: {
    id: 'international',
    name: 'CricSphere International',
    tagline: 'World-class ICC / Sky Sports bilateral series graphics hierarchy',
    badge: 'ICC PRO',
    bgClass: 'bg-[#080C1E] text-slate-100',
    navClass: 'bg-[#0F1738] border-indigo-700/60 text-indigo-100 shadow-md',
    scoreStripClass: 'bg-gradient-to-r from-blue-950 via-[#131F4A] to-slate-950 border-indigo-500/60 shadow-xl',
    playerBoxClass: 'bg-[#0D1638]/95 border-indigo-700/60 text-slate-100',
    overStripClass: 'bg-[#0B1330] border-indigo-700/60',
    keypadBoxClass: 'bg-[#0A122E]/95 border-indigo-700/60',
    btnRoundClass: 'rounded-xl',
    btnNumberClass: 'bg-[#15224F] hover:bg-indigo-900/60 border-indigo-600/60 text-white',
    btnFourClass: 'bg-sky-500 hover:bg-sky-400 text-white shadow-sky-500/30 shadow-md',
    btnSixClass: 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/30 shadow-md',
    scoreColor: 'text-yellow-300 drop-shadow',
    wicketColor: 'text-sky-300',
    oversColor: 'text-sky-400',
    overPreset: 'broadcast_capsules',
  },
  minimal: {
    id: 'minimal',
    name: 'CricSphere Minimal',
    tagline: 'Modern Scandinavian minimalism with hairline borders and supreme data density',
    badge: 'MINIMAL',
    bgClass: 'bg-[#09090B] text-zinc-100',
    navClass: 'bg-[#121214] border-zinc-800 text-zinc-300',
    scoreStripClass: 'bg-[#121214] border-zinc-800 text-zinc-100 shadow-sm',
    playerBoxClass: 'bg-[#121214] border-zinc-800 text-zinc-300',
    overStripClass: 'bg-[#0E0E10] border-zinc-850',
    keypadBoxClass: 'bg-[#121214] border-zinc-800',
    btnRoundClass: 'rounded-none',
    btnNumberClass: 'bg-[#1C1C1F] hover:bg-zinc-800 border-zinc-700 text-zinc-100',
    btnFourClass: 'bg-zinc-700 hover:bg-zinc-600 text-white font-bold',
    btnSixClass: 'bg-zinc-600 hover:bg-zinc-500 text-white font-bold',
    scoreColor: 'text-zinc-100',
    wicketColor: 'text-zinc-400',
    oversColor: 'text-zinc-400',
    overPreset: 'minimal_ticker',
  },
};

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
    extraOptions?: { byeRuns?: number; legByeRuns?: number; isBoundary?: boolean }
  ) => void;
  onUndoLastBall: () => void;
  onManualSwapStrike: () => void;
  onOpenWicketModal: () => void;
  onOpenPartnershipModal: () => void;
  onOpenExtrasModal: () => void;
  onOpenMoreOptions: () => void;
  onOpenRetireModal: () => void;
  onOpenScorecard: () => void;
  onOpenCommentary: () => void;
  onOpenInfo: () => void;
  onOpenAddPlayerModal?: () => void;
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
  onOpenRetireModal,
  onOpenScorecard,
  onOpenCommentary,
  onOpenInfo,
  onOpenAddPlayerModal,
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
  // Modal overlay for Extras (ensures zero vertical scrolling on keypad)
  const [activeExtraModal, setActiveExtraModal] = useState<'wide' | 'noball' | 'bye' | 'legbye' | null>(null);

  const getTeamAbbr = (name?: string): string => {
    if (!name) return 'TM';
    const clean = name.trim();
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return clean.slice(0, 3).toUpperCase();
  };

  const battingTeamAbbr = getTeamAbbr(currentInnings.battingTeamName);
  const bowlingTeamAbbr = getTeamAbbr(currentInnings.bowlingTeamName);

  // Active scoring theme with localStorage persistence
  const [activeThemeId, setActiveThemeId] = useState<ScoringThemeId>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cricsphere_scoring_theme') as ScoringThemeId;
      if (saved && SCORING_THEMES[saved]) return saved;
    }
    return 'classic';
  });
  const [showThemeModal, setShowThemeModal] = useState(false);

  const currentTheme = SCORING_THEMES[activeThemeId] || SCORING_THEMES.classic;

  const handleSelectTheme = (id: ScoringThemeId) => {
    setActiveThemeId(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cricsphere_scoring_theme', id);
    }
    setShowThemeModal(false);
  };

  // Team logo resolution
  const battingTeamLogo =
    match.currentInningsNumber === 1
      ? match.teamA?.logo || (match as any).homeTeamLogo || (match as any).battingTeamLogo
      : match.teamB?.logo || (match as any).awayTeamLogo || (match as any).battingTeamLogo;

  const thisOverBalls = cricketEngine.getThisOverDeliveriesFromInnings(match, currentInnings);
  const thisOverBowlerIds = new Set(thisOverBalls.map((b) => b.bowlerId).filter(Boolean));
  const isSplitOver = thisOverBowlerIds.size > 1;

  return (
    <div className={`w-full max-w-4xl mx-auto h-[100dvh] max-h-[100dvh] flex flex-col justify-between select-none overflow-y-auto sm:overflow-hidden px-2 sm:px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] space-y-1 sm:space-y-1.5 transition-colors duration-150 ${currentTheme.bgClass}`}>
      {/* 1. TOP STATUS & NAVIGATION BAR (Compact ~36px) */}
      <div className={`flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border shadow-sm flex-shrink-0 text-xs ${currentTheme.navClass}`}>
        <div className="flex items-center gap-1.5 sm:gap-2 truncate">
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold transition text-[11px] flex items-center gap-1 active:scale-95 flex-shrink-0"
              title="Exit Scoring Console to Workspace"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Exit</span>
            </button>
          )}
          {onMinimizeScoring && (
            <button
              onClick={onMinimizeScoring}
              className="p-1 sm:px-2 sm:py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-medium transition text-[11px] flex items-center gap-1 active:scale-95 flex-shrink-0"
              title="Minimize scoring console to view match broadcast hub"
            >
              <Minimize2 className="w-3 h-3 text-slate-400" />
              <span className="hidden sm:inline">Hub</span>
            </button>
          )}
          <span className="font-black text-xs truncate">
            {battingTeamAbbr} <span className="opacity-50 font-normal">v</span> {bowlingTeamAbbr}
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-white/10 text-[10px] opacity-80 font-medium truncate">
            {match.competitionName || match.tournamentName || `${match.format} Match`}
          </span>
          <span className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-black uppercase flex-shrink-0">
            <Radio className="w-2.5 h-2.5 animate-pulse" />
            <span className="hidden xs:inline">Live</span>
          </span>
          {(activeScorersCount > 1 || isCoScorerMode) && (
            <span
              className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-black flex-shrink-0"
              title="Real-time multi-device scoring active"
            >
              <Users className="w-2.5 h-2.5 text-emerald-400" />
              <span className="hidden sm:inline">
                {activeScorersCount > 1 ? `${activeScorersCount} Scorers Synced` : '2nd Scorer'}
              </span>
              <span className="sm:hidden">{activeScorersCount > 1 ? `${activeScorersCount}×` : '2nd'}</span>
            </span>
          )}
        </div>

        {/* Quick Nav Switches: Theme Selector, Scorecard, Stats, Info, Refresh, Share */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          <button
            onClick={() => setShowThemeModal(true)}
            className="px-2 sm:px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition active:scale-95"
            title="Switch Scoring Theme (10 Pro Styles: Classic, Broadcast, Clean, Green, Dark, Night, Premium, Stadium, International, Minimal)"
          >
            <Palette className="w-3 h-3 text-pink-400" />
            <span className="hidden sm:inline">{currentTheme.name.replace('CricSphere ', '')}</span>
          </button>
          <button
            onClick={onOpenScorecard}
            className="px-2 sm:px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition"
            title="View Full Scorecard on Current Page"
          >
            <FileText className="w-3 h-3 text-sky-400" />
            <span className="hidden xs:inline">Scorecard</span>
          </button>
          <button
            onClick={onOpenCommentary}
            className="px-2 sm:px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition"
            title="View Ball-by-Ball Commentary & Stats"
          >
            <BarChart2 className="w-3 h-3 text-emerald-400" />
            <span className="hidden xs:inline">Stats</span>
          </button>
          {onOpenAddPlayerModal && (
            <button
              onClick={onOpenAddPlayerModal}
              className="px-2 sm:px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1 transition active:scale-95"
              title="Add or View Manual Match Players"
            >
              <UserPlus className="w-3 h-3 text-emerald-400" />
              <span className="hidden xs:inline">+ Player</span>
            </button>
          )}
          <button
            onClick={onOpenInfo}
            className="p-1 sm:px-2 sm:py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition"
            title="Match Info & Rules"
          >
            <Info className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Info</span>
          </button>
          {onManualRefresh && (
            <button
              onClick={onManualRefresh}
              disabled={isRefreshing}
              className={`p-1 sm:px-2.5 sm:py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition active:scale-95 ${
                isRefreshing ? 'opacity-80 border-sky-500/80 bg-sky-950/30' : ''
              }`}
              title="Manual Refresh - Fetch latest match state immediately"
            >
              <RotateCw className={`w-3.5 h-3.5 text-sky-400 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden xs:inline">{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          )}
          {onShareMatch && (
            <button
              onClick={onShareMatch}
              className="px-2 sm:px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-[11px] font-bold flex items-center gap-1 transition active:scale-95"
              title="Share Second Scorer Link & Live Match"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">2nd Scorer</span>
            </button>
          )}
        </div>
      </div>

      {/* ALERT NOTICE (if any) */}
      {alertMsg && (
        <div
          className={`flex items-center justify-between px-3 py-1 rounded-xl text-xs font-semibold flex-shrink-0 border ${
            alertMsg.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
              : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
          }`}
        >
          <span className="truncate">{alertMsg.text}</span>
          <button onClick={onDismissAlert} className="text-slate-400 hover:text-white p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {strikeSwapNotice && (
        <div className="flex items-center justify-between px-3 py-1 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-300 text-xs font-bold flex-shrink-0">
          <div className="flex items-center gap-1.5 truncate">
            <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
            <span className="truncate">{strikeSwapNotice}</span>
          </div>
          <button onClick={onDismissStrikeSwapNotice} className="text-amber-400 hover:text-white p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. COMPACT DIGITAL SCOREBOARD STRIP (Height ~56px) */}
      <div className={`flex items-center justify-between px-3.5 py-2 rounded-2xl border shadow-md flex-shrink-0 transition-all ${currentTheme.scoreStripClass}`}>
        <div>
          <div className="flex items-center gap-2">
            {battingTeamLogo ? (
              <img src={battingTeamLogo} alt="" className="w-5 h-5 rounded-full object-cover border border-white/30" />
            ) : (
              <span className="w-5 h-5 rounded-full bg-slate-800 text-white text-[10px] font-black flex items-center justify-center border border-white/20">
                {battingTeamAbbr.slice(0, 2)}
              </span>
            )}
            <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-90">
              {currentInnings.battingTeamName}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 opacity-90 font-bold">
              {match.currentInningsNumber === 1 ? '1ST INN' : '2ND INN'}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className={`text-4xl sm:text-5xl font-black font-mono tracking-tight leading-none ${currentTheme.scoreColor}`}>
              {currentInnings.totalRuns}
              <span className={`text-2xl sm:text-3xl font-normal ml-1 ${currentTheme.wicketColor}`}> / {currentInnings.wickets}</span>
            </span>
            <span className={`text-xs sm:text-sm font-bold font-mono ${currentTheme.oversColor}`}>
              ({currentInnings.oversBowled} ov)
            </span>
          </div>
        </div>

        {/* Run Rate & Chase Equation */}
        <div className="flex items-center gap-2 sm:gap-3 text-right">
          <div className="px-2.5 py-1 rounded-xl bg-black/40 border border-white/10">
            <div className="text-[9px] uppercase font-bold opacity-75">CRR</div>
            <div className="text-xs sm:text-sm font-black font-mono leading-tight">{crr}</div>
          </div>

          {currentInnings.target && (
            <div className="px-2.5 py-1 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[9px] uppercase font-bold text-amber-400">
                Need {runsNeeded > 0 ? runsNeeded : 0} <span className="opacity-75 font-normal">({ballsRemaining}b)</span>
              </div>
              <div className="text-xs sm:text-sm font-black text-amber-300 font-mono leading-tight">
                REQ {rrr}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. ACTIVE BATSMEN & BOWLER HUD (Compact Dual-Box ~86-96px) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 flex-shrink-0 text-xs">
        {/* Batsmen Box */}
        <div className={`rounded-2xl border p-2 space-y-1 shadow-sm transition-all ${currentTheme.playerBoxClass}`}>
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-75 pb-0.5 border-b border-white/10">
            <span>Batsmen</span>
            <button
              onClick={onManualSwapStrike}
              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 font-bold flex items-center gap-1 transition text-[10px]"
              title="Swap Striker & Non-Striker"
            >
              <ArrowRightLeft className="w-2.5 h-2.5 text-sky-400" />
              Swap
            </button>
          </div>

          {/* Striker Row */}
          {striker && (
            <div className="flex items-center justify-between px-2 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <div className="flex items-center gap-1.5 truncate max-w-[55%]">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
                <span className="font-black truncate text-xs">{striker.name}</span>
                <span className="text-amber-400 font-black text-sm leading-none">*</span>
              </div>
              <div className="flex items-baseline gap-1.5 sm:gap-2 font-mono text-right flex-shrink-0">
                <span className="font-black text-sm text-amber-300">{striker.runs}</span>
                <span className="text-[10px] opacity-75">({striker.balls ?? 0})</span>
                <span className="text-[10px] opacity-75 hidden xs:inline">{striker.fours ?? 0}×4 {striker.sixes ?? 0}×6</span>
                <span className="text-[10px] text-sky-400 font-bold">{(striker.strikeRate ?? 0).toFixed(1)}</span>
              </div>
            </div>
          )}

          {/* Non-Striker Row */}
          {nonStriker && (
            <div className="flex items-center justify-between px-2 py-1 rounded-xl bg-white/5 opacity-90">
              <div className="flex items-center gap-1.5 truncate max-w-[55%]">
                <span className="w-1.5 h-1.5 rounded-full bg-transparent flex-shrink-0" />
                <span className="font-medium truncate text-xs">{nonStriker.name}</span>
              </div>
              <div className="flex items-baseline gap-1.5 sm:gap-2 font-mono text-right flex-shrink-0">
                <span className="font-bold text-sm">{nonStriker.runs ?? 0}</span>
                <span className="text-[10px] opacity-75">({nonStriker.balls ?? 0})</span>
                <span className="text-[10px] opacity-75 hidden xs:inline">{nonStriker.fours ?? 0}×4 {nonStriker.sixes ?? 0}×6</span>
                <span className="text-[10px] opacity-80 font-semibold">{(nonStriker.strikeRate ?? 0).toFixed(1)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Bowler Box */}
        <div className={`rounded-2xl border p-2 space-y-1 shadow-sm flex flex-col justify-between transition-all ${currentTheme.playerBoxClass}`}>
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-75 pb-0.5 border-b border-white/10">
            <span>Bowler</span>
            <span className="text-[10px] font-mono text-emerald-400 font-bold">
              Team {currentInnings.oversBowled || '0.0'} ov
              {currentInnings.lastBallCompletedOver ? ' • Over Complete' : ''}
            </span>
          </div>

          {currentBowler ? (
            <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="flex items-center gap-1.5 truncate max-w-[50%]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                <span className="font-black text-xs truncate">{currentBowler.name}</span>
              </div>
              <div className="flex items-baseline gap-1.5 sm:gap-2 font-mono text-right flex-shrink-0">
                <span className="font-black text-sm text-rose-400">{currentBowler.wickets ?? 0}/{currentBowler.runs ?? 0}</span>
                <span className="text-[10px] opacity-75">({currentBowler.overs || '0.0'} ov)</span>
                <span className="text-[10px] opacity-75">M:{currentBowler.maidens ?? 0}</span>
                <span className="text-[10px] text-emerald-400 font-bold">ER:{(currentBowler.economy ?? 0).toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div className="p-2 text-xs opacity-60 italic text-center">
              No bowler currently designated.
            </div>
          )}

          {/* Quick status line */}
          <div className="flex items-center justify-between text-[10px] opacity-80 px-1 pt-0.5">
            <span>Extras: <strong>{currentInnings.extras.total}</strong> (w {currentInnings.extras.wides}, nb {currentInnings.extras.noBalls}, b {currentInnings.extras.byes}, lb {currentInnings.extras.legByes})</span>
            {match.statusNote && (
              <span className="text-amber-400 font-semibold truncate max-w-[150px]">{match.statusNote}</span>
            )}
          </div>
        </div>
      </div>

      {/* 4. THIS OVER DELIVERIES TIMELINE STRIP (~32px) */}
      <div className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border shadow-sm flex-shrink-0 overflow-x-auto no-scrollbar transition-all ${currentTheme.overStripClass}`}>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider opacity-75">
            This Over
          </span>
          {isSplitOver && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Split
            </span>
          )}
        </div>

        <CurrentOverDisplay
          balls={thisOverBalls}
          stylePreset={currentTheme.overPreset}
          maxBalls={12}
          widePenalty={match.rules?.wideRuns || 1}
          noBallPenalty={match.rules?.noBallRuns || 1}
          className="flex-1 justify-end"
        />
      </div>

      {/* RECENT BALL COMMENTARY STRIP */}
      {currentInnings.balls.length > 0 && currentInnings.balls[currentInnings.balls.length - 1].commentary && (
        <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-black/40 border border-white/10 shadow-sm flex-shrink-0 text-xs opacity-90 overflow-hidden">
          <span className="font-mono font-bold text-emerald-400 text-[11px] flex-shrink-0">
            {currentInnings.balls[currentInnings.balls.length - 1].overNumber}.{currentInnings.balls[currentInnings.balls.length - 1].ballNumberInOver}
          </span>
          <span className="truncate text-[11px] font-medium flex-1">
            {currentInnings.balls[currentInnings.balls.length - 1].commentary}
          </span>
          <button
            onClick={onOpenCommentary}
            className="text-[10px] text-sky-400 hover:text-sky-300 font-bold underline flex-shrink-0 ml-1"
          >
            All balls
          </button>
        </div>
      )}

      {/* 5. PROFESSIONAL SCORING KEYPAD CONSOLE (Zero Scrolling, Tactile Large Pads) */}
      <div className={`flex-1 max-h-[300px] flex flex-col justify-between p-2 sm:p-2.5 rounded-3xl border shadow-xl gap-1.5 flex-shrink-0 transition-all ${currentTheme.keypadBoxClass}`}>
        {/* ROW 1: Extras & Wickets Bar (5 buttons) */}
        <div className="grid grid-cols-5 gap-1.5">
          <button
            onClick={() => setActiveExtraModal('wide')}
            className={`h-10 sm:h-11 ${currentTheme.btnRoundClass} bg-slate-800 hover:bg-sky-950/60 border border-slate-700 hover:border-sky-500/60 text-sky-400 font-black text-xs sm:text-sm shadow-sm transition active:scale-95 flex items-center justify-center`}
          >
            Wide
          </button>
          <button
            onClick={() => setActiveExtraModal('noball')}
            className={`h-10 sm:h-11 ${currentTheme.btnRoundClass} bg-slate-800 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-500/60 text-indigo-300 font-black text-xs sm:text-sm shadow-sm transition active:scale-95 flex items-center justify-center`}
          >
            No ball
          </button>
          <button
            onClick={() => setActiveExtraModal('bye')}
            className={`h-10 sm:h-11 ${currentTheme.btnRoundClass} bg-slate-800 hover:bg-amber-950/60 border border-slate-700 hover:border-amber-500/60 text-amber-300 font-black text-xs sm:text-sm shadow-sm transition active:scale-95 flex items-center justify-center`}
          >
            Byes
          </button>
          <button
            onClick={() => setActiveExtraModal('legbye')}
            className={`h-10 sm:h-11 ${currentTheme.btnRoundClass} bg-slate-800 hover:bg-teal-950/60 border border-slate-700 hover:border-teal-500/60 text-teal-300 font-black text-xs sm:text-sm shadow-sm transition active:scale-95 flex items-center justify-center`}
          >
            Leg byes
          </button>
          <button
            onClick={onOpenWicketModal}
            className={`h-10 sm:h-11 ${currentTheme.btnRoundClass} bg-rose-600 hover:bg-rose-500 text-white font-black text-xs sm:text-sm shadow-md transition active:scale-95 flex items-center justify-center tracking-wide`}
          >
            Wicket
          </button>
        </div>

        {/* ROW 2: Numbers 0, 1, 2, 3 (4 Large Touch Buttons) */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 flex-1">
          {[0, 1, 2, 3].map((run) => (
            <button
              key={run}
              onClick={() => onScoreBall(run)}
              className={`h-12 sm:h-14 ${currentTheme.btnRoundClass} ${currentTheme.btnNumberClass} border font-black text-2xl sm:text-3xl shadow-md transition active:scale-95 flex items-center justify-center font-mono`}
            >
              {run}
            </button>
          ))}
        </div>

        {/* ROW 3: Boundaries 4, 5, 6, and More Options (4 Large Touch Buttons) */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 flex-1">
          {/* Run 4 */}
          <button
            onClick={() => onScoreBall(4)}
            className={`h-12 sm:h-14 ${currentTheme.btnRoundClass} ${currentTheme.btnFourClass} font-black text-2xl sm:text-3xl shadow-md transition active:scale-95 flex items-center justify-center font-mono`}
          >
            4
          </button>
          {/* Run 5 */}
          <button
            onClick={() => onScoreBall(5)}
            className={`h-12 sm:h-14 ${currentTheme.btnRoundClass} ${currentTheme.btnNumberClass} border font-black text-2xl sm:text-3xl shadow-md transition active:scale-95 flex items-center justify-center font-mono`}
          >
            5
          </button>
          {/* Run 6 */}
          <button
            onClick={() => onScoreBall(6)}
            className={`h-12 sm:h-14 ${currentTheme.btnRoundClass} ${currentTheme.btnSixClass} font-black text-2xl sm:text-3xl shadow-md transition active:scale-95 flex items-center justify-center font-mono`}
          >
            6
          </button>
          {/* More Options (...) */}
          <button
            onClick={onOpenMoreOptions}
            className={`h-12 sm:h-14 ${currentTheme.btnRoundClass} bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 font-black text-xl sm:text-2xl shadow-md transition active:scale-95 flex items-center justify-center`}
            title="Custom Runs, Penalties & Overthrows"
          >
            •••
          </button>
        </div>

        {/* ROW 4: Scorer Action & Management Bar (5 buttons) */}
        <div className="grid grid-cols-5 gap-1 pt-1 border-t border-white/10">
          <button
            onClick={onUndoLastBall}
            className="py-1.5 px-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            title="Undo last recorded delivery"
          >
            <RotateCcw className="w-3 h-3 text-amber-400" />
            <span>Undo</span>
          </button>

          <button
            onClick={onManualSwapStrike}
            className="py-1.5 px-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            title="Swap striker and non-striker"
          >
            <ArrowRightLeft className="w-3 h-3 text-sky-400" />
            <span>Swap</span>
          </button>

          <button
            onClick={onOpenPartnershipModal}
            className="py-1.5 px-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            title="View current partnership details"
          >
            <Users className="w-3 h-3 text-emerald-400" />
            <span className="truncate">Partnership</span>
          </button>

          <button
            onClick={onOpenExtrasModal}
            className="py-1.5 px-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            title="View detailed extras breakdown"
          >
            <Shield className="w-3 h-3 text-indigo-400" />
            <span>Extras</span>
          </button>

          <button
            onClick={onOpenRetireModal}
            className="py-1.5 px-1 rounded-xl bg-white/10 hover:bg-white/20 border border-rose-900/60 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            title="Retire Batsman (Retired Hurt or Retired Out)"
          >
            <UserX className="w-3 h-3 text-rose-400" />
            <span>Retire</span>
          </button>
        </div>
      </div>

      {/* ======================== EXTRAS SELECTION OVERLAY BOTTOM SHEET ======================== */}
      {/* Kept as a sleek modal overlay with backdrop so the keypad NEVER shifts or scrolls! */}
      {activeExtraModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-4 text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    activeExtraModal === 'wide'
                      ? 'bg-sky-400'
                      : activeExtraModal === 'noball'
                      ? 'bg-indigo-400'
                      : activeExtraModal === 'bye'
                      ? 'bg-amber-400'
                      : 'bg-teal-400'
                  }`}
                />
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  {activeExtraModal === 'wide' && 'Wide Delivery Options'}
                  {activeExtraModal === 'noball' && 'No Ball Options (+1 Extra Run)'}
                  {activeExtraModal === 'bye' && 'Byes Options (Legal Delivery)'}
                  {activeExtraModal === 'legbye' && 'Leg Byes Options (Off the Pads)'}
                </h3>
              </div>
              <button
                onClick={() => setActiveExtraModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Wide Options */}
            {activeExtraModal === 'wide' && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { total: 1, badge: 'WD', label: '1 Wide', desc: '0 ran • Strike stays' },
                  { total: 2, badge: 'WD+1', label: '2 Wides', desc: '1 ran • Strike swaps' },
                  { total: 3, badge: 'WD+2', label: '3 Wides', desc: '2 ran • Strike stays' },
                  { total: 4, badge: 'WD+3', label: '4 Wides', desc: '3 ran • Strike swaps' },
                  { total: 5, badge: 'WD+4', label: '5 Wides', desc: '4 boundary • Strike stays', isBoundary: true },
                  { total: 6, badge: 'WD+5', label: '6 Wides', desc: '5 ran • Strike swaps' },
                ].map((opt) => (
                  <button
                    key={opt.total}
                    onClick={() => {
                      onScoreBall(0, 'wide', opt.total, opt.isBoundary ? { isBoundary: true } : undefined);
                      setActiveExtraModal(null);
                    }}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-sky-950/60 border border-slate-700 hover:border-sky-500 text-left transition active:scale-95 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm text-sky-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                        {opt.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1">{opt.desc}</span>
                  </button>
                ))}
              </div>
            )}

            {/* No Ball Options */}
            {activeExtraModal === 'noball' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    { runs: 0, badge: 'NB', desc: '1 total • Strike stays' },
                    { runs: 1, badge: 'NB+1', desc: '2 total • Strike swaps' },
                    { runs: 2, badge: 'NB+2', desc: '3 total • Strike stays' },
                    { runs: 3, badge: 'NB+3', desc: '4 total • Strike swaps' },
                    { runs: 4, badge: 'NB+4', desc: 'FOUR! • Strike stays' },
                    { runs: 5, badge: 'NB+5', desc: '6 total • Strike swaps' },
                    { runs: 6, badge: 'NB+6', desc: 'SIX! • Strike stays' },
                  ].map((opt) => (
                    <button
                      key={opt.runs}
                      onClick={() => {
                        onScoreBall(opt.runs, 'noball', 1);
                        setActiveExtraModal(null);
                      }}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-500 text-left transition active:scale-95 flex flex-col justify-between"
                    >
                      <span className="font-black text-sm text-indigo-300 font-mono">{opt.badge}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</span>
                    </button>
                  ))}
                </div>

                {/* No Ball + Byes / Leg Byes */}
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    No Ball + Byes / Leg Byes (No bat contact)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    {[
                      { label: 'NB+1B', byeRuns: 1, desc: '2 total • Swaps' },
                      { label: 'NB+2B', byeRuns: 2, desc: '3 total • Stays' },
                      { label: 'NB+4B', byeRuns: 4, desc: '5 total • Boundary', isBoundary: true },
                      { label: 'NB+1LB', legByeRuns: 1, desc: '2 total • Swaps' },
                      { label: 'NB+2LB', legByeRuns: 2, desc: '3 total • Stays' },
                      { label: 'NB+4LB', legByeRuns: 4, desc: '5 total • Boundary', isBoundary: true },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => {
                          onScoreBall(0, 'noball', 1, {
                            byeRuns: opt.byeRuns,
                            legByeRuns: opt.legByeRuns,
                            isBoundary: opt.isBoundary,
                          });
                          setActiveExtraModal(null);
                        }}
                        className="p-2 rounded-xl bg-slate-800/80 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-400 text-left transition active:scale-95"
                      >
                        <div className="font-black text-xs text-indigo-200 font-mono">{opt.label}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Byes Options */}
            {activeExtraModal === 'bye' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {[
                  { runs: 1, badge: '1B', label: '1 Bye', desc: 'Strike swaps' },
                  { runs: 2, badge: '2B', label: '2 Byes', desc: 'Strike stays' },
                  { runs: 3, badge: '3B', label: '3 Byes', desc: 'Strike swaps' },
                  { runs: 4, badge: '4B', label: '4 Byes', desc: 'Boundary • Stays', isBoundary: true },
                  { runs: 5, badge: '5B', label: '5 Byes', desc: 'Strike swaps' },
                  { runs: 6, badge: '6B', label: '6 Byes', desc: 'Strike stays' },
                ].map((opt) => (
                  <button
                    key={opt.runs}
                    onClick={() => {
                      onScoreBall(0, 'bye', opt.runs, opt.isBoundary ? { isBoundary: true } : undefined);
                      setActiveExtraModal(null);
                    }}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-950/60 border border-slate-700 hover:border-amber-500 text-left transition active:scale-95 flex flex-col justify-between"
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

            {/* Leg Byes Options */}
            {activeExtraModal === 'legbye' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {[
                  { runs: 1, badge: '1LB', label: '1 Leg Bye', desc: 'Strike swaps' },
                  { runs: 2, badge: '2LB', label: '2 Leg Byes', desc: 'Strike stays' },
                  { runs: 3, badge: '3LB', label: '3 Leg Byes', desc: 'Strike swaps' },
                  { runs: 4, badge: '4LB', label: '4 Leg Byes', desc: 'Boundary • Stays', isBoundary: true },
                  { runs: 5, badge: '5LB', label: '5 Leg Byes', desc: 'Strike swaps' },
                  { runs: 6, badge: '6LB', label: '6 Leg Byes', desc: 'Strike stays' },
                ].map((opt) => (
                  <button
                    key={opt.runs}
                    onClick={() => {
                      onScoreBall(0, 'legbye', opt.runs, opt.isBoundary ? { isBoundary: true } : undefined);
                      setActiveExtraModal(null);
                    }}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-teal-950/60 border border-slate-700 hover:border-teal-500 text-left transition active:scale-95 flex flex-col justify-between"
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
              onClick={() => setActiveExtraModal(null)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ======================== SCORING THEME SELECTION MODAL ======================== */}
      {showThemeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-3xl p-5 text-white shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-pink-400" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Select Scoring Console Theme
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Switch between 10 Crickslab-inspired professional styles
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowThemeModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Theme Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto pr-1">
              {(Object.values(SCORING_THEMES) as ScoringThemeDefinition[]).map((thm) => {
                const isSelected = activeThemeId === thm.id;
                return (
                  <button
                    key={thm.id}
                    onClick={() => handleSelectTheme(thm.id)}
                    className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'border-sky-400 bg-sky-950/40 shadow-lg shadow-sky-950/50 ring-1 ring-sky-400'
                        : 'border-slate-800 bg-slate-850 hover:border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs text-white">{thm.name}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase bg-white/10 text-slate-300">
                          {thm.badge}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-tight">
                      {thm.tagline}
                    </p>

                    {/* Visual mini score preview */}
                    <div className="flex items-center justify-between pt-1 border-t border-white/10 font-mono text-[10px]">
                      <span className="font-bold opacity-75">Preview:</span>
                      <span className={`font-black text-xs ${thm.scoreColor}`}>
                        184/3 <span className="text-[10px] font-normal opacity-75">(18.2 ov)</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>Selected theme is saved to your local device</span>
              <button
                onClick={() => setShowThemeModal(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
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
