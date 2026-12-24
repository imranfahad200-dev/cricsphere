import React, { useState, useEffect } from 'react';
import { CricketMatch } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { RefreshCw } from 'lucide-react';
import { LiveAdScoreboardBanner } from './broadcast/graphics/LiveAdScoreboardBanner';
import { formatDeliveryBadge } from '../utils/deliveryNotation';
import { ScorecardView } from './ScorecardView';
import {
  calculateRunRate,
  resolveSafeBatterName,
  resolveSafeBowlerName,
} from '../utils/scorecardShare';
import { Back3DButton } from './common/Back3DButton';

interface PublicScoreboardViewProps {
  matchId: string;
  onBack: () => void;
  onOpenScoring?: () => void;
  onOpenAdvertising?: (matchId: string) => void;
  canScore?: boolean;
}

export const PublicScoreboardView: React.FC<PublicScoreboardViewProps> = ({
  matchId,
  onBack,
  onOpenScoring,
  onOpenAdvertising,
  canScore = false,
}) => {
  const [match, setMatch] = useState<CricketMatch | undefined>(() => {
    const initial = cricketEngine.getMatch(matchId);
    return initial ? cricketEngine.sanitizeMatch({ ...initial }) : undefined;
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => !cricketEngine.getMatch(matchId));

  useEffect(() => {
    let isCancelled = false;

    const refreshFromLocal = () => {
      const local = cricketEngine.getMatch(matchId);
      if (local && !isCancelled) {
        setMatch(cricketEngine.sanitizeMatch({ ...local }));
        setIsLoading(false);
      }
    };

    const fetchLatest = async () => {
      try {
        const remote = await cricketEngine.fetchMatchLatestState(matchId);
        if (!isCancelled && remote && remote.id && remote.teamA && remote.teamB) {
          setMatch(cricketEngine.sanitizeMatch({ ...remote }));
          setIsLoading(false);
          return;
        }
        const res = await fetch(`/api/matches/${encodeURIComponent(matchId)}`, {
          credentials: 'same-origin',
        });
        if (!res.ok) return;
        const json = await res.json();
        const rawMatch =
          json && typeof json === 'object' && 'data' in json ? json.data : json;
        if (!isCancelled && rawMatch && typeof rawMatch === 'object' && rawMatch.id) {
          const sanitized = cricketEngine.sanitizeMatch({ ...rawMatch });
          if (sanitized && sanitized.teamA && sanitized.teamB) {
            setMatch(sanitized);
          }
        }
      } catch {
        // Retain last valid scorecard state on transient network errors
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    refreshFromLocal();
    fetchLatest();
    const unsub = cricketEngine.subscribe(refreshFromLocal);
    const interval = setInterval(fetchLatest, 4000);

    return () => {
      isCancelled = true;
      unsub();
      clearInterval(interval);
    };
  }, [matchId]);

  if (!match) {
    return (
      <div className="p-8 text-center cs-sc-text-secondary">
        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="w-6 h-6 cs-sc-accent animate-spin" />
            <h3 className="text-base font-bold cs-sc-text">Loading Match Scorecard...</h3>
            <p className="text-xs cs-sc-text-muted">Syncing latest score and ball-by-ball updates</p>
          </div>
        ) : (
          <div className="space-y-3 flex flex-col items-center">
            <h3 className="text-base font-bold cs-sc-text">Match not found</h3>
            <Back3DButton onClick={onBack} label="Back" />
          </div>
        )}
      </div>
    );
  }

  const teamBName =
    match.teamB?.teamName || (match.teamB as any)?.name || (match as any).team2Name || 'Team B';
  const currentInnings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
  const striker = (currentInnings?.batsmen || []).find(
    (b) => b.playerId === currentInnings?.currentStrikerId
  );
  const nonStriker = (currentInnings?.batsmen || []).find(
    (b) => b.playerId === currentInnings?.currentNonStrikerId
  );
  const bowler = (currentInnings?.bowlers || []).find(
    (b) => b.playerId === currentInnings?.currentBowlerId
  );

  const recentBalls = currentInnings?.balls ? currentInnings.balls.slice(-12) : [];
  const ballsPerOver = match.rules?.ballsPerOver || 6;

  const crr = currentInnings
    ? calculateRunRate(currentInnings.totalRuns ?? 0, currentInnings.oversBowled, ballsPerOver)
    : '0.00';

  let rrr = '0.00';
  let chaseEquation: string | null = null;
  if (match.currentInningsNumber === 2 && match.innings2 && match.innings1) {
    const target = match.innings2.target || (match.innings1.totalRuns ?? 0) + 1;
    const runsNeeded = Math.max(0, target - (match.innings2.totalRuns ?? 0));
    const [ov, b] = (match.innings2.oversBowled || '0.0').split('.').map(Number);
    const totalBalls = (match.totalOvers || 20) * ballsPerOver;
    const ballsRemaining = Math.max(0, totalBalls - ((ov || 0) * ballsPerOver + (b || 0)));
    if (ballsRemaining > 0 && runsNeeded > 0) {
      rrr = ((runsNeeded / ballsRemaining) * ballsPerOver).toFixed(2);
      chaseEquation = `${match.innings2.battingTeamName || teamBName} need ${runsNeeded} in ${ballsRemaining}b`;
    }
  }

  const showLiveStrip = Boolean(
    currentInnings &&
      match.status !== 'Completed' &&
      (striker || nonStriker || bowler || recentBalls.length > 0)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-2.5 sm:space-y-3 pb-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Back3DButton onClick={onBack} label="Back" />

        <div className="flex flex-wrap items-center gap-2">
          {onOpenAdvertising && (
            <button
              type="button"
              onClick={() => onOpenAdvertising(match.id)}
              className="cs-hero-secondary-btn min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer"
            >
              <span className="hidden sm:inline">Advertise on Match</span>
              <span className="sm:hidden">Advertise</span>
            </button>
          )}

          {canScore && onOpenScoring && (
            <button
              type="button"
              onClick={onOpenScoring}
              className="cs-accent-cta min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition cursor-pointer"
            >
              Scoring Console
            </button>
          )}
        </div>
      </div>

      {/* Compact Live Crease Strip (ONLY when live/active — zero duplicate full scorecard header!) */}
      {showLiveStrip && (
        <div className="cs-sc-card rounded-xl px-3 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-1.5 border-b cs-sc-divider">
            <span className="font-extrabold cs-sc-accent">
              {chaseEquation || match.statusNote || 'Match in progress'}
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-[11.5px] cs-sc-text-muted">
              <span>
                CRR <strong className="cs-sc-text">{crr}</strong>
              </span>
              {match.currentInningsNumber === 2 && match.innings1 && (
                <span>
                  RRR <strong className="cs-sc-gold">{rrr}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
            {/* Active Batters */}
            {(striker || nonStriker) && (
              <div className="md:col-span-5 flex flex-col gap-1 min-w-0">
                {striker && (
                  <div className="cs-sc-row-active border rounded-lg px-2.5 py-1 flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-extrabold cs-sc-text truncate">
                      {resolveSafeBatterName(striker)}
                      <span className="cs-sc-accent ml-0.5">*</span>
                    </span>
                    <span className="font-mono tabular-nums cs-sc-text-secondary shrink-0">
                      <strong className="cs-sc-accent font-black">{striker.runs ?? 0}</strong> (
                      {striker.balls ?? 0}) · {striker.fours ?? 0}×4 {striker.sixes ?? 0}×6
                    </span>
                  </div>
                )}
                {nonStriker && (
                  <div className="cs-sc-row border rounded-lg px-2.5 py-1 flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-semibold cs-sc-text-secondary truncate">
                      {resolveSafeBatterName(nonStriker)}
                    </span>
                    <span className="font-mono tabular-nums cs-sc-text-muted shrink-0">
                      {nonStriker.runs ?? 0} ({nonStriker.balls ?? 0}) · {nonStriker.fours ?? 0}×4{' '}
                      {nonStriker.sixes ?? 0}×6
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Current Bowler */}
            {bowler && (
              <div className="md:col-span-4 min-w-0">
                <div className="cs-sc-row-bowler-active border rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="font-extrabold cs-sc-text truncate">
                    {resolveSafeBowlerName(bowler)}
                  </span>
                  <span className="font-mono tabular-nums cs-sc-text-secondary shrink-0">
                    {bowler.overs || (bowler as any).oversBowled || '0.0'}-{bowler.maidens ?? 0}-
                    {bowler.runs ?? 0}-
                    <strong className="cs-sc-accent font-black">{bowler.wickets ?? 0}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* Recent Balls */}
            {recentBalls.length > 0 && (
              <div className="md:col-span-3 flex flex-wrap md:justify-end items-center gap-1">
                {recentBalls.map((b: any, idx) => {
                  const formatted = formatDeliveryBadge(b, {
                    widePenalty: match.rules?.wideRuns || 1,
                    noBallPenalty: match.rules?.noBallRuns || 1,
                  });
                  return (
                    <span
                      key={idx}
                      className={`min-w-[22px] h-[22px] px-1 rounded flex items-center justify-center text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap ${
                        formatted.kind === 'wicket'
                          ? 'bg-rose-600 text-white'
                          : formatted.kind === 'six'
                          ? 'bg-emerald-600 text-white'
                          : formatted.kind === 'four'
                          ? 'bg-sky-600 text-white'
                          : formatted.kind === 'wide' ||
                            formatted.kind === 'noball' ||
                            formatted.kind === 'bye' ||
                            formatted.kind === 'legbye'
                          ? 'bg-amber-500 text-slate-950'
                          : formatted.kind === 'dot'
                          ? 'cs-sc-ball-dot'
                          : 'cs-sc-ball-run'
                      }`}
                      title={formatted.tooltip || `${b.overNumber || 0}.${b.ballNumberInOver || 0}`}
                    >
                      {formatted.label === '•' ? '0' : formatted.label}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Advertiser Rotator */}
      <LiveAdScoreboardBanner
        matchId={match.id}
        onOpenAdvertising={onOpenAdvertising}
      />

      {/* Full Compact Theme-Adaptive Scorecard (Single authoritative header + 2-column layout) */}
      <ScorecardView
        match={match}
        showHeader={true}
        showShareButton={true}
        hideSponsorSlot={true}
      />
    </div>
  );
};
