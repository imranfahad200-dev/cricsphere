import React, { useState, useEffect } from 'react';
import {
  CricketMatch,
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
} from '../../types';
import { broadcastService } from '../../services/broadcastService';
import {
  INTERNATIONAL_TICKER_DESIGNS,
  TICKER_PLAY_STYLES,
  SCORE_NUMBER_STYLES,
  InternationalTickerDesignId,
  TickerPlayStyleId,
  ScoreNumberStyleId,
  getTickerDesign,
} from '../../services/internationalTickerRegistry';
import {
  BROADCAST_PACKAGES,
  BroadcastPackageId,
  getBroadcastPackage,
  resolveBroadcastPackage,
} from '../../services/broadcastPackageRegistry';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';
import {
  Play,
  Eye,
  Check,
  Zap,
  Users,
  Award,
  Flame,
  Sparkles,
  Tv,
  Layers,
  ShieldAlert,
  Clock,
  Target,
  Swords,
  BarChart3,
  Crown,
  Megaphone,
  Trophy,
  Star,
} from 'lucide-react';

interface CricSphereGraphicsStudioProps {
  match: CricketMatch;
  onClose?: () => void;
}

const PREVIEW_EVENTS: {
  id: BroadcastGraphicType | 'TICKER';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'strip' | 'events' | 'match' | 'brand';
}[] = [
  { id: 'TICKER', label: 'Live Ticker', shortLabel: 'Ticker', icon: Tv, group: 'strip' },
  { id: 'BOUNDARY_FOUR', label: 'Four (4)', shortLabel: '4', icon: Zap, group: 'events' },
  { id: 'BOUNDARY_SIX', label: 'Six (6)', shortLabel: '6', icon: Sparkles, group: 'events' },
  { id: 'WICKET', label: 'Out / Wicket', shortLabel: 'W', icon: Flame, group: 'events' },
  { id: 'HAT_TRICK', label: 'Hat-Trick', shortLabel: '3W', icon: Trophy, group: 'events' },
  { id: 'DRS_REVIEW', label: 'DRS Review', shortLabel: 'DRS', icon: ShieldAlert, group: 'events' },
  { id: 'OVER_SUMMARY', label: 'Over Summary', shortLabel: 'Over', icon: Clock, group: 'events' },
  { id: 'BATTER_50', label: 'Fifty (50)', shortLabel: '50', icon: Star, group: 'events' },
  { id: 'BATTER_100', label: 'Hundred (100)', shortLabel: '100', icon: Award, group: 'events' },
  { id: 'FULL_SCORECARD', label: 'Full Scorecard', shortLabel: 'Card', icon: Layers, group: 'match' },
  { id: 'SCOREBUG_CHASE', label: 'Target & RRR', shortLabel: 'RRR', icon: Target, group: 'match' },
  { id: 'MATCHUP_VERSUS_LEAGUE', label: 'Matchup VS', shortLabel: 'VS', icon: Swords, group: 'match' },
  { id: 'PLAYING_XI', label: 'Playing XI Squad', shortLabel: 'XI', icon: Users, group: 'match' },
  { id: 'PLAYER_STATISTICS', label: 'Player Record', shortLabel: 'Stats', icon: BarChart3, group: 'match' },
  { id: 'APP_BRAND_SHOWCASE', label: 'App Branding', shortLabel: 'App', icon: Sparkles, group: 'brand' },
  { id: 'OFFICIAL_AWARD_PRESENTER', label: 'Award Presenter', shortLabel: 'Award', icon: Crown, group: 'brand' },
  { id: 'SPONSOR_SPOTLIGHT', label: 'Sponsor Card', shortLabel: 'Sponsor', icon: Megaphone, group: 'brand' },
];

export const CricSphereGraphicsStudio: React.FC<CricSphereGraphicsStudioProps> = ({ match }) => {
  const [matchState, setMatchState] = useState<BroadcastMatchState | null>(() =>
    broadcastService.getBroadcastState(match.id)
  );
  const initialPackage = resolveBroadcastPackage(match.broadcastOverlay);
  const [selectedPackageId, setSelectedPackageId] = useState<BroadcastPackageId>(initialPackage.id);
  const [selectedDesignId, setSelectedDesignId] = useState<InternationalTickerDesignId>(
    (match.broadcastOverlay?.tickerDesignId as InternationalTickerDesignId) || initialPackage.tickerDesignId
  );
  const [selectedPlayStyle, setSelectedPlayStyle] = useState<TickerPlayStyleId>(
    (match.broadcastOverlay?.tickerPlayStyle as TickerPlayStyleId) || initialPackage.tickerPlayStyle
  );
  const [selectedNumStyle, setSelectedNumStyle] = useState<ScoreNumberStyleId>(
    (match.broadcastOverlay?.scoreNumberStyle as ScoreNumberStyleId) || initialPackage.scoreNumberStyle
  );
  const [autoLogoColors, setAutoLogoColors] = useState<boolean>(
    match.broadcastOverlay?.autoLogoColors !== false
  );
  const [previewEvent, setPreviewEvent] = useState<BroadcastGraphicType | 'TICKER'>('TICKER');
  const [replayNonce, setReplayNonce] = useState(0);
  const [previewBg, setPreviewBg] = useState<'stadium' | 'dark' | 'transparent'>('stadium');
  const [notice, setNotice] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(6);

  useEffect(() => {
    const unsub = broadcastService.subscribeToMatch(match.id, (fresh) => {
      setMatchState({ ...fresh });
    });
    return () => unsub();
  }, [match.id]);

  const activePackage = getBroadcastPackage(selectedPackageId);
  const activeDesign = getTickerDesign(selectedDesignId);

  const effectiveOverlayConfig: BroadcastOverlayConfig = {
    ...(match.broadcastOverlay || { token: 'preview', enabled: true }),
    broadcastPackageId: selectedPackageId,
    tickerDesignId: selectedDesignId,
    tickerPlayStyle: selectedPlayStyle,
    scoreNumberStyle: selectedNumStyle,
    autoLogoColors,
    layoutStyle: match.broadcastOverlay?.layoutStyle || 'lower_third',
    enabled: true,
  };

  const applyToBroadcast = (
    designId: InternationalTickerDesignId,
    playStyle: TickerPlayStyleId,
    numberStyle: ScoreNumberStyleId = selectedNumStyle,
    autoColors: boolean = autoLogoColors,
    packageId: BroadcastPackageId = selectedPackageId
  ) => {
    broadcastService.updateConfig(match.id, {
      broadcastPackageId: packageId,
      tickerDesignId: designId,
      tickerPlayStyle: playStyle,
      scoreNumberStyle: numberStyle,
      autoLogoColors: autoColors,
    });
    const pkg = getBroadcastPackage(packageId);
    const d = getTickerDesign(designId);
    setNotice(`Applied ${pkg.code} "${pkg.name}" · ${d.name} · ${numberStyle.replace('_', ' ')} numbers.`);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleSelectPackage = (pkgId: BroadcastPackageId) => {
    const pkg = getBroadcastPackage(pkgId);
    setSelectedPackageId(pkg.id);
    setSelectedDesignId(pkg.tickerDesignId);
    setSelectedPlayStyle(pkg.tickerPlayStyle);
    setSelectedNumStyle(pkg.scoreNumberStyle);
    setAutoLogoColors(pkg.autoLogoColors);
    setReplayNonce((n) => n + 1);
    applyToBroadcast(
      pkg.tickerDesignId,
      pkg.tickerPlayStyle,
      pkg.scoreNumberStyle,
      pkg.autoLogoColors,
      pkg.id
    );
  };

  const handleSelectDesign = (designId: InternationalTickerDesignId) => {
    const d = getTickerDesign(designId);
    const matchedPkg = resolveBroadcastPackage({ tickerDesignId: designId });
    setSelectedPackageId(matchedPkg.id);
    setSelectedDesignId(designId);
    setSelectedPlayStyle(d.defaultPlayStyle);
    setReplayNonce((n) => n + 1);
    applyToBroadcast(designId, d.defaultPlayStyle, selectedNumStyle, autoLogoColors, matchedPkg.id);
  };

  const handleSelectPlayStyle = (styleId: TickerPlayStyleId) => {
    setSelectedPlayStyle(styleId);
    setReplayNonce((n) => n + 1);
    applyToBroadcast(selectedDesignId, styleId);
  };

  const handleSelectNumStyle = (styleId: ScoreNumberStyleId) => {
    setSelectedNumStyle(styleId);
    setReplayNonce((n) => n + 1);
    applyToBroadcast(selectedDesignId, selectedPlayStyle, styleId, autoLogoColors);
  };

  const handleToggleAutoLogoColors = () => {
    const next = !autoLogoColors;
    setAutoLogoColors(next);
    applyToBroadcast(selectedDesignId, selectedPlayStyle, selectedNumStyle, next);
  };

  const handleTakeLive = (eventId: BroadcastGraphicType | 'TICKER') => {
    if (eventId === 'TICKER') {
      broadcastService.clearActiveGraphic(match.id);
      setNotice('Live Ticker Strip returned ON-AIR.');
    } else {
      const label = PREVIEW_EVENTS.find((e) => e.id === eventId)?.label || eventId;
      const effectiveDuration = eventId === 'FULL_SCORECARD' ? Math.max(duration, 20) : duration;
      broadcastService.setActiveGraphic(match.id, {
        type: eventId,
        title: label,
        subtitle: matchState?.competitionName || 'International Live Feed',
        durationSeconds: effectiveDuration,
        priority: 999,
      });
      setNotice(`ON-AIR (${effectiveDuration}s): ${label} · ${activePackage.name}`);
    }
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-[var(--cs-text)] flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="text-[var(--cs-text-muted)] px-1">✕</button>
        </div>
      )}

      {/* LIVE 16:9 INTERNATIONAL PREVIEW STAGE */}
      <div className="cs-panel border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-[var(--cs-text)]">
              International Broadcast Ticker Studio
            </h2>
            <p className="text-[11px] text-[var(--cs-text-muted)]">
              6 complete broadcast packages · All 16 graphics synced per package · Switchable play styles
            </p>
          </div>
          <div className="flex items-center gap-1 cs-tab-rail p-0.5 text-[11px]">
            {(['stadium', 'dark', 'transparent'] as const).map((bg) => (
              <button
                key={bg}
                onClick={() => setPreviewBg(bg)}
                className={`px-2.5 py-1 rounded-md font-bold capitalize transition ${
                  previewBg === bg
                    ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)]'
                    : 'text-[var(--cs-text-muted)] hover:text-[var(--cs-text)]'
                }`}
              >
                {bg === 'transparent' ? 'Alpha' : bg}
              </button>
            ))}
          </div>
        </div>

        <div
          data-theme-lock="dark"
          className={`relative w-full aspect-video max-h-[390px] rounded-2xl overflow-hidden border border-[var(--cs-border)] shadow-2xl ${
            previewBg === 'stadium'
              ? 'bg-gradient-to-b from-[#07152E] via-[#063222] to-[#03140E]'
              : previewBg === 'dark'
              ? 'bg-slate-950'
              : 'bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-900'
          }`}
        >
          {previewBg === 'stadium' && (
            <div className="absolute inset-0 pointer-events-none opacity-45">
              <div className="absolute bottom-0 inset-x-0 h-44 bg-gradient-to-t from-emerald-500/30 to-transparent" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-12 border border-white/25 rounded-full rotate-6" />
            </div>
          )}

          {matchState && (
            <BroadcastGraphicRenderer
              key={`${selectedPackageId}_${selectedDesignId}_${selectedPlayStyle}_${previewEvent}_${replayNonce}`}
              matchState={matchState}
              overlayConfig={effectiveOverlayConfig}
              forcedGraphicType={previewEvent === 'TICKER' ? undefined : previewEvent}
            />
          )}
        </div>

        {/* ALL 16 PACKAGE-SYNCED GRAPHICS + ON-AIR TRIGGER BAR */}
        <div className="pt-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ background: activePackage.swatch.accent }}
              />
              <span className="text-[11px] font-black uppercase tracking-wider text-[var(--cs-text)] truncate">
                {activePackage.code} · {activePackage.name}
              </span>
              <span className="text-[10px] font-semibold text-[var(--cs-text-muted)] truncate">
                · {activePackage.motionLabel} · {activePackage.voiceTone}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="px-2 py-1.5 rounded-lg bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-xs font-mono text-[var(--cs-text)]"
              >
                {[4, 6, 8, 10, 15, 20].map((s) => (
                  <option key={s} value={s}>{s}s</option>
                ))}
              </select>
              <button
                onClick={() => setReplayNonce((n) => n + 1)}
                className="px-3 py-1.5 rounded-lg bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-xs font-bold text-[var(--cs-text)] flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Replay
              </button>
              <button
                onClick={() => handleTakeLive(previewEvent)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 shadow-md"
              >
                <Play className="w-3.5 h-3.5 fill-white" /> Take Live
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
            {PREVIEW_EVENTS.map((ev) => {
              const Icon = ev.icon;
              const isSelected = previewEvent === ev.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setPreviewEvent(ev.id);
                    if (ev.id === 'FULL_SCORECARD' && duration < 20) {
                      setDuration(20);
                    }
                    setReplayNonce((n) => n + 1);
                  }}
                  style={
                    isSelected
                      ? {
                          background: activePackage.swatch.bg,
                          borderColor: activePackage.swatch.accent,
                          color: activePackage.swatch.text,
                          boxShadow: `0 6px 16px rgba(0,0,0,0.22)`,
                        }
                      : undefined
                  }
                  className={`px-2.5 py-2 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition border text-left ${
                    isSelected
                      ? 'shadow-md'
                      : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border-[var(--cs-border)] hover:text-[var(--cs-text)] hover:border-[var(--cs-border-strong)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{ev.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6 COMPLETE BROADCAST PACKAGES (ORGANIZED SUITE GALLERY) */}
      <div className="cs-panel border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-[var(--cs-text)] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[var(--cs-accent)]" />
              Complete Broadcast Packages (6 Distinct Suites)
            </div>
            <p className="text-[11px] text-[var(--cs-text-muted)]">
              Each package bundles its own strip geometry, surface finish, typography, motion, 3D Flip Scorecard, and wording pack.
            </p>
          </div>
          <span className="text-[11px] font-black text-[var(--cs-text)] px-2.5 py-1 rounded-lg bg-[var(--cs-surface-inset)] border border-[var(--cs-border)]">
            {activePackage.code} · {activePackage.name}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {BROADCAST_PACKAGES.map((pkg) => {
            const isActive = selectedPackageId === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => handleSelectPackage(pkg.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all space-y-2.5 ${
                  isActive
                    ? 'bg-[var(--cs-surface-2)] border-[var(--cs-accent)] ring-2 ring-[var(--cs-accent)]/30 shadow-lg'
                    : 'bg-[var(--cs-surface-inset)] border-[var(--cs-border)] hover:border-[var(--cs-border-strong)]'
                }`}
              >
                {/* Miniature Package Strip + Scorecard Swatch */}
                <div
                  className="relative overflow-hidden px-3 py-2.5 flex items-center justify-between border border-white/15 shadow-inner"
                  style={{
                    background: pkg.swatch.bg,
                    clipPath: pkg.scorecardStyle.clipPath,
                    borderRadius: pkg.scorecardStyle.clipPath ? undefined : '10px',
                  }}
                >
                  <div className="min-w-0">
                    <div
                      className="text-[9px] font-black uppercase tracking-[0.2em] opacity-85"
                      style={{ color: pkg.swatch.text }}
                    >
                      {pkg.code} · {pkg.category}
                    </div>
                    <div
                      className={`text-xs mt-0.5 truncate ${pkg.scorecardStyle.headingFontClass}`}
                      style={{ color: pkg.swatch.text }}
                    >
                      {pkg.copy.battingCardTitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="px-2 py-0.5 rounded text-[9px] font-black uppercase"
                      style={{
                        background: pkg.swatch.accent,
                        color: pkg.scorecardStyle.isLight ? '#FFFFFF' : '#020617',
                      }}
                    >
                      4
                    </span>
                    <span
                      className="px-2 py-0.5 rounded text-[9px] font-black uppercase"
                      style={{
                        background: pkg.swatch.accentAlt,
                        color: pkg.scorecardStyle.isLight ? '#FFFFFF' : '#020617',
                      }}
                    >
                      6
                    </span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[var(--cs-text)] truncate">{pkg.name}</div>
                    <div className="text-[11px] text-[var(--cs-text-muted)] truncate">{pkg.tagline}</div>
                  </div>
                  {isActive && (
                    <span className="w-6 h-6 rounded-full bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-[var(--cs-text-secondary)] leading-snug line-clamp-2">
                  {pkg.description}
                </p>

                <div className="pt-2 border-t border-[var(--cs-border)] space-y-1 text-[10px]">
                  <div className="truncate">
                    <span className="text-[var(--cs-text-muted)]">Motion: </span>
                    <span className="font-bold text-[var(--cs-text)]">{pkg.motionLabel}</span>
                  </div>
                  <div className="truncate">
                    <span className="text-[var(--cs-text-muted)]">Style: </span>
                    <span className="font-bold text-[var(--cs-text)]">{pkg.designSignature}</span>
                  </div>
                  <div className="truncate">
                    <span className="text-[var(--cs-text-muted)]">Voice: </span>
                    <span className="font-bold text-[var(--cs-text)]">{pkg.voiceTone}</span>
                    <span className="text-[var(--cs-text-muted)]"> · {pkg.copy.fourHeadline}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* PLAY STYLE SELECTOR (SWITCH ANIMATION LIVE) */}
      <div className="cs-panel border p-4 space-y-2.5">
        <div className="text-xs font-black uppercase tracking-wider text-[var(--cs-text)]">
          Animation Play Style
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {TICKER_PLAY_STYLES.map((style) => {
            const isActive = selectedPlayStyle === style.id;
            return (
              <button
                key={style.id}
                onClick={() => handleSelectPlayStyle(style.id)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  isActive
                    ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] border-[var(--cs-accent)] shadow-md'
                    : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text)] border-[var(--cs-border)] hover:border-[var(--cs-border-strong)]'
                }`}
              >
                <div className="text-xs font-black">{style.label}</div>
                <div className={`text-[10px] mt-0.5 leading-snug ${isActive ? 'opacity-85' : 'text-[var(--cs-text-muted)]'}`}>
                  {style.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* GLASS SCORE NUMBER STYLES + AUTO TEAM LOGO COLOR MATCH */}
      <div className="cs-panel border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-[var(--cs-text)]">
              Glass Score Number Style
            </div>
            <p className="text-[11px] text-[var(--cs-text-muted)]">
              Choose the total-score numeral finish & digit transition style
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleAutoLogoColors}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition flex items-center gap-1.5 ${
              autoLogoColors
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border-[var(--cs-border)]'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${autoLogoColors ? 'bg-white' : 'bg-slate-400'}`} />
            Auto Team Logo Colors: {autoLogoColors ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {SCORE_NUMBER_STYLES.map((ns) => {
            const isActive = selectedNumStyle === ns.id;
            return (
              <button
                key={ns.id}
                onClick={() => handleSelectNumStyle(ns.id)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  isActive
                    ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] border-[var(--cs-accent)] shadow-md'
                    : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text)] border-[var(--cs-border)] hover:border-[var(--cs-border-strong)]'
                }`}
              >
                <div className="text-xs font-black">{ns.label}</div>
                <div className={`text-[10px] mt-0.5 leading-snug ${isActive ? 'opacity-85' : 'text-[var(--cs-text-muted)]'}`}>
                  {ns.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 INTERNATIONAL TICKER STRIP DESIGNS GALLERY */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {INTERNATIONAL_TICKER_DESIGNS.map((design) => {
          const isActive = selectedDesignId === design.id;
          return (
            <button
              key={design.id}
              type="button"
              onClick={() => handleSelectDesign(design.id)}
              className={`p-4 rounded-2xl border text-left transition-all space-y-3 ${
                isActive
                  ? 'cs-panel border-[var(--cs-accent)] ring-2 ring-[var(--cs-accent)]/30 shadow-xl'
                  : 'cs-panel border-[var(--cs-border)] hover:border-[var(--cs-border-strong)]'
              }`}
            >
              {/* Visual Mini Ticker Preview Swatch */}
              <div
                data-theme-lock="dark"
                className="relative overflow-hidden px-3 py-2 flex items-center justify-between shadow-inner"
                style={{
                  background: design.palette.stripBg,
                  clipPath: design.clipPath !== 'none' ? design.clipPath : undefined,
                  borderRadius: design.borderRadius === '9999px' ? '9999px' : '4px',
                  border: `1px solid ${design.palette.border}`,
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 text-[11px] font-black font-mono"
                    style={{ background: design.palette.scorePodBg, color: design.palette.scorePodText }}
                  >
                    168-4
                  </span>
                  <span className="text-[10px] font-black uppercase" style={{ color: design.palette.textPrimary }}>
                    (18.4)
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-4 h-4 rounded-sm flex items-center justify-center text-[9px] font-black text-white" style={{ background: design.palette.fourPrimary }}>4</span>
                  <span className="w-4 h-4 rounded-sm flex items-center justify-center text-[9px] font-black text-white" style={{ background: design.palette.sixPrimary }}>6</span>
                  <span className="w-4 h-4 rounded-sm flex items-center justify-center text-[9px] font-black text-white" style={{ background: design.palette.wicketPrimary }}>W</span>
                </div>
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-black text-[var(--cs-text)] truncate">{design.name}</div>
                  <div className="text-[11px] text-[var(--cs-text-muted)] truncate">{design.inspiration}</div>
                </div>
                {isActive && (
                  <span className="w-6 h-6 rounded-full bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              <div className="text-[10px] font-bold text-[var(--cs-text-secondary)]">
                {design.tag} · Default: {design.defaultPlayStyle.replace('_', ' ')}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
