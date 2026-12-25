import React, { useState, useMemo } from 'react';
import {
  BroadcastTemplateFamily,
  BroadcastOverlayConfig,
  BroadcastGraphicType,
  Tournament,
  BroadcastTemplateDefinition,
  BroadcastColorVariation,
  BroadcastMatchState,
} from '../../types';
import {
  broadcastTemplateRegistry,
  CRICSPHERE_TEMPLATE_FAMILIES,
  CRICSPHERE_GRAPHIC_LIBRARY,
} from '../../services/broadcastTemplateRegistry';
import { broadcastService } from '../../services/broadcastService';
import { cricketEngine } from '../../services/cricketEngine';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';
import {
  Palette,
  Check,
  CheckCircle2,
  Tv,
  Layers,
  Sparkles,
  Sliders,
  Shield,
  Trophy,
  Activity,
  Maximize2,
  RefreshCw,
  HelpCircle,
  Award,
  Zap,
} from 'lucide-react';

interface TemplatesStudioProps {
  matchId: string;
  currentConfig?: BroadcastOverlayConfig;
  onNotify?: (msg: string) => void;
  onConfigUpdated?: (config: BroadcastOverlayConfig) => void;
}

// Calculate relative luminance for WCAG contrast
function getLuminance(hexColor: string): number {
  const hex = hexColor.replace('#', '');
  if (hex.length < 6) return 0.5;
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const a = [r, g, b].map((v) => {
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function calculateContrastRatio(color1: string, color2: string): number {
  try {
    const l1 = getLuminance(color1);
    const l2 = getLuminance(color2);
    const brightest = Math.max(l1, l2);
    const darkest = Math.min(l1, l2);
    return parseFloat(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
  } catch (e) {
    return 4.5;
  }
}

export const TemplatesStudio: React.FC<TemplatesStudioProps> = ({
  matchId,
  currentConfig,
  onNotify,
  onConfigUpdated,
}) => {
  // Current Match & Tournament resolution
  const match = cricketEngine.getMatch(matchId);
  const tournament: Tournament | undefined = match?.tournamentId
    ? cricketEngine.getTournament(match.tournamentId)
    : undefined;

  // Selected Family and Color Variation
  const initialFamily = currentConfig?.templateFamily || 'champions';
  const [selectedFamilyId, setSelectedFamilyId] = useState<BroadcastTemplateFamily>(initialFamily);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  // Selected Template Definition from registry
  const currentFamilyDef = useMemo(() => {
    return (
      CRICSPHERE_TEMPLATE_FAMILIES.find((f) => f.family === selectedFamilyId) ||
      CRICSPHERE_TEMPLATE_FAMILIES[0]
    );
  }, [selectedFamilyId]);

  // Color variation selection
  const [selectedVariationId, setSelectedVariationId] = useState<string>(() => {
    return currentConfig?.selectedColorVariationId || currentConfig?.colorVariationId || currentFamilyDef.colorVariations[0]?.id || 'default';
  });

  const activeVariation: BroadcastColorVariation = useMemo(() => {
    const found = currentFamilyDef.colorVariations.find((v) => v.id === selectedVariationId);
    return found || currentFamilyDef.colorVariations[0] || {
      id: 'default',
      name: 'Default',
      primaryColor: currentFamilyDef.primaryColor,
      secondaryColor: currentFamilyDef.secondaryColor,
      accentColor: currentFamilyDef.accentColor,
      textColor: currentFamilyDef.textColor,
      backgroundColor: '#0F172A',
    };
  }, [currentFamilyDef, selectedVariationId]);

  // Custom Color Overrides state
  const [customPrimary, setCustomPrimary] = useState<string>(
    currentConfig?.primaryColor || activeVariation.primaryColor
  );
  const [customSecondary, setCustomSecondary] = useState<string>(
    currentConfig?.secondaryColor || activeVariation.secondaryColor
  );
  const [customAccent, setCustomAccent] = useState<string>(
    currentConfig?.accentColor || activeVariation.accentColor
  );
  const [customText, setCustomText] = useState<string>(
    currentConfig?.textColor || activeVariation.textColor
  );
  const [customRadius, setCustomRadius] = useState<string>(
    currentConfig?.borderRadius || currentFamilyDef.borderRadius
  );

  // Live Graphic Preview State
  const [previewGraphicType, setPreviewGraphicType] = useState<BroadcastGraphicType>('SCOREBUG');
  const [previewViewport, setPreviewViewport] = useState<'1080p' | '720p' | 'ultrawide' | 'vertical'>('1080p');

  // Switch family handler
  const handleSelectFamily = (def: BroadcastTemplateDefinition) => {
    setSelectedFamilyId(def.family);
    const firstVar = def.colorVariations[0];
    setSelectedVariationId(firstVar?.id || 'default');
    setCustomPrimary(firstVar?.primaryColor || def.primaryColor);
    setCustomSecondary(firstVar?.secondaryColor || def.secondaryColor);
    setCustomAccent(firstVar?.accentColor || def.accentColor);
    setCustomText(firstVar?.textColor || def.textColor);
    setCustomRadius(def.borderRadius);
  };

  // Switch color variation handler
  const handleSelectVariation = (variation: BroadcastColorVariation) => {
    setSelectedVariationId(variation.id);
    setCustomPrimary(variation.primaryColor);
    setCustomSecondary(variation.secondaryColor);
    setCustomAccent(variation.accentColor);
    setCustomText(variation.textColor);
  };

  // Contrast Ratio Checker
  const contrastRatio = useMemo(() => {
    return calculateContrastRatio(customText, customPrimary);
  }, [customText, customPrimary]);

  const passesAA = contrastRatio >= 4.5;
  const passesAAA = contrastRatio >= 7.0;

  // Filtered Templates by Category
  const categories = [
    'ALL',
    'INTERNATIONAL',
    'CHAMPIONSHIP',
    'T20 LEAGUE',
    'URBAN',
    'PREMIUM ELITE',
    'ANIMATED DYNAMIC',
    'STATIC PRO',
    'LIGHTWEIGHT',
  ];

  const filteredFamilies = useMemo(() => {
    if (activeCategory === 'ALL') return CRICSPHERE_TEMPLATE_FAMILIES;
    if (activeCategory === 'INTERNATIONAL') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter(
        (f) => f.category === 'INTERNATIONAL' || f.family.startsWith('intl_')
      );
    }
    if (activeCategory === 'CHAMPIONSHIP') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'CHAMPIONSHIP');
    }
    if (activeCategory === 'T20 LEAGUE') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'LEAGUE_T20');
    }
    if (activeCategory === 'URBAN') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'URBAN');
    }
    if (activeCategory === 'PREMIUM ELITE') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'PREMIUM_ELITE');
    }
    if (activeCategory === 'ANIMATED DYNAMIC') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'ANIMATED_DYNAMIC');
    }
    if (activeCategory === 'STATIC PRO') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'STATIC_PRO');
    }
    if (activeCategory === 'LIGHTWEIGHT') {
      return CRICSPHERE_TEMPLATE_FAMILIES.filter((f) => f.category === 'LIGHTWEIGHT');
    }
    return CRICSPHERE_TEMPLATE_FAMILIES;
  }, [activeCategory]);

  // Apply to Live Match Overlay
  const handleApplyToMatch = () => {
    const updated = broadcastService.updateConfig(matchId, {
      templateFamily: selectedFamilyId,
      colorVariationId: selectedVariationId,
      selectedColorVariationId: selectedVariationId,
      primaryColor: customPrimary,
      secondaryColor: customSecondary,
      accentColor: customAccent,
      textColor: customText,
      borderRadius: customRadius as any,
      templateSource: 'custom_template',
    });
    if (updated) {
      onConfigUpdated?.(updated);
      onNotify?.(`Applied template "${currentFamilyDef.templateName}" (${activeVariation.name}) to live match overlay.`);
    }
  };

  // Set as Tournament Default Template
  const handleSetTournamentDefault = () => {
    if (!tournament) {
      onNotify?.('No tournament associated with this match.');
      return;
    }
    try {
      cricketEngine.updateTournament(tournament.id, {
        broadcastSettings: {
          defaultTemplateFamily: selectedFamilyId,
          defaultColorVariationId: selectedVariationId,
          customColors: {
            primaryColor: customPrimary,
            secondaryColor: customSecondary,
            accentColor: customAccent,
            textColor: customText,
          },
        },
      });
      onNotify?.(`Saved "${currentFamilyDef.templateName}" as tournament default for ${tournament.name}!`);
    } catch (e: any) {
      onNotify?.(`Failed to update tournament: ${e?.message || 'Error'}`);
    }
  };

  // Build Simulated Match State for high-fidelity live preview
  const previewMatchState: BroadcastMatchState = useMemo(() => {
    const live = broadcastService.getBroadcastState(matchId);
    if (live) return live;

    // Rich fallback state for previewing all graphics
    return {
      matchId: 'sample-match',
      secureToken: 'preview_token',
      broadcastStatus: 'LIVE',
      competitionName: tournament?.name || 'CRICSPHERE PREMIER LEAGUE 2026',
      matchTitle: 'Titans vs Strikers - Live Match',
      venue: 'National Cricket Arena, Sector 4',
      format: 'T20',
      homeTeam: 'Mumbai Titans',
      awayTeam: 'Bengaluru Strikers',
      homeShortName: 'TITANS',
      awayShortName: 'STRIKERS',
      innings: 2,
      battingTeamId: 'team-titans',
      battingTeamName: 'Mumbai Titans',
      battingTeamShort: 'TITANS',
      bowlingTeamId: 'team-strikers',
      bowlingTeamName: 'Bengaluru Strikers',
      bowlingTeamShort: 'STRIKERS',
      runs: 168,
      wickets: 4,
      overs: '17.4',
      legalBalls: 106,
      totalOvers: 20,
      striker: {
        id: 'p1',
        name: 'Rohit Sharma',
        runs: 68,
        balls: 39,
        fours: 7,
        sixes: 4,
        strikeRate: 174.3,
        isOnStrike: true,
      },
      nonStriker: {
        id: 'p2',
        name: 'Suryakumar Yadav',
        runs: 34,
        balls: 19,
        fours: 3,
        sixes: 2,
        strikeRate: 178.9,
        isOnStrike: false,
      },
      bowler: {
        id: 'p3',
        name: 'Jasprit Bumrah',
        overs: '3.4',
        maidens: 0,
        runs: 24,
        runsConceded: 24,
        wickets: 2,
        economy: 6.54,
      },
      partnershipRuns: 54,
      partnershipBalls: 28,
      currentRunRate: 9.51,
      requiredRunRate: 8.57,
      target: 188,
      runsRequired: 20,
      ballsRemaining: 14,
      currentOverBalls: [
        { ballNumber: 1, text: '1', runs: 1, isWicket: false, isFour: false, isSix: false, isExtra: false },
        { ballNumber: 2, text: '4', runs: 4, isWicket: false, isFour: true, isSix: false, isExtra: false },
        { ballNumber: 3, text: '0', runs: 0, isWicket: false, isFour: false, isSix: false, isExtra: false },
        { ballNumber: 4, text: '6', runs: 6, isWicket: false, isFour: false, isSix: true, isExtra: false },
      ],
      activeGraphic: null,
      matchStatus: 'LIVE',
      timestamp: Date.now(),
    };
  }, [matchId, tournament]);

  // Preview overlay config passed to the renderer
  const previewOverlayConfig: BroadcastOverlayConfig = useMemo(() => {
    return {
      enabled: currentConfig?.enabled ?? true,
      token: currentConfig?.token || 'preview_token',
      templateFamily: selectedFamilyId,
      colorVariationId: selectedVariationId,
      selectedColorVariationId: selectedVariationId,
      primaryColor: customPrimary,
      secondaryColor: customSecondary,
      accentColor: customAccent,
      textColor: customText,
      borderRadius: customRadius as any,
      layoutStyle: currentConfig?.layoutStyle || 'lower_third',
      sponsors: currentConfig?.sponsors || [],
      lifecycleStatus: currentConfig?.lifecycleStatus || 'LIVE',
      templateSource: 'custom_template',
      theme: currentConfig?.theme || 'dark_broadcast',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }, [
    selectedFamilyId,
    selectedVariationId,
    customPrimary,
    customSecondary,
    customAccent,
    customText,
    customRadius,
    currentConfig,
  ]);

  return (
    <div className="space-y-6">
      {/* 1. TOP HERO TOOLBAR */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white tracking-wide">
                  CricSphere Broadcast Template Library
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  44+ Families · 24 International Themes · 100+ Graphic Types
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                International-grade broadcast graphics with color variations, live preview, and tournament branding defaults.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {tournament && (
            <button
              onClick={handleSetTournamentDefault}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-all border border-slate-700 shadow-sm"
              title="Set this template and palette as the default for this entire tournament"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Set Tournament Default</span>
            </button>
          )}

          <button
            onClick={handleApplyToMatch}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs transition-all shadow-lg shadow-indigo-600/30 active:scale-95"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Apply to Live Broadcast</span>
          </button>
        </div>
      </div>

      {/* 2. LIVE INTERACTIVE GRAPHIC PREVIEW VIEWPORT */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Tv className="w-4 h-4 text-indigo-400" />
              <span>Live Broadcast Graphic Preview & Inspection</span>
            </div>
            <div className="text-sm font-black text-white mt-0.5">
              {currentFamilyDef.templateName} • {activeVariation.name} Variation
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Graphic Type Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400">Graphic:</span>
              <select
                value={previewGraphicType}
                onChange={(e) => setPreviewGraphicType(e.target.value as BroadcastGraphicType)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <optgroup label="Scorebugs (HUD)">
                  <option value="SCOREBUG_INTERNATIONAL_MODERN">🏏 International Modern (Tamasha Style)</option>
                  <option value="SCOREBUG">Standard Scorebug (Lower-Third)</option>
                  <option value="SCOREBUG_COMPACT">Compact Scorebug</option>
                  <option value="SCOREBUG_WIDE">Wide Scorebug (Full Width)</option>
                  <option value="SCOREBUG_CHASE">Chase Target Scorebug</option>
                  <option value="SCOREBUG_TEAM_VS_TEAM">Team vs Team Scorebug</option>
                  <option value="SCOREBUG_PREMIUM">Premium Scorebug (Cards)</option>
                  <option value="SCOREBUG_MINIMAL">Minimal Scorebug (Pill)</option>
                  <option value="SCOREBUG_VERTICAL_SAFE">Vertical Safe (9:16)</option>
                  <option value="SCOREBUG_TOP_BAR">Top Bar Scorebug</option>
                  <option value="SCOREBUG_MATCH_STATUS">Match Status Banner</option>
                </optgroup>
                <optgroup label="Batter Milestones & Cards">
                  <option value="BATTER_INTRO">Batter Walk-in Intro</option>
                  <option value="BATTER_50">Half-Century (50 Landmark)</option>
                  <option value="BATTER_100">Century (100 Masterclass)</option>
                  <option value="BATTER_25">Quickfire 25 Runs</option>
                  <option value="BATTER_STRIKE_RATE">Strike Rate Card</option>
                  <option value="BATTER_BOUNDARY_STATS">Boundary Attack Stats</option>
                </optgroup>
                <optgroup label="Bowler Spells & Hauls">
                  <option value="BOWLER_SPELL">Bowler Spell Figures</option>
                  <option value="BOWLER_INTRO">Bowler Intro Card</option>
                  <option value="BOWLER_3_WICKETS">3-Wicket Haul</option>
                  <option value="BOWLER_5_WICKETS">Fifer (5-Wicket Haul)</option>
                  <option value="BOWLER_HAT_TRICK">Hat-Trick Card</option>
                </optgroup>
                <optgroup label="Boundaries & Fireworks">
                  <option value="BOUNDARY_FOUR">Boundary Four Flash</option>
                  <option value="BOUNDARY_SIX">Maximum Six Flash</option>
                  <option value="BOUNDARY_FOUR_PLAYER">Boundary 4 + Player Card</option>
                  <option value="BOUNDARY_SIX_PLAYER">Maximum 6 + Player Card</option>
                  <option value="THREE_SIXES_STREAK">3 Consecutive Sixes</option>
                </optgroup>
                <optgroup label="Wicket Falls">
                  <option value="WICKET">Wicket Fall Alert</option>
                  <option value="WICKET_BOWLED">Bowled Clean!</option>
                  <option value="WICKET_CAUGHT">Caught Out!</option>
                  <option value="WICKET_LBW">LBW - Out!</option>
                  <option value="WICKET_RUN_OUT">Direct Hit Run Out</option>
                </optgroup>
                <optgroup label="Match Scorecards">
                  <option value="FULL_SCORECARD">Animated Full Scorecard</option>
                  <option value="BATTING_SCORECARD">Batting Scorecard</option>
                  <option value="BOWLING_SCORECARD">Bowling Scorecard</option>
                </optgroup>
                <optgroup label="Match Ceremonials & Breaks">
                  <option value="MATCHUP_VERSUS_LEAGUE">🇵🇰 PSL Franchise Matchup Versus Card</option>
                  <option value="TOSS">Toss Result Card</option>
                  <option value="DRS_REVIEW">DRS Review Signal</option>
                  <option value="REVIEW_RESULT">DRS Umpire Decision</option>
                  <option value="OVER_SUMMARY">End of Over Ball Tracker</option>
                  <option value="MATCH_SITUATION">Target & Chase Equation</option>
                  <option value="INNINGS_BREAK">Innings Break Scorecard</option>
                  <option value="MATCH_RESULT">Final Match Result</option>
                  <option value="PLAYER_OF_MATCH">Player of the Match</option>
                </optgroup>
              </select>
            </div>

            {/* Quick Preview Switcher Buttons for requested graphics */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setPreviewGraphicType('FULL_SCORECARD');
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-600/60 text-cyan-200 text-[11px] font-bold flex items-center gap-1 transition-all shadow-sm active:scale-95"
                title="Preview Modern Animated Broadcast Scorecard"
              >
                <span>📋</span>
                <span>Scorecard</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedFamilyId('international_modern');
                  setPreviewGraphicType('SCOREBUG_INTERNATIONAL_MODERN');
                }}
                className="px-2.5 py-1 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-200 text-[11px] font-bold flex items-center gap-1 transition-all shadow-sm active:scale-95"
                title="Preview Tamasha / International Modern Scorebug (Screenshot 2)"
              >
                <span>🏏</span>
                <span>International Scorebug</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedFamilyId('psl_super_league');
                  setPreviewGraphicType('MATCHUP_VERSUS_LEAGUE');
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-200 text-[11px] font-bold flex items-center gap-1 transition-all shadow-sm active:scale-95"
                title="Preview PSL Franchise Versus Matchup Card (Screenshot 1)"
              >
                <span>🇵🇰</span>
                <span>PSL Versus Card</span>
              </button>
            </div>

            {/* Viewport Aspect Toggle */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(['1080p', '720p', 'ultrawide', 'vertical'] as const).map((vp) => (
                <button
                  key={vp}
                  onClick={() => setPreviewViewport(vp)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition-all ${
                    previewViewport === vp
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {vp}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* PREVIEW FRAME CONTAINER */}
        <div data-theme-lock="dark" className="relative w-full rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner flex items-center justify-center p-6 min-h-[380px] bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]">
          {/* Simulated Broadcast Stream Background */}
          <div
            className={`w-full transition-all duration-300 flex flex-col justify-end p-4 relative ${
              previewViewport === 'vertical'
                ? 'max-w-sm aspect-[9/16] min-h-[500px]'
                : previewViewport === 'ultrawide'
                ? 'max-w-5xl aspect-[21/9]'
                : 'max-w-4xl aspect-[16/9]'
            }`}
          >
            {/* Live Indicator Watermark */}
            <div className="absolute top-4 left-4 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 backdrop-blur-md text-[10px] font-black tracking-widest text-white uppercase">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>LIVE OVERLAY PREVIEW</span>
            </div>

            {/* Template & Color badge */}
            <div className="absolute top-4 right-4 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 backdrop-blur-md text-[11px] font-mono text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: customPrimary }} />
              <span>{currentFamilyDef.templateName}</span>
              <span className="text-slate-500">|</span>
              <span className="font-bold text-cyan-400">{activeVariation.name}</span>
            </div>

            {/* RENDERED GRAPHIC VIA ENGINE RENDERER */}
            <div className="w-full">
              <BroadcastGraphicRenderer
                matchState={previewMatchState}
                overlayConfig={previewOverlayConfig}
                forcedGraphicType={previewGraphicType}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. CATEGORY TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-black tracking-wide whitespace-nowrap transition-all ${
              activeCategory === cat
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 4. TEMPLATE FAMILIES GALLERY (20 PACKAGES) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filteredFamilies.map((family) => {
          const isSelected = selectedFamilyId === family.family;

          return (
            <div
              key={family.templateId}
              onClick={() => handleSelectFamily(family)}
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between space-y-4 ${
                isSelected
                  ? 'bg-slate-900 border-indigo-500 ring-2 ring-indigo-500/40 shadow-xl'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/50'
              }`}
            >
              {/* Header */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">{family.templateName}</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-extrabold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                      {family.category.replace('_', ' ')}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-white shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {family.description}
                </p>
              </div>

              {/* Color Variations Pills */}
              <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Color Variations ({family.colorVariations.length})
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {family.colorVariations.map((v) => {
                    const isVarActive = isSelected && selectedVariationId === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => {
                          handleSelectFamily(family);
                          handleSelectVariation(v);
                        }}
                        className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all border ${
                          isVarActive
                            ? 'bg-indigo-600/30 border-indigo-400 text-white'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/20 shadow-sm"
                          style={{ backgroundColor: v.primaryColor }}
                        />
                        <span>{v.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Technical Details Footer */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>{family.typography.toUpperCase()}</span>
                <span>•</span>
                <span>{family.scorebugStyle.replace('_', ' ').toUpperCase()}</span>
                <span>•</span>
                <span className="font-bold text-slate-300">{family.animationStyle.toUpperCase()}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 5. MICRO-CUSTOMIZER & WCAG CONTRAST VERIFICATION PANEL */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-400" />
              <h4 className="text-sm font-black text-white">
                Palette Micro-Customizer & Broadcast Accessibility Engine
              </h4>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize colors with live WCAG 2.1 contrast compliance verification for international broadcast monitors.
            </p>
          </div>

          {/* Accessibility Status Badge */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-xs">
              <span className="text-slate-400">Contrast Ratio: </span>
              <strong className="font-mono text-white text-sm">{contrastRatio}:1</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-black ${
                  passesAA
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}
              >
                {passesAA ? 'PASS WCAG AA' : 'FAIL AA'}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-black ${
                  passesAAA
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {passesAAA ? 'PASS AAA' : 'FAIL AAA'}
              </span>
            </div>
          </div>
        </div>

        {/* Color Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Primary Base Color */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Primary Base Color</span>
              <span className="text-[10px] font-mono text-slate-500">Headers/Borders</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customPrimary}
                onChange={(e) => setCustomPrimary(e.target.value)}
                className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={customPrimary}
                onChange={(e) => setCustomPrimary(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-white"
              />
            </div>
          </div>

          {/* Secondary Color */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Secondary Color</span>
              <span className="text-[10px] font-mono text-slate-500">Badges/Fills</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customSecondary}
                onChange={(e) => setCustomSecondary(e.target.value)}
                className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={customSecondary}
                onChange={(e) => setCustomSecondary(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-white"
              />
            </div>
          </div>

          {/* Accent / Highlight */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Accent Color</span>
              <span className="text-[10px] font-mono text-slate-500">Glow/Active</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customAccent}
                onChange={(e) => setCustomAccent(e.target.value)}
                className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={customAccent}
                onChange={(e) => setCustomAccent(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-white"
              />
            </div>
          </div>

          {/* Text Color */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Text Color</span>
              <span className="text-[10px] font-mono text-slate-500">Typography</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-white"
              />
            </div>
          </div>
        </div>

        {/* Geometry & Reset */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Corner Radius:</span>
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(['none', 'sm', 'md', 'lg', 'full'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setCustomRadius(r)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    customRadius === r
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              setCustomPrimary(activeVariation.primaryColor);
              setCustomSecondary(activeVariation.secondaryColor);
              setCustomAccent(activeVariation.accentColor);
              setCustomText(activeVariation.textColor);
              setCustomRadius(currentFamilyDef.borderRadius);
            }}
            className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset to Variation Defaults</span>
          </button>
        </div>
      </div>
    </div>
  );
};
