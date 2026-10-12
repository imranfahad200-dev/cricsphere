import React, { useState, useEffect } from 'react';
import { BroadcastMatchState } from '../../types';
import { broadcastService } from '../../services/broadcastService';
import { cricketEngine } from '../../services/cricketEngine';
import { Maximize2, Minimize2, Sun, Moon, ShieldAlert } from 'lucide-react';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';

interface GroundScreenDisplayProps {
  matchId?: string;
  token?: string;
  isStandalone?: boolean;
}

export const GroundScreenDisplay: React.FC<GroundScreenDisplayProps> = ({
  matchId: propMatchId,
  token,
  isStandalone = false,
}) => {
  const [matchId, setMatchId] = useState<string>(() => {
    if (propMatchId) return propMatchId;
    if (token) {
      const m = broadcastService.getMatchByToken(token);
      return m?.id || '';
    }
    const live = cricketEngine.getMatches().find((m) => m.status === 'Live');
    return live?.id || cricketEngine.getMatches()[0]?.id || '';
  });

  const [state, setState] = useState<BroadcastMatchState | null>(() =>
    matchId ? broadcastService.getBroadcastState(matchId) : null
  );

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [themeMode, setThemeMode] = useState<'STADIUM_DARK' | 'HIGH_CONTRAST_DAY'>('STADIUM_DARK');

  useEffect(() => {
    if (!matchId) return;

    setState(broadcastService.getBroadcastState(matchId));

    const unsub = broadcastService.subscribeToMatch(matchId, (newState) => {
      setState(newState);
    });

    const interval = setInterval(() => {
      const cur = broadcastService.getBroadcastState(matchId);
      if (cur) setState(cur);
    }, 1000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [matchId]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  if (!state) {
    return (
      <div className="w-full h-full min-h-[500px] flex flex-col items-center justify-center bg-slate-950 text-slate-400 p-8">
        <ShieldAlert className="w-16 h-16 text-amber-500 mb-4 animate-pulse" />
        <h2 className="text-2xl font-black uppercase text-white tracking-widest">Ground Screen Offline</h2>
        <p className="text-sm text-slate-400 mt-2">No active live match data stream connected.</p>
      </div>
    );
  }

  const isDark = themeMode === 'STADIUM_DARK';
  const containerBg = isDark ? 'bg-black text-white' : 'bg-slate-100 text-slate-950';
  const cardBg = isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-300 shadow-lg';
  const accentColor = isDark ? 'text-amber-400' : 'text-amber-600';
  const subTextColor = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div
      id="ground-screen-container"
      className={`w-full h-full min-h-screen flex flex-col p-4 md:p-8 font-sans select-none overflow-hidden transition-colors ${containerBg}`}
    >
      {/* GROUND SCREEN TOP TOOLBAR */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-rose-600 text-white font-black text-xs uppercase tracking-widest rounded-md animate-pulse">
            <span>● LIVE VENUE DISPLAY</span>
          </div>
          <span className="text-xs md:text-sm font-bold tracking-wider uppercase text-slate-400">
            {state.competitionName || 'CricSphere Stadium Screen'} · {state.venue}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setThemeMode((prev) => (prev === 'STADIUM_DARK' ? 'HIGH_CONTRAST_DAY' : 'STADIUM_DARK'))}
            className={`p-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
              isDark ? 'border-slate-800 text-slate-300 hover:bg-slate-900' : 'border-slate-300 text-slate-700 hover:bg-slate-200'
            }`}
            title="Toggle Day/Night Contrast Mode"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            <span className="hidden sm:inline">{isDark ? 'Day Mode' : 'Night Mode'}</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg"
            title="Toggle Fullscreen Ground Display"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* MAIN SCOREBOARD HERO BANNER (GIGANTIC JUMBO FONT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 my-auto py-4">
        {/* LEFT JUMBOTRON: MAIN SCORE & OVERS (7 COLS) */}
        <div className={`lg:col-span-7 p-6 md:p-10 rounded-3xl border flex flex-col justify-between ${cardBg}`}>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <span className={`text-xs md:text-sm font-black uppercase tracking-widest ${accentColor}`}>
                INNINGS {state.innings} · {state.format}
              </span>
              <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight">
                {state.battingTeamName}
              </h1>
            </div>
            <div className="text-right">
              <span className={`text-sm md:text-base font-bold uppercase ${subTextColor}`}>
                Opponent: {state.bowlingTeamName}
              </span>
            </div>
          </div>

          {/* GIGANTIC SCORE NUMBERS */}
          <div className="my-6 md:my-10 flex items-baseline justify-between flex-wrap gap-4">
            <div className="flex items-baseline gap-2">
              <span className="text-7xl md:text-9xl font-black tracking-tighter leading-none">
                {state.runs}
              </span>
              <span className="text-5xl md:text-7xl font-light text-slate-500 leading-none">
                /
              </span>
              <span className="text-6xl md:text-8xl font-black text-rose-500 leading-none">
                {state.wickets}
              </span>
            </div>

            <div className="text-right">
              <span className={`text-xs md:text-sm uppercase font-bold tracking-widest block ${subTextColor}`}>
                OVERS BOWLED
              </span>
              <span className="text-5xl md:text-7xl font-mono font-black tracking-tight leading-none text-cyan-400">
                {state.overs}
              </span>
              <span className="text-sm md:text-lg font-bold text-slate-500 ml-1">
                / {state.totalOvers} ov
              </span>
            </div>
          </div>

          {/* RUN RATES & TARGET BAR */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800/60">
            <div className="space-y-0.5">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${subTextColor}`}>CRR</span>
              <p className="text-xl md:text-2xl font-black text-emerald-400">{state.currentRunRate}</p>
            </div>
            {state.target && (
              <>
                <div className="space-y-0.5">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${subTextColor}`}>TARGET</span>
                  <p className="text-xl md:text-2xl font-black text-amber-400">{state.target}</p>
                </div>
                <div className="space-y-0.5">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${subTextColor}`}>REQUIRED</span>
                  <p className="text-xl md:text-2xl font-black text-sky-400">
                    {state.runsRequired} off {state.ballsRemaining}b
                  </p>
                </div>
                <div className="space-y-0.5">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${subTextColor}`}>RRR</span>
                  <p className="text-xl md:text-2xl font-black text-rose-400">{state.requiredRunRate || 0}</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* RIGHT JUMBOTRON: BATTERS & BOWLER HERO STATS (5 COLS) */}
        <div className="lg:col-span-5 flex flex-col gap-4 md:gap-6">
          {/* ACTIVE BATTERS */}
          <div className={`p-6 rounded-3xl border flex-1 space-y-4 ${cardBg}`}>
            <h3 className={`text-xs font-black uppercase tracking-widest ${accentColor}`}>
              BATSMEN AT THE CREASE
            </h3>

            {/* STRIKER */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-indigo-950/30 border border-indigo-500/30">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-lg md:text-xl font-black uppercase tracking-wide">
                    {state.striker.name} *
                  </span>
                </div>
                <span className={`text-xs ${subTextColor}`}>
                  {state.striker.fours} Fours · {state.striker.sixes} Sixes
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl md:text-3xl font-black text-emerald-400 font-mono">
                  {state.striker.runs}
                </span>
                <span className="text-xs text-slate-500 block font-mono">({state.striker.balls}b · SR {state.striker.strikeRate})</span>
              </div>
            </div>

            {/* NON-STRIKER */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/40 border border-slate-800/60">
              <div className="space-y-0.5">
                <span className="text-base md:text-lg font-bold uppercase text-slate-300">
                  {state.nonStriker.name}
                </span>
                <span className={`text-xs block ${subTextColor}`}>
                  {state.nonStriker.fours} Fours · {state.nonStriker.sixes} Sixes
                </span>
              </div>
              <div className="text-right">
                <span className="text-xl md:text-2xl font-black text-slate-300 font-mono">
                  {state.nonStriker.runs}
                </span>
                <span className="text-xs text-slate-500 block font-mono">({state.nonStriker.balls}b · SR {state.nonStriker.strikeRate})</span>
              </div>
            </div>
          </div>

          {/* ACTIVE BOWLER */}
          <div className={`p-6 rounded-3xl border space-y-3 ${cardBg}`}>
            <h3 className={`text-xs font-black uppercase tracking-widest ${accentColor}`}>
              CURRENT BOWLER
            </h3>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-lg md:text-xl font-black uppercase tracking-wide">
                  {state.bowler.name}
                </span>
                <span className={`text-xs block ${subTextColor}`}>
                  Economy: {state.bowler.economy}
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl md:text-3xl font-black text-rose-400 font-mono">
                  {state.bowler.wickets} - {state.bowler.runs}
                </span>
                <span className="text-xs text-slate-500 block font-mono">({state.bowler.overs} ov · {state.bowler.maidens} M)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CURRENT OVER BALL-BY-BALL SEQUENCE TICKER */}
      <div className={`p-4 md:p-6 rounded-2xl border shrink-0 ${cardBg}`}>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={`text-xs font-black uppercase tracking-widest ${accentColor}`}>
              CURRENT OVER DELIVERIES:
            </span>
            <div className="flex items-center gap-2">
              {state.currentOverBalls.length === 0 ? (
                <span className="text-xs text-slate-500 font-mono italic">Awaiting first delivery of over...</span>
              ) : (
                state.currentOverBalls.map((ball, idx) => {
                  let badgeColor = 'bg-slate-800 text-slate-200 border-slate-700';
                  if (ball.isWicket) badgeColor = 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30';
                  else if (ball.isSix) badgeColor = 'bg-amber-500 text-slate-950 font-black border-amber-400 shadow-md shadow-amber-500/30';
                  else if (ball.isFour) badgeColor = 'bg-sky-500 text-slate-950 font-black border-sky-400 shadow-md shadow-sky-500/30';
                  else if (ball.isExtra) badgeColor = 'bg-purple-600 text-white border-purple-500';

                  return (
                    <div
                      key={idx}
                      className={`w-10 h-10 md:w-12 md:h-12 rounded-xl border flex items-center justify-center font-mono font-black text-sm md:text-base ${badgeColor}`}
                    >
                      {ball.text}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {state.matchStatus}
            </span>
          </div>
        </div>
      </div>

      {/* ACTIVE EVENT GRAPHIC OVERLAY (FOUR, SIX, WICKET, MILESTONES, SPONSORS) */}
      {state.activeGraphic && !state.activeGraphic.type.startsWith('SCOREBUG') && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-end justify-center pb-12">
          <BroadcastGraphicRenderer
            matchState={state}
          />
        </div>
      )}
    </div>
  );
};
