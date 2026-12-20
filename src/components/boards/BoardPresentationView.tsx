import React, { useMemo, useState } from 'react';
import {
  PRESENTATION_CATEGORIES,
  PresentationBoardTabTarget,
  PresentationCategory,
  PresentationSlide,
  getBoardPresentationDeck,
} from '../../data/featurePresentationData';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Dumbbell,
  FileText,
  Layers,
  Lightbulb,
  Map,
  Pentagon,
  Play,
  Radio,
  Search,
  Share2,
  Shield,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  WifiOff,
  Lock,
  Grid2x2,
  ListChecks,
} from 'lucide-react';

export function PresentationIcon({
  icon,
  className = 'w-5 h-5',
}: {
  icon: PresentationSlide['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'map':
      return <Map className={className} />;
    case 'pentagon':
      return <Pentagon className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'user_check':
      return <UserCheck className={className} />;
    case 'radio':
      return <Radio className={className} />;
    case 'share':
      return <Share2 className={className} />;
    case 'lock':
      return <Lock className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'file_text':
      return <FileText className={className} />;
    case 'wifi_off':
      return <WifiOff className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

interface BoardPresentationViewProps {
  boardName: string;
  onNavigateTarget: (target: PresentationBoardTabTarget) => void;
  defaultLang?: 'ur' | 'en';
}

export const BoardPresentationView: React.FC<BoardPresentationViewProps> = ({
  boardName,
  onNavigateTarget,
  defaultLang = 'ur',
}) => {
  const deck = useMemo(() => getBoardPresentationDeck(), []);
  const [lang, setLang] = useState<'ur' | 'en'>(defaultLang);
  const [viewMode, setViewMode] = useState<'topics' | 'slideshow'>('topics');
  const [selectedCategory, setSelectedCategory] = useState<'all' | PresentationCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSlideId, setActiveSlideId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [showAllSteps, setShowAllSteps] = useState(false);

  const isUr = lang === 'ur';
  const dir = isUr ? 'rtl' : 'ltr';

  const filteredDeck = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deck.filter((slide) => {
      if (selectedCategory !== 'all' && slide.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        slide.title.en.toLowerCase().includes(q) ||
        slide.title.ur.toLowerCase().includes(q) ||
        slide.tagline.en.toLowerCase().includes(q) ||
        slide.tagline.ur.toLowerCase().includes(q) ||
        slide.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [deck, selectedCategory, searchQuery]);

  const activeSlideIndex = useMemo(() => {
    if (viewMode === 'slideshow') {
      const idx = deck.findIndex((s) => s.id === activeSlideId);
      return idx >= 0 ? idx : 0;
    }
    if (!activeSlideId) return -1;
    return deck.findIndex((s) => s.id === activeSlideId);
  }, [deck, activeSlideId, viewMode]);

  const activeSlide = activeSlideIndex >= 0 ? deck[activeSlideIndex] : null;
  const safeStepIndex = activeSlide ? Math.min(stepIndex, activeSlide.steps.length - 1) : 0;
  const currentStep = activeSlide ? activeSlide.steps[safeStepIndex] : null;

  const openTopic = (slideId: string) => {
    setActiveSlideId(slideId);
    setStepIndex(0);
    setShowAllSteps(false);
  };

  const handleStartSlideshow = () => {
    setViewMode('slideshow');
    if (!activeSlideId) setActiveSlideId(deck[0].id);
    setStepIndex(0);
    setShowAllSteps(false);
  };

  const goToAdjacentTopic = (delta: -1 | 1) => {
    if (activeSlideIndex < 0) return;
    const nextIdx = (activeSlideIndex + delta + deck.length) % deck.length;
    setActiveSlideId(deck[nextIdx].id);
    setStepIndex(0);
    setShowAllSteps(false);
  };

  const visibleCategories = PRESENTATION_CATEGORIES.filter((c) => c.id !== 'app_core');

  return (
    <div dir={dir} className="space-y-5 animate-in fade-in duration-200">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-slate-900 via-[#0d1f3c] to-emerald-950/70 border border-emerald-400/30 rounded-3xl p-5 sm:p-6 shadow-[0_18px_48px_rgba(2,6,23,0.6)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-black">
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {isUr ? 'آسان انٹرایکٹو گائیڈ' : 'Interactive Visual Guide'} • {boardName}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
              {isUr
                ? 'بورڈ کے ہر فنکشن کی آسان پریزینٹیشن'
                : 'Simple Step-by-Step Board Presentation'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {isUr
                ? 'پوری پریزینٹیشن دیکھیں یا کسی ایک فیچر پر کلک کر کے صرف اس کا آسان طریقہ جانیں۔ چیٹ باٹ (Help · مدد) بھی یہی سلائیڈز دکھاتا ہے۔'
                : 'Play the full walkthrough or tap any single feature to learn just that tool in seconds. The Help Bot shows these exact same slides anytime.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Language Toggle */}
            <div className="flex items-center bg-slate-950/80 border border-white/15 rounded-xl p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  isUr ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-300 hover:text-white'
                }`}
              >
                اردو
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  !isUr ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {/* Mode Switch */}
            <button
              type="button"
              onClick={() => {
                setViewMode('topics');
                setActiveSlideId(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition border ${
                viewMode === 'topics'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-900/80 text-slate-200 border-white/15 hover:bg-slate-800'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              <span>{isUr ? 'ایک موضوع چنیں' : 'Pick a Topic'}</span>
            </button>

            <button
              type="button"
              onClick={handleStartSlideshow}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition border ${
                viewMode === 'slideshow'
                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 border-cyan-200'
                  : 'bg-slate-900/80 text-slate-200 border-white/15 hover:bg-slate-800'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isUr ? 'مکمل پریزینٹیشن' : 'Full Slideshow'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* TOPIC BROWSER (when in Topics mode and no topic open) */}
      {viewMode === 'topics' && !activeSlide && (
        <div className="space-y-4">
          {/* Search + Categories */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="relative">
              <Search className={`w-4 h-4 text-slate-400 absolute top-3 ${isUr ? 'right-3.5' : 'left-3.5'}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isUr
                    ? 'کوئی بھی فیچر تلاش کریں... مثلاً باؤنڈری، کلب رینج، لنک شئیر، آفیشل'
                    : 'Search any feature... e.g. boundary, club range, share link, official'
                }
                className={`w-full py-2.5 bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                  isUr ? 'pr-10 pl-4' : 'pl-10 pr-4'
                }`}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${
                    selectedCategory === cat.id
                      ? 'bg-emerald-500 text-slate-950 font-black'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {isUr ? cat.label.ur : cat.label.en}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Topic Cards Grid */}
          {filteredDeck.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
              {isUr
                ? 'کوئی موضوع نہیں ملا۔ کوئی اور لفظ تلاش کریں۔'
                : 'No matching topic found. Try a different keyword.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDeck.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => openTopic(slide.id)}
                  className="text-start bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-emerald-400/50 rounded-2xl p-5 transition-all group flex flex-col justify-between gap-4 shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${slide.accent} text-slate-950 flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform`}
                      >
                        <PresentationIcon icon={slide.icon} className="w-5 h-5" />
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-700 text-[10px] font-bold text-slate-300 tabular-nums">
                        {isUr ? `${slide.steps.length} آسان مراحل` : `${slide.steps.length} steps`}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-black text-white group-hover:text-emerald-300 transition-colors leading-snug">
                        <span className="text-slate-500 font-bold text-xs mr-1.5 ml-1 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {isUr ? slide.title.ur : slide.title.en}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {isUr ? slide.tagline.ur : slide.tagline.en}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-cyan-300 truncate">
                      {isUr ? slide.whoCanUse.ur : slide.whoCanUse.en}
                    </span>
                    <span className="font-black text-emerald-300 flex items-center gap-1 shrink-0">
                      <span>{isUr ? 'دیکھیں' : 'Open'}</span>
                      {isUr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FOCUSED SINGLE-TOPIC OR FULL SLIDESHOW STAGE */}
      {activeSlide && (
        <div className="space-y-4">
          {/* Chapter Progress Strip (Slideshow Mode) */}
          {viewMode === 'slideshow' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {deck.map((slide, idx) => {
                const active = slide.id === activeSlide.id;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => openTopic(slide.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition border ${
                      active
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300 font-black'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span className="tabular-nums">{idx + 1}.</span>
                    <span>{isUr ? slide.title.ur : slide.title.en}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Slide Card */}
          <div className="bg-slate-900 border border-slate-700/80 rounded-3xl overflow-hidden shadow-2xl">
            {/* Slide Header */}
            <div className="p-5 sm:p-6 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${activeSlide.accent} text-slate-950 flex items-center justify-center shrink-0 shadow-lg`}
                >
                  <PresentationIcon icon={activeSlide.icon} className="w-6 h-6" />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-emerald-300 text-[10px] font-black tabular-nums">
                      {isUr
                        ? `موضوع ${activeSlideIndex + 1} / ${deck.length}`
                        : `Topic ${activeSlideIndex + 1} of ${deck.length}`}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[10px] font-bold">
                      {isUr ? activeSlide.whoCanUse.ur : activeSlide.whoCanUse.en}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-2xl font-black text-white leading-tight">
                    {isUr ? activeSlide.title.ur : activeSlide.title.en}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {isUr ? activeSlide.summary.ur : activeSlide.summary.en}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAllSteps((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1.5"
                >
                  <ListChecks className="w-3.5 h-3.5 text-cyan-300" />
                  <span>
                    {showAllSteps
                      ? isUr
                        ? 'سلائیڈ ویو'
                        : 'Slide View'
                      : isUr
                        ? 'تمام مراحل دیکھیں'
                        : 'All Steps'}
                  </span>
                </button>
                {viewMode === 'topics' && (
                  <button
                    type="button"
                    onClick={() => setActiveSlideId(null)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                  >
                    {isUr ? 'واپس موضوعات' : 'All Topics'}
                  </button>
                )}
              </div>
            </div>

            {/* Steps Stage */}
            <div className="p-5 sm:p-6 space-y-5">
              {showAllSteps ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {activeSlide.steps.map((st, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-start gap-3"
                    >
                      <div
                        className="w-9 h-9 rounded-xl text-slate-950 font-black text-sm flex items-center justify-center shrink-0 tabular-nums"
                        style={{ backgroundColor: activeSlide.accentHex }}
                      >
                        {idx + 1}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-black text-white">
                            {isUr ? st.title.ur : st.title.en}
                          </h4>
                          {st.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                              {isUr ? st.badge.ur : st.badge.en}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {isUr ? st.detail.ur : st.detail.en}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                currentStep && (
                  <div className="space-y-4">
                    {/* Big Step Indicator Pills */}
                    <div className="flex items-center gap-2">
                      {activeSlide.steps.map((st, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setStepIndex(idx)}
                          className={`flex-1 h-2.5 rounded-full transition-all ${
                            idx === safeStepIndex
                              ? 'scale-y-110'
                              : idx < safeStepIndex
                                ? 'opacity-70'
                                : 'bg-slate-800 opacity-50'
                          }`}
                          style={
                            idx <= safeStepIndex
                              ? { backgroundColor: activeSlide.accentHex }
                              : undefined
                          }
                          aria-label={isUr ? st.title.ur : st.title.en}
                        />
                      ))}
                    </div>

                    {/* Focused Big Step Box */}
                    <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                      <div
                        className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${activeSlide.accent} text-slate-950 font-black text-2xl flex items-center justify-center shrink-0 shadow-xl tabular-nums`}
                      >
                        {safeStepIndex + 1}
                      </div>
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-slate-400 tabular-nums">
                            {isUr
                              ? `مرحلہ ${safeStepIndex + 1} از ${activeSlide.steps.length}`
                              : `Step ${safeStepIndex + 1} of ${activeSlide.steps.length}`}
                          </span>
                          {currentStep.badge && (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-400/35 text-amber-300 text-[10px] font-black">
                              {isUr ? currentStep.badge.ur : currentStep.badge.en}
                            </span>
                          )}
                        </div>
                        <h4 className="text-lg sm:text-xl font-black text-white leading-snug">
                          {isUr ? currentStep.title.ur : currentStep.title.en}
                        </h4>
                        <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                          {isUr ? currentStep.detail.ur : currentStep.detail.en}
                        </p>
                      </div>
                    </div>

                    {/* Step Prev / Next Controls */}
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                        disabled={safeStepIndex === 0}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1.5"
                      >
                        {isUr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                        <span>{isUr ? 'پچھلا مرحلہ' : 'Prev Step'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (safeStepIndex < activeSlide.steps.length - 1) {
                            setStepIndex(safeStepIndex + 1);
                          } else {
                            goToAdjacentTopic(1);
                          }
                        }}
                        className={`px-5 py-2 rounded-xl bg-gradient-to-r ${activeSlide.accent} text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg`}
                      >
                        <span>
                          {safeStepIndex < activeSlide.steps.length - 1
                            ? isUr
                              ? 'اگلا مرحلہ'
                              : 'Next Step'
                            : isUr
                              ? 'اگلا موضوع'
                              : 'Next Topic'}
                        </span>
                        {isUr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )
              )}

              {/* Golden Tip Box */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-100 leading-relaxed">
                  <span className="font-black text-amber-300 mr-1.5 ml-1">
                    {isUr ? 'آسان ٹپ:' : 'Quick Tip:'}
                  </span>
                  {isUr ? activeSlide.tip.ur : activeSlide.tip.en}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-5 py-4 bg-slate-950/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToAdjacentTopic(-1)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
                >
                  {isUr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                  <span>{isUr ? 'پچھلا موضوع' : 'Prev Topic'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToAdjacentTopic(1)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
                >
                  <span>{isUr ? 'اگلا موضوع' : 'Next Topic'}</span>
                  {isUr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>

              {activeSlide.boardTabTarget && (
                <button
                  type="button"
                  onClick={() => onNavigateTarget(activeSlide.boardTabTarget!)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg transition"
                >
                  <span>
                    {activeSlide.actionLabel
                      ? isUr
                        ? activeSlide.actionLabel.ur
                        : activeSlide.actionLabel.en
                      : isUr
                        ? 'ابھی آزمائیں'
                        : 'Try It Now'}
                  </span>
                  {isUr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
