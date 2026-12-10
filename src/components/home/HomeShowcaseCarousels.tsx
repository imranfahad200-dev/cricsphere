import React, { useEffect, useState } from 'react';
import {
  Award,
  Building,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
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
    eyebrow: 'CricSphere Cricket Network',
    title: 'Official Cricket Boards & Affiliated Clubs',
    subtitleUrdu: 'رجسٹرڈ کرکٹ بورڈز، کلبز اور مقابلوں کا مرکزی حب',
    description: 'Explore board squads, competition fixtures, verified clubs, and public executive panels.',
    ctaLabel: 'Explore Boards',
    ctaType: 'boards',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'board-promo-2',
    image: promoBroadcastImg,
    imageAlt: 'CricSphere live broadcast studio and scoreboard graphics',
    eyebrow: 'Stadium Broadcast Engine',
    title: 'Live Match Telemetry & Public Scorecards',
    subtitleUrdu: 'لائیو اسکور کارڈز اور فوری پوائنٹس ٹیبل اپڈیٹس',
    description: 'Every registered board powers instant net run rate standings and shareable match links.',
    ctaLabel: 'Explore Matches',
    ctaType: 'matches',
    accentClass: 'text-cyan-300',
  },
];

const APP_PERFORMER_PROMO_SLIDES: AppPromoSlide[] = [
  {
    id: 'perf-promo-1',
    image: promoLeaderboardImg,
    imageAlt: 'Cricket player rankings and batting leaderboard telemetry',
    eyebrow: 'CricSphere Performance Hub',
    title: 'Live Player Rankings & Career Leaderboards',
    subtitleUrdu: 'بورڈ میں کھلاڑی شامل ہوتے ہی ان کے رینک کے مطابق سلائیڈز خودکار چلنا شروع ہو جائیں گی',
    description: 'Track batting runs, strike rates, bowling economy, and board-wide rank #1 leaders in real time.',
    ctaLabel: 'Players Directory',
    ctaType: 'players',
    accentClass: 'text-amber-300',
  },
  {
    id: 'perf-promo-2',
    image: scoringArtworkImg,
    imageAlt: 'Cricket LED stumps and match ball scoring engine',
    eyebrow: 'Ball-by-Ball Telemetry',
    title: 'Instant Match Stats & Strike Rate Sync',
    subtitleUrdu: 'ہر میچ کی بال بائی بال اسکورنگ خودکار کھلاڑی کے کیریئر ریکارڈ میں شامل ہوتی ہے',
    description: 'Run T20, ODI, or club matches with instant wagon wheels, averages, and best bowling figures.',
    ctaLabel: 'Start Live Match',
    ctaType: 'match',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'perf-promo-3',
    image: trophyEmblemImg,
    imageAlt: 'Championship cricket trophy emblem',
    eyebrow: 'Tournament Leaderboards',
    title: 'Top Scorers, Wicket-Takers & MVP Honors',
    subtitleUrdu: 'ہر بورڈ اور لیگ کے بہترین کھلاڑی اپنے رینک کے ساتھ ہوم اسکرین پر نمایاں ہوتے ہیں',
    description: 'Compare career averages, best bowling spells, and verified club ratings across competitions.',
    ctaLabel: 'Leagues & Tables',
    ctaType: 'competitions',
    accentClass: 'text-cyan-300',
  },
];

const APP_OFFICIAL_PROMO_SLIDES: AppPromoSlide[] = [
  {
    id: 'official-promo-1',
    image: promoOfficialsImg,
    imageAlt: 'Cricket board governance and tournament management crest',
    eyebrow: 'Board Governance Studio',
    title: 'Cricket Board Executives & Official Panels',
    subtitleUrdu: 'بورڈ میں آفیشلز شامل ہوتے ہی ان کے عہدے اور رینک کے مطابق سلائیڈز چلنے لگیں گی',
    description: 'Highlight Board Presidents, Chairmen, Secretaries, and Competition Directors under their Board heading.',
    ctaLabel: 'Cricket Boards',
    ctaType: 'boards',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'official-promo-2',
    image: promoBroadcastImg,
    imageAlt: 'CricSphere broadcast production console',
    eyebrow: 'Broadcast & Ceremony Control',
    title: 'Sanctioned Match Officials & Graphics Studio',
    subtitleUrdu: 'شفاف کرکٹ ایڈمنسٹریشن، رینکنگ اور پبلک بورڈ پروفائلز',
    description: 'Keep private contact details protected while spotlighting public board leadership across the home feed.',
    ctaLabel: 'Matches Center',
    ctaType: 'matches',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'official-promo-3',
    image: heroStadiumImg,
    imageAlt: 'Evening floodlit cricket stadium',
    eyebrow: 'Unified Club Network',
    title: 'Structured Cricket Operations Across Regions',
    subtitleUrdu: 'ہر کرکٹ بورڈ کے آفیشلز، کلبز اور ایونٹس ایک ہی جگہ منظم',
    description: 'Switch boards above or register officials inside Board Management to stream live official cards.',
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
}

export const HeroBoardsSlider: React.FC<HeroBoardsSliderProps> = ({
  boardSlides,
  onSelectBoard,
  onNavigateToBoards,
  onNavigateToMatches,
  canOpenBoards,
  canOpenMatches,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const usingPromo = boardSlides.length === 0;
  const totalSlides = usingPromo ? APP_BOARD_PROMO_SLIDES.length : boardSlides.length;
  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [boardSlides.length]);

  useEffect(() => {
    if (reducedMotion || paused || hovered || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, paused, hovered, totalSlides]);

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  };

  const currentBoard = !usingPromo ? boardSlides[safeIndex] : null;
  const currentPromo = usingPromo ? APP_BOARD_PROMO_SLIDES[safeIndex] : null;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="rounded-2xl border border-emerald-400/25 bg-[#071128]/90 backdrop-blur-md p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xl"
    >
      {/* Slider Header & Controls */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <Building className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Cricket Boards Slideshow</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {usingPromo ? 'App Showcase' : `${safeIndex + 1} of ${totalSlides} Active Boards`}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play boards slider' : 'Pause boards slider'}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous cricket board slide"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next cricket board slide"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active Slide Content */}
      {currentBoard ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-14 h-14 rounded-2xl overflow-hidden border border-emerald-400/35 bg-[#04091A] flex items-center justify-center shrink-0">
              {currentBoard.logo && !failedImages[`board:${currentBoard.boardId}:${currentBoard.logo}`] ? (
                <img
                  src={currentBoard.logo}
                  alt={`${currentBoard.name} crest`}
                  referrerPolicy="no-referrer"
                  onError={() => markImageFailed(`board:${currentBoard.boardId}:${currentBoard.logo}`)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-extrabold text-base text-emerald-300">
                  {getInitials(currentBoard.name)}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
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
              <div className="text-[10px] text-slate-400">Clubs</div>
              <div className="text-sm font-extrabold text-emerald-400 tabular-nums mt-0.5">
                {currentBoard.teamsCount}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Players</div>
              <div className="text-sm font-extrabold text-cyan-400 tabular-nums mt-0.5">
                {currentBoard.playersCount}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Officials</div>
              <div className="text-sm font-extrabold text-amber-400 tabular-nums mt-0.5">
                {currentBoard.officialsCount}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Events</div>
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
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Show ${slide.name}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeIndex ? 'w-6 bg-emerald-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-slate-400">Verified Board Profile</span>
            )}

            {canOpenBoards && (
              <button
                type="button"
                onClick={() => onSelectBoard(currentBoard.boardId)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Open Board</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : currentPromo ? (
        <div className="space-y-3">
          <div className="relative h-32 rounded-xl overflow-hidden border border-slate-800 bg-[#04091A]">
            {!failedImages[`promo:${currentPromo.id}`] ? (
              <img
                src={currentPromo.image}
                alt={currentPromo.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => markImageFailed(`promo:${currentPromo.id}`)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-950">
                <Building className="w-8 h-8 text-emerald-400" />
              </div>
            )}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, rgba(4,9,26,0.12) 0%, rgba(4,9,26,0.9) 100%)',
              }}
            />
            <div className="absolute bottom-2.5 left-3 right-3">
              <div className={`text-[10px] font-bold uppercase tracking-wider ${currentPromo.accentClass}`}>
                {currentPromo.eyebrow}
              </div>
              <div className="text-sm font-bold text-white truncate">{currentPromo.title}</div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
            {currentPromo.subtitleUrdu}
          </p>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {APP_BOARD_PROMO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show ${s.title}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIndex ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>

            {((currentPromo.ctaType === 'boards' && canOpenBoards) ||
              (currentPromo.ctaType === 'matches' && canOpenMatches)) && (
              <button
                type="button"
                onClick={currentPromo.ctaType === 'boards' ? onNavigateToBoards : onNavigateToMatches}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>{currentPromo.ctaLabel}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : null}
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
}) => {
  const reducedMotion = usePrefersReducedMotion();

  const [perfIndex, setPerfIndex] = useState(0);
  const [perfPaused, setPerfPaused] = useState(false);
  const [perfHovered, setPerfHovered] = useState(false);

  const [offIndex, setOffIndex] = useState(0);
  const [offPaused, setOffPaused] = useState(false);
  const [offHovered, setOffHovered] = useState(false);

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

  // Reset indices cleanly when filter or dataset length changes
  useEffect(() => {
    setPerfIndex(0);
  }, [selectedBoardFilter, topPerformerSlides.length]);

  useEffect(() => {
    setOffIndex(0);
  }, [selectedBoardFilter, officialSlides.length]);

  // Auto-rotate Top Performers slider
  useEffect(() => {
    if (reducedMotion || perfPaused || perfHovered || totalPerfSlides <= 1) return;
    const timer = window.setInterval(() => {
      setPerfIndex((prev) => (prev + 1) % totalPerfSlides);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [reducedMotion, perfPaused, perfHovered, totalPerfSlides]);

  // Auto-rotate Board Officials slider (offset cadence slightly so dual cards animate gracefully)
  useEffect(() => {
    if (reducedMotion || offPaused || offHovered || totalOffSlides <= 1) return;
    const timer = window.setInterval(() => {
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

  const currentPerformer = !usingPromoPerformers ? topPerformerSlides[safePerfIndex] : null;
  const currentPerfPromo = usingPromoPerformers ? APP_PERFORMER_PROMO_SLIDES[safePerfIndex] : null;

  const currentOfficial = !usingPromoOfficials ? officialSlides[safeOffIndex] : null;
  const currentOffPromo = usingPromoOfficials ? APP_OFFICIAL_PROMO_SLIDES[safeOffIndex] : null;

  return (
    <section className="space-y-4">
      {/* Section Header + Board Filter Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Crickslab Spotlight — Performers &amp; Board Officials</span>
          </h2>
          <p className="text-xs sm:text-sm text-emerald-300/90 mt-0.5" dir="rtl">
            بورڈ کی ہیڈنگ کے ساتھ ٹاپ پرفارمرز، بورڈز آفیشلز (عہدے و رینک کے مطابق) اور ایپ شوکیس سلائیڈز
          </p>
        </div>

        {activeBoardsList.length > 0 && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#071128] border border-slate-800 overflow-x-auto scrollbar-none max-w-full">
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

      {/* Dual Spotlight Sliders Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* ==================== SLIDER A: TOP PERFORMERS ==================== */}
        <article
          onMouseEnter={() => setPerfHovered(true)}
          onMouseLeave={() => setPerfHovered(false)}
          className="rounded-3xl border border-amber-500/25 bg-[#071128] overflow-hidden shadow-xl flex flex-col justify-between"
        >
          {/* Card Header Bar */}
          <div className="px-5 py-3.5 border-b border-slate-800/90 bg-[#04091A]/75 flex items-center justify-between gap-2">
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
                {safePerfIndex + 1}/{totalPerfSlides}
              </span>
              <button
                type="button"
                onClick={() => setPerfPaused((p) => !p)}
                aria-label={perfPaused ? 'Play top performers slider' : 'Pause top performers slider'}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                {perfPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setPerfIndex((p) => (p - 1 + totalPerfSlides) % totalPerfSlides)}
                aria-label="Previous top performer slide"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPerfIndex((p) => (p + 1) % totalPerfSlides)}
                aria-label="Next top performer slide"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {currentPerformer ? (
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              {/* Board Heading Banner */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl overflow-hidden border border-amber-400/35 bg-[#04091A] flex items-center justify-center shrink-0">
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

                <div className="text-right shrink-0">
                  <div className="text-sm font-extrabold text-amber-400 tabular-nums">
                    Rank #{currentPerformer.boardRank}
                  </div>
                  <div className="text-[11px] text-slate-400">Board Leader</div>
                </div>
              </div>

              {/* Performer Identity */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden border border-cyan-400/35 bg-gradient-to-br from-[#0B1733] to-[#04091A] flex items-center justify-center shrink-0">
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
                    {currentPerformer.battingStyle} · {currentPerformer.bowlingStyle} · Rating{' '}
                    {currentPerformer.overallRating}
                  </div>
                </div>
              </div>

              {/* Performance Telemetry Strip */}
              <div className="grid grid-cols-4 gap-2 rounded-2xl bg-[#04091A] border border-slate-800 p-3 text-center">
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
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition whitespace-nowrap"
                    >
                      View Player
                    </button>
                  )}
                  {canOpenBoards && (
                    <button
                      type="button"
                      onClick={() => onSelectBoard(currentPerformer.boardId)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs transition whitespace-nowrap"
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
                    className="w-full h-full object-cover object-center"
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
                      'linear-gradient(180deg, rgba(4,9,26,0.18) 0%, rgba(7,17,40,0.96) 100%)',
                  }}
                />
                <div className="absolute bottom-3 left-5 right-5">
                  <div className={`text-[11px] font-bold uppercase tracking-wider ${currentPerfPromo.accentClass}`}>
                    {currentPerfPromo.eyebrow}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5">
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
                  <div className="flex items-center gap-1.5">
                    {APP_PERFORMER_PROMO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setPerfIndex(idx)}
                        aria-label={`Show ${s.title}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === safePerfIndex ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePromoAction(currentPerfPromo.ctaType)}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <span>{currentPerfPromo.ctaLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </article>

        {/* ==================== SLIDER B: BOARD OFFICIALS ==================== */}
        <article
          onMouseEnter={() => setOffHovered(true)}
          onMouseLeave={() => setOffHovered(false)}
          className="rounded-3xl border border-cyan-500/25 bg-[#071128] overflow-hidden shadow-xl flex flex-col justify-between"
        >
          {/* Card Header Bar */}
          <div className="px-5 py-3.5 border-b border-slate-800/90 bg-[#04091A]/75 flex items-center justify-between gap-2">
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
                {safeOffIndex + 1}/{totalOffSlides}
              </span>
              <button
                type="button"
                onClick={() => setOffPaused((p) => !p)}
                aria-label={offPaused ? 'Play board officials slider' : 'Pause board officials slider'}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                {offPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setOffIndex((p) => (p - 1 + totalOffSlides) % totalOffSlides)}
                aria-label="Previous board official slide"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOffIndex((p) => (p + 1) % totalOffSlides)}
                aria-label="Next board official slide"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {currentOfficial ? (
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              {/* Board Heading Banner */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl overflow-hidden border border-cyan-400/35 bg-[#04091A] flex items-center justify-center shrink-0">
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
                <div className="w-20 h-20 rounded-2xl overflow-hidden border border-emerald-400/35 bg-gradient-to-br from-[#0B1733] to-[#04091A] flex items-center justify-center shrink-0">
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
              <div className="rounded-2xl bg-[#04091A] border border-slate-800 p-3.5 min-h-[72px] flex items-center">
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                  {currentOfficial.bio
                    ? currentOfficial.bio
                    : `Serving as ${currentOfficial.designation || currentOfficial.officialRole} for ${currentOfficial.boardName}, overseeing sanctioned club operations and competitions.`}
                </p>
              </div>

              {/* Slide Footer & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5">
                  {officialSlides.slice(0, 8).map((s, idx) => (
                    <button
                      key={s.officialId}
                      type="button"
                      onClick={() => setOffIndex(idx)}
                      aria-label={`Show ${s.fullName}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeOffIndex ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                      }`}
                    />
                  ))}
                </div>

                {canOpenBoards && (
                  <button
                    type="button"
                    onClick={() => onSelectBoard(currentOfficial.boardId)}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
                    className="w-full h-full object-cover object-center"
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
                      'linear-gradient(180deg, rgba(4,9,26,0.18) 0%, rgba(7,17,40,0.96) 100%)',
                  }}
                />
                <div className="absolute bottom-3 left-5 right-5">
                  <div className={`text-[11px] font-bold uppercase tracking-wider ${currentOffPromo.accentClass}`}>
                    {currentOffPromo.eyebrow}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white mt-0.5">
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
                  <div className="flex items-center gap-1.5">
                    {APP_OFFICIAL_PROMO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setOffIndex(idx)}
                        aria-label={`Show ${s.title}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === safeOffIndex ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePromoAction(currentOffPromo.ctaType)}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <span>{currentOffPromo.ctaLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </article>
      </div>
    </section>
  );
};
