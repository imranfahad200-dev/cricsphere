import React from 'react';
import {
  BroadcastMatchState,
  BroadcastOverlayConfig,
  BroadcastTemplateConfig,
  BroadcastSponsor,
} from '../../../types';
import { getCricSphereTheme, CricSphereThemeStyle } from '../../../services/cricsphereBroadcastRegistry';
import { CurrentOverDisplay } from './CurrentOverDisplay';
import { Radio, Shield, Trophy, Flame } from 'lucide-react';

interface CricSphereScorebugProps {
  matchState: BroadcastMatchState;
  overlayConfig?: BroadcastOverlayConfig;
  template: BroadcastTemplateConfig;
  activeSponsor?: BroadcastSponsor | null;
  layoutVariant?: 'main' | 'compact' | 'ticker' | 'scorebar';
}

export const CricSphereScorebug: React.FC<CricSphereScorebugProps> = ({
  matchState,
  overlayConfig,
  template,
  activeSponsor,
  layoutVariant = 'main',
}) => {
  const themeKey = overlayConfig?.theme || template.family || 'cricsphere_modern';
  const theme: CricSphereThemeStyle = getCricSphereTheme(themeKey);

  const {
    battingTeamName,
    battingTeamShort,
    battingTeamLogo,
    runs,
    wickets,
    overs,
    striker,
    nonStriker,
    bowler,
    currentRunRate,
    requiredRunRate,
    target,
    runsRequired,
    ballsRemaining,
    currentOverBalls = [],
    innings,
    matchTitle,
  } = matchState;

  const showSponsor = overlayConfig?.showSponsor !== false && activeSponsor?.campaignActive;

  // -------------------------------------------------------------------------
  // VARIANT 1: COMPACT SCOREBUG
  // -------------------------------------------------------------------------
  if (layoutVariant === 'compact') {
    return (
      <div className="fixed bottom-4 left-4 z-40 select-none animate-in fade-in slide-in-from-bottom-3 duration-300">
        <div
          className={`${theme.cardBg} ${theme.cardBorder} border ${theme.rounded} ${theme.glowShadow} flex items-center gap-3 px-3.5 py-2 shadow-2xl backdrop-blur-xl`}
        >
          {/* TEAM BADGE */}
          <div className="flex items-center gap-2 pr-3 border-r border-white/15">
            {battingTeamLogo ? (
              <img
                src={battingTeamLogo}
                alt=""
                className="w-7 h-7 rounded-full object-cover border border-white/30 shadow-sm"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-black text-xs text-white border border-white/20">
                {battingTeamShort?.slice(0, 3) || 'BAT'}
              </div>
            )}
            <div className="leading-tight">
              <div className="text-xs font-black uppercase tracking-wider text-white">
                {battingTeamShort || battingTeamName}
              </div>
              <div className="text-[9px] uppercase tracking-wider text-slate-300 font-semibold">
                {innings === 2 ? '2ND INN' : '1ST INN'}
              </div>
            </div>
          </div>

          {/* MAIN SCORE */}
          <div className="flex items-baseline gap-1.5 pr-3 border-r border-white/15">
            <span className={`text-2xl font-black font-mono tracking-tight leading-none ${theme.scoreColor}`}>
              {runs}/{wickets}
            </span>
            <span className={`text-xs font-mono font-bold ${theme.oversColor}`}>
              ({overs} ov)
            </span>
          </div>

          {/* STRIKER & BOWLER CHIPS */}
          <div className="hidden sm:flex items-center gap-3 text-xs pr-2">
            <div className="flex items-center gap-1.5 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="font-bold text-white max-w-[90px] truncate">{striker.name}</span>
              <span className="font-black text-amber-300">{striker.runs}*</span>
              <span className="text-[10px] text-slate-400">({striker.balls})</span>
            </div>
            <div className="text-slate-400">|</div>
            <div className="flex items-center gap-1.5 font-mono">
              <span className="text-slate-300 max-w-[80px] truncate">{bowler.name}</span>
              <span className="font-bold text-rose-300">{bowler.wickets}/{bowler.runs}</span>
            </div>
          </div>

          {/* TARGET CHASE IF 2ND INNINGS */}
          {target && runsRequired !== undefined && runsRequired > 0 && (
            <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-white/15 text-[10px] font-mono">
              <span className="text-amber-300 font-bold">Need {runsRequired}</span>
              <span className="text-slate-400">({ballsRemaining}b)</span>
              {requiredRunRate ? (
                <span className="text-cyan-300 font-semibold">RRR {requiredRunRate}</span>
              ) : null}
            </div>
          )}

          {/* SPONSOR BADGE */}
          {showSponsor && (
            <div className="pl-2 border-l border-white/15 flex items-center gap-1.5">
              {activeSponsor?.logo ? (
                <img src={activeSponsor.logo} alt="" className="h-5 max-w-[60px] object-contain" />
              ) : (
                <span className="text-[9px] font-bold text-amber-300/80 uppercase">
                  {activeSponsor?.name}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // VARIANT 2: SCOREBAR / TICKER
  // -------------------------------------------------------------------------
  if (layoutVariant === 'ticker' || layoutVariant === 'scorebar') {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 select-none animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div
          className={`${theme.cardBg} border-t ${theme.cardBorder} ${theme.glowShadow} shadow-2xl backdrop-blur-2xl px-4 py-2 flex items-center justify-between text-white font-sans`}
        >
          {/* LEFT: TEAM & SCORE */}
          <div className="flex items-center gap-3">
            {battingTeamLogo ? (
              <img src={battingTeamLogo} alt="" className="w-7 h-7 rounded-full object-cover border border-white/30" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-black text-xs text-white">
                {battingTeamShort?.slice(0, 3) || 'BAT'}
              </div>
            )}
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-black uppercase tracking-wider text-white">
                {battingTeamShort || battingTeamName}
              </span>
              <span className={`text-2xl font-black font-mono leading-none ${theme.scoreColor}`}>
                {runs}/{wickets}
              </span>
              <span className={`text-xs font-mono font-bold ${theme.oversColor}`}>
                ({overs} / {matchState.totalOvers || 20} ov)
              </span>
            </div>
          </div>

          {/* MIDDLE: BATTERS & BOWLER */}
          <div className="hidden md:flex items-center gap-6 text-xs font-mono">
            {/* Striker */}
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span className="font-bold text-white">{striker.name}</span>
              <span className="font-black text-amber-300">{striker.runs}*</span>
              <span className="text-[10px] text-slate-400">({striker.balls}b)</span>
            </div>

            {/* Non-Striker */}
            <div className="flex items-center gap-2">
              <span className="text-slate-300">{nonStriker.name}</span>
              <span className="font-bold text-slate-100">{nonStriker.runs}</span>
              <span className="text-[10px] text-slate-400">({nonStriker.balls}b)</span>
            </div>

            {/* Bowler */}
            <div className="flex items-center gap-2 pl-4 border-l border-white/15">
              <span className="text-slate-400 uppercase text-[10px] font-bold">Bowl:</span>
              <span className="font-bold text-cyan-300">{bowler.name}</span>
              <span className="font-black text-rose-300">{bowler.wickets}/{bowler.runs}</span>
              <span className="text-[10px] text-slate-400">({bowler.overs} ov)</span>
            </div>
          </div>

          {/* RIGHT: OVER BALLS & EQUATION */}
          <div className="flex items-center gap-3">
            <CurrentOverDisplay
              balls={currentOverBalls}
              stylePreset="broadcast_capsules"
              maxBalls={6}
              className="hidden lg:flex"
            />
            {target && (
              <div className="text-right text-[11px] font-mono leading-tight pl-3 border-l border-white/15">
                <div className="text-amber-300 font-bold">Target {target}</div>
                <div className="text-slate-400 text-[10px]">Need {runsNeededSafe(target, runs)}</div>
              </div>
            )}
            {showSponsor && (
              <div className="pl-3 border-l border-white/15">
                {activeSponsor?.logo ? (
                  <img src={activeSponsor.logo} alt="" className="h-5 max-w-[70px] object-contain" />
                ) : (
                  <span className="text-[9px] font-bold text-amber-300/80">{activeSponsor?.name}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // VARIANT 3: MAIN BROADCAST SCOREBUG (LOWER THIRD DUAL-POD)
  // -------------------------------------------------------------------------
  return (
    <div className="fixed bottom-4 left-4 z-40 select-none animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div
        className={`${theme.cardBg} ${theme.cardBorder} border ${theme.rounded} ${theme.glowShadow} overflow-hidden shadow-2xl backdrop-blur-2xl text-white font-sans w-[350px] sm:w-[410px]`}
      >
        {/* TOP STATUS / TOURNAMENT HEADER */}
        <div className={`${theme.headerGradient} px-3.5 py-1.5 flex items-center justify-between border-b border-white/10 text-[10px] font-bold tracking-wider uppercase`}>
          <div className="flex items-center gap-2 truncate max-w-[70%]">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
            <span className="text-white/90 truncate font-black">{matchTitle || 'CRICSPHERE LIVE'}</span>
          </div>
          <div className="flex items-center gap-2 text-right text-[10px] font-mono">
            <span className="text-slate-300">CRR: <strong className="text-white">{currentRunRate}</strong></span>
            {requiredRunRate ? (
              <span className="text-amber-300 font-bold">REQ: {requiredRunRate}</span>
            ) : null}
          </div>
        </div>

        {/* POD 1: PRIMARY SCORE & INNINGS DISPLAY */}
        <div className="p-3.5 flex items-center justify-between border-b border-white/10">
          {/* Team Emblem & Name */}
          <div className="flex items-center gap-2.5">
            <div className="relative">
              {battingTeamLogo ? (
                <img
                  src={battingTeamLogo}
                  alt={battingTeamName}
                  className="w-11 h-11 rounded-2xl object-cover border-2 border-white/30 shadow-md shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-white/10 border-2 border-white/20 flex items-center justify-center text-sm font-black text-white shrink-0">
                  {battingTeamShort?.slice(0, 3) || 'BAT'}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded bg-black/80 border border-white/20 text-[8px] font-mono font-bold text-slate-300">
                {innings === 2 ? '2ND' : '1ST'}
              </span>
            </div>

            <div className="leading-tight">
              <div className="text-base font-black uppercase tracking-tight text-white flex items-center gap-1.5">
                <span>{battingTeamShort || battingTeamName}</span>
              </div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mt-0.5">
                {innings === 2 ? 'Chasing' : 'Batting First'}
              </div>
            </div>
          </div>

          {/* Big Score Matrix */}
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1">
              <span className={`text-4xl font-black font-mono tracking-tight leading-none ${theme.scoreColor}`}>
                {runs}/{wickets}
              </span>
            </div>
            <div className="flex items-center justify-end gap-1.5 mt-1">
              <span className={`text-xs font-mono font-bold ${theme.oversColor}`}>
                {overs} <span className="opacity-70 text-[10px]">/ {matchState.totalOvers || 20} ov</span>
              </span>
            </div>
          </div>
        </div>

        {/* POD 2: BATTERS DUAL-SLOT */}
        <div className="px-3.5 py-2.5 bg-black/30 border-b border-white/10 grid grid-cols-2 gap-2 text-xs font-mono">
          {/* Striker */}
          <div className="bg-white/5 rounded-xl p-2 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Striker
              </span>
              <span className="text-amber-400 font-black">*</span>
            </div>
            <div className="font-bold text-white truncate text-xs">{striker.name}</div>
            <div className="flex items-baseline justify-between mt-1 pt-1 border-t border-white/5">
              <span className="text-sm font-black text-amber-300">{striker.runs}</span>
              <span className="text-[10px] text-slate-400">({striker.balls}b • {striker.fours}×4 {striker.sixes}×6)</span>
            </div>
          </div>

          {/* Non-Striker */}
          <div className="bg-white/5 rounded-xl p-2 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              <span>Non-Striker</span>
            </div>
            <div className="font-medium text-slate-200 truncate text-xs">{nonStriker.name}</div>
            <div className="flex items-baseline justify-between mt-1 pt-1 border-t border-white/5">
              <span className="text-sm font-bold text-slate-100">{nonStriker.runs}</span>
              <span className="text-[10px] text-slate-400">({nonStriker.balls}b)</span>
            </div>
          </div>
        </div>

        {/* POD 3: BOWLER FIGURES & THIS OVER TIMELINE */}
        <div className="p-3 bg-black/45 flex items-center justify-between gap-3 text-xs">
          {/* Bowler Details */}
          <div className="flex items-center gap-2 truncate max-w-[55%]">
            <div className="w-7 h-7 rounded-xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center font-bold text-[10px] text-cyan-300 shrink-0 font-mono">
              BWL
            </div>
            <div className="leading-tight truncate">
              <div className="font-bold text-white truncate text-xs">{bowler.name}</div>
              <div className="text-[10px] font-mono text-cyan-300/90 font-semibold mt-0.5">
                {bowler.wickets}/{bowler.runs} <span className="opacity-70 text-slate-400">({bowler.overs} ov)</span>
              </div>
            </div>
          </div>

          {/* Current Over Balls Timeline */}
          <div className="flex items-center justify-end shrink-0">
            <CurrentOverDisplay
              balls={currentOverBalls}
              stylePreset="broadcast_capsules"
              maxBalls={6}
            />
          </div>
        </div>

        {/* FOOTER: CHASE EQUATION & SPONSOR BRANDING */}
        {(target || showSponsor) && (
          <div className="px-3.5 py-1.5 bg-black/60 border-t border-white/10 flex items-center justify-between text-[10px] font-mono">
            {target ? (
              <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Trophy className="w-3 h-3 text-amber-400" />
                <span>Need {runsNeededSafe(target, runs)} runs in {ballsRemaining} balls</span>
              </div>
            ) : (
              <div className="text-slate-400">1st Innings in progress</div>
            )}

            {showSponsor && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-white/15">
                {activeSponsor?.logo ? (
                  <img src={activeSponsor.logo} alt="" className="h-4 max-w-[65px] object-contain" />
                ) : (
                  <span className="text-[9px] font-bold text-amber-300/80 tracking-wide uppercase">
                    {activeSponsor?.name}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function runsNeededSafe(target: number, currentRuns: number): number {
  return Math.max(0, target - currentRuns);
}
