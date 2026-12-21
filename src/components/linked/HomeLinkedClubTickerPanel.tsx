import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Hand,
  Link2,
  Pause,
  Play,
  Target,
  Trophy,
} from 'lucide-react';
import { LinkedClubMirror, LinkedClubPlayerRecord } from '../../types';
import { linkedClubService } from '../../services/linkedClubService';

type SlideKey = 'batsmen' | 'bowlers' | 'fielders';

interface HomeLinkedClubTickerPanelProps {
  onOpenLinkedClubs: () => void;
}

interface SlideTheme {
  id: SlideKey;
  shortLabel: string;
  title: string;
  unit: string;
  panelSurface: string;
  panelBorder: string;
  leaderCard: string;
  accentText: string;
  barGradient: string;
  trackBg: string;
  avatarFallback: string;
  activeTab: string;
  icon: React.ReactNode;
}

const SLIDE_THEMES: Record<SlideKey, SlideTheme> = {
  batsmen: {
    id: 'batsmen',
    shortLabel: 'Batsmen',
    title: 'Top 5 Batsmen',
    unit: 'Runs',
    panelSurface: 'bg-gradient-to-br from-amber-500/[0.15] via-[#071128] to-orange-950/35',
    panelBorder: 'border-amber-400/35',
    leaderCard: 'bg-gradient-to-br from-amber-500/20 via-slate-950/85 to-orange-950/40 border-amber-400/45',
    accentText: 'text-amber-300',
    barGradient: 'bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-300',
    trackBg: 'bg-amber-950/70',
    avatarFallback: 'bg-gradient-to-br from-amber-500/30 to-orange-600/25 text-amber-100',
    activeTab: 'bg-amber-400 text-slate-950 shadow-sm',
    icon: <Trophy className="w-4 h-4 text-amber-300 shrink-0" />,
  },
  bowlers: {
    id: 'bowlers',
    shortLabel: 'Bowlers',
    title: 'Top 5 Bowlers',
    unit: 'Wkts',
    panelSurface: 'bg-gradient-to-br from-emerald-500/[0.15] via-[#071128] to-teal-950/35',
    panelBorder: 'border-emerald-400/35',
    leaderCard: 'bg-gradient-to-br from-emerald-500/20 via-slate-950/85 to-teal-950/40 border-emerald-400/45',
    accentText: 'text-emerald-300',
    barGradient: 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-300',
    trackBg: 'bg-emerald-950/70',
    avatarFallback: 'bg-gradient-to-br from-emerald-500/30 to-teal-600/25 text-emerald-100',
    activeTab: 'bg-emerald-400 text-slate-950 shadow-sm',
    icon: <Target className="w-4 h-4 text-emerald-300 shrink-0" />,
  },
  fielders: {
    id: 'fielders',
    shortLabel: 'Fielders',
    title: 'Top 5 Fielders',
    unit: 'Catches',
    panelSurface: 'bg-gradient-to-br from-sky-500/[0.15] via-[#071128] to-blue-950/35',
    panelBorder: 'border-sky-400/35',
    leaderCard: 'bg-gradient-to-br from-sky-500/20 via-slate-950/85 to-blue-950/40 border-sky-400/45',
    accentText: 'text-sky-300',
    barGradient: 'bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-300',
    trackBg: 'bg-sky-950/70',
    avatarFallback: 'bg-gradient-to-br from-sky-500/30 to-indigo-600/25 text-sky-100',
    activeTab: 'bg-sky-400 text-slate-950 shadow-sm',
    icon: <Hand className="w-4 h-4 text-sky-300 shrink-0" />,
  },
};

const SLIDE_ORDER: SlideKey[] = ['batsmen', 'bowlers', 'fielders'];

const CompactAvatar: React.FC<{ player: LinkedClubPlayerRecord; fallbackClass: string }> = ({
  player,
  fallbackClass,
}) => {
  const [failed, setFailed] = useState(false);
  const initials = player.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (player.photoUrl && !failed) {
    return (
      <img
        src={player.photoUrl}
        alt={player.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-8 h-8 rounded-lg object-cover bg-slate-900 border border-white/15 shrink-0"
      />
    );
  }

  return (
    <div
      className={`w-8 h-8 rounded-lg ${fallbackClass} font-black text-[10px] flex items-center justify-center border border-white/10 shrink-0`}
      aria-hidden="true"
    >
      {initials || player.name.slice(0, 2).toUpperCase()}
    </div>
  );
};

export const HomeLinkedClubTickerPanel: React.FC<HomeLinkedClubTickerPanelProps> = ({
  onOpenLinkedClubs,
}) => {
  const [clubs, setClubs] = useState<LinkedClubMirror[]>([]);
  const [selectedClubIdx, setSelectedClubIdx] = useState(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    let mounted = true;
    linkedClubService
      .fetchLinkedClubs()
      .then((list) => {
        if (mounted) setClubs(list);
      })
      .catch(() => {});

    const disconnect = linkedClubService.connectLiveStream((event) => {
      if (!mounted) return;
      if (event.type === 'LINKED_CLUBS_INITIAL') {
        setClubs(event.clubs);
      } else if (event.type === 'LINKED_CLUB_LINKED') {
        setClubs((prev) => {
          const exists = prev.some((c) => c.id === event.club.id);
          return exists
            ? prev.map((c) => (c.id === event.club.id ? event.club : c))
            : [event.club, ...prev];
        });
      } else if (event.type === 'LINKED_CLUB_UPDATED' || event.type === 'LINKED_CLUB_CHECKED') {
        setClubs((prev) => prev.map((c) => (c.id === event.club.id ? event.club : c)));
      } else if (event.type === 'LINKED_CLUB_REMOVED') {
        setClubs((prev) => prev.filter((c) => c.id !== event.clubId));
      }
    });

    return () => {
      mounted = false;
      disconnect();
    };
  }, []);

  const clubsWithStats = useMemo(
    () => clubs.filter((c) => c.players && c.players.some((p) => (p.runs ?? 0) > 0 || (p.wickets ?? 0) > 0 || (p.catches ?? 0) > 0)),
    [clubs]
  );

  const activeClub = clubsWithStats[selectedClubIdx % Math.max(1, clubsWithStats.length)] || null;

  const slidesData = useMemo(() => {
    if (!activeClub) return [];
    const players = activeClub.players || [];

    const batsmen = [...players]
      .filter((p) => (p.runs ?? 0) > 0)
      .sort((a, b) => (b.runs ?? 0) - (a.runs ?? 0) || (b.average ?? 0) - (a.average ?? 0))
      .slice(0, 5);

    const bowlers = [...players]
      .filter((p) => (p.wickets ?? 0) > 0)
      .sort((a, b) => (b.wickets ?? 0) - (a.wickets ?? 0) || (a.economy ?? 99) - (b.economy ?? 99))
      .slice(0, 5);

    const fielders = [...players]
      .filter((p) => (p.catches ?? 0) > 0)
      .sort(
        (a, b) =>
          (b.catches ?? 0) - (a.catches ?? 0) ||
          (b.totalDismissals ?? 0) - (a.totalDismissals ?? 0) ||
          (b.runOuts ?? 0) - (a.runOuts ?? 0)
      )
      .slice(0, 5);

    const out: { key: SlideKey; list: LinkedClubPlayerRecord[] }[] = [];
    if (batsmen.length > 0) out.push({ key: 'batsmen', list: batsmen });
    if (bowlers.length > 0) out.push({ key: 'bowlers', list: bowlers });
    if (fielders.length > 0) out.push({ key: 'fielders', list: fielders });
    return out;
  }, [activeClub]);

  const safeSlideIdx = slidesData.length > 0 ? activeSlideIdx % slidesData.length : 0;
  const currentSlide = slidesData[safeSlideIdx];

  useEffect(() => {
    if (slidesData.length <= 1 || isPaused || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slidesData.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slidesData.length, isPaused, isHovered]);

  if (!activeClub || !currentSlide) return null;

  const theme = SLIDE_THEMES[currentSlide.key];
  const leaderVal = Math.max(
    1,
    currentSlide.key === 'batsmen'
      ? currentSlide.list[0]?.runs ?? 1
      : currentSlide.key === 'bowlers'
      ? currentSlide.list[0]?.wickets ?? 1
      : currentSlide.list[0]?.catches ?? 1
  );

  const getValue = (p: LinkedClubPlayerRecord) =>
    currentSlide.key === 'batsmen'
      ? p.runs ?? 0
      : currentSlide.key === 'bowlers'
      ? p.wickets ?? 0
      : p.catches ?? 0;

  const getSubLine = (p: LinkedClubPlayerRecord) => {
    if (currentSlide.key === 'batsmen') {
      const parts: string[] = [];
      if (p.matches) parts.push(`${p.matches} Mat`);
      if (p.highScore) parts.push(`HS ${p.highScore}`);
      if (p.average !== undefined) parts.push(`Avg ${p.average.toFixed(1)}`);
      if (p.strikeRate !== undefined && p.strikeRate > 0) parts.push(`SR ${p.strikeRate.toFixed(0)}`);
      return parts.join(' · ') || 'Batting Runs';
    }
    if (currentSlide.key === 'bowlers') {
      const parts: string[] = [];
      if (p.matches) parts.push(`${p.matches} Mat`);
      if (p.overs) parts.push(`${p.overs} Ov`);
      if (p.economy !== undefined) parts.push(`Econ ${p.economy.toFixed(2)}`);
      if (p.bestBowling) parts.push(`Best ${p.bestBowling}`);
      return parts.join(' · ') || 'Bowling Wickets';
    }
    const parts: string[] = [];
    if ((p.catches ?? 0) > 0) parts.push(`${p.catches} Ct`);
    if ((p.stumpings ?? 0) > 0) parts.push(`${p.stumpings} st`);
    if ((p.runOuts ?? 0) > 0) parts.push(`${p.runOuts} RO`);
    if ((p.caughtBehind ?? 0) > 0) parts.push(`${p.caughtBehind} cb`);
    return parts.join(' · ') || 'Fielding';
  };

  const handlePrev = () =>
    setActiveSlideIdx((prev) => (prev - 1 + slidesData.length) % slidesData.length);
  const handleNext = () => setActiveSlideIdx((prev) => (prev + 1) % slidesData.length);

  return (
    <section
      data-theme-lock="dark"
      aria-label="Linked club top performers"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative w-full rounded-2xl border ${theme.panelBorder} ${theme.panelSurface} p-3.5 sm:p-4 shadow-[0_14px_38px_rgba(2,6,23,0.48)] transition-colors duration-300 space-y-3 overflow-hidden`}
    >
      {/* Compact Header Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {theme.icon}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-white leading-snug">
                {theme.title} · {theme.unit}
              </h2>
              <span className="text-slate-500 text-xs hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-[11px] font-semibold text-slate-200 leading-snug break-words">
                {activeClub.clubName}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
          {/* Optional club switcher if multiple linked clubs have stats */}
          {clubsWithStats.length > 1 && (
            <select
              value={selectedClubIdx % clubsWithStats.length}
              onChange={(e) => {
                setSelectedClubIdx(Number(e.target.value));
                setActiveSlideIdx(0);
              }}
              aria-label="Select linked club"
              className="min-h-[30px] px-2 py-1 rounded-lg bg-slate-950/90 border border-white/15 text-[11px] font-semibold text-slate-200 max-w-[140px] truncate focus:outline-none focus:border-cyan-400"
            >
              {clubsWithStats.map((c, idx) => (
                <option key={c.id} value={idx}>
                  {c.clubName}
                </option>
              ))}
            </select>
          )}

          {/* Slide selector buttons */}
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950/85 border border-white/10">
            {SLIDE_ORDER.map((key) => {
              const idx = slidesData.findIndex((s) => s.key === key);
              if (idx < 0) return null;
              const t = SLIDE_THEMES[key];
              const isActive = idx === safeSlideIdx;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSlideIdx(idx)}
                  className={`min-h-[28px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive ? t.activeTab : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Slide Arrows & Pause */}
          {slidesData.length > 1 && (
            <div className="hidden sm:inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous leader slide"
                className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
                className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next leader slide"
                className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Open Linked Clubs */}
          <button
            type="button"
            onClick={onOpenLinkedClubs}
            className={`min-h-[30px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold ${theme.accentText} hover:text-white transition flex items-center gap-1 whitespace-nowrap cursor-pointer`}
          >
            <Link2 className="w-3 h-3 shrink-0" />
            <span>Full Stats</span>
          </button>
        </div>
      </div>

      {/* 5 Player Cards (In-Flow Responsive Slide Deck) */}
      <div
        key={`${activeClub.id}_${currentSlide.key}`}
        className="grid grid-cols-1 min-[440px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 transition-opacity duration-300"
      >
        {currentSlide.list.map((player, idx) => {
          const val = getValue(player);
          const pct = Math.max(10, Math.min(100, Math.round((val / leaderVal) * 100)));
          const isLeader = idx === 0;

          return (
            <button
              key={`${currentSlide.key}_${player.id}_${idx}`}
              type="button"
              onClick={onOpenLinkedClubs}
              className={`group text-left p-2.5 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2 min-w-0 cursor-pointer ${
                isLeader
                  ? theme.leaderCard
                  : 'bg-slate-950/75 hover:bg-slate-950/95 border-white/10 hover:border-white/25'
              } ${idx === 4 ? 'min-[440px]:col-span-2 sm:col-span-1' : ''}`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <CompactAvatar player={player} fallbackClass={theme.avatarFallback} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span
                      className={`text-[10px] font-mono font-extrabold tabular-nums ${
                        isLeader ? theme.accentText : 'text-slate-300'
                      }`}
                    >
                      #{idx + 1} {currentSlide.key === 'batsmen' ? 'Batsman' : currentSlide.key === 'bowlers' ? 'Bowler' : 'Fielder'}
                    </span>
                    {isLeader && <Crown className={`w-3 h-3 shrink-0 ${theme.accentText}`} />}
                  </div>
                  <div className="text-[11px] font-bold text-white leading-snug break-words whitespace-normal mt-0.5">
                    {player.name}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-1.5 tabular-nums">
                  <span
                    className={`text-base sm:text-lg font-black leading-none ${
                      isLeader ? theme.accentText : 'text-white'
                    }`}
                  >
                    {val.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-300 shrink-0">
                    {theme.unit}
                  </span>
                </div>
                <div className={`w-full h-1 rounded-full ${theme.trackBg} overflow-hidden`}>
                  <div
                    className={`h-full rounded-full ${theme.barGradient}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-200 leading-snug break-words whitespace-normal tabular-nums">
                  {getSubLine(player)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle bottom slide progress indicator + honest fielding source note */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] text-slate-300">
        <div className="flex items-center gap-1.5 shrink-0">
          {slidesData.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setActiveSlideIdx(idx)}
              aria-label={`Show ${SLIDE_THEMES[s.key].title}`}
              className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                idx === safeSlideIdx
                  ? `w-6 ${SLIDE_THEMES[s.key].barGradient}`
                  : 'w-2 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
        <span className="leading-snug break-words">
          {currentSlide.key === 'fielders' && activeClub.teamStats?.fieldingMatchesCompiled
            ? `Catches compiled from ${activeClub.teamStats.fieldingMatchesCompiled} published scorecards`
            : `Synced live · ${activeClub.players.length} squad players`}
        </span>
      </div>
    </section>
  );
};
