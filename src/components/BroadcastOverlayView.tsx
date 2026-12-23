import React, { useState, useEffect } from 'react';
import { CricketMatch, MatchInnings, DetailedBall, BroadcastOverlayConfig, BroadcastMatchState } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { broadcastService } from '../services/broadcastService';
import { AlertCircle, Shield } from 'lucide-react';
import { BroadcastGraphicRenderer } from './broadcast/graphics/BroadcastGraphicRenderer';
import { Back3DButton } from './common/Back3DButton';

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

  if (!match) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-3 animate-pulse" />
        <h2 className="text-xl font-bold">Match Not Found</h2>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          Please check the Match ID or broadcast URL token provided in the streaming configuration.
        </p>
        {onBack && (
          <div className="mt-5">
            <Back3DButton onClick={onBack} label="Back" />
          </div>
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
          {onBack && (
            <div className="mt-4 flex justify-center">
              <Back3DButton onClick={onBack} label="Back" />
            </div>
          )}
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
          {onBack && (
            <div className="mt-4 flex justify-center">
              <Back3DButton onClick={onBack} label="Back" />
            </div>
          )}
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

  // Theme preferences
  const theme = themeParam || overlayConfig?.theme || 'transparent';

  const bgStyle =
    theme === 'chroma_green'
      ? 'bg-[#00b140]'
      : theme === 'dark_broadcast'
      ? 'bg-slate-950/80 backdrop-blur-sm'
      : 'bg-transparent';

  const broadcastMatchState = broadcastService.getBroadcastState(match.id);
  const effectiveBroadcastState: BroadcastMatchState =
    broadcastMatchState || (broadcastService as any).transformMatchToBroadcastState(match);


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
    <div data-theme-lock="dark" className={`relative min-h-screen w-full overflow-hidden select-none font-sans ${bgStyle}`}>
      {/* Unified CricSphere Professional Broadcast Graphics Engine */}
      <BroadcastGraphicRenderer
        matchState={effectiveBroadcastState}
        overlayConfig={effectiveOverlayConfig}
      />
    </div>
  );
};
