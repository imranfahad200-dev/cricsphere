import React, { useState, useEffect } from 'react';
import { CricketMatch, MatchInnings, DetailedBall, BroadcastOverlayConfig } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { broadcastService } from '../services/broadcastService';
import { Radio, AlertCircle, Shield, Award } from 'lucide-react';
import { BroadcastGraphicRenderer } from './broadcast/graphics/BroadcastGraphicRenderer';
import { LiveAdBroadcastGraphic } from './broadcast/graphics/LiveAdBroadcastGraphic';

interface BroadcastOverlayViewProps {
  matchId?: string;
  token?: string;
  onBack?: () => void;
}

export const BroadcastOverlayView: React.FC<BroadcastOverlayViewProps> = ({
  matchId: propMatchId,
  token: propToken,
  onBack,
}) => {
  // Extract params from URL if not passed via props
  const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const matchId = propMatchId || urlParams?.get('matchId') || '';
  const token = propToken || urlParams?.get('token') || '';
  const layoutParam = urlParams?.get('layout');
  const themeParam = urlParams?.get('theme');

  const [match, setMatch] = useState<CricketMatch | null>(() => {
    return matchId ? cricketEngine.getMatch(matchId) || null : null;
  });
  const [lastEvent, setLastEvent] = useState<{ text: string; color: string; id: number } | null>(null);

  // Sync state with cricketEngine and periodic fetch
  useEffect(() => {
    if (!matchId) return;

    const refreshData = () => {
      const fresh = cricketEngine.getMatch(matchId);
      if (fresh) {
        setMatch({ ...fresh });
      }
    };

    refreshData();
    const unsub = cricketEngine.subscribe(refreshData);

    // Also poll every 2 seconds to catch background scoring updates
    const pollInterval = setInterval(() => {
      refreshData();
    }, 2000);

    const handleStorage = (e: StorageEvent) => {
      if (e.key?.includes('matches') || e.key?.includes('cricket')) {
        refreshData();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      unsub();
      clearInterval(pollInterval);
      window.removeEventListener('storage', handleStorage);
    };
  }, [matchId]);

  // Flash animation on boundary or wicket
  useEffect(() => {
    if (!match) return;
    const innings = match.currentInningsNumber === 1 ? match.innings1 : (match.innings2 || match.innings1);
    const lastBall = innings?.balls?.[innings.balls.length - 1];
    if (lastBall) {
      if (lastBall.isWicket) {
        setLastEvent({ text: 'WICKET!', color: 'bg-rose-600', id: Date.now() });
      } else if (lastBall.batterRuns === 6) {
        setLastEvent({ text: 'MAXIMUM 6!', color: 'bg-amber-500', id: Date.now() });
      } else if (lastBall.batterRuns === 4) {
        setLastEvent({ text: 'FOUR 4!', color: 'bg-sky-500', id: Date.now() });
      }
    }
  }, [match?.innings1?.balls?.length, match?.innings2?.balls?.length]);

  if (!match) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-3 animate-pulse" />
        <h2 className="text-xl font-bold">Match Not Found</h2>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          Please check the Match ID or broadcast URL token provided in the streaming configuration.
        </p>
        {onBack && (
          <button
            onClick={onBack}
            className="mt-5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
          >
            Return to App
          </button>
        )}
      </div>
    );
  }

  const overlayConfig = match.broadcastOverlay;
  // Security token validation: if token is supplied, verify it matches
  const isAuthorized = !overlayConfig?.token || !token || overlayConfig.token === token;
  const isEnabled = overlayConfig ? overlayConfig.enabled : true;

  if (!isEnabled) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-6 text-center">
        <div className="bg-slate-950/90 border border-slate-800 p-6 rounded-2xl max-w-md text-white shadow-2xl backdrop-blur-md">
          <Shield className="w-10 h-10 text-amber-400 mx-auto mb-3" />
          <h3 className="text-base font-bold">Broadcast Feed Inactive</h3>
          <p className="text-xs text-slate-400 mt-1.5">
            This live stream overlay has been disabled or paused by the match administrator.
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center p-6 text-center">
        <div className="bg-slate-950/90 border border-rose-900/60 p-6 rounded-2xl max-w-md text-white shadow-2xl backdrop-blur-md">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-rose-300">Invalid Broadcast Token</h3>
          <p className="text-xs text-slate-400 mt-1.5">
            The security token for this overlay URL is expired or invalid. Please obtain a fresh broadcast URL from the CricSphere match console.
          </p>
        </div>
      </div>
    );
  }

  const currentInningsNumber = match.currentInningsNumber || 1;
  const currentInnings: MatchInnings = currentInningsNumber === 1 ? match.innings1 : (match.innings2 || match.innings1);
  const ballsPerOver = match.rules?.ballsPerOver || 6;

  // Batting team and squad
  const teamAIsBatting = currentInnings.battingTeamId === match.teamA.teamId;
  const battingSquad = teamAIsBatting ? match.teamA : match.teamB;
  const bowlingSquad = teamAIsBatting ? match.teamB : match.teamA;

  const teamShort = battingSquad.shortName || battingSquad.teamName?.substring(0, 3).toUpperCase() || 'BAT';
  const oppShort = bowlingSquad.shortName || bowlingSquad.teamName?.substring(0, 3).toUpperCase() || 'BWL';

  // Striker & Non-Striker
  const striker = currentInnings.batsmen.find((b) => b.playerId === currentInnings.currentStrikerId);
  const nonStriker = currentInnings.batsmen.find((b) => b.playerId === currentInnings.currentNonStrikerId);

  // Bowler
  const bowler = currentInnings.bowlers.find((bw) => bw.playerId === currentInnings.currentBowlerId);

  // Current over balls
  const allBalls = currentInnings.balls || [];
  const legalBalls = currentInnings.legalBallsBowled || 0;
  const currentOverNumber = Math.floor(legalBalls / ballsPerOver);
  const thisOverBalls = allBalls.filter((b) => b.overNumber === currentOverNumber);

  // Run rate & RRR
  const oversDecimal = Math.floor(legalBalls / ballsPerOver) + (legalBalls % ballsPerOver) / ballsPerOver;
  const crr = oversDecimal > 0 ? (currentInnings.totalRuns / oversDecimal).toFixed(2) : '0.00';

  let rrr = '0.00';
  let runsNeeded = 0;
  let ballsRemaining = 0;
  if (currentInnings.target) {
    runsNeeded = currentInnings.target - currentInnings.totalRuns;
    const totalMaxBalls = (match.totalOvers || 20) * ballsPerOver;
    ballsRemaining = Math.max(0, totalMaxBalls - legalBalls);
    if (ballsRemaining > 0 && runsNeeded > 0) {
      rrr = ((runsNeeded / ballsRemaining) * ballsPerOver).toFixed(2);
    }
  }

  // Layout style & theme preferences
  const layoutStyle = layoutParam || overlayConfig?.layoutStyle || 'lower_third';
  const theme = themeParam || overlayConfig?.theme || 'transparent';
  const sponsorName = overlayConfig?.sponsorName || match.tournamentName || 'CricSphere Premier Broadcast';
  const showSponsor = overlayConfig?.showSponsor !== false;

  const bgStyle =
    theme === 'chroma_green'
      ? 'bg-[#00b140]'
      : theme === 'dark_broadcast'
      ? 'bg-slate-950/80 backdrop-blur-sm'
      : 'bg-transparent';

  const activeGraphic = match.activeGraphic;
  const isAdGraphic =
    activeGraphic &&
    (activeGraphic.type === 'SPONSOR_BRAND_TAKEOVER' ||
      activeGraphic.type === 'LIVE_AD_STRAP' ||
      activeGraphic.type === 'LIVE_AD' ||
      activeGraphic.type === 'LIVE_AD_TAKEOVER' ||
      activeGraphic.type === 'SPONSOR_SPOTLIGHT' ||
      activeGraphic.type === 'SPONSOR_GRAPHIC' ||
      activeGraphic.data?.isVerifiedAd);

  const broadcastMatchState = broadcastService.getBroadcastState(match.id);

  if (broadcastMatchState) {
    const effectiveOverlayConfig: BroadcastOverlayConfig = {
      ...(overlayConfig || {
        token: token || 'live',
        layoutStyle: (layoutParam as any) || 'lower_third',
        theme: (themeParam as any) || 'cricsphere_modern',
      }),
      layoutStyle: (layoutParam as any) || overlayConfig?.layoutStyle || 'lower_third',
      theme: (themeParam as any) || overlayConfig?.theme || 'cricsphere_modern',
      enabled: true,
    };

    return (
      <div className={`relative min-h-screen w-full overflow-hidden select-none font-sans ${bgStyle}`}>
        {/* Unified CricSphere Professional Broadcast Graphics Engine */}
        <BroadcastGraphicRenderer
          matchState={broadcastMatchState}
          overlayConfig={effectiveOverlayConfig}
        />
      </div>
    );
  }

  return (
    <div className={`relative min-h-screen w-full overflow-hidden select-none font-sans ${bgStyle}`}>
      {/* Active Broadcast Commercial Ad Takeover / Spotlight */}
      {isAdGraphic && activeGraphic && (
        <div className="fixed inset-x-0 bottom-6 z-50 pointer-events-none flex justify-center">
          <LiveAdBroadcastGraphic
            activeGraphic={activeGraphic}
            template={{
              id: 'tpl_live_broadcast',
              templateId: 'tpl_live_broadcast',
              templateName: 'Broadcast Modern',
              category: 'PREMIUM_ELITE',
              family: 'international_modern',
              scorebugStyle: 'floating_pill',
              typography: 'display',
              animationStyle: 'fast',
              colorVariations: [],
              supportedAspectRatios: ['16:9'],
              isDefault: true,
              isPremium: true,
              name: 'Broadcast Modern',
              fontFamily: 'sans',
              animationSpeed: 'fast',
              showDropShadow: true,
              showGlassmorphism: true,
              logoPosition: 'left',
              sponsorPlacement: 'bottom',
              backgroundColor: '#0F172A',
            }}
          />
        </div>
      )}

      {/* Event Flash Banner (6, 4, Wicket) */}
      {lastEvent && (
        <div
          key={lastEvent.id}
          className="fixed top-8 left-1/2 -translate-x-1/2 z-50 animate-bounce pointer-events-none"
        >
          <div
            className={`px-8 py-2.5 rounded-full ${lastEvent.color} text-white font-black text-xl tracking-wider shadow-2xl border border-white/30 uppercase`}
          >
            {lastEvent.text}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 1. LOWER THIRD BROADCAST LAYOUT (Star / Sky Sports Style)      */}
      {/* ============================================================ */}
      {layoutStyle === 'lower_third' && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[96%] max-w-6xl z-40">
          <div className="rounded-2xl overflow-hidden shadow-2xl border border-slate-700/70 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white backdrop-blur-md">
            {/* Top Bar: Tournament & Status Ticker */}
            <div className="px-5 py-1.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-300">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-rose-400 font-bold uppercase">
                  <Radio className="w-3.5 h-3.5 animate-pulse text-rose-500" />
                  LIVE
                </span>
                <span className="text-slate-600">•</span>
                <span className="font-bold text-amber-300">{match.tournamentName || 'CricSphere Match'}</span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-300 truncate max-w-xs">{match.venue}</span>
              </div>
              <div className="flex items-center gap-3">
                {currentInnings.target ? (
                  <span className="text-amber-300 font-bold">
                    Target: {currentInnings.target} | Need {runsNeeded} off {ballsRemaining}b (RRR {rrr})
                  </span>
                ) : (
                  <span className="text-emerald-400 font-semibold">1st Innings | CRR: {crr}</span>
                )}
                {showSponsor && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span className="text-emerald-400 flex items-center gap-1 font-bold">
                      <Award className="w-3 h-3 text-amber-400" />
                      {sponsorName}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Main Scoreboard Body */}
            <div className="grid grid-cols-12 items-center p-3.5 gap-3">
              {/* Primary Score Bug (Col 1-4) */}
              <div className="col-span-4 flex items-center gap-3.5 border-r border-slate-800 pr-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center font-black text-lg text-white shadow-md flex-shrink-0">
                  {teamShort}
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black tracking-tight text-white font-mono">
                      {currentInnings.totalRuns}/{currentInnings.wickets}
                    </span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">
                      ({currentInnings.oversBowled} / {match.totalOvers} ov)
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold flex items-center gap-2 mt-0.5">
                    <span>CRR: <strong className="text-white font-mono">{crr}</strong></span>
                    <span>•</span>
                    <span>Extras: <strong className="text-slate-300 font-mono">{currentInnings.extras?.total || 0}</strong></span>
                  </div>
                </div>
              </div>

              {/* Batters in Middle (Col 5-8) */}
              <div className="col-span-4 border-r border-slate-800 pr-3 space-y-1.5">
                {/* Striker */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-bold truncate text-white">
                    <span className="text-emerald-400">▶</span>
                    <span className="truncate">{striker?.name || 'Striker'}*</span>
                  </div>
                  <div className="font-mono text-xs flex items-center gap-1.5 text-slate-200 flex-shrink-0">
                    <span className="font-black text-amber-300 text-sm">{striker?.runs ?? 0}</span>
                    <span className="text-slate-400 text-[11px]">({striker?.balls ?? 0}b)</span>
                    <span className="text-[10px] text-slate-500">[{striker?.fours ?? 0}x4, {striker?.sixes ?? 0}x6]</span>
                  </div>
                </div>

                {/* Non-Striker */}
                <div className="flex items-center justify-between text-xs opacity-90">
                  <div className="flex items-center gap-1.5 font-semibold truncate text-slate-300">
                    <span className="w-2.5"></span>
                    <span className="truncate">{nonStriker?.name || 'Non-Striker'}</span>
                  </div>
                  <div className="font-mono text-xs flex items-center gap-1.5 text-slate-400 flex-shrink-0">
                    <span className="font-bold text-white">{nonStriker?.runs ?? 0}</span>
                    <span className="text-[11px]">({nonStriker?.balls ?? 0}b)</span>
                  </div>
                </div>
              </div>

              {/* Bowler & This Over (Col 9-12) */}
              <div className="col-span-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white truncate flex items-center gap-1">
                    <span className="text-rose-400">⚡</span>
                    {bowler?.name || 'Bowler'}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-300 flex-shrink-0">
                    {bowler?.overs || '0.0'} - {bowler?.maidens || 0} - {bowler?.runs || 0} -{' '}
                    <strong className="text-emerald-400">{bowler?.wickets || 0}</strong>
                  </span>
                </div>

                {/* Over Deliveries strip */}
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">This Over:</span>
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {thisOverBalls.length === 0 ? (
                      <span className="text-[10px] text-slate-600 italic">New over</span>
                    ) : (
                      thisOverBalls.map((b, idx) => {
                        let text = `${b.batterRuns}`;
                        let badgeBg = 'bg-slate-800 text-slate-300';

                        if (b.isWicket) {
                          text = 'W';
                          badgeBg = 'bg-rose-600 text-white font-bold';
                        } else if (b.deliveryType === 'WIDE' || b.extraType === 'wide') {
                          text = `${b.extraRuns || 1}wd`;
                          badgeBg = 'bg-amber-900/60 text-amber-300 border border-amber-500/40';
                        } else if (b.deliveryType === 'NO_BALL' || b.extraType === 'noball') {
                          text = `${b.totalBallRuns}nb`;
                          badgeBg = 'bg-purple-900/60 text-purple-300 border border-purple-500/40';
                        } else if (b.batterRuns === 4) {
                          text = '4';
                          badgeBg = 'bg-sky-600 text-white font-bold';
                        } else if (b.batterRuns === 6) {
                          text = '6';
                          badgeBg = 'bg-emerald-600 text-white font-bold';
                        } else if (b.batterRuns === 0 && !b.extraRuns) {
                          text = '•';
                          badgeBg = 'bg-slate-800/80 text-slate-500 font-bold';
                        }

                        return (
                          <span
                            key={b.id || idx}
                            className={`min-w-[22px] h-[22px] px-1 rounded-md flex items-center justify-center text-[10px] font-mono shadow-sm ${badgeBg}`}
                          >
                            {text}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. TOP BAR TICKER LAYOUT                                      */}
      {/* ============================================================ */}
      {layoutStyle === 'top_bar' && (
        <div className="fixed top-0 left-0 right-0 z-40 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 text-white shadow-2xl backdrop-blur-md py-2.5 px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <Radio className="w-2.5 h-2.5 animate-pulse" /> LIVE
              </span>
              <span className="font-mono text-xl font-black text-emerald-400">
                {teamShort} {currentInnings.totalRuns}/{currentInnings.wickets}
              </span>
              <span className="text-xs font-bold text-slate-400 font-mono">
                ({currentInnings.oversBowled}/{match.totalOvers} ov)
              </span>
            </div>

            {/* Striker & Bowler Ticker */}
            <div className="flex items-center gap-6 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px]">BAT:</span>
                <span className="font-bold text-white">{striker?.name || 'Batter'}*</span>
                <span className="font-mono font-bold text-amber-300">{striker?.runs || 0} ({striker?.balls || 0})</span>
              </div>
              <div className="text-slate-700">|</div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px]">BWL:</span>
                <span className="font-bold text-white">{bowler?.name || 'Bowler'}</span>
                <span className="font-mono text-slate-300">
                  {bowler?.overs || '0.0'}-{bowler?.maidens || 0}-{bowler?.runs || 0}-{bowler?.wickets || 0}
                </span>
              </div>
            </div>

            {/* Match info & Sponsor */}
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-300">
              {currentInnings.target ? (
                <span className="text-amber-300 font-bold">Need {runsNeeded} from {ballsRemaining}b</span>
              ) : (
                <span>CRR: {crr}</span>
              )}
              {showSponsor && (
                <span className="text-emerald-400 font-bold text-[11px] hidden md:inline">
                  {sponsorName}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. COMPACT BUG LAYOUT (Bottom Right Corner Widget)            */}
      {/* ============================================================ */}
      {layoutStyle === 'compact_bug' && (
        <div className="fixed bottom-6 right-6 z-40 w-80 rounded-2xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-950/95 text-white backdrop-blur-md p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
            <span className="flex items-center gap-1.5 text-rose-400 font-black text-[10px] tracking-wider uppercase">
              <Radio className="w-3 h-3 animate-pulse text-rose-500" />
              LIVE
            </span>
            <span className="text-[11px] text-slate-400 font-semibold truncate max-w-[160px]">
              {match.matchTitle || 'Cricket Match'}
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <div className="flex items-center gap-2">
              <span className="font-black text-2xl font-mono text-white">
                {teamShort} {currentInnings.totalRuns}/{currentInnings.wickets}
              </span>
            </div>
            <span className="text-sm font-bold text-emerald-400 font-mono">
              {currentInnings.oversBowled} ov
            </span>
          </div>

          <div className="text-xs space-y-1 bg-slate-900/60 p-2.5 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 font-semibold truncate">▶ {striker?.name || 'Striker'}*</span>
              <span className="font-mono font-bold text-amber-300">{striker?.runs || 0} ({striker?.balls || 0})</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span className="truncate">⚡ {bowler?.name || 'Bowler'}</span>
              <span className="font-mono">{bowler?.runs || 0}/{bowler?.wickets || 0} ({bowler?.overs || '0.0'})</span>
            </div>
          </div>

          {currentInnings.target && (
            <div className="text-[11px] text-amber-300 font-bold text-center pt-1 border-t border-slate-800">
              Need {runsNeeded} runs in {ballsRemaining} balls (RRR {rrr})
            </div>
          )}
        </div>
      )}
    </div>
  );
};
