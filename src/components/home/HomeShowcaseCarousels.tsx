import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Building,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import type { HomeBoardSlide, HomeOfficialSlide, HomeTopPerformerSlide } from '../../utils/homeShowcase';
import promoLeaderboardImg from '../../assets/images/promo_leaderboard_slide_1796894715849.jpg';
import promoOfficialsImg from '../../assets/images/promo_officials_governance_1796894716399.jpg';
import promoBroadcastImg from '../../assets/images/promo_broadcast_studio_1796894716360.jpg';
import scoringArtworkImg from '../../assets/images/crickslab_scoring_artwork_1796539310111.jpg';
import trophyEmblemImg from '../../assets/images/crickslab_trophy_emblem_1796539309122.jpg';
import heroStadiumImg from '../../assets/images/crickslab_hero_stadium_1796539309678.jpg';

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

type TemplateSkin = {
  surfaceStyle: string;
  accentText: string;
  barColor: string;
  ringColor: string;
  templateLabel: string;
};

const TEMPLATE_SKINS: TemplateSkin[] = [
  {
    surfaceStyle:
      'radial-gradient(circle at 88% 14%, rgba(16, 185, 129, 0.20), transparent 48%), linear-gradient(145deg, rgba(7, 17, 40, 0.96) 0%, rgba(4, 9, 26, 0.98) 100%)',
    accentText: 'text-emerald-300',
    barColor: 'bg-emerald-400',
    ringColor: '#34d399',
    templateLabel: 'Emerald Turf Template',
  },
  {
    surfaceStyle:
      'radial-gradient(circle at 88% 14%, rgba(245, 158, 11, 0.22), transparent 48%), linear-gradient(145deg, rgba(16, 20, 42, 0.96) 0%, rgba(5, 9, 24, 0.98) 100%)',
    accentText: 'text-amber-300',
    barColor: 'bg-amber-400',
    ringColor: '#fbbf24',
    templateLabel: 'Champions Gold Template',
  },
  {
    surfaceStyle:
      'radial-gradient(circle at 88% 14%, rgba(6, 182, 212, 0.22), transparent 48%), linear-gradient(145deg, rgba(8, 22, 48, 0.96) 0%, rgba(4, 9, 26, 0.98) 100%)',
    accentText: 'text-cyan-300',
    barColor: 'bg-cyan-400',
    ringColor: '#22d3ee',
    templateLabel: 'Broadcast Studio Template',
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

function getTemplateSkin(preset: SlideDesignPreset, slideIndex: number, offset = 0): TemplateSkin {
  if (preset === 'dynamic') {
    return TEMPLATE_SKINS[(slideIndex + offset) % TEMPLATE_SKINS.length];
  }
  if (preset === 'flip_3d') return TEMPLATE_SKINS[1];
  if (preset === 'curtain_sweep') return TEMPLATE_SKINS[2];
  return TEMPLATE_SKINS[offset % TEMPLATE_SKINS.length];
}

const RatingRing: React.FC<{ value: number; color: string; label?: string }> = ({
  value,
  color,
  label = 'OVR',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center" aria-label={`Rating ${clamped}`}>
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="3.2" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[11px] font-extrabold text-white tabular-nums">{clamped}</span>
        <span className="text-[8px] font-semibold text-slate-400 tracking-tight">{label}</span>
      </div>
    </div>
  );
};

const StadiumContourBackdrop: React.FC<{ tone: string }> = ({ tone }) => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
    viewBox="0 0 400 220"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <ellipse cx="320" cy="40" rx="180" ry="95" fill="none" stroke={tone} strokeWidth="0.8" strokeDasharray="4 5" />
    <ellipse cx="320" cy="40" rx="125" ry="62" fill="none" stroke={tone} strokeWidth="0.6" />
    <line x1="0" y1="196" x2="400" y2="196" stroke={tone} strokeWidth="0.5" strokeOpacity="0.4" />
  </svg>
);

interface AppPromoSlide {
  id: string;
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  subtitleUrdu: string;
  description: string;
  ctaLabel: string;
  ctaType: 'boards' | 'players' | 'match' | 'competitions' | 'matches';
  accentClass: string;
}

const APP_BOARD_PROMO_SLIDES: AppPromoSlide[] = [
  {
    id: 'board-promo-1',
    image: heroStadiumImg,
    imageAlt: 'CricSphere floodlit stadium arena',
    eyebrow: 'Cricket Boards',
    title: 'Registered Cricket Boards & Clubs',
    subtitleUrdu: 'رجسٹرڈ کرکٹ بورڈز، کلبز اور مقابلے',
    description: 'View board squads, fixtures, clubs, and officials.',
    ctaLabel: 'Explore Boards',
    ctaType: 'boards',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'board-promo-2',
    image: promoBroadcastImg,
    imageAlt: 'CricSphere live match scoreboard graphics',
    eyebrow: 'Live Matches',
    title: 'Live Scorecards & Points Tables',
    subtitleUrdu: 'لائیو اسکور کارڈز اور پوائنٹس ٹیبل',
    description: 'Follow ball-by-ball live scores, fixtures, and board standings.',
    ctaLabel: 'Explore Matches',
    ctaType: 'matches',
    accentClass: 'text-cyan-300',
  },
];

const APP_PERFORMER_PROMO_SLIDES: AppPromoSlide[] = [
  {
    id: 'perf-promo-1',
    image: promoLeaderboardImg,
    imageAlt: 'Cricket player rankings and batting leaderboard',
    eyebrow: 'Top Performers',
    title: 'Player Rankings & Career Stats',
    subtitleUrdu: 'بورڈ میں کھلاڑی شامل ہوتے ہی ان کے رینک کے مطابق سلائیڈز خودکار چلنے لگیں گی',
    description: 'Compare runs, averages, strike rates, and bowling wickets across boards.',
    ctaLabel: 'Players Directory',
    ctaType: 'players',
    accentClass: 'text-amber-300',
  },
  {
    id: 'perf-promo-2',
    image: scoringArtworkImg,
    imageAlt: 'Cricket LED stumps and match ball',
    eyebrow: 'Live Scoring',
    title: 'Ball-by-Ball Match Stats',
    subtitleUrdu: 'ہر میچ کی اسکورنگ خودکار کھلاڑی کے کیریئر ریکارڈ میں شامل ہوتی ہے',
    description: 'Track live innings, batting records, and bowling spells.',
    ctaLabel: 'Start Live Match',
    ctaType: 'match',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'perf-promo-3',
    image: trophyEmblemImg,
    imageAlt: 'Championship cricket trophy emblem',
    eyebrow: 'Leaderboards',
    title: 'Top Scorers & Wicket-Takers',
    subtitleUrdu: 'ہر بورڈ اور ٹورنامنٹ کے نمایاں کھلاڑی',
    description: 'View ranked players across registered clubs and tournaments.',
    ctaLabel: 'Leagues & Tables',
    ctaType: 'competitions',
    accentClass: 'text-cyan-300',
  },
];

const APP_OFFICIAL_PROMO_SLIDES: AppPromoSlide[] = [
  {
    id: 'official-promo-1',
    image: promoOfficialsImg,
    imageAlt: 'Cricket board governance and officials panel',
    eyebrow: 'Board Officials',
    title: 'Cricket Board Officials & Panels',
    subtitleUrdu: 'بورڈ میں آفیشلز شامل ہوتے ہی ان کے عہدے اور رینک کے مطابق سلائیڈز چلنے لگیں گی',
    description: 'View board presidents, chairmen, secretaries, and committee officials.',
    ctaLabel: 'Cricket Boards',
    ctaType: 'boards',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'official-promo-2',
    image: promoBroadcastImg,
    imageAlt: 'CricSphere live broadcast console',
    eyebrow: 'Match Officials',
    title: 'Board Leadership & Public Profiles',
    subtitleUrdu: 'بورڈ آفیشلز کے عہدے اور پروفائلز',
    description: 'Public board profiles with private contact details kept protected.',
    ctaLabel: 'Matches Center',
    ctaType: 'matches',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'official-promo-3',
    image: heroStadiumImg,
    imageAlt: 'Evening floodlit cricket stadium',
    eyebrow: 'Cricket Boards',
    title: 'Boards, Clubs & Tournaments',
    subtitleUrdu: 'ہر کرکٹ بورڈ کے آفیشلز، کلبز اور مقابلے',
    description: 'Select a board above or add officials inside Board Management.',
    ctaLabel: 'Explore Boards',
    ctaType: 'boards',
    accentClass: 'text-amber-300',
  },
];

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

interface HeroBoardsSliderProps {
  boardSlides: HomeBoardSlide[];
  onSelectBoard: (boardId: string) => void;
  onNavigateToBoards: () => void;
  onNavigateToMatches: () => void;
  canOpenBoards: boolean;
  canOpenMatches: boolean;
  slidePreset?: SlideDesignPreset;
}

export const HeroBoardsSlider: React.FC<HeroBoardsSliderProps> = ({
  boardSlides,
  onSelectBoard,
  onNavigateToBoards,
  onNavigateToMatches,
  canOpenBoards,
  canOpenMatches,
  slidePreset = 'dynamic',
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const usingPromo = boardSlides.length === 0;
  const totalSlides = usingPromo ? APP_BOARD_PROMO_SLIDES.length : boardSlides.length;
  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [boardSlides.length]);

  useEffect(() => {
    if (reducedMotion || paused || hovered || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setDirection('next');
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, paused, hovered, totalSlides]);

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

  const currentBoard = !usingPromo ? boardSlides[safeIndex] : null;
  const currentPromo = usingPromo ? APP_BOARD_PROMO_SLIDES[safeIndex] : null;
  const skin = getTemplateSkin(slidePreset, safeIndex, 0);
  const animClass = getSlideAnimationClass(slidePreset, safeIndex, direction, reducedMotion);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ background: skin.surfaceStyle }}
      className="relative overflow-hidden rounded-2xl border border-emerald-400/25 backdrop-blur-md p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xl transition-colors duration-300"
    >
      <StadiumContourBackdrop tone={skin.ringColor} />

      {/* Diagonal Specular Sweep on Slide Entrance */}
      {!reducedMotion && (
        <div
          key={`board-sheen-${safeIndex}-${slidePreset}`}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent anim-sheen-sweep"
          aria-hidden="true"
        />
      )}

      {/* Slider Header & Controls */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <div className={`text-xs font-bold tracking-tight flex items-center gap-1.5 ${skin.accentText}`}>
            <Building className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Cricket Boards Slideshow</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums flex items-center gap-1.5">
            <span>{usingPromo ? 'App Showcase' : `0${safeIndex + 1} · ${totalSlides} Active Boards`}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{skin.templateLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play boards slider' : 'Pause boards slider'}
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous cricket board slide"
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next cricket board slide"
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Animated Slide Stage */}
      <div
        key={`board-stage-${currentBoard?.boardId || currentPromo?.id || safeIndex}-${slidePreset}`}
        className={`relative z-10 ${animClass}`}
      >
        {currentBoard ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-emerald-400/40 bg-[#04091A] flex items-center justify-center shrink-0 shadow-lg">
                {currentBoard.logo && !failedImages[`board:${currentBoard.boardId}:${currentBoard.logo}`] ? (
                  <img
                    src={currentBoard.logo}
                    alt={`${currentBoard.name} crest`}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed(`board:${currentBoard.boardId}:${currentBoard.logo}`)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-display font-extrabold text-lg text-emerald-300">
                    {getInitials(currentBoard.name)}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-emerald-300/90 tabular-nums">
                  {String(safeIndex + 1).padStart(2, '0')}. Official Board Profile
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-white truncate mt-0.5">
                  {currentBoard.name}
                </h3>
                <div className="text-xs text-cyan-300 mt-0.5 truncate">
                  {[currentBoard.city, currentBoard.country].filter(Boolean).join(', ') || currentBoard.region}
                  {currentBoard.registrationNumber ? ` · ${currentBoard.registrationNumber}` : ''}
                </div>
                {currentBoard.description && (
                  <p className="text-xs text-slate-300 line-clamp-2 mt-1.5 leading-relaxed">
                    {currentBoard.description}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 rounded-xl bg-[#04091A]/90 border border-slate-800/90 p-2.5 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Clubs</div>
                <div className="text-sm font-extrabold text-emerald-400 tabular-nums mt-0.5">
                  {currentBoard.teamsCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Players</div>
                <div className="text-sm font-extrabold text-cyan-400 tabular-nums mt-0.5">
                  {currentBoard.playersCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Officials</div>
                <div className="text-sm font-extrabold text-amber-400 tabular-nums mt-0.5">
                  {currentBoard.officialsCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Events</div>
                <div className="text-sm font-extrabold text-white tabular-nums mt-0.5">
                  {currentBoard.competitionsCount}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              {totalSlides > 1 ? (
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Board slide indicators">
                  {boardSlides.map((slide, idx) => (
                    <button
                      key={slide.boardId}
                      type="button"
                      onClick={() => {
                        setDirection(idx >= safeIndex ? 'next' : 'prev');
                        setActiveIndex(idx);
                      }}
                      aria-label={`Show ${slide.name}`}
                      className="min-h-[32px] px-1 flex items-center justify-center"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          idx === safeIndex ? 'w-7 bg-emerald-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-400">Verified Board Profile</span>
              )}

              {canOpenBoards && (
                <button
                  type="button"
                  onClick={() => onSelectBoard(currentBoard.boardId)}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Open Board</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : currentPromo ? (
          <div className="space-y-3">
            <div className="relative h-36 rounded-xl overflow-hidden border border-slate-800 bg-[#04091A]">
              {!failedImages[`promo:${currentPromo.id}`] ? (
                <img
                  src={currentPromo.image}
                  alt={currentPromo.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => markImageFailed(`promo:${currentPromo.id}`)}
                  className={`w-full h-full object-cover object-center ${!reducedMotion ? 'anim-ken-burns' : ''}`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-950">
                  <Building className="w-8 h-8 text-emerald-400" />
                </div>
              )}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(180deg, rgba(4,9,26,0.12) 0%, rgba(4,9,26,0.92) 100%)',
                }}
              />
              <div className="absolute bottom-2.5 left-3.5 right-3.5">
                <div className={`text-[11px] font-bold tracking-tight ${currentPromo.accentClass}`}>
                  {currentPromo.eyebrow}
                </div>
                <div className="text-sm sm:text-base font-bold text-white truncate">{currentPromo.title}</div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
              {currentPromo.subtitleUrdu}
            </p>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {APP_BOARD_PROMO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setDirection(idx >= safeIndex ? 'next' : 'prev');
                      setActiveIndex(idx);
                    }}
                    aria-label={`Show ${s.title}`}
                    className="min-h-[32px] px-1 flex items-center justify-center"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-300 ${
                        idx === safeIndex ? 'w-7 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {((currentPromo.ctaType === 'boards' && canOpenBoards) ||
                (currentPromo.ctaType === 'matches' && canOpenMatches)) && (
                <button
                  type="button"
                  onClick={currentPromo.ctaType === 'boards' ? onNavigateToBoards : onNavigateToMatches}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>{currentPromo.ctaLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom Live Timer Progress Rail */}
      {totalSlides > 1 && !reducedMotion && (
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/5 overflow-hidden" aria-hidden="true">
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
  onNavigateToBoards: () => void;
  onNavigateToPlayers: () => void;
  onNavigateToCompetitions: () => void;
  onNavigateToMatches: () => void;
  onOpenCreateMatch: () => void;
  canOpenBoards: boolean;
  canOpenPlayers: boolean;
  canOpenCompetitions: boolean;
  canOpenMatches: boolean;
  canOpenLiveMatch: boolean;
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
  onNavigateToBoards,
  onNavigateToPlayers,
  onNavigateToCompetitions,
  onNavigateToMatches,
  onOpenCreateMatch,
  canOpenBoards,
  canOpenPlayers,
  canOpenCompetitions,
  canOpenMatches,
  canOpenLiveMatch,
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

  const activeBoardsList = boards.filter((b) => b && b.status !== 'INACTIVE');

  const usingPromoPerformers = topPerformerSlides.length === 0;
  const totalPerfSlides = usingPromoPerformers
    ? APP_PERFORMER_PROMO_SLIDES.length
    : topPerformerSlides.length;
  const safePerfIndex = totalPerfSlides > 0 ? perfIndex % totalPerfSlides : 0;

  const usingPromoOfficials = officialSlides.length === 0;
  const totalOffSlides = usingPromoOfficials
    ? APP_OFFICIAL_PROMO_SLIDES.length
    : officialSlides.length;
  const safeOffIndex = totalOffSlides > 0 ? offIndex % totalOffSlides : 0;

  useEffect(() => {
    setPerfIndex(0);
  }, [selectedBoardFilter, topPerformerSlides.length]);

  useEffect(() => {
    setOffIndex(0);
  }, [selectedBoardFilter, officialSlides.length]);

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

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const handlePromoAction = (ctaType: AppPromoSlide['ctaType']) => {
    if (ctaType === 'boards' && canOpenBoards) {
      onNavigateToBoards();
    } else if (ctaType === 'players' && canOpenPlayers) {
      onNavigateToPlayers();
    } else if (ctaType === 'competitions' && canOpenCompetitions) {
      onNavigateToCompetitions();
    } else if (ctaType === 'match' && canOpenLiveMatch) {
      onOpenCreateMatch();
    } else if (canOpenMatches) {
      onNavigateToMatches();
    }
  };

  const stepPerf = (dir: 'next' | 'prev') => {
    setPerfDirection(dir);
    setPerfIndex((prev) => (dir === 'next' ? (prev + 1) % totalPerfSlides : (prev - 1 + totalPerfSlides) % totalPerfSlides));
  };

  const stepOff = (dir: 'next' | 'prev') => {
    setOffDirection(dir);
    setOffIndex((prev) => (dir === 'next' ? (prev + 1) % totalOffSlides : (prev - 1 + totalOffSlides) % totalOffSlides));
  };

  const currentPerformer = !usingPromoPerformers ? topPerformerSlides[safePerfIndex] : null;
  const currentPerfPromo = usingPromoPerformers ? APP_PERFORMER_PROMO_SLIDES[safePerfIndex] : null;
  const perfSkin = getTemplateSkin(slidePreset, safePerfIndex, 1);
  const perfAnimClass = getSlideAnimationClass(slidePreset, safePerfIndex, perfDirection, reducedMotion);

  const currentOfficial = !usingPromoOfficials ? officialSlides[safeOffIndex] : null;
  const currentOffPromo = usingPromoOfficials ? APP_OFFICIAL_PROMO_SLIDES[safeOffIndex] : null;
  const offSkin = getTemplateSkin(slidePreset, safeOffIndex, 2);
  const offAnimClass = getSlideAnimationClass(slidePreset, safeOffIndex, offDirection, reducedMotion);

  return (
    <section className="space-y-4">
      {/* Section Header + Transition Style Switcher + Board Filter Tabs */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <span>Top Performers &amp; Board Officials</span>
            </h2>
            <p className="text-xs sm:text-sm text-emerald-300/90 mt-0.5" dir="rtl">
              بورڈ کی ہیڈنگ کے ساتھ ٹاپ پرفارمرز، بورڈز آفیشلز اور سلائیڈز
            </p>
          </div>

          {/* Curated Slide Style & Transition Preset Switcher */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-[#071128] border border-slate-800 overflow-x-auto scrollbar-none max-w-full"
            role="group"
            aria-label="Slide design and transition styles"
          >
            <span className="px-2.5 text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Slide Style</span>
            </span>
            {SLIDE_DESIGN_PRESETS.map((preset) => {
              const active = slidePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-bold shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeBoardsList.length > 0 && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#071128] border border-slate-800 overflow-x-auto scrollbar-none max-w-full self-start">
            <button
              type="button"
              onClick={() => onChangeBoardFilter('ALL')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                selectedBoardFilter === 'ALL'
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              All Boards ({activeBoardsList.length})
            </button>
            {activeBoardsList.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onChangeBoardFilter(b.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  selectedBoardFilter === b.id
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dual Sliders Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* ==================== SLIDER A: TOP PERFORMERS ==================== */}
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
          style={{ background: perfSkin.surfaceStyle }}
          className="relative rounded-3xl border border-amber-500/25 overflow-hidden shadow-xl flex flex-col justify-between transition-colors duration-300"
        >
          <StadiumContourBackdrop tone={perfSkin.ringColor} />

          {!reducedMotion && (
            <div
              key={`perf-sheen-${safePerfIndex}-${slidePreset}`}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent anim-sheen-sweep z-20"
              aria-hidden="true"
            />
          )}

          {/* Card Header Bar */}
          <div className="relative z-10 px-5 py-3.5 border-b border-white/10 bg-[#04091A]/75 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-display font-bold text-sm text-white truncate">
                Top Performers Slides
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-amber-300 font-medium hidden sm:inline truncate" dir="rtl">
                ٹاپ پرفارمرز
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono text-slate-400 tabular-nums mr-1">
                {String(safePerfIndex + 1).padStart(2, '0')}/{String(totalPerfSlides).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setPerfPaused((p) => !p)}
                aria-label={perfPaused ? 'Play top performers slider' : 'Pause top performers slider'}
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                {perfPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => stepPerf('prev')}
                aria-label="Previous top performer slide"
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepPerf('next')}
                aria-label="Next top performer slide"
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            key={`perf-stage-${currentPerformer?.playerId || currentPerfPromo?.id || safePerfIndex}-${slidePreset}`}
            className={`relative z-10 flex-1 flex flex-col justify-between ${perfAnimClass}`}
          >
            {currentPerformer ? (
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                {/* Board Heading Banner */}
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-400/35 bg-[#04091A] flex items-center justify-center shrink-0">
                      {currentPerformer.boardLogo &&
                      !failedImages[`perf-board:${currentPerformer.boardId}:${currentPerformer.boardLogo}`] ? (
                        <img
                          src={currentPerformer.boardLogo}
                          alt={`${currentPerformer.boardName} logo`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            markImageFailed(
                              `perf-board:${currentPerformer.boardId}:${currentPerformer.boardLogo}`,
                            )
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-extrabold text-amber-300">
                          {getInitials(currentPerformer.boardName)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-amber-300 truncate">
                        {currentPerformer.boardName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {currentPerformer.boardLocation}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-extrabold text-amber-400 tabular-nums">
                        Rank #{currentPerformer.boardRank}
                      </div>
                      <div className="text-[11px] text-slate-400">Board Leader</div>
                    </div>
                    <RatingRing value={currentPerformer.overallRating} color={perfSkin.ringColor} label="OVR" />
                  </div>
                </div>

                {/* Performer Identity */}
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border border-cyan-400/40 bg-gradient-to-br from-[#0B1733] to-[#04091A] flex items-center justify-center shrink-0 shadow-lg">
                    {currentPerformer.photoUrl &&
                    !failedImages[`player:${currentPerformer.playerId}:${currentPerformer.photoUrl}`] ? (
                      <img
                        src={currentPerformer.photoUrl}
                        alt={`${currentPerformer.name} portrait`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          markImageFailed(`player:${currentPerformer.playerId}:${currentPerformer.photoUrl}`)
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-2xl font-extrabold text-cyan-300">
                        {getInitials(currentPerformer.name)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white truncate">
                      {currentPerformer.name}
                    </h3>
                    <div className="text-xs font-semibold text-emerald-300 truncate">
                      {currentPerformer.teamName} · {currentPerformer.primaryRole}
                    </div>
                    <div className="text-xs text-slate-400 truncate tabular-nums">
                      {currentPerformer.battingStyle} · {currentPerformer.bowlingStyle}
                    </div>
                  </div>
                </div>

                {/* Performance Telemetry Strip */}
                <div className="grid grid-cols-4 gap-2 rounded-2xl bg-[#04091A]/90 border border-slate-800 p-3 text-center">
                  <div>
                    <div className="text-[11px] text-slate-400">Runs</div>
                    <div className="text-base font-extrabold text-amber-400 tabular-nums mt-0.5">
                      {currentPerformer.runs}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Avg</div>
                    <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
                      {Number(currentPerformer.average || 0).toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">SR</div>
                    <div className="text-base font-extrabold text-cyan-300 tabular-nums mt-0.5">
                      {Number(currentPerformer.strikeRate || 0).toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Wickets</div>
                    <div className="text-base font-extrabold text-emerald-400 tabular-nums mt-0.5">
                      {currentPerformer.wickets}
                    </div>
                  </div>
                </div>

                {/* Slide Footer & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-400 tabular-nums">
                    {currentPerformer.matches} Matches · HS {currentPerformer.highestScore} · Best{' '}
                    {currentPerformer.bestBowling}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onSelectPlayer && canOpenPlayers && (
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(currentPerformer.playerId)}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-all active:scale-95 whitespace-nowrap"
                      >
                        View Player
                      </button>
                    )}
                    {canOpenBoards && (
                      <button
                        type="button"
                        onClick={() => onSelectBoard(currentPerformer.boardId)}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs transition-all active:scale-95 whitespace-nowrap"
                      >
                        Open Board
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : currentPerfPromo ? (
              <div className="flex-1 flex flex-col justify-between">
                <div className="relative h-48 sm:h-52 bg-[#04091A] overflow-hidden">
                  {!failedImages[`perf-promo:${currentPerfPromo.id}`] ? (
                    <img
                      src={currentPerfPromo.image}
                      alt={currentPerfPromo.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(`perf-promo:${currentPerfPromo.id}`)}
                      className={`w-full h-full object-cover object-center ${!reducedMotion ? 'anim-ken-burns' : ''}`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-950 to-slate-950">
                      <Award className="w-10 h-10 text-amber-400" />
                    </div>
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(4,9,26,0.16) 0%, rgba(7,17,40,0.96) 100%)',
                    }}
                  />
                  <div className="absolute bottom-3 left-5 right-5">
                    <div className={`text-xs font-bold tracking-tight ${currentPerfPromo.accentClass}`}>
                      {String(safePerfIndex + 1).padStart(2, '0')}. {currentPerfPromo.eyebrow}
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5 text-balance">
                      {currentPerfPromo.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-xs sm:text-sm text-emerald-300 font-medium leading-relaxed" dir="rtl">
                    {currentPerfPromo.subtitleUrdu}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {currentPerfPromo.description}
                  </p>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1">
                      {APP_PERFORMER_PROMO_SLIDES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setPerfDirection(idx >= safePerfIndex ? 'next' : 'prev');
                            setPerfIndex(idx);
                          }}
                          aria-label={`Show ${s.title}`}
                          className="min-h-[32px] px-1 flex items-center justify-center"
                        >
                          <span
                            className={`block h-2 rounded-full transition-all duration-300 ${
                              idx === safePerfIndex ? 'w-7 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePromoAction(currentPerfPromo.ctaType)}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>{currentPerfPromo.ctaLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {totalPerfSlides > 1 && !reducedMotion && (
            <div className="relative z-20 h-[3px] w-full bg-white/5 overflow-hidden" aria-hidden="true">
              <div
                key={`perf-bar-${safePerfIndex}`}
                className={`h-full w-full ${perfSkin.barColor} anim-slide-progress`}
                style={{
                  animationDuration: '4800ms',
                  animationPlayState: perfPaused || perfHovered ? 'paused' : 'running',
                }}
              />
            </div>
          )}
        </article>

        {/* ==================== SLIDER B: BOARD OFFICIALS ==================== */}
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
          style={{ background: offSkin.surfaceStyle }}
          className="relative rounded-3xl border border-cyan-500/25 overflow-hidden shadow-xl flex flex-col justify-between transition-colors duration-300"
        >
          <StadiumContourBackdrop tone={offSkin.ringColor} />

          {!reducedMotion && (
            <div
              key={`off-sheen-${safeOffIndex}-${slidePreset}`}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent anim-sheen-sweep z-20"
              aria-hidden="true"
            />
          )}

          {/* Card Header Bar */}
          <div className="relative z-10 px-5 py-3.5 border-b border-white/10 bg-[#04091A]/75 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="font-display font-bold text-sm text-white truncate">
                Board Officials Slides
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-cyan-300 font-medium hidden sm:inline truncate" dir="rtl">
                بورڈز آفیشلز
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-mono text-slate-400 tabular-nums mr-1">
                {String(safeOffIndex + 1).padStart(2, '0')}/{String(totalOffSlides).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setOffPaused((p) => !p)}
                aria-label={offPaused ? 'Play board officials slider' : 'Pause board officials slider'}
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                {offPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => stepOff('prev')}
                aria-label="Previous board official slide"
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepOff('next')}
                aria-label="Next board official slide"
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-transform active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            key={`off-stage-${currentOfficial?.officialId || currentOffPromo?.id || safeOffIndex}-${slidePreset}`}
            className={`relative z-10 flex-1 flex flex-col justify-between ${offAnimClass}`}
          >
            {currentOfficial ? (
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                {/* Board Heading Banner */}
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-cyan-400/35 bg-[#04091A] flex items-center justify-center shrink-0">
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
                      <div className="text-xs font-bold text-cyan-300 truncate">
                        {currentOfficial.boardName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {currentOfficial.boardLocation}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-emerald-400 tabular-nums">
                      Rank #{currentOfficial.boardRank}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                      {currentOfficial.officialRole}
                    </div>
                  </div>
                </div>

                {/* Official Identity */}
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border border-emerald-400/40 bg-gradient-to-br from-[#0B1733] to-[#04091A] flex items-center justify-center shrink-0 shadow-lg">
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
                      <span className="font-display text-2xl font-extrabold text-emerald-300">
                        {getInitials(currentOfficial.fullName)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white truncate">
                      {currentOfficial.fullName}
                    </h3>
                    <div className="text-xs font-semibold text-cyan-300 truncate">
                      {currentOfficial.officialRole}
                      {currentOfficial.designation &&
                      currentOfficial.designation !== currentOfficial.officialRole
                        ? ` · ${currentOfficial.designation}`
                        : ''}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Verified Public Board Official</span>
                    </div>
                  </div>
                </div>

                {/* Official Statement / Role Summary */}
                <div className="rounded-2xl bg-[#04091A]/90 border border-slate-800 p-3.5 min-h-[72px] flex items-center">
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {currentOfficial.bio
                      ? currentOfficial.bio
                      : `Serving as ${currentOfficial.designation || currentOfficial.officialRole} for ${currentOfficial.boardName}, overseeing sanctioned club operations and competitions.`}
                  </p>
                </div>

                {/* Slide Footer & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                        className="min-h-[32px] px-1 flex items-center justify-center"
                      >
                        <span
                          className={`block h-2 rounded-full transition-all duration-300 ${
                            idx === safeOffIndex ? 'w-7 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  {canOpenBoards && (
                    <button
                      type="button"
                      onClick={() => onSelectBoard(currentOfficial.boardId)}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>Open Board</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ) : currentOffPromo ? (
              <div className="flex-1 flex flex-col justify-between">
                <div className="relative h-48 sm:h-52 bg-[#04091A] overflow-hidden">
                  {!failedImages[`off-promo:${currentOffPromo.id}`] ? (
                    <img
                      src={currentOffPromo.image}
                      alt={currentOffPromo.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(`off-promo:${currentOffPromo.id}`)}
                      className={`w-full h-full object-cover object-center ${!reducedMotion ? 'anim-ken-burns' : ''}`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cyan-950 to-slate-950">
                      <Users className="w-10 h-10 text-cyan-400" />
                    </div>
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(4,9,26,0.16) 0%, rgba(7,17,40,0.96) 100%)',
                    }}
                  />
                  <div className="absolute bottom-3 left-5 right-5">
                    <div className={`text-xs font-bold tracking-tight ${currentOffPromo.accentClass}`}>
                      {String(safeOffIndex + 1).padStart(2, '0')}. {currentOffPromo.eyebrow}
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5 text-balance">
                      {currentOffPromo.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-xs sm:text-sm text-cyan-300 font-medium leading-relaxed" dir="rtl">
                    {currentOffPromo.subtitleUrdu}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {currentOffPromo.description}
                  </p>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1">
                      {APP_OFFICIAL_PROMO_SLIDES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setOffDirection(idx >= safeOffIndex ? 'next' : 'prev');
                            setOffIndex(idx);
                          }}
                          aria-label={`Show ${s.title}`}
                          className="min-h-[32px] px-1 flex items-center justify-center"
                        >
                          <span
                            className={`block h-2 rounded-full transition-all duration-300 ${
                              idx === safeOffIndex ? 'w-7 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePromoAction(currentOffPromo.ctaType)}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition-all active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>{currentOffPromo.ctaLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {totalOffSlides > 1 && !reducedMotion && (
            <div className="relative z-20 h-[3px] w-full bg-white/5 overflow-hidden" aria-hidden="true">
              <div
                key={`off-bar-${safeOffIndex}`}
                className={`h-full w-full ${offSkin.barColor} anim-slide-progress`}
                style={{
                  animationDuration: '5400ms',
                  animationPlayState: offPaused || offHovered ? 'paused' : 'running',
                }}
              />
            </div>
          )}
        </article>
      </div>
    </section>
  );
};
