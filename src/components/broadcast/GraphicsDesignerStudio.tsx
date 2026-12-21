import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BroadcastTemplateFamily,
  BroadcastOverlayConfig,
  BroadcastMatchState,
  BroadcastTemplateDefinition,
  BroadcastSponsor,
  CricketMatch,
  Tournament,
} from '../../types';
import {
  broadcastTemplateRegistry,
  CRICSPHERE_TEMPLATE_FAMILIES,
} from '../../services/broadcastTemplateRegistry';
import { broadcastService } from '../../services/broadcastService';
import { cricketEngine } from '../../services/cricketEngine';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';
import { CurrentOverDisplay } from './graphics/CurrentOverDisplay';
import {
  Move,
  Layers,
  Palette,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Copy,
  Trash2,
  RotateCcw,
  Save,
  Check,
  Zap,
  Sliders,
  Maximize2,
  Tv,
  Sparkles,
  Download,
  Upload,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Shield,
  Trophy,
  Radio,
  FileCode,
  Layout,
  CornerDownRight,
} from 'lucide-react';

export interface CanvasComponentItem {
  id: string;
  name: string;
  category: 'score' | 'team' | 'player' | 'over' | 'meta' | 'sponsor';
  x: number; // percentage (0 - 100)
  y: number; // percentage (0 - 100)
  width: number; // percentage (5 - 100)
  height: number; // percentage (5 - 100)
  zIndex: number;
  visible: boolean;
  locked: boolean;
}

export interface CustomDesignerTemplate {
  id: string;
  name: string;
  baseFamily: BroadcastTemplateFamily;
  scorebugComposition: 'STYLE_A' | 'STYLE_B' | 'STYLE_C' | 'STYLE_D' | 'STYLE_E' | 'STYLE_F' | 'STANDARD' | 'COMPACT' | 'MINIMAL';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  panelStyle: 'glass' | 'flat' | 'angled' | 'stadium_matrix' | 'rounded';
  typography: 'display' | 'sans' | 'mono' | 'headline';
  animationStyle: 'cinematic' | 'fast' | 'smooth' | 'static';
  transitionStyle: 'slide_left' | 'wipe_angle' | 'fade_instant';
  components: CanvasComponentItem[];
  updatedAt: number;
}

const DEFAULT_COMPONENTS: CanvasComponentItem[] = [
  { id: 'comp_team_logo', name: 'Team Logo', category: 'team', x: 12, y: 84, width: 6, height: 11, zIndex: 10, visible: true, locked: false },
  { id: 'comp_team_name', name: 'Team Name & Code', category: 'team', x: 18, y: 85, width: 12, height: 5, zIndex: 9, visible: true, locked: false },
  { id: 'comp_score', name: 'Score & Wickets', category: 'score', x: 18, y: 89, width: 18, height: 7, zIndex: 12, visible: true, locked: false },
  { id: 'comp_overs', name: 'Overs & RR', category: 'score', x: 36, y: 89, width: 10, height: 7, zIndex: 9, visible: true, locked: false },
  { id: 'comp_batters', name: 'Active Batters', category: 'player', x: 47, y: 86, width: 22, height: 10, zIndex: 8, visible: true, locked: false },
  { id: 'comp_bowler', name: 'Bowler Stats', category: 'player', x: 70, y: 86, width: 15, height: 10, zIndex: 8, visible: true, locked: false },
  { id: 'comp_current_over', name: 'Current Over Balls', category: 'over', x: 86, y: 87, width: 12, height: 9, zIndex: 8, visible: true, locked: false },
  { id: 'comp_match_status', name: 'Match Equation / Target', category: 'meta', x: 30, y: 78, width: 40, height: 5, zIndex: 7, visible: true, locked: false },
  { id: 'comp_sponsor_logo', name: 'Official Sponsor Banner', category: 'sponsor', x: 75, y: 5, width: 20, height: 6, zIndex: 6, visible: true, locked: false },
  { id: 'comp_live_indicator', name: 'Live Broadcaster Watermark', category: 'meta', x: 5, y: 5, width: 14, height: 6, zIndex: 15, visible: true, locked: true },
];

const LOCAL_STORAGE_KEY = 'cricsphere_custom_designer_templates';

interface GraphicsDesignerStudioProps {
  matchId: string;
  currentConfig?: BroadcastOverlayConfig;
  onNotify?: (msg: string) => void;
  onConfigUpdated?: (config: BroadcastOverlayConfig) => void;
}

export const GraphicsDesignerStudio: React.FC<GraphicsDesignerStudioProps> = ({
  matchId,
  currentConfig,
  onNotify,
  onConfigUpdated,
}) => {
  const match = cricketEngine.getMatch(matchId);
  const matchState = broadcastService.getBroadcastState(matchId);

  // Template customizer state
  const [templateName, setTemplateName] = useState<string>('Custom Broadcast Master');
  const [baseFamily, setBaseFamily] = useState<BroadcastTemplateFamily>(currentConfig?.templateFamily || 'cricsphere_broadcast');
  const [scorebugComp, setScorebugComp] = useState<'STYLE_A' | 'STYLE_B' | 'STYLE_C' | 'STYLE_D' | 'STYLE_E' | 'STYLE_F' | 'STANDARD' | 'COMPACT' | 'MINIMAL'>('STYLE_A');
  const [primaryColor, setPrimaryColor] = useState<string>(currentConfig?.primaryColor || '#0284C7');
  const [secondaryColor, setSecondaryColor] = useState<string>(currentConfig?.secondaryColor || '#1E293B');
  const [accentColor, setAccentColor] = useState<string>(currentConfig?.accentColor || '#F59E0B');
  const [backgroundColor, setBackgroundColor] = useState<string>('#0B132B');
  const [textColor, setTextColor] = useState<string>(currentConfig?.textColor || '#FFFFFF');
  const [panelStyle, setPanelStyle] = useState<'glass' | 'flat' | 'angled' | 'stadium_matrix' | 'rounded'>('glass');
  const [typography, setTypography] = useState<'display' | 'sans' | 'mono' | 'headline'>('headline');
  const [animationStyle, setAnimationStyle] = useState<'cinematic' | 'fast' | 'smooth' | 'static'>('cinematic');
  const [transitionStyle, setTransitionStyle] = useState<'slide_left' | 'wipe_angle' | 'fade_instant'>('slide_left');

  // Interactive visual canvas state
  const [components, setComponents] = useState<CanvasComponentItem[]>(DEFAULT_COMPONENTS);
  const [selectedCompId, setSelectedCompId] = useState<string | null>('comp_score');
  const [viewMode, setViewMode] = useState<'canvas' | 'live_render'>('canvas');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showSafeMargins, setShowSafeMargins] = useState<boolean>(true);

  // Saved templates management
  const [savedTemplates, setSavedTemplates] = useState<CustomDesignerTemplate[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      } catch (e) {
        console.warn('Error reading saved designer templates', e);
      }
    }
    return [];
  });

  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);

  // Selected component
  const selectedComponent = useMemo(() => {
    return components.find((c) => c.id === selectedCompId) || null;
  }, [components, selectedCompId]);

  // Dragging support on canvas
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleMouseDownOnComp = (e: React.MouseEvent, compId: string) => {
    const comp = components.find((c) => c.id === compId);
    if (!comp || comp.locked) {
      setSelectedCompId(compId);
      return;
    }

    setSelectedCompId(compId);
    setIsDragging(true);

    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const mouseXPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const mouseYPercent = ((e.clientY - rect.top) / rect.height) * 100;
      setDragOffset({
        x: mouseXPercent - comp.x,
        y: mouseYPercent - comp.y,
      });
    }
  };

  const handleMouseMoveOnCanvas = (e: React.MouseEvent) => {
    if (!isDragging || !selectedCompId || !canvasRef.current) return;
    const comp = components.find((c) => c.id === selectedCompId);
    if (!comp || comp.locked) return;

    const rect = canvasRef.current.getBoundingClientRect();
    let newX = ((e.clientX - rect.left) / rect.width) * 100 - dragOffset.x;
    let newY = ((e.clientY - rect.top) / rect.height) * 100 - dragOffset.y;

    // Bounds containment
    newX = Math.max(0, Math.min(100 - comp.width, Math.round(newX * 10) / 10));
    newY = Math.max(0, Math.min(100 - comp.height, Math.round(newY * 10) / 10));

    setComponents((prev) =>
      prev.map((c) => (c.id === selectedCompId ? { ...c, x: newX, y: newY } : c))
    );
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Component property updates
  const updateSelectedComp = (updates: Partial<CanvasComponentItem>) => {
    if (!selectedCompId) return;
    setComponents((prev) =>
      prev.map((c) => (c.id === selectedCompId ? { ...c, ...updates } : c))
    );
  };

  // Alignment helpers
  const handleAlign = (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (!selectedComponent) return;
    let updates: Partial<CanvasComponentItem> = {};
    if (type === 'left') updates.x = showSafeMargins ? 5 : 2;
    if (type === 'center') updates.x = Math.round((50 - selectedComponent.width / 2) * 10) / 10;
    if (type === 'right') updates.x = showSafeMargins ? 95 - selectedComponent.width : 98 - selectedComponent.width;
    if (type === 'top') updates.y = showSafeMargins ? 5 : 2;
    if (type === 'middle') updates.y = Math.round((50 - selectedComponent.height / 2) * 10) / 10;
    if (type === 'bottom') updates.y = showSafeMargins ? 95 - selectedComponent.height : 98 - selectedComponent.height;
    updateSelectedComp(updates);
  };

  // Layer ordering
  const handleLayerOrder = (direction: 'forward' | 'backward') => {
    if (!selectedComponent) return;
    const newZ = direction === 'forward' ? selectedComponent.zIndex + 1 : Math.max(1, selectedComponent.zIndex - 1);
    updateSelectedComp({ zIndex: newZ });
  };

  // Save template
  const handleSaveTemplate = () => {
    const newTemplate: CustomDesignerTemplate = {
      id: activeTemplateId || `custom_tpl_${Date.now()}`,
      name: templateName,
      baseFamily,
      scorebugComposition: scorebugComp,
      primaryColor,
      secondaryColor,
      accentColor,
      backgroundColor,
      textColor,
      panelStyle,
      typography,
      animationStyle,
      transitionStyle,
      components,
      updatedAt: Date.now(),
    };

    const updated = savedTemplates.some((t) => t.id === newTemplate.id)
      ? savedTemplates.map((t) => (t.id === newTemplate.id ? newTemplate : t))
      : [newTemplate, ...savedTemplates];

    setSavedTemplates(updated);
    setActiveTemplateId(newTemplate.id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
    onNotify?.(`Template "${templateName}" saved to CricSphere Designer Library.`);
  };

  // Duplicate template
  const handleDuplicateTemplate = () => {
    const copyName = `${templateName} (Copy)`;
    const newId = `custom_tpl_${Date.now()}`;
    const duplicated: CustomDesignerTemplate = {
      id: newId,
      name: copyName,
      baseFamily,
      scorebugComposition: scorebugComp,
      primaryColor,
      secondaryColor,
      accentColor,
      backgroundColor,
      textColor,
      panelStyle,
      typography,
      animationStyle,
      transitionStyle,
      components: JSON.parse(JSON.stringify(components)),
      updatedAt: Date.now(),
    };

    const updated = [duplicated, ...savedTemplates];
    setSavedTemplates(updated);
    setActiveTemplateId(newId);
    setTemplateName(copyName);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
    onNotify?.(`Duplicated template created as "${copyName}".`);
  };

  // Load a saved template
  const handleLoadTemplate = (tpl: CustomDesignerTemplate) => {
    setActiveTemplateId(tpl.id);
    setTemplateName(tpl.name);
    setBaseFamily(tpl.baseFamily);
    setScorebugComp(tpl.scorebugComposition);
    setPrimaryColor(tpl.primaryColor);
    setSecondaryColor(tpl.secondaryColor);
    setAccentColor(tpl.accentColor);
    setBackgroundColor(tpl.backgroundColor);
    setTextColor(tpl.textColor);
    setPanelStyle(tpl.panelStyle);
    setTypography(tpl.typography);
    setAnimationStyle(tpl.animationStyle);
    setTransitionStyle(tpl.transitionStyle);
    setComponents(tpl.components);
    onNotify?.(`Loaded designer template "${tpl.name}".`);
  };

  // Delete saved template
  const handleDeleteTemplate = (id: string) => {
    const updated = savedTemplates.filter((t) => t.id !== id);
    setSavedTemplates(updated);
    if (activeTemplateId === id) {
      setActiveTemplateId(null);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
    onNotify?.('Custom template removed.');
  };

  // Reset to default
  const handleResetToDefault = () => {
    setComponents(DEFAULT_COMPONENTS);
    setScorebugComp('STYLE_A');
    setPrimaryColor('#0284C7');
    setSecondaryColor('#1E293B');
    setAccentColor('#F59E0B');
    setBackgroundColor('#0B132B');
    setTextColor('#FFFFFF');
    setPanelStyle('glass');
    onNotify?.('Reset canvas and colors to default.');
  };

  // Push / Activate template live for this broadcast
  const handleActivateLiveTemplate = () => {
    try {
      const updates: Partial<BroadcastOverlayConfig> = {
        templateFamily: baseFamily,
        primaryColor,
        secondaryColor,
        accentColor,
        textColor,
        templateSource: 'custom_template',
        ...({ scorebugComposition: scorebugComp } as any),
      };

      const updated = broadcastService.updateConfig(matchId, updates);
      onConfigUpdated?.(updated);
      onNotify?.(`Template "${templateName}" activated as LIVE Broadcast Template.`);
    } catch (e: any) {
      onNotify?.(e.message || 'Error updating broadcast configuration');
    }
  };

  // Export JSON
  const handleExportJson = () => {
    const data = {
      templateName,
      baseFamily,
      scorebugComp,
      colors: { primaryColor, secondaryColor, accentColor, backgroundColor, textColor },
      panelStyle,
      typography,
      animationStyle,
      transitionStyle,
      components,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${templateName.toLowerCase().replace(/\s+/g, '_')}_template.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Template exported as JSON.');
  };

  // Effective simulated overlay config for live renderer preview
  const previewOverlayConfig: BroadcastOverlayConfig = useMemo(() => {
    return {
      enabled: true,
      token: currentConfig?.token || 'preview_token',
      templateFamily: baseFamily,
      primaryColor,
      secondaryColor,
      accentColor,
      textColor,
      layoutStyle: 'lower_third',
      ...({ scorebugComposition: scorebugComp } as any),
    };
  }, [currentConfig, baseFamily, primaryColor, secondaryColor, accentColor, textColor, scorebugComp]);

  return (
    <div className="space-y-5 select-none font-sans">
      {/* HEADER BAR WITH ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-pink-600/30">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-white tracking-wide uppercase">
                CricSphere Graphics Designer
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-pink-500/20 text-pink-300 border border-pink-500/30">
                PRO STUDIO
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Interactive drag-and-drop broadcast designer, color customizer & custom template creator
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSaveTemplate}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95"
            title="Save custom template to library"
          >
            <Save className="w-3.5 h-3.5 text-sky-400" />
            <span>Save</span>
          </button>
          <button
            onClick={handleDuplicateTemplate}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition active:scale-95"
            title="Duplicate current template"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span>Duplicate</span>
          </button>
          <button
            onClick={handleResetToDefault}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition active:scale-95"
            title="Reset layout and settings to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
            <span>Reset</span>
          </button>
          <button
            onClick={handleActivateLiveTemplate}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 transition active:scale-95"
            title="Activate this graphic template live on current broadcast"
          >
            <Zap className="w-4 h-4" />
            <span>ACTIVATE LIVE</span>
          </button>
        </div>
      </div>

      {/* MAIN TWO-COLUMN DESIGNER WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: INTERACTIVE VISUAL CANVAS & LIVE SIMULATION (7 COLS) */}
        <div className="lg:col-span-7 space-y-4">
          {/* CANVAS CONTROLS STRIP */}
          <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            {/* View Mode Switcher */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setViewMode('canvas')}
                className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 ${
                  viewMode === 'canvas'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Move className="w-3 h-3" />
                <span>Visual Canvas</span>
              </button>
              <button
                onClick={() => setViewMode('live_render')}
                className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 ${
                  viewMode === 'live_render'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Tv className="w-3 h-3 text-pink-400" />
                <span>Live TV Render</span>
              </button>
            </div>

            {/* Overlays & Guides */}
            <div className="flex items-center gap-3 text-slate-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0 w-3.5 h-3.5"
                />
                <span className="text-[11px] font-medium">Grid</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSafeMargins}
                  onChange={(e) => setShowSafeMargins(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0 w-3.5 h-3.5"
                />
                <span className="text-[11px] font-medium">TV Safe Margins</span>
              </label>
            </div>
          </div>

          {/* 16:9 SIMULATION CANVAS */}
          <div data-theme-lock="dark" className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-800 shadow-2xl flex items-center justify-center">
            {/* Background Stadium Simulation / Pitch Pattern */}
            <div
              className="absolute inset-0 opacity-40 pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 40%, #1e293b 0%, #020617 80%)`,
              }}
            />

            {/* Grid Pattern */}
            {showGrid && viewMode === 'canvas' && (
              <div
                className="absolute inset-0 pointer-events-none opacity-15"
                style={{
                  backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
                  backgroundSize: '5% 5%',
                }}
              />
            )}

            {/* TV Title Safe / Action Safe Margins (90% & 80%) */}
            {showSafeMargins && viewMode === 'canvas' && (
              <>
                <div className="absolute inset-[5%] border border-cyan-500/25 pointer-events-none rounded-lg flex items-start justify-end p-1">
                  <span className="text-[9px] font-mono text-cyan-400/60 uppercase">Action Safe (90%)</span>
                </div>
                <div className="absolute inset-[10%] border border-amber-500/25 pointer-events-none rounded-lg flex items-start justify-end p-1">
                  <span className="text-[9px] font-mono text-amber-400/60 uppercase">Title Safe (80%)</span>
                </div>
              </>
            )}

            {/* MODE 1: INTERACTIVE DRAG CANVAS */}
            {viewMode === 'canvas' && (
              <div
                ref={canvasRef}
                onMouseMove={handleMouseMoveOnCanvas}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className="absolute inset-0 w-full h-full cursor-default select-none"
              >
                {components.map((comp) => {
                  if (!comp.visible) return null;
                  const isSelected = comp.id === selectedCompId;

                  return (
                    <div
                      key={comp.id}
                      onMouseDown={(e) => handleMouseDownOnComp(e, comp.id)}
                      style={{
                        left: `${comp.x}%`,
                        top: `${comp.y}%`,
                        width: `${comp.width}%`,
                        height: `${comp.height}%`,
                        zIndex: comp.zIndex,
                      }}
                      className={`absolute rounded-xl transition-shadow flex flex-col justify-center items-center p-1.5 text-center text-white ${
                        isSelected
                          ? 'ring-2 ring-pink-500 ring-offset-2 ring-offset-slate-950 shadow-2xl bg-slate-900/90 border border-pink-400 cursor-move'
                          : 'bg-slate-900/75 border border-white/20 hover:border-sky-400/80 cursor-pointer backdrop-blur-md'
                      }`}
                    >
                      {/* Component Label & Status Icon */}
                      <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-300 pointer-events-none">
                        {comp.locked && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                        <span className="truncate">{comp.name}</span>
                      </div>

                      {/* Mini Simulation Content */}
                      <div className="mt-0.5 text-xs font-mono font-black pointer-events-none truncate text-yellow-300">
                        {comp.id === 'comp_score' && `${matchState.runs}/${matchState.wickets}`}
                        {comp.id === 'comp_team_logo' && (matchState.battingTeamShort || 'TM')}
                        {comp.id === 'comp_overs' && `(${matchState.overs} ov)`}
                        {comp.id === 'comp_batters' && `${matchState.striker.name.split(' ').pop()} ${matchState.striker.runs}*`}
                        {comp.id === 'comp_bowler' && `${matchState.bowler.name.split(' ').pop()} ${matchState.bowler.wickets}-${matchState.bowler.runsConceded ?? matchState.bowler.runs}`}
                        {comp.id === 'comp_current_over' && '•• 1 • 4 6'}
                        {comp.id === 'comp_live_indicator' && '🔴 LIVE'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* MODE 2: REAL AUTHORITATIVE BROADCAST GRAPHIC RENDERER */}
            {viewMode === 'live_render' && (
              <div className="absolute inset-0 w-full h-full flex flex-col justify-end p-4 pointer-events-none select-none">
                <BroadcastGraphicRenderer
                  matchState={matchState}
                  overlayConfig={previewOverlayConfig}
                />
              </div>
            )}
          </div>

          {/* QUICK ALIGNMENT & LAYER ACTIONS FOR SELECTED COMPONENT */}
          {selectedComponent && viewMode === 'canvas' && (
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs gap-3">
              <div className="flex items-center gap-2 truncate">
                <span className="text-slate-400 font-bold">Selected:</span>
                <span className="font-black text-white truncate">{selectedComponent.name}</span>
                <span className="text-[10px] font-mono text-slate-400">
                  ({selectedComponent.x.toFixed(1)}%, {selectedComponent.y.toFixed(1)}%)
                </span>
              </div>

              {/* Align buttons */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => handleAlign('left')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title="Align to Left Safe Margin"
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleAlign('center')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title="Align Center Horizontally"
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleAlign('right')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title="Align to Right Safe Margin"
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <div className="h-4 w-[1px] bg-slate-800 mx-1" />
                <button
                  onClick={() => handleLayerOrder('forward')}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] transition"
                  title="Bring Component Forward"
                >
                  Layer Up
                </button>
                <button
                  onClick={() => handleLayerOrder('backward')}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] transition"
                  title="Send Component Backward"
                >
                  Layer Down
                </button>
                <button
                  onClick={() => updateSelectedComp({ locked: !selectedComponent.locked })}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title={selectedComponent.locked ? 'Unlock component' : 'Lock component in place'}
                >
                  {selectedComponent.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: GRAPHICS CONTROLLER & STYLES CUSTOMIZER (5 COLS) */}
        <div className="lg:col-span-5 space-y-4">
          {/* TEMPLATE IDENTITY & BASE SELECTION */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-3.5 text-xs">
            <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-sky-400" /> Template Configuration
            </h3>

            {/* Template Name */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">Template Name</label>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-xs focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Base Family Selector (All 14 Core CricSphere Families + Intl) */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Base Template Family
              </label>
              <select
                value={baseFamily}
                onChange={(e) => setBaseFamily(e.target.value as BroadcastTemplateFamily)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-bold focus:ring-1 focus:ring-sky-500"
              >
                <optgroup label="CricSphere Professional Families">
                  <option value="cricsphere_international">CricSphere International (Flagship ICC)</option>
                  <option value="cricsphere_premium">CricSphere Premium (Obsidian & Gold)</option>
                  <option value="cricsphere_broadcast">CricSphere Broadcast (Linear TV HUD)</option>
                  <option value="cricsphere_stadium">CricSphere Stadium (LED Jumbotron Matrix)</option>
                  <option value="cricsphere_modern">CricSphere Modern (Franchise League)</option>
                  <option value="cricsphere_dark">CricSphere Dark (OLED Charcoal)</option>
                  <option value="cricsphere_night">CricSphere Night (Floodlight Sapphire)</option>
                  <option value="cricsphere_tournament">CricSphere Tournament (Cup Crest)</option>
                  <option value="cricsphere_club">CricSphere Club (Heritage Pine)</option>
                  <option value="cricsphere_community">CricSphere Community (Grassroots Teal)</option>
                  <option value="cricsphere_sponsor">CricSphere Sponsor (Commercial Focus)</option>
                  <option value="cricsphere_minimal">CricSphere Minimal (Nordic Line)</option>
                  <option value="cricsphere_dynamic">CricSphere Dynamic (Kinetic Action)</option>
                  <option value="cricsphere_elite">CricSphere Elite (Platinum Black)</option>
                </optgroup>
                <optgroup label="Broadcast Standards">
                  <option value="modern_international">Modern International</option>
                  <option value="premium_broadcast">Premium Broadcast</option>
                  <option value="animated_sports">Animated Sports Dynamic</option>
                  <option value="pro_dark">Pro Dark Matte</option>
                  <option value="clean_white">Clean White Crisp</option>
                  <option value="futuristic_cricket">Futuristic Cricket Cyber</option>
                </optgroup>
              </select>
            </div>

            {/* Scorebug Composition Style (Section 6) */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Scorebug Composition
              </label>
              <select
                value={scorebugComp}
                onChange={(e) => setScorebugComp(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-bold focus:ring-1 focus:ring-sky-500"
              >
                <option value="STYLE_A">Style A: Compact Horizontal TV Scorebug</option>
                <option value="STYLE_B">Style B: Premium Layered Scorebug</option>
                <option value="STYLE_C">Style C: Minimal Modern Scorebug</option>
                <option value="STYLE_D">Style D: Team-Colour Split Scorebug</option>
                <option value="STYLE_E">Style E: Dark Stadium LED Scorebug</option>
                <option value="STYLE_F">Style F: Tournament / Sponsor Scorebug</option>
                <option value="STANDARD">Standard International Broadcaster</option>
                <option value="COMPACT">Compact Floating Capsule</option>
                <option value="MINIMAL">Minimalist Ticker</option>
              </select>
            </div>

            {/* Color Palette Grid */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-2">Color Palette</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Primary Color</span>
                  <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-20 bg-transparent text-white font-mono text-[11px] uppercase font-bold"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Accent / Highlights</span>
                  <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-20 bg-transparent text-white font-mono text-[11px] uppercase font-bold"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Secondary Surface</span>
                  <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-20 bg-transparent text-white font-mono text-[11px] uppercase font-bold"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block mb-1">Text Color</span>
                  <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-7 h-7 rounded border-0 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-20 bg-transparent text-white font-mono text-[11px] uppercase font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Panel & Typography Styling */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Panel Style</label>
                <select
                  value={panelStyle}
                  onChange={(e) => setPanelStyle(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs font-bold"
                >
                  <option value="glass">Glassmorphism</option>
                  <option value="flat">Solid Flat Matte</option>
                  <option value="angled">Angled Chamfer</option>
                  <option value="stadium_matrix">Stadium Matrix LED</option>
                  <option value="rounded">Pill Capsule</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">Typography</label>
                <select
                  value={typography}
                  onChange={(e) => setTypography(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs font-bold"
                >
                  <option value="headline">Sports Headline Sans</option>
                  <option value="display">Championship Serif</option>
                  <option value="mono">Technical Telemetry Mono</option>
                  <option value="sans">Clean Minimal Sans</option>
                </select>
              </div>
            </div>
          </div>

          {/* COMPONENT LAYERS INSPECTOR */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-pink-400" /> Graphic Layers ({components.length})
              </h3>
              <span className="text-[10px] text-slate-400">Click to select & position</span>
            </div>

            <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
              {components.map((comp) => {
                const isSelected = comp.id === selectedCompId;
                return (
                  <div
                    key={comp.id}
                    onClick={() => setSelectedCompId(comp.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'bg-slate-800 border-pink-500 text-white'
                        : 'bg-slate-950/70 border-slate-800/80 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          comp.category === 'score'
                            ? 'bg-amber-400'
                            : comp.category === 'player'
                            ? 'bg-sky-400'
                            : comp.category === 'team'
                            ? 'bg-emerald-400'
                            : 'bg-pink-400'
                        }`}
                      />
                      <span className="font-bold text-xs truncate">{comp.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateSelectedComp({ visible: !comp.visible });
                        }}
                        className="text-slate-400 hover:text-white"
                        title={comp.visible ? 'Hide layer' : 'Show layer'}
                      >
                        {comp.visible ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateSelectedComp({ locked: !comp.locked });
                        }}
                        className="text-slate-400 hover:text-white"
                        title={comp.locked ? 'Unlock' : 'Lock'}
                      >
                        {comp.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SAVED TEMPLATES LIBRARY & EXPORT */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" /> Custom Saved Templates ({savedTemplates.length})
              </h3>
              <button
                onClick={handleExportJson}
                className="text-[11px] text-sky-400 hover:text-sky-300 font-bold flex items-center gap-1"
                title="Download template JSON configuration"
              >
                <Download className="w-3 h-3" />
                <span>Export JSON</span>
              </button>
            </div>

            {savedTemplates.length === 0 ? (
              <p className="text-slate-500 italic text-[11px]">
                No custom templates saved yet. Click "Save" above to create your first customized template.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {savedTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs hover:border-slate-700"
                  >
                    <div>
                      <div className="font-black text-white">{tpl.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {tpl.baseFamily} • {tpl.scorebugComposition}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleLoadTemplate(tpl)}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-[10px]"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDeleteTemplate(tpl.id)}
                        className="p-1 rounded-lg hover:bg-rose-950 text-slate-500 hover:text-rose-400"
                        title="Delete template"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
