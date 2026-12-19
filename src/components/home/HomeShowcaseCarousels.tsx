import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building,
  ChevronLeft,
  ChevronRight,
  Crown,
  Hand,
  Layers,
  Link2,
  Pause,
  Play,
  ShieldCheck,
  Target,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type {
  HomeBoardSlide,
  HomeOfficialSlide,
  HomeTopPerformerSlide,
  PerformerDiscipline,
} from '../../utils/homeShowcase';

export type SlideDesignPreset =
  | 'dynamic'
  | 'stage_glide'
  | 'flip_3d'
  | 'cinema_zoom'
  | 'curtain_sweep';

export const SLIDE_DESIGN_PRESETS: { id: SlideDesignPreset; label: string }[] = [
  { id: 'dynamic', label: 'Auto Styles' },
  { id: 'stage_glide', label: 'Stage Glide' },
  { id: 'flip_3d', label: '3D Deck' },
  { id: 'cinema_zoom', label: 'Focus Zoom' },
  { id: 'curtain_sweep', label: 'Broadcast Wipe' },
];

export const SLIDE_PRESET_STORAGE_KEY = 'cs_home_slide_preset_v1';

export function loadSavedSlidePreset(): SlideDesignPreset {
  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(SLIDE_PRESET_STORAGE_KEY) as SlideDesignPreset | null;
      if (saved && SLIDE_DESIGN_PRESETS.some((p) => p.id === saved)) {
        return saved;
      }
    }
  } catch {
    // Fallback to dynamic
  }
  return 'dynamic';
}

interface DisciplineTheme {
  id: PerformerDiscipline;
  label: string;
  surfaceStyle: string;
  borderClass: string;
  headerBg: string;
  accentText: string;
  secondaryText: string;
  heroStatClass: string;
  statTileBg: string;
  barGradient: string;
  ringColor: string;
  buttonClass: string;
  avatarRing: string;
  avatarFallback: string;
  dotActive: string;
  contourTone: string;
  tabActive: string;
  icon: React.ReactNode;
}

const DISCIPLINE_THEMES: Record<PerformerDiscipline, DisciplineTheme> = {
  batting: {
    id: 'batting',
    label: 'Batsmen',
    surfaceStyle:
      'radial-gradient(circle at 85% 12%, rgba(251, 191, 36, 0.28), transparent 46%), radial-gradient(circle at 12% 90%, rgba(249, 115, 22, 0.18), transparent 48%), linear-gradient(145deg, #161005 0%, #091124 55%, #050a18 100%)',
    borderClass: 'border-amber-400/45',
    headerBg: 'bg-amber-950/35 border-amber-400/20',
    accentText: 'text-amber-300',
    secondaryText: 'text-orange-200',
    heroStatClass: 'text-amber-300 drop-shadow-[0_4px_24px_rgba(251,191,36,0.35)]',
    statTileBg: 'bg-black/45 border-amber-400/25',
    barGradient: 'bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-300',
    ringColor: '#fbbf24',
    buttonClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_8px_24px_rgba(251,191,36,0.28)]',
    avatarRing: 'border-amber-300/70 shadow-[0_0_28px_rgba(251,191,36,0.28)]',
    avatarFallback: 'bg-gradient-to-br from-amber-500/35 to-orange-700/40 text-amber-100',
    dotActive: 'bg-amber-400',
    contourTone: '#fbbf24',
    tabActive: 'bg-amber-400 text-slate-950 font-bold',
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  bowling: {
    id: 'bowling',
    label: 'Bowlers',
    surfaceStyle:
      'radial-gradient(circle at 85% 12%, rgba(16, 185, 129, 0.28), transparent 46%), radial-gradient(circle at 12% 90%, rgba(20, 184, 166, 0.18), transparent 48%), linear-gradient(145deg, #041914 0%, #061422 55%, #040a16 100%)',
    borderClass: 'border-emerald-400/45',
    headerBg: 'bg-emerald-950/35 border-emerald-400/20',
    accentText: 'text-emerald-300',
    secondaryText: 'text-teal-200',
    heroStatClass: 'text-emerald-300 drop-shadow-[0_4px_24px_rgba(16,185,129,0.35)]',
    statTileBg: 'bg-black/45 border-emerald-400/25',
    barGradient: 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-300',
    ringColor: '#34d399',
    buttonClass: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.28)]',
    avatarRing: 'border-emerald-300/70 shadow-[0_0_28px_rgba(16,185,129,0.28)]',
    avatarFallback: 'bg-gradient-to-br from-emerald-500/35 to-teal-700/40 text-emerald-100',
    dotActive: 'bg-emerald-400',
    contourTone: '#34d399',
    tabActive: 'bg-emerald-400 text-slate-950 font-bold',
    icon: <Target className="w-4 h-4 text-emerald-300 shrink-0" />,
  },
  fielding: {
    id: 'fielding',
    label: 'Fielders',
    surfaceStyle:
      'radial-gradient(circle at 85% 12%, rgba(56, 189, 248, 0.30), transparent 46%), radial-gradient(circle at 12% 90%, rgba(37, 99, 235, 0.22), transparent 48%), linear-gradient(145deg, #05162d 0%, #071229 55%, #04091a 100%)',
    borderClass: 'border-sky-400/45',
    headerBg: 'bg-sky-950/35 border-sky-400/20',
    accentText: 'text-sky-300',
    secondaryText: 'text-cyan-200',
    heroStatClass: 'text-sky-300 drop-shadow-[0_4px_24px_rgba(56,189,248,0.35)]',
    statTileBg: 'bg-black/45 border-sky-400/25',
    barGradient: 'bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-300',
    ringColor: '#38bdf8',
    buttonClass: 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.28)]',
    avatarRing: 'border-sky-300/70 shadow-[0_0_28px_rgba(56,189,248,0.28)]',
    avatarFallback: 'bg-gradient-to-br from-sky-500/35 to-blue-700/40 text-sky-100',
    dotActive: 'bg-sky-400',
    contourTone: '#38bdf8',
    tabActive: 'bg-sky-400 text-slate-950 font-bold',
    icon: <Hand className="w-4 h-4 text-sky-300 shrink-0" />,
  },
  allround: {
    id: 'allround',
    label: 'All-Rounders',
    surfaceStyle:
      'radial-gradient(circle at 85% 12%, rgba(99, 102, 241, 0.28), transparent 46%), radial-gradient(circle at 12% 90%, rgba(245, 158, 11, 0.16), transparent 48%), linear-gradient(145deg, #110d2a 0%, #091228 55%, #04091a 100%)',
    borderClass: 'border-indigo-400/45',
    headerBg: 'bg-indigo-950/35 border-indigo-400/20',
    accentText: 'text-indigo-200',
    secondaryText: 'text-amber-200',
    heroStatClass: 'text-amber-300 drop-shadow-[0_4px_24px_rgba(245,158,11,0.3)]',
    statTileBg: 'bg-black/45 border-indigo-400/25',
    barGradient: 'bg-gradient-to-r from-indigo-400 via-cyan-300 to-amber-300',
    ringColor: '#818cf8',
    buttonClass: 'bg-gradient-to-r from-amber-400 to-cyan-400 hover:from-amber-300 hover:to-cyan-300 text-slate-950',
    avatarRing: 'border-indigo-300/70 shadow-[0_0_28px_rgba(99,102,241,0.28)]',
    avatarFallback: 'bg-gradient-to-br from-indigo-500/35 to-cyan-700/40 text-indigo-100',
    dotActive: 'bg-indigo-400',
    contourTone: '#818cf8',
    tabActive: 'bg-indigo-400 text-slate-950 font-bold',
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
};

type BoardSkin = {
  surfaceStyle: string;
  accentText: string;
  barColor: string;
  ringColor: string;
  borderClass: string;
};

const BOARD_SKINS: BoardSkin[] = [
  {
    surfaceStyle:
      'radial-gradient(circle at 88% 12%, rgba(16, 185, 129, 0.24), transparent 48%), linear-gradient(145deg, rgba(6, 22, 34, 0.96) 0%, rgba(4, 9, 24, 0.99) 100%)',
    accentText: 'text-emerald-300',
    barColor: 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-300',
    ringColor: '#34d399',
    borderClass: 'border-emerald-400/35',
  },
  {
    surfaceStyle:
      'radial-gradient(circle at 88% 12%, rgba(251, 191, 36, 0.24), transparent 48%), linear-gradient(145deg, rgba(22, 17, 10, 0.96) 0%, rgba(5, 9, 24, 0.99) 100%)',
    accentText: 'text-amber-300',
    barColor: 'bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-300',
    ringColor: '#fbbf24',
    borderClass: 'border-amber-400/35',
  },
  {
    surfaceStyle:
      'radial-gradient(circle at 88% 12%, rgba(56, 189, 248, 0.26), transparent 48%), linear-gradient(145deg, rgba(6, 20, 44, 0.96) 0%, rgba(4, 9, 24, 0.99) 100%)',
    accentText: 'text-sky-300',
    barColor: 'bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-300',
    ringColor: '#38bdf8',
    borderClass: 'border-sky-400/35',
  },
];

function getSlideAnimationClass(
  preset: SlideDesignPreset,
  slideIndex: number,
  direction: 'next' | 'prev',
  reducedMotion: boolean,
): string {
  if (reducedMotion) return '';
  const resolved: Exclude<SlideDesignPreset, 'dynamic'> =
    preset === 'dynamic'
      ? (['stage_glide', 'flip_3d', 'cinema_zoom', 'curtain_sweep'] as const)[slideIndex % 4]
      : preset;

  if (resolved === 'flip_3d') {
    return direction === 'next' ? 'anim-flip-next' : 'anim-flip-prev';
  }
  if (resolved === 'cinema_zoom') {
    return 'anim-cinema-zoom';
  }
  if (resolved === 'curtain_sweep') {
    return 'anim-curtain-reveal';
  }
  return direction === 'next' ? 'anim-stage-next' : 'anim-stage-prev';
}

const StadiumContourBackdrop: React.FC<{ tone: string }> = ({ tone }) => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
    viewBox="0 0 400 220"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <ellipse cx="330" cy="36" rx="180" ry="96" fill="none" stroke={tone} strokeWidth="0.9" strokeDasharray="4 6" />
    <ellipse cx="330" cy="36" rx="124" ry="62" fill="none" stroke={tone} strokeWidth="0.7" />
    <line x1="0" y1="196" x2="400" y2="196" stroke={tone} strokeWidth="0.5" strokeOpacity="0.4" />
  </svg>
);

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  return reduced;
}

function getInitials(label: string): string {
  const parts = String(label || 'CS').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getHeroMetric(slide: HomeTopPerformerSlide): { value: string; unit: string } {
  const disc = slide.discipline || 'batting';
  if (disc === 'bowling') {
    return { value: String(slide.wickets), unit: 'WICKETS' };
  }
  if (disc === 'fielding') {
    const primary = (slide.catches ?? 0) > 0 ? slide.catches ?? 0 : slide.totalDismissals ?? 0;
    return { value: String(primary), unit: (slide.catches ?? 0) > 0 ? 'CATCHES' : 'DISMISSALS' };
  }
  return { value: slide.runs.toLocaleString(), unit: 'RUNS' };
}

function getDisciplineSubtitle(slide: HomeTopPerformerSlide): string {
  const disc = slide.discipline || 'batting';
  if (disc === 'bowling') return 'Bowling Stats';
  if (disc === 'fielding') return 'Fielding Stats';
  if (disc === 'allround') return 'All-Round Stats';
  return 'Batting Stats';
}

function getStatTiles(slide: HomeTopPerformerSlide): Array<{ label: string; value: string; toneClass: string }> {
  const disc = slide.discipline || 'batting';
  if (disc === 'bowling') {
    return [
      { label: 'Wickets', value: String(slide.wickets), toneClass: 'text-emerald-300' },
      { label: 'Economy', value: Number(slide.economy || 0).toFixed(2), toneClass: 'text-white' },
      { label: 'Best', value: slide.bestBowling || '—', toneClass: 'text-teal-200' },
      { label: 'Matches', value: String(slide.matches), toneClass: 'text-cyan-200' },
    ];
  }
  if (disc === 'fielding') {
    const total =
      slide.totalDismissals ?? (slide.catches ?? 0) + (slide.stumpings ?? 0) + (slide.runOuts ?? 0);
    return [
      { label: 'Catches', value: String(slide.catches ?? 0), toneClass: 'text-sky-300' },
      { label: 'Stumpings', value: String(slide.stumpings ?? 0), toneClass: 'text-cyan-200' },
      { label: 'Run Outs', value: String(slide.runOuts ?? 0), toneClass: 'text-white' },
      { label: 'Total', value: String(total), toneClass: 'text-amber-300' },
    ];
  }
  return [
    { label: 'Runs', value: slide.runs.toLocaleString(), toneClass: 'text-amber-300' },
    { label: 'Average', value: Number(slide.average || 0).toFixed(1), toneClass: 'text-white' },
    { label: 'Strike Rate', value: Number(slide.strikeRate || 0).toFixed(1), toneClass: 'text-orange-200' },
    { label: 'High Score', value: slide.highScoreText || String(slide.highestScore), toneClass: 'text-emerald-300' },
  ];
}

interface HeroBoardsSliderProps {
  boardSlides: HomeBoardSlide[];
  onSelectBoard: (boardId: string) => void;
  onNavigateToLinkedClubs?: () => void;
  canOpenBoards: boolean;
  slidePreset?: SlideDesignPreset;
}

export const HeroBoardsSlider: React.FC<HeroBoardsSliderProps> = ({
  boardSlides,
  onSelectBoard,
  onNavigateToLinkedClubs,
  canOpenBoards,
  slidePreset = 'dynamic',
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const totalSlides = boardSlides.length;
  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [totalSlides]);

  useEffect(() => {
    if (reducedMotion || paused || hovered || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setDirection('next');
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, paused, hovered, totalSlides]);

  if (totalSlides === 0) {
    return null;
  }

  const currentBoard = boardSlides[safeIndex];
  const skin = BOARD_SKINS[safeIndex % BOARD_SKINS.length];
  const animClass = getSlideAnimationClass(slidePreset, safeIndex, direction, reducedMotion);

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const handlePrev = () => {
    setDirection('prev');
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNext = () => {
    setDirection('next');
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || totalSlides <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(delta) > 42) {
      if (delta > 0) handleNext();
      else handlePrev();
    }
  };

  const openAction = () => {
    if (currentBoard.isLinkedClub) {
      onNavigateToLinkedClubs?.();
    } else if (canOpenBoards) {
      onSelectBoard(currentBoard.boardId);
    }
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ background: skin.surfaceStyle }}
      className={`relative overflow-hidden rounded-2xl border ${skin.borderClass} backdrop-blur-md p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-[0_18px_46px_rgba(2,6,23,0.65)] transition-colors duration-300`}
    >
      <StadiumContourBackdrop tone={skin.ringColor} />

      {!reducedMotion && (
        <div
          key={`board-sheen-${safeIndex}-${slidePreset}`}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent anim-sheen-sweep"
          aria-hidden="true"
        />
      )}

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="min-w-0 flex-1">
          <div className={`text-xs font-bold tracking-tight flex items-center gap-1.5 ${skin.accentText}`}>
            {currentBoard.isLinkedClub ? (
              <Link2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Building className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="leading-snug break-words">
              {currentBoard.isLinkedClub ? 'Live Linked Club' : 'Registered Cricket Board'}
            </span>
          </div>
          <div className="text-[11px] text-slate-300/85 mt-0.5 tabular-nums">
            {String(safeIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')} · Real Data
          </div>
        </div>

        {totalSlides > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play slider' : 'Pause slider'}
              className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous slide"
              className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next slide"
              className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Stage */}
      <div
        key={`board-stage-${currentBoard.boardId}-${slidePreset}`}
        className={`relative z-10 space-y-4 ${animClass}`}
      >
        <div className="flex items-start gap-3.5">
          <div className={`w-16 h-16 rounded-2xl overflow-hidden border ${skin.borderClass} bg-[#04091A] flex items-center justify-center shrink-0 shadow-lg`}>
            {currentBoard.logo && !failedImages[`board:${currentBoard.boardId}:${currentBoard.logo}`] ? (
              <img
                src={currentBoard.logo}
                alt={`${currentBoard.name} crest`}
                referrerPolicy="no-referrer"
                onError={() => markImageFailed(`board:${currentBoard.boardId}:${currentBoard.logo}`)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className={`font-display font-extrabold text-lg ${skin.accentText}`}>
                {getInitials(currentBoard.name)}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-white leading-snug break-words whitespace-normal">
              {currentBoard.name}
            </h3>
            <div className="text-[11px] sm:text-xs text-slate-300 mt-1 leading-snug break-words whitespace-normal">
              {[currentBoard.city, currentBoard.country].filter(Boolean).join(', ') || currentBoard.region}
              {currentBoard.registrationNumber ? ` · ${currentBoard.registrationNumber}` : ''}
            </div>
            {currentBoard.isLinkedClub ? (
              <div className={`text-[11px] font-semibold mt-1 tabular-nums leading-snug ${skin.accentText}`}>
                {currentBoard.playersCount} Squad Players · Real-time Mirror
              </div>
            ) : (
              currentBoard.description && (
                <p className="text-[11px] sm:text-xs text-slate-300/90 mt-1.5 leading-relaxed break-words">
                  {currentBoard.description}
                </p>
              )
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        {currentBoard.isLinkedClub ? (
          <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-black/45 border border-white/10 p-2 text-center">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Played</div>
              <div className="text-xs sm:text-sm font-extrabold text-white tabular-nums mt-0.5">
                {currentBoard.matchesCount ?? 0}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Won</div>
              <div className="text-xs sm:text-sm font-extrabold text-emerald-300 tabular-nums mt-0.5">
                {currentBoard.wonCount ?? 0}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Lost</div>
              <div className="text-xs sm:text-sm font-extrabold text-rose-300 tabular-nums mt-0.5">
                {currentBoard.lostCount ?? 0}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Runs</div>
              <div className="text-xs sm:text-sm font-extrabold text-amber-300 tabular-nums mt-0.5">
                {(currentBoard.totalRuns ?? 0).toLocaleString()}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-black/45 border border-white/10 p-2 text-center">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Clubs</div>
              <div className="text-xs sm:text-sm font-extrabold text-emerald-300 tabular-nums mt-0.5">
                {currentBoard.teamsCount}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Players</div>
              <div className="text-xs sm:text-sm font-extrabold text-sky-300 tabular-nums mt-0.5">
                {currentBoard.playersCount}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Officials</div>
              <div className="text-xs sm:text-sm font-extrabold text-amber-300 tabular-nums mt-0.5">
                {currentBoard.officialsCount}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-slate-300 leading-tight">Events</div>
              <div className="text-xs sm:text-sm font-extrabold text-white tabular-nums mt-0.5">
                {currentBoard.competitionsCount}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {totalSlides > 1 ? (
            <div className="flex items-center gap-1" role="tablist" aria-label="Board and club slide indicators">
              {boardSlides.map((slide, idx) => (
                <button
                  key={slide.boardId}
                  type="button"
                  onClick={() => {
                    setDirection(idx >= safeIndex ? 'next' : 'prev');
                    setActiveIndex(idx);
                  }}
                  aria-label={`Show ${slide.name}`}
                  className="min-h-[30px] px-1 flex items-center justify-center"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      idx === safeIndex ? 'w-6 bg-emerald-400' : 'w-1.5 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                </button>
              ))}
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">
              {currentBoard.isLinkedClub ? 'Synced from Live Source' : 'Verified Board Profile'}
            </span>
          )}

          {(currentBoard.isLinkedClub ? Boolean(onNavigateToLinkedClubs) : canOpenBoards) && (
            <button
              type="button"
              onClick={openAction}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>{currentBoard.isLinkedClub ? 'Open Club' : 'Open Board'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {totalSlides > 1 && !reducedMotion && (
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10 overflow-hidden" aria-hidden="true">
          <div
            key={`board-bar-${safeIndex}`}
            className={`h-full w-full ${skin.barColor} anim-slide-progress`}
            style={{
              animationDuration: '5000ms',
              animationPlayState: paused || hovered ? 'paused' : 'running',
            }}
          />
        </div>
      )}
    </div>
  );
};

interface HomeShowcaseCarouselsProps {
  boards: { id: string; name: string; status?: string }[];
  selectedBoardFilter: string | 'ALL';
  onChangeBoardFilter: (boardId: string | 'ALL') => void;
  topPerformerSlides: HomeTopPerformerSlide[];
  officialSlides: HomeOfficialSlide[];
  onSelectBoard: (boardId: string) => void;
  onSelectPlayer?: (playerId: string) => void;
  onNavigateToLinkedClubs?: () => void;
  canOpenBoards: boolean;
  canOpenPlayers: boolean;
  slidePreset?: SlideDesignPreset;
  onChangeSlidePreset?: (preset: SlideDesignPreset) => void;
}

export const HomeShowcaseCarousels: React.FC<HomeShowcaseCarouselsProps> = ({
  boards,
  selectedBoardFilter,
  onChangeBoardFilter,
  topPerformerSlides,
  officialSlides,
  onSelectBoard,
  onSelectPlayer,
  onNavigateToLinkedClubs,
  canOpenBoards,
  canOpenPlayers,
  slidePreset: controlledPreset,
  onChangeSlidePreset,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [internalPreset, setInternalPreset] = useState<SlideDesignPreset>(loadSavedSlidePreset);
  const slidePreset = controlledPreset ?? internalPreset;

  const handleSelectPreset = (nextPreset: SlideDesignPreset) => {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(SLIDE_PRESET_STORAGE_KEY, nextPreset);
      }
    } catch {
      // Ignore storage failures
    }
    setInternalPreset(nextPreset);
    onChangeSlidePreset?.(nextPreset);
  };

  const [disciplineFilter, setDisciplineFilter] = useState<'ALL' | PerformerDiscipline>('ALL');
  const [perfIndex, setPerfIndex] = useState(0);
  const [perfDirection, setPerfDirection] = useState<'next' | 'prev'>('next');
  const [perfPaused, setPerfPaused] = useState(false);
  const [perfHovered, setPerfHovered] = useState(false);
  const perfTouchStartX = useRef<number | null>(null);

  const [offIndex, setOffIndex] = useState(0);
  const [offDirection, setOffDirection] = useState<'next' | 'prev'>('next');
  const [offPaused, setOffPaused] = useState(false);
  const [offHovered, setOffHovered] = useState(false);
  const offTouchStartX = useRef<number | null>(null);

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeBoardsList = useMemo(
    () => boards.filter((b) => b && b.status !== 'INACTIVE'),
    [boards],
  );

  const availableDisciplines = useMemo(() => {
    const present = new Set<PerformerDiscipline>();
    for (const s of topPerformerSlides) {
      present.add(s.discipline || 'batting');
    }
    return (['batting', 'bowling', 'fielding', 'allround'] as PerformerDiscipline[]).filter((d) =>
      present.has(d),
    );
  }, [topPerformerSlides]);

  const filteredPerformers = useMemo(() => {
    if (disciplineFilter === 'ALL') return topPerformerSlides;
    return topPerformerSlides.filter((s) => (s.discipline || 'batting') === disciplineFilter);
  }, [topPerformerSlides, disciplineFilter]);

  const totalPerfSlides = filteredPerformers.length;
  const safePerfIndex = totalPerfSlides > 0 ? perfIndex % totalPerfSlides : 0;

  const totalOffSlides = officialSlides.length;
  const safeOffIndex = totalOffSlides > 0 ? offIndex % totalOffSlides : 0;

  useEffect(() => {
    setPerfIndex(0);
  }, [selectedBoardFilter, disciplineFilter, filteredPerformers.length]);

  useEffect(() => {
    setOffIndex(0);
  }, [selectedBoardFilter, officialSlides.length]);

  useEffect(() => {
    if (disciplineFilter !== 'ALL' && !availableDisciplines.includes(disciplineFilter)) {
      setDisciplineFilter('ALL');
    }
  }, [disciplineFilter, availableDisciplines]);

  useEffect(() => {
    if (reducedMotion || perfPaused || perfHovered || totalPerfSlides <= 1) return;
    const timer = window.setInterval(() => {
      setPerfDirection('next');
      setPerfIndex((prev) => (prev + 1) % totalPerfSlides);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [reducedMotion, perfPaused, perfHovered, totalPerfSlides]);

  useEffect(() => {
    if (reducedMotion || offPaused || offHovered || totalOffSlides <= 1) return;
    const timer = window.setInterval(() => {
      setOffDirection('next');
      setOffIndex((prev) => (prev + 1) % totalOffSlides);
    }, 5400);
    return () => window.clearInterval(timer);
  }, [reducedMotion, offPaused, offHovered, totalOffSlides]);

  const upcomingQueue = useMemo(() => {
    if (totalPerfSlides <= 1) return [];
    const list: Array<{ slide: HomeTopPerformerSlide; index: number }> = [];
    const count = Math.min(4, totalPerfSlides - 1);
    for (let step = 1; step <= count; step++) {
      const idx = (safePerfIndex + step) % totalPerfSlides;
      list.push({ slide: filteredPerformers[idx], index: idx });
    }
    return list;
  }, [filteredPerformers, safePerfIndex, totalPerfSlides]);

  // Show zero fake slides: hide entire section when no real performer or official records exist
  if (topPerformerSlides.length === 0 && officialSlides.length === 0) {
    return null;
  }

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const stepPerf = (dir: 'next' | 'prev') => {
    if (totalPerfSlides <= 1) return;
    setPerfDirection(dir);
    setPerfIndex((prev) =>
      dir === 'next' ? (prev + 1) % totalPerfSlides : (prev - 1 + totalPerfSlides) % totalPerfSlides,
    );
  };

  const stepOff = (dir: 'next' | 'prev') => {
    if (totalOffSlides <= 1) return;
    setOffDirection(dir);
    setOffIndex((prev) =>
      dir === 'next' ? (prev + 1) % totalOffSlides : (prev - 1 + totalOffSlides) % totalOffSlides,
    );
  };

  const currentPerformer = totalPerfSlides > 0 ? filteredPerformers[safePerfIndex] : null;
  const perfTheme = DISCIPLINE_THEMES[currentPerformer?.discipline || 'batting'];
  const perfAnimClass = getSlideAnimationClass(slidePreset, safePerfIndex, perfDirection, reducedMotion);
  const heroMetric = currentPerformer ? getHeroMetric(currentPerformer) : null;
  const statTiles = currentPerformer ? getStatTiles(currentPerformer) : [];

  const currentOfficial = totalOffSlides > 0 ? officialSlides[safeOffIndex] : null;
  const offAnimClass = getSlideAnimationClass(slidePreset, safeOffIndex, offDirection, reducedMotion);

  const showBoth = Boolean(currentPerformer) && Boolean(currentOfficial);
  const widePerfMode = Boolean(currentPerformer) && !currentOfficial;

  return (
    <section className="space-y-4">
      {/* Section Header + Transition Style Switcher + Source Filter */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-white flex items-center gap-2 tracking-tight">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                {showBoth
                  ? 'Top Performers & Board Officials'
                  : currentPerformer
                  ? 'Real-Time Top Performers'
                  : 'Board Officials Showcase'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-emerald-300 mt-0.5 tabular-nums">
              {currentPerformer && `${totalPerfSlides} verified performer slides`}
              {showBoth && ' · '}
              {currentOfficial && `${totalOffSlides} active officials`}
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-[#071128] border border-white/10 overflow-x-auto scrollbar-none max-w-full"
            role="group"
            aria-label="Slide design and transition styles"
          >
            <span className="px-2 text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Motion</span>
            </span>
            {SLIDE_DESIGN_PRESETS.map((preset) => {
              const active = slidePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 text-slate-950 font-bold shadow'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Bar: Discipline Switcher + Boards/Clubs Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {availableDisciplines.length > 1 && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#071128] border border-white/10 overflow-x-auto scrollbar-none max-w-full">
              <button
                type="button"
                onClick={() => setDisciplineFilter('ALL')}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  disciplineFilter === 'ALL'
                    ? 'bg-white text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                All Leaders
              </button>
              {availableDisciplines.map((disc) => {
                const theme = DISCIPLINE_THEMES[disc];
                const active = disciplineFilter === disc;
                return (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => setDisciplineFilter(disc)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                      active ? theme.tabActive : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {theme.label}
                  </button>
                );
              })}
            </div>
          )}

          {activeBoardsList.length > 1 && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#071128] border border-white/10 overflow-x-auto scrollbar-none max-w-full">
              <button
                type="button"
                onClick={() => onChangeBoardFilter('ALL')}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  selectedBoardFilter === 'ALL'
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                All Sources ({activeBoardsList.length})
              </button>
              {activeBoardsList.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChangeBoardFilter(b.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    selectedBoardFilter === b.id
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sliders Grid: Balanced full-width stage when only one real stream exists */}
      <div className={`grid grid-cols-1 ${showBoth ? 'lg:grid-cols-2' : 'lg:grid-cols-1'} gap-5 items-stretch`}>
        {/* ==================== SLIDER A: REAL TOP PERFORMERS ==================== */}
        {currentPerformer && heroMetric && (
          <article
            onMouseEnter={() => setPerfHovered(true)}
            onMouseLeave={() => setPerfHovered(false)}
            onTouchStart={(e) => {
              perfTouchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (perfTouchStartX.current === null || totalPerfSlides <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? perfTouchStartX.current;
              const delta = perfTouchStartX.current - endX;
              perfTouchStartX.current = null;
              if (Math.abs(delta) > 42) {
                stepPerf(delta > 0 ? 'next' : 'prev');
              }
            }}
            style={{ background: perfTheme.surfaceStyle }}
            className={`relative rounded-3xl border ${perfTheme.borderClass} overflow-hidden shadow-[0_24px_60px_rgba(2,6,23,0.7)] flex flex-col justify-between transition-all duration-500`}
          >
            <StadiumContourBackdrop tone={perfTheme.contourTone} />

            {!reducedMotion && (
              <div
                key={`perf-sheen-${safePerfIndex}-${slidePreset}`}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/12 to-transparent anim-sheen-sweep z-20"
                aria-hidden="true"
              />
            )}

            {/* Header Bar */}
            <div
              className={`relative z-10 px-4 sm:px-6 py-3 border-b ${perfTheme.headerBg} flex items-center justify-between gap-2`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 flex-1">
                {perfTheme.icon}
                <span className={`font-display font-extrabold text-xs sm:text-sm ${perfTheme.accentText} leading-snug`}>
                  {currentPerformer.disciplineLabel || 'Top Performer'}
                </span>
                <span className="text-slate-500 text-xs" aria-hidden="true">·</span>
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-snug break-words">
                  {currentPerformer.boardName}
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono text-slate-300 tabular-nums mr-1">
                  {String(safePerfIndex + 1).padStart(2, '0')}/{String(totalPerfSlides).padStart(2, '0')}
                </span>
                {totalPerfSlides > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPerfPaused((p) => !p)}
                      aria-label={perfPaused ? 'Play performers slider' : 'Pause performers slider'}
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
                    >
                      {perfPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => stepPerf('prev')}
                      aria-label="Previous performer slide"
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepPerf('next')}
                      aria-label="Next performer slide"
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Slide Body */}
            <div
              key={`perf-stage-${currentPerformer.playerId}-${slidePreset}`}
              className={`relative z-10 p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5 ${perfAnimClass}`}
            >
              <div
                className={
                  widePerfMode
                    ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-center'
                    : 'space-y-5'
                }
              >
                {/* Left / Main Identity + Giant Hero Metric */}
                <div className={widePerfMode ? 'lg:col-span-6 space-y-4' : 'space-y-4'}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                      <div className="relative shrink-0">
                        <div
                          className={`w-18 h-18 sm:w-22 sm:h-22 rounded-2xl overflow-hidden border-2 ${perfTheme.avatarRing} bg-[#04091A] flex items-center justify-center`}
                        >
                          {currentPerformer.photoUrl &&
                          !failedImages[`player:${currentPerformer.playerId}:${currentPerformer.photoUrl}`] ? (
                            <img
                              src={currentPerformer.photoUrl}
                              alt={`${currentPerformer.name} portrait`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                markImageFailed(
                                  `player:${currentPerformer.playerId}:${currentPerformer.photoUrl}`,
                                )
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span
                              className={`font-display text-2xl sm:text-3xl font-black w-full h-full flex items-center justify-center ${perfTheme.avatarFallback}`}
                            >
                              {getInitials(currentPerformer.name)}
                            </span>
                          )}
                        </div>
                        {currentPerformer.boardRank === 1 && (
                          <div
                            className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 border-2 border-[#050a18] flex items-center justify-center absolute -top-2 -right-2 shadow-md"
                            aria-label="Rank 1 Leader"
                          >
                            <Crown className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className={`text-[11px] font-extrabold uppercase tracking-wide ${perfTheme.accentText} tabular-nums leading-snug break-words`}>
                          Rank #{currentPerformer.boardRank} · {currentPerformer.disciplineLabel || 'Leader'} · {getDisciplineSubtitle(currentPerformer)}
                        </div>
                        <h3 className="font-display text-base sm:text-lg lg:text-xl font-black text-white leading-snug break-words whitespace-normal">
                          {currentPerformer.name}
                        </h3>
                        <div className="text-[11px] sm:text-xs font-medium text-slate-200 leading-snug break-words whitespace-normal">
                          {currentPerformer.primaryRole}
                          {currentPerformer.boardLocation ? ` · ${currentPerformer.boardLocation}` : ''}
                          {!currentPerformer.isLinkedClub && currentPerformer.teamName
                            ? ` · ${currentPerformer.teamName}`
                            : ''}
                        </div>
                        {(currentPerformer.battingStyle || currentPerformer.bowlingStyle) && (
                          <div className="text-[10.5px] sm:text-[11px] text-slate-300 leading-snug break-words">
                            {[currentPerformer.battingStyle, currentPerformer.bowlingStyle]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>

                    {!widePerfMode && (
                      <div className="text-right shrink-0 pl-1">
                        <div className={`font-display text-2xl sm:text-3xl font-black tabular-nums leading-none ${perfTheme.heroStatClass}`}>
                          {heroMetric.value}
                        </div>
                        <div className="text-[9px] sm:text-[10px] font-extrabold tracking-wider text-slate-200 mt-1">
                          {heroMetric.unit}
                        </div>
                      </div>
                    )}
                  </div>

                  {widePerfMode && (
                    <div className={`rounded-2xl border ${perfTheme.statTileBg} px-5 py-4 flex items-center justify-between gap-4`}>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                          Leading Stat
                        </div>
                        <div className={`font-display text-4xl sm:text-5xl font-black tabular-nums leading-none mt-1 ${perfTheme.heroStatClass}`}>
                          {heroMetric.value}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className={`text-xs font-extrabold tracking-widest ${perfTheme.accentText}`}>
                          {heroMetric.unit}
                        </div>
                        <div className="text-xs text-slate-300 tabular-nums">
                          {currentPerformer.matches} Matches Played
                        </div>
                        {currentPerformer.isLinkedClub ? (
                          <div className="text-[11px] text-emerald-300 font-semibold">
                            Synced Live Record
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400">
                            {currentPerformer.teamName}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right / Telemetry Stat Deck + Up Next Queue */}
                <div className={widePerfMode ? 'lg:col-span-6 space-y-4' : 'space-y-4'}>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {statTiles.map((tile) => (
                      <div
                        key={tile.label}
                        className={`rounded-2xl border ${perfTheme.statTileBg} px-2.5 py-2.5 text-center`}
                      >
                        <div className="text-[10px] sm:text-[11px] font-semibold text-slate-200 leading-tight whitespace-normal">
                          {tile.label}
                        </div>
                        <div className={`text-sm sm:text-base font-black tabular-nums mt-1 break-words ${tile.toneClass}`}>
                          {tile.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {widePerfMode && upcomingQueue.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                        Up Next in Rotation
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {upcomingQueue.map(({ slide, index }) => {
                          const qTheme = DISCIPLINE_THEMES[slide.discipline || 'batting'];
                          const qMetric = getHeroMetric(slide);
                          return (
                            <button
                              key={slide.playerId}
                              type="button"
                              onClick={() => {
                                setPerfDirection(index >= safePerfIndex ? 'next' : 'prev');
                                setPerfIndex(index);
                              }}
                              className="rounded-xl bg-black/45 hover:bg-black/70 border border-white/10 hover:border-white/25 px-3 py-2 text-left flex items-center justify-between gap-2.5 transition min-w-0"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] sm:text-xs font-bold text-white leading-snug break-words whitespace-normal">
                                  {slide.name}
                                </div>
                                <div className={`text-[10px] font-semibold leading-snug break-words ${qTheme.accentText}`}>
                                  #{slide.boardRank} {slide.disciplineLabel} · {getDisciplineSubtitle(slide)}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className={`text-xs sm:text-sm font-black tabular-nums ${qTheme.accentText}`}>
                                  {qMetric.value}
                                </div>
                                <div className="text-[9px] text-slate-300">{qMetric.unit}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Controls & Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] sm:text-xs text-slate-200 tabular-nums leading-relaxed break-words whitespace-normal">
                    {currentPerformer.matches} Matches
                    {(currentPerformer.fifties ?? 0) > 0 ? ` · ${currentPerformer.fifties}×50s` : ''}
                    {(currentPerformer.hundreds ?? 0) > 0 ? ` · ${currentPerformer.hundreds}×100s` : ''}
                    {(currentPerformer.fours ?? 0) > 0 ? ` · ${currentPerformer.fours} Fours` : ''}
                    {(currentPerformer.sixes ?? 0) > 0 ? ` · ${currentPerformer.sixes} Sixes` : ''}
                    {currentPerformer.discipline === 'batting' && (currentPerformer.wickets ?? 0) > 0
                      ? ` · ${currentPerformer.wickets} Wickets`
                      : ''}
                    {currentPerformer.discipline === 'bowling' && (currentPerformer.runs ?? 0) > 0
                      ? ` · ${currentPerformer.runs} Runs`
                      : ''}
                    {currentPerformer.discipline === 'fielding' && (currentPerformer.runs ?? 0) > 0
                      ? ` · ${currentPerformer.runs} Runs`
                      : ''}
                    {currentPerformer.discipline === 'fielding' && (currentPerformer.wickets ?? 0) > 0
                      ? ` · ${currentPerformer.wickets} Wickets`
                      : ''}
                    {currentPerformer.discipline !== 'fielding' && (currentPerformer.catches ?? 0) > 0
                      ? ` · ${currentPerformer.catches} Catches`
                      : ''}
                    {(currentPerformer.stumpings ?? 0) > 0 && currentPerformer.discipline !== 'fielding'
                      ? ` · ${currentPerformer.stumpings} Stumpings`
                      : ''}
                    {(currentPerformer.runOuts ?? 0) > 0 && currentPerformer.discipline !== 'fielding'
                      ? ` · ${currentPerformer.runOuts} Run Outs`
                      : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {totalPerfSlides > 1 && (
                    <div className="hidden sm:flex items-center gap-1 mr-1" aria-label="Performer slide indicators">
                      {filteredPerformers.slice(0, 10).map((s, idx) => (
                        <button
                          key={s.playerId}
                          type="button"
                          onClick={() => {
                            setPerfDirection(idx >= safePerfIndex ? 'next' : 'prev');
                            setPerfIndex(idx);
                          }}
                          aria-label={`Show ${s.name}`}
                          className="min-h-[28px] px-0.5 flex items-center justify-center"
                        >
                          <span
                            className={`block h-1.5 rounded-full transition-all duration-300 ${
                              idx === safePerfIndex
                                ? `w-6 ${perfTheme.dotActive}`
                                : 'w-1.5 bg-white/25 hover:bg-white/50'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {currentPerformer.isLinkedClub ? (
                    onNavigateToLinkedClubs && (
                      <button
                        type="button"
                        onClick={onNavigateToLinkedClubs}
                        className={`min-h-[40px] px-4 py-1.5 rounded-xl font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap ${perfTheme.buttonClass}`}
                      >
                        <span>View Full Stats</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )
                  ) : (
                    <>
                      {onSelectPlayer && canOpenPlayers && (
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(currentPerformer.playerId)}
                          className={`min-h-[40px] px-4 py-1.5 rounded-xl font-extrabold text-xs transition-all active:scale-95 whitespace-nowrap ${perfTheme.buttonClass}`}
                        >
                          View Player
                        </button>
                      )}
                      {canOpenBoards && (
                        <button
                          type="button"
                          onClick={() => onSelectBoard(currentPerformer.boardId)}
                          className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs transition-all active:scale-95 whitespace-nowrap"
                        >
                          Open Board
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {totalPerfSlides > 1 && !reducedMotion && (
              <div className="relative z-20 h-[3px] w-full bg-white/10 overflow-hidden" aria-hidden="true">
                <div
                  key={`perf-bar-${safePerfIndex}-${disciplineFilter}`}
                  className={`h-full w-full ${perfTheme.barGradient} anim-slide-progress`}
                  style={{
                    animationDuration: '4800ms',
                    animationPlayState: perfPaused || perfHovered ? 'paused' : 'running',
                  }}
                />
              </div>
            )}
          </article>
        )}

        {/* ==================== SLIDER B: REAL BOARD OFFICIALS ==================== */}
        {currentOfficial && (
          <article
            onMouseEnter={() => setOffHovered(true)}
            onMouseLeave={() => setOffHovered(false)}
            onTouchStart={(e) => {
              offTouchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (offTouchStartX.current === null || totalOffSlides <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? offTouchStartX.current;
              const delta = offTouchStartX.current - endX;
              offTouchStartX.current = null;
              if (Math.abs(delta) > 42) {
                stepOff(delta > 0 ? 'next' : 'prev');
              }
            }}
            style={{
              background:
                'radial-gradient(circle at 86% 12%, rgba(34, 211, 238, 0.24), transparent 46%), radial-gradient(circle at 12% 90%, rgba(16, 185, 129, 0.16), transparent 48%), linear-gradient(145deg, #06182c 0%, #050d20 55%, #04091a 100%)',
            }}
            className="relative rounded-3xl border border-cyan-400/40 overflow-hidden shadow-[0_24px_60px_rgba(2,6,23,0.7)] flex flex-col justify-between transition-colors duration-300"
          >
            <StadiumContourBackdrop tone="#22d3ee" />

            {!reducedMotion && (
              <div
                key={`off-sheen-${safeOffIndex}-${slidePreset}`}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent anim-sheen-sweep z-20"
                aria-hidden="true"
              />
            )}

            <div className="relative z-10 px-4 sm:px-5 py-3 border-b border-cyan-400/20 bg-cyan-950/35 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <UserCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                <span className="font-display font-extrabold text-xs sm:text-sm text-cyan-200 leading-snug break-words">
                  Board Officials
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono text-slate-300 tabular-nums mr-1">
                  {String(safeOffIndex + 1).padStart(2, '0')}/{String(totalOffSlides).padStart(2, '0')}
                </span>
                {totalOffSlides > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setOffPaused((p) => !p)}
                      aria-label={offPaused ? 'Play board officials slider' : 'Pause board officials slider'}
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
                    >
                      {offPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => stepOff('prev')}
                      aria-label="Previous board official slide"
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepOff('next')}
                      aria-label="Next board official slide"
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center transition-transform active:scale-95"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div
              key={`off-stage-${currentOfficial.officialId}-${slidePreset}`}
              className={`relative z-10 p-5 flex-1 flex flex-col justify-between gap-4 ${offAnimClass}`}
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl overflow-hidden border border-cyan-400/40 bg-[#04091A] flex items-center justify-center shrink-0">
                    {currentOfficial.boardLogo &&
                    !failedImages[`off-board:${currentOfficial.boardId}:${currentOfficial.boardLogo}`] ? (
                      <img
                        src={currentOfficial.boardLogo}
                        alt={`${currentOfficial.boardName} logo`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          markImageFailed(
                            `off-board:${currentOfficial.boardId}:${currentOfficial.boardLogo}`,
                          )
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-extrabold text-cyan-300">
                        {getInitials(currentOfficial.boardName)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs font-bold text-cyan-300 leading-snug break-words">
                      {currentOfficial.boardName}
                    </div>
                    <div className="text-[10.5px] sm:text-[11px] text-slate-300 leading-snug break-words">
                      {currentOfficial.boardLocation}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs sm:text-sm font-extrabold text-emerald-300 tabular-nums">
                    Rank #{currentOfficial.boardRank}
                  </div>
                  <div className="text-[10.5px] sm:text-[11px] text-slate-300 leading-snug max-w-[160px] break-words">
                    {currentOfficial.officialRole}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-cyan-300/60 bg-gradient-to-br from-[#0B1733] to-[#04091A] flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(34,211,238,0.22)]">
                  {currentOfficial.photo &&
                  !failedImages[`official:${currentOfficial.officialId}:${currentOfficial.photo}`] ? (
                    <img
                      src={currentOfficial.photo}
                      alt={`${currentOfficial.fullName} portrait`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        markImageFailed(`official:${currentOfficial.officialId}:${currentOfficial.photo}`)
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-2xl font-extrabold text-cyan-200">
                      {getInitials(currentOfficial.fullName)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-white leading-snug break-words whitespace-normal">
                    {currentOfficial.fullName}
                  </h3>
                  <div className="text-[11px] sm:text-xs font-semibold text-cyan-300 leading-snug break-words whitespace-normal">
                    {currentOfficial.officialRole}
                    {currentOfficial.designation &&
                    currentOfficial.designation !== currentOfficial.officialRole
                      ? ` · ${currentOfficial.designation}`
                      : ''}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Verified Public Board Official</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-black/45 border border-cyan-400/20 p-3.5 min-h-[68px] flex items-center">
                <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed break-words whitespace-normal">
                  {currentOfficial.bio
                    ? currentOfficial.bio
                    : `Serving as ${currentOfficial.designation || currentOfficial.officialRole} for ${currentOfficial.boardName}, overseeing sanctioned club operations and competitions.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <div className="flex items-center gap-1">
                  {officialSlides.slice(0, 8).map((s, idx) => (
                    <button
                      key={s.officialId}
                      type="button"
                      onClick={() => {
                        setOffDirection(idx >= safeOffIndex ? 'next' : 'prev');
                        setOffIndex(idx);
                      }}
                      aria-label={`Show ${s.fullName}`}
                      className="min-h-[28px] px-0.5 flex items-center justify-center"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          idx === safeOffIndex ? 'w-6 bg-cyan-400' : 'w-1.5 bg-white/25 hover:bg-white/50'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                {canOpenBoards && (
                  <button
                    type="button"
                    onClick={() => onSelectBoard(currentOfficial.boardId)}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <span>Open Board</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {totalOffSlides > 1 && !reducedMotion && (
              <div className="relative z-20 h-[3px] w-full bg-white/10 overflow-hidden" aria-hidden="true">
                <div
                  key={`off-bar-${safeOffIndex}`}
                  className="h-full w-full bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 anim-slide-progress"
                  style={{
                    animationDuration: '5400ms',
                    animationPlayState: offPaused || offHovered ? 'paused' : 'running',
                  }}
                />
              </div>
            )}
          </article>
        )}
      </div>
    </section>
  );
};
