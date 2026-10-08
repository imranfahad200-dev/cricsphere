import React, { useState, useEffect } from 'react';
import {
  CricketMatch,
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
  BroadcastTemplateFamily,
} from '../../types';
import { broadcastService } from '../../services/broadcastService';
import {
  CRICSPHERE_GRAPHICS_CATALOG,
  CRICSPHERE_THEMES,
  CricSphereGraphicItem,
  CricSphereGraphicCategory,
  CricSphereThemeStyle,
  getCricSphereTheme,
} from '../../services/cricsphereBroadcastRegistry';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';
import {
  Tv,
  Palette,
  Layers,
  Sparkles,
  Flame,
  Zap,
  Play,
  RotateCcw,
  XCircle,
  Eye,
  CheckCircle2,
  Clock,
  Shield,
  Award,
  Trophy,
  Users,
  BarChart2,
  FileText,
  Search,
  Filter,
  Maximize2,
  Copy,
  ExternalLink,
} from 'lucide-react';

interface CricSphereGraphicsStudioProps {
  match: CricketMatch;
  onClose?: () => void;
}

export const CricSphereGraphicsStudio: React.FC<CricSphereGraphicsStudioProps> = ({
  match,
  onClose,
}) => {
  const [matchState, setMatchState] = useState<BroadcastMatchState | null>(() =>
    broadcastService.getBroadcastState(match.id)
  );

  const [selectedTheme, setSelectedTheme] = useState<BroadcastTemplateFamily>(
    (match.broadcastOverlay?.theme as any) || 'cricsphere_modern'
  );

  const [selectedLayout, setSelectedLayout] = useState<
    'lower_third' | 'compact_bug' | 'ticker' | 'top_bar'
  >((match.broadcastOverlay?.layoutStyle as any) || 'lower_third');

  const [previewBg, setPreviewBg] = useState<'stadium' | 'dark' | 'transparent'>('stadium');
  const [selectedCategory, setSelectedCategory] = useState<CricSphereGraphicCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [forcedPreviewType, setForcedPreviewType] = useState<BroadcastGraphicType | undefined>(undefined);
  const [triggerDuration, setTriggerDuration] = useState<number>(6);
  const [manualHold, setManualHold] = useState<boolean>(false);
  const [activeGraphicCountdown, setActiveGraphicCountdown] = useState<number>(0);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Sync broadcast state
  useEffect(() => {
    const unsub = broadcastService.subscribeToMatch(match.id, (freshState) => {
      setMatchState({ ...freshState });
    });

    const interval = setInterval(() => {
      const g = broadcastService.getActiveGraphic(match.id);
      if (g) {
        if (g.durationSeconds === 0) {
          setActiveGraphicCountdown(999);
        } else {
          const elapsed = (Date.now() - g.startedAt) / 1000;
          const left = Math.max(0, Math.ceil(g.durationSeconds - elapsed));
          setActiveGraphicCountdown(left);
        }
      } else {
        setActiveGraphicCountdown(0);
      }
    }, 500);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [match.id]);

  const activeThemeStyle: CricSphereThemeStyle = getCricSphereTheme(selectedTheme);

  const effectiveOverlayConfig: BroadcastOverlayConfig = {
    ...(match.broadcastOverlay || {
      token: 'preview',
      enabled: true,
      layoutStyle: selectedLayout,
      theme: selectedTheme,
    }),
    layoutStyle: selectedLayout,
    theme: selectedTheme,
    enabled: true,
  };

  // Filter graphics catalog
  const filteredGraphics = CRICSPHERE_GRAPHICS_CATALOG.filter((item) => {
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesSearch =
      searchQuery === '' ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.graphicType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categoriesList: { id: CricSphereGraphicCategory | 'ALL'; label: string; icon: any }[] = [
    { id: 'ALL', label: 'All Graphics (128)', icon: Layers },
    { id: 'MATCH_TEAM', label: 'Match & Teams (13)', icon: Shield },
    { id: 'LIVE_SCORE', label: 'Live Score (16)', icon: Zap },
    { id: 'SCORECARDS', label: 'Scorecards (10)', icon: FileText },
    { id: 'BOUNDARY_WICKET', label: 'Boundaries & Wickets (17)', icon: Flame },
    { id: 'MILESTONES', label: 'Milestones (10)', icon: Trophy },
    { id: 'PARTNERSHIP', label: 'Partnership (8)', icon: Users },
    { id: 'INNINGS', label: 'Innings (11)', icon: Clock },
    { id: 'MATCH_RESULT', label: 'Match Result (11)', icon: Award },
    { id: 'TOURNAMENT_LEAGUE', label: 'Tournament & Standings (18)', icon: BarChart2 },
    { id: 'SPONSOR', label: 'Sponsors (14)', icon: Sparkles },
  ];

  const handleTriggerLive = (item: CricSphereGraphicItem) => {
    const dur = manualHold ? 0 : triggerDuration;
    broadcastService.triggerGraphic(match.id, item.graphicType, dur, {
      source: 'STUDIO_MANUAL',
      title: item.name,
      description: item.description,
    });
    setForcedPreviewType(undefined);
  };

  const handlePreviewOnly = (type: BroadcastGraphicType) => {
    setForcedPreviewType((prev) => (prev === type ? undefined : type));
  };

  const handleDismissLive = () => {
    broadcastService.clearActiveGraphic(match.id);
    setForcedPreviewType(undefined);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const token = match.broadcastOverlay?.token || '';
  const obsUrl = `${origin}/?view=broadcast_overlay&matchId=${encodeURIComponent(
    match.id
  )}${token ? `&token=${encodeURIComponent(token)}` : ''}&layout=${selectedLayout}&theme=${selectedTheme}`;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(obsUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-4 sm:p-6 shadow-2xl space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
            <Tv className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              <span>CricSphere Broadcast Graphics Studio</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-500/40">
                128 Live Catalog
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Professional alpha-transparent graphics engine • Star Sports & Sky Cricket broadcast standard
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Active Graphic Status */}
          {matchState?.activeGraphic ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>LIVE: {matchState.activeGraphic.type}</span>
              {activeGraphicCountdown > 0 && (
                <span className="font-mono text-white">({activeGraphicCountdown}s)</span>
              )}
              <button
                onClick={handleDismissLive}
                className="ml-1 px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] uppercase font-black"
                title="Dismiss current graphic"
              >
                Dismiss
              </button>
            </div>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Scorebug Only (Standby)
            </span>
          )}

          {/* Copy OBS Browser Source URL */}
          <button
            onClick={handleCopyUrl}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
            title="Copy OBS / Prism Browser Source URL"
          >
            {copiedUrl ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Copied OBS URL!' : 'OBS URL'}</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
            >
              <XCircle className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* TOP CONTROLS: THEMES & SCOREBUG LAYOUT SWITCHERS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* THEMES (6 MANDATORY CRICSPHERE ORIGINAL BROADCAST THEMES) */}
        <div className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-purple-400" />
              CricSphere Broadcast Themes (6 Original Standards)
            </span>
            <span className="text-[10px] text-purple-300 font-mono">
              Active: {activeThemeStyle.name}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {[
              { id: 'cricsphere_classic', name: 'Classic', desc: 'Navy & Gold', color: 'from-blue-900 to-indigo-950' },
              { id: 'cricsphere_modern', name: 'Modern', desc: 'Slate & Cyan', color: 'from-cyan-950 to-slate-950' },
              { id: 'cricsphere_glass', name: 'Glass', desc: 'Frosted Sheen', color: 'from-slate-800/80 to-slate-900/80' },
              { id: 'cricsphere_bold', name: 'Bold', desc: 'Athletic Red', color: 'from-rose-950 to-red-900' },
              { id: 'cricsphere_premium', name: 'Premium', desc: 'Obsidian Gold', color: 'from-amber-950 to-stone-900' },
              { id: 'cricsphere_cricket', name: 'Cricket', desc: 'Emerald Turf', color: 'from-emerald-950 to-green-900' },
            ].map((th) => (
              <button
                key={th.id}
                onClick={() => setSelectedTheme(th.id as any)}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between bg-gradient-to-br ${th.color} ${
                  selectedTheme === th.id
                    ? 'border-cyan-400 ring-2 ring-cyan-400/50 shadow-lg'
                    : 'border-white/10 hover:border-white/30 opacity-80 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="text-xs font-black text-white">{th.name}</div>
                  <div className="text-[9px] text-slate-300 font-medium">{th.desc}</div>
                </div>
                {selectedTheme === th.id && (
                  <span className="text-[8px] font-black uppercase text-cyan-300 mt-1">● Active</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* LAYOUTS & PREVIEW CANVAS BACKGROUND */}
        <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
          <span className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-cyan-400" />
            Scorebug Layout & Canvas
          </span>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { id: 'lower_third', label: 'Main Lower Third' },
              { id: 'compact_bug', label: 'Compact Corner' },
              { id: 'ticker', label: 'Bottom Ticker' },
              { id: 'top_bar', label: 'Top Ribbon' },
            ].map((ly) => (
              <button
                key={ly.id}
                onClick={() => setSelectedLayout(ly.id as any)}
                className={`py-2 px-2.5 rounded-xl border text-center font-bold transition ${
                  selectedLayout === ly.id
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-sm'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white'
                }`}
              >
                {ly.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[11px] text-slate-400">
            <span>Canvas View:</span>
            <div className="flex items-center gap-1">
              {(['stadium', 'dark', 'transparent'] as const).map((bg) => (
                <button
                  key={bg}
                  onClick={() => setPreviewBg(bg)}
                  className={`px-2 py-0.5 rounded capitalize text-[10px] font-bold ${
                    previewBg === bg ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* REAL-TIME PREVIEW CANVAS (16:9 SIMULATOR) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-emerald-400" />
            Broadcast Overlay Live Interactive Preview
          </span>
          {forcedPreviewType && (
            <span className="text-amber-300 font-bold flex items-center gap-1">
              <span>Previewing: {forcedPreviewType}</span>
              <button
                onClick={() => setForcedPreviewType(undefined)}
                className="underline text-[10px] ml-1 text-slate-400 hover:text-white"
              >
                [Clear Preview]
              </button>
            </span>
          )}
        </div>

        <div
          className={`relative w-full aspect-[16/9] max-h-[380px] rounded-2xl overflow-hidden border border-slate-700 shadow-2xl flex flex-col justify-end select-none ${
            previewBg === 'stadium'
              ? 'bg-gradient-to-b from-[#0a192f] via-[#063028] to-[#041a12]'
              : previewBg === 'dark'
              ? 'bg-slate-950'
              : 'bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-900'
          }`}
        >
          {/* Simulated Turf Pitch & Stadium Backdrop */}
          {previewBg === 'stadium' && (
            <div className="absolute inset-0 pointer-events-none opacity-40">
              <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-emerald-600/30 to-transparent" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-12 border-2 border-white/20 rounded-full rotate-12" />
            </div>
          )}

          {/* Watermark / Broadcaster Badge */}
          <div className="absolute top-3 left-4 z-30 pointer-events-none flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-white drop-shadow">
              CRICSPHERE HD • LIVE FEED
            </span>
          </div>

          {/* The Authoritative Renderer (Scorebug + Active Graphic) */}
          {matchState && (
            <div className="relative w-full h-full pointer-events-none">
              <BroadcastGraphicRenderer
                matchState={matchState}
                overlayConfig={effectiveOverlayConfig}
                forcedGraphicType={forcedPreviewType}
              />
            </div>
          )}
        </div>
      </div>

      {/* QUICK EVENT TRIGGER ACTIONS BAR */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400" />
            Instant Live Trigger Bar (Operator One-Touch)
          </span>

          {/* Duration & Hold controls */}
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Duration:</span>
              {[3, 5, 8, 12].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setTriggerDuration(s);
                    setManualHold(false);
                  }}
                  className={`px-2 py-0.5 rounded font-mono font-bold ${
                    !manualHold && triggerDuration === s
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {s}s
                </button>
              ))}
              <button
                onClick={() => setManualHold(!manualHold)}
                className={`px-2 py-0.5 rounded font-bold ${
                  manualHold ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-800 text-slate-300'
                }`}
                title="Keep graphic on screen until manually dismissed"
              >
                HOLD
              </button>
            </div>
          </div>
        </div>

        {/* Quick Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'FOUR 4', type: 'FOUR', color: 'bg-sky-600 hover:bg-sky-500' },
            { label: 'MAXIMUM 6', type: 'SIX', color: 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black' },
            { label: 'WICKET !', type: 'WICKET', color: 'bg-rose-600 hover:bg-rose-500 text-white font-black' },
            { label: '50 MILESTONE', type: 'HALF_CENTURY', color: 'bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black' },
            { label: '100 CENTURY', type: 'CENTURY', color: 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-black' },
            { label: 'MAIDEN OVER', type: 'MAIDEN_OVER', color: 'bg-teal-600 hover:bg-teal-500' },
            { label: 'FREE HIT', type: 'FREE_HIT', color: 'bg-emerald-600 hover:bg-emerald-500' },
            { label: 'DOT BALL', type: 'DOT_BALL', color: 'bg-slate-700 hover:bg-slate-600' },
            { label: '50 STAND', type: 'PARTNERSHIP_50', color: 'bg-indigo-600 hover:bg-indigo-500' },
            { label: 'TOSS RESULT', type: 'TOSS', color: 'bg-purple-600 hover:bg-purple-500' },
            { label: 'PLAYING XI', type: 'PLAYING_XI', color: 'bg-blue-600 hover:bg-blue-500' },
            { label: 'BATTING SCORECARD', type: 'BATTING_SCORECARD', color: 'bg-slate-800 hover:bg-slate-700 border border-white/20' },
            { label: 'BOWLING FIGURES', type: 'BOWLING_SCORECARD', color: 'bg-slate-800 hover:bg-slate-700 border border-white/20' },
          ].map((btn) => (
            <button
              key={btn.type}
              onClick={() => {
                const dur = manualHold ? 0 : triggerDuration;
                broadcastService.triggerGraphic(match.id, btn.type as any, dur);
                setForcedPreviewType(undefined);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm active:scale-95 ${btn.color}`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* 128 GRAPHICS CATALOG BROWSER */}
      <div className="space-y-4">
        {/* CATEGORY SELECTOR & SEARCH */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Categories Pill Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {categoriesList.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-cyan-500 text-slate-950 shadow-md font-black'
                    : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                }`}
              >
                <cat.icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter 128 graphics..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* GRAPHICS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[460px] overflow-y-auto pr-1">
          {filteredGraphics.map((item) => {
            const isCurrentlyPreviewed = forcedPreviewType === item.graphicType;
            const isLive = matchState?.activeGraphic?.type === item.graphicType;

            return (
              <div
                key={item.graphicId}
                className={`p-3 rounded-2xl border transition flex flex-col justify-between ${
                  isLive
                    ? 'bg-rose-950/40 border-rose-500 ring-1 ring-rose-500'
                    : isCurrentlyPreviewed
                    ? 'bg-cyan-950/40 border-cyan-400 ring-1 ring-cyan-400'
                    : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                    <span className="uppercase font-bold text-cyan-400">{item.category}</span>
                    <span>{item.duration > 0 ? `${item.duration}s` : 'Stick'}</span>
                  </div>
                  <h4 className="text-sm font-black text-white">{item.name}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-white/10">
                  <button
                    onClick={() => handlePreviewOnly(item.graphicType)}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold border transition flex items-center justify-center gap-1 ${
                      isCurrentlyPreviewed
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-black'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>{isCurrentlyPreviewed ? 'Stop' : 'Preview'}</span>
                  </button>

                  <button
                    onClick={() => handleTriggerLive(item)}
                    className="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-sm flex items-center justify-center gap-1 transition"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Go Live</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
