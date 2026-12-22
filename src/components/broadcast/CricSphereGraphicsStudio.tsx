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
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';
import { Play, Eye, Check, Zap, Users, Award, Flame, Sparkles, Tv } from 'lucide-react';

interface CricSphereGraphicsStudioProps {
  match: CricketMatch;
  onClose?: () => void;
}

const PREVIEW_EVENTS: {
  id: BroadcastGraphicType | 'TICKER';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { id: 'TICKER', label: 'Live Ticker', shortLabel: 'Ticker', icon: Tv, accent: 'bg-sky-600' },
  { id: 'BOUNDARY_FOUR', label: 'Inline 4', shortLabel: '4', icon: Zap, accent: 'bg-cyan-600' },
  { id: 'BOUNDARY_SIX', label: 'Inline 6', shortLabel: '6', icon: Sparkles, accent: 'bg-amber-600' },
  { id: 'WICKET', label: 'WICKET', shortLabel: 'W', icon: Flame, accent: 'bg-rose-600' },
  { id: 'PLAYING_XI', label: 'Playing XI Squad', shortLabel: 'Squad', icon: Users, accent: 'bg-emerald-600' },
  { id: 'PLAYER_STATISTICS', label: 'Player Records', shortLabel: 'Records', icon: Award, accent: 'bg-indigo-600' },
  { id: 'APP_BRAND_SHOWCASE', label: 'CricSphere App', shortLabel: 'App Brand', icon: Sparkles, accent: 'bg-cyan-600' },
];

export const CricSphereGraphicsStudio: React.FC<CricSphereGraphicsStudioProps> = ({ match }) => {
  const [matchState, setMatchState] = useState<BroadcastMatchState | null>(() =>
    broadcastService.getBroadcastState(match.id)
  );
  const [selectedDesignId, setSelectedDesignId] = useState<InternationalTickerDesignId>(
    (match.broadcastOverlay?.tickerDesignId as InternationalTickerDesignId) || 'world_cup_apex'
  );
  const [selectedPlayStyle, setSelectedPlayStyle] = useState<TickerPlayStyleId>(
    (match.broadcastOverlay?.tickerPlayStyle as TickerPlayStyleId) || 'kinetic_slice'
  );
  const [selectedNumStyle, setSelectedNumStyle] = useState<ScoreNumberStyleId>(
    (match.broadcastOverlay?.scoreNumberStyle as ScoreNumberStyleId) || 'frosted_glass'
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

  const activeDesign = getTickerDesign(selectedDesignId);

  const effectiveOverlayConfig: BroadcastOverlayConfig = {
    ...(match.broadcastOverlay || { token: 'preview', enabled: true }),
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
    autoColors: boolean = autoLogoColors
  ) => {
    broadcastService.updateConfig(match.id, {
      tickerDesignId: designId,
      tickerPlayStyle: playStyle,
      scoreNumberStyle: numberStyle,
      autoLogoColors: autoColors,
    });
    const d = getTickerDesign(designId);
    setNotice(`Applied "${d.name}" · ${numberStyle.replace('_', ' ')} numbers.`);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleSelectDesign = (designId: InternationalTickerDesignId) => {
    const d = getTickerDesign(designId);
    setSelectedDesignId(designId);
    setSelectedPlayStyle(d.defaultPlayStyle);
    setReplayNonce((n) => n + 1);
    applyToBroadcast(designId, d.defaultPlayStyle);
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
      broadcastService.setActiveGraphic(match.id, {
        type: eventId,
        title: label,
        subtitle: matchState?.competitionName || 'International Live Feed',
        durationSeconds: duration,
        priority: 999,
      });
      setNotice(`ON-AIR (${duration}s): ${label} · ${activeDesign.name}`);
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
              6 modern ticker strips · Matching 4 / 6 / Wicket / Squad / Player Records · Switchable play styles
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
              key={`${selectedDesignId}_${selectedPlayStyle}_${previewEvent}_${replayNonce}`}
              matchState={matchState}
              overlayConfig={effectiveOverlayConfig}
              forcedGraphicType={previewEvent === 'TICKER' ? undefined : previewEvent}
            />
          )}
        </div>

        {/* EVENT PREVIEW + ON-AIR TRIGGER BAR */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {PREVIEW_EVENTS.map((ev) => {
              const Icon = ev.icon;
              const isSelected = previewEvent === ev.id;
              return (
                <button
                  key={ev.id}
                  onClick={() => {
                    setPreviewEvent(ev.id);
                    setReplayNonce((n) => n + 1);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition border ${
                    isSelected
                      ? `${ev.accent} text-white border-transparent shadow-md`
                      : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border-[var(--cs-border)] hover:text-[var(--cs-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{ev.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="px-2 py-1.5 rounded-lg bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-xs font-mono text-[var(--cs-text)]"
            >
              {[4, 6, 8, 10, 15].map((s) => (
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
