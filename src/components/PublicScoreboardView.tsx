import React, { useState, useEffect } from 'react';
import { CricketMatch, MatchInnings } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import {
  Radio,
  ArrowLeft,
  Share2,
  CheckCircle2,
  Calendar,
  MapPin,
  Clock,
  Shield,
  Trophy,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { LiveAdScoreboardBanner } from './broadcast/graphics/LiveAdScoreboardBanner';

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
  const [copied, setCopied] = useState(false);
  const [activeScorecardInnings, setActiveScorecardInnings] = useState<1 | 2>(1);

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
          json && typeof json === 'object' && 'data' in json
            ? json.data
            : json;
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
      <div className="p-8 text-center text-slate-300">
        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
            <h3 className="text-base font-bold text-white">Loading Live Scorecard...</h3>
            <p className="text-xs text-slate-400">Syncing latest score &amp; ball-by-ball updates</p>
          </div>
        ) : (
          <>
            <h3 className="text-base font-bold text-white mb-2">Match not found</h3>
            <button
              onClick={onBack}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
            >
              Return to Dashboard
            </button>
          </>
        )}
      </div>
    );
  }

  const teamAName = match.teamA?.teamName || (match.teamA as any)?.name || (match as any).team1Name || 'Team A';
  const teamBName = match.teamB?.teamName || (match.teamB as any)?.name || (match as any).team2Name || 'Team B';
  const teamAShort = match.teamA?.shortName || teamAName.slice(0, 4).toUpperCase();
  const teamBShort = match.teamB?.shortName || teamBName.slice(0, 4).toUpperCase();
  const teamAInnings =
    match.innings1?.battingTeamId === match.teamB?.teamId && match.teamB?.teamId
      ? match.innings2
      : match.innings1;
  const teamBInnings =
    match.innings1?.battingTeamId === match.teamB?.teamId && match.teamB?.teamId
      ? match.innings1
      : match.innings2;

  const isLive = match.status === 'Live' || match.status === 'Innings Break';
  const currentInnings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
  const striker = (currentInnings?.batsmen || []).find((b) => b.playerId === currentInnings?.currentStrikerId);
  const nonStriker = (currentInnings?.batsmen || []).find((b) => b.playerId === currentInnings?.currentNonStrikerId);
  const bowler = (currentInnings?.bowlers || []).find((b) => b.playerId === currentInnings?.currentBowlerId);

  // Recent balls
  const recentBalls = currentInnings?.balls ? currentInnings.balls.slice(-18) : [];

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?view=live_match&matchId=${encodeURIComponent(match.id)}&public=true`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  // Run rates
  const calculateRunRate = (runs: number, oversStr?: string) => {
    const [ov, b] = (oversStr || '0.0').split('.').map(Number);
    const totalBalls = (ov || 0) * 6 + (b || 0);
    if (totalBalls === 0) return '0.00';
    return ((runs / totalBalls) * 6).toFixed(2);
  };

  const crr = currentInnings ? calculateRunRate(currentInnings.totalRuns ?? 0, currentInnings.oversBowled) : '0.00';

  let rrr = '0.00';
  if (match.currentInningsNumber === 2 && match.innings2 && match.innings1) {
    const target = (match.innings1.totalRuns ?? 0) + 1;
    const runsNeeded = target - (match.innings2.totalRuns ?? 0);
    const [ov, b] = (match.innings2.oversBowled || '0.0').split('.').map(Number);
    const ballsRemaining = (match.totalOvers || 20) * 6 - ((ov || 0) * 6 + (b || 0));
    if (ballsRemaining > 0 && runsNeeded > 0) {
      rrr = ((runsNeeded / ballsRemaining) * 6).toFixed(2);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-16">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          {onOpenAdvertising && (
            <button
              type="button"
              onClick={() => onOpenAdvertising(match.id)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-cyan-500/20 hover:from-amber-500/30 hover:to-cyan-500/30 text-amber-300 hover:text-amber-200 border border-amber-500/40 text-xs font-black transition flex items-center gap-1.5 shadow-sm group"
              title="Advertise on This Live • اس لائیو میچ میں اپنا اشتہار دکھائیں"
            >
              <span className="text-sm">📢</span>
              <span className="hidden sm:inline">Advertise on This Live</span>
              <span className="sm:hidden">Advertise</span>
            </button>
          )}

          {canScore && onOpenScoring && (
            <button
              onClick={onOpenScoring}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
            >
              Enter Scoring Console
            </button>
          )}

          <button
            onClick={handleShare}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
          >
            {copied ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400">Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Share Public Match</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Hero Broadcast Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-emerald-500/30 p-5 md:p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                isLive
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                  : match.status === 'Completed'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {isLive && <span className="w-2 h-2 rounded-full bg-red-500"></span>}
              {match.status}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {match.format} • {match.totalOvers} Overs • {match.ballType}
            </span>
          </div>

          {match.tournamentName && (
            <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" />
              <span>{match.tournamentName}</span>
            </span>
          )}
        </div>

        <h1 className="text-lg md:text-2xl font-black text-white tracking-tight mb-1">
          {match.matchTitle || `${teamAName} vs ${teamBName}`}
        </h1>
        <p className="text-xs text-slate-400 flex items-center gap-3">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            {match.venue || 'Cricket Ground'}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            {match.date || 'Today'}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            {match.time || 'Live'}
          </span>
        </p>

        {/* Live Score Display */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              {teamAName} ({teamAShort})
            </div>
            <div className="text-2xl md:text-3xl font-black text-white">
              {teamAInnings ? `${teamAInnings.totalRuns ?? 0}/${teamAInnings.wickets ?? 0}` : 'Yet to bat'}
              {teamAInnings && (
                <span className="text-sm font-normal text-slate-400 ml-2">
                  ({teamAInnings.oversBowled || '0.0'} ov)
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              {teamBName} ({teamBShort})
            </div>
            <div className="text-2xl md:text-3xl font-black text-emerald-400">
              {teamBInnings ? `${teamBInnings.totalRuns ?? 0}/${teamBInnings.wickets ?? 0}` : 'Yet to bat'}
              {teamBInnings && (
                <span className="text-sm font-normal text-slate-400 ml-2">
                  ({teamBInnings.oversBowled || '0.0'} ov)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Status / Result strip */}
        <div className="mt-3.5 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-semibold text-emerald-300">
            {match.result ? match.result.summaryText : match.statusNote || 'Match in progress'}
          </div>
          <div className="flex items-center gap-4 text-slate-400 font-mono">
            <span>CRR: <strong className="text-white">{crr}</strong></span>
            {match.currentInningsNumber === 2 && match.innings1 && (
              <span>RRR: <strong className="text-amber-400">{rrr}</strong></span>
            )}
          </div>
        </div>
      </div>

      {/* 📢 LIVE ADVERTISER ROTATOR & PROMOTION BANNER */}
      <LiveAdScoreboardBanner
        matchId={match.id}
        onOpenAdvertising={onOpenAdvertising}
      />

      {/* Active Batting & Bowling Cards (if match in progress) */}
      {currentInnings && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Batters */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Batters at the Crease
            </h3>
            <div className="space-y-2">
              {striker && (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-800/40 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" title="On Strike"></span>
                    <span className="font-bold text-white">{(striker as any).playerName || striker.name} *</span>
                  </div>
                  <div className="font-mono text-slate-200">
                    <span className="font-bold text-emerald-300">{striker.runs ?? 0}</span> ({striker.balls ?? 0}b) • {striker.fours ?? 0}x4 • {striker.sixes ?? 0}x6 • SR: {(striker.strikeRate ?? 0).toFixed(1)}
                  </div>
                </div>
              )}

              {nonStriker && (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-600" title="Non-Striker"></span>
                    <span className="font-medium text-slate-300">{(nonStriker as any).playerName || nonStriker.name}</span>
                  </div>
                  <div className="font-mono text-slate-400">
                    <span>{nonStriker.runs ?? 0}</span> ({nonStriker.balls ?? 0}b) • {nonStriker.fours ?? 0}x4 • {nonStriker.sixes ?? 0}x6
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bowler */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Current Bowler
            </h3>
            {bowler ? (
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-xs flex items-center justify-between">
                <span className="font-bold text-white">{(bowler as any).playerName || bowler.name}</span>
                <span className="font-mono text-slate-200">
                  {bowler.overs || (bowler as any).oversBowled || '0.0'} ov • {bowler.maidens ?? 0}m • {bowler.runs ?? 0}r • <strong className="text-emerald-400">{bowler.wickets ?? 0}w</strong> • Econ: {(bowler.economy ?? 0).toFixed(2)}
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No bowler assigned</p>
            )}
          </div>
        </div>
      )}

      {/* Recent Deliveries */}
      {recentBalls.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Recent Deliveries
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {recentBalls.map((b: any, idx) => {
              const isW = b.isWicket;
              const isBoundary = b.batterRuns === 4 || b.batterRuns === 6;
              const badgeText = isW
                ? 'W'
                : b.extraType === 'wide'
                ? b.extraRuns > 1
                  ? `${b.extraRuns}wd`
                  : 'wd'
                : b.extraType === 'noball'
                ? b.batterRuns > 0
                  ? `nb+${b.batterRuns}`
                  : 'nb'
                : b.extraType === 'bye'
                ? `${b.extraRuns}b`
                : b.extraType === 'legbye'
                ? `${b.extraRuns}lb`
                : b.extraType === 'penalty'
                ? `${b.extraRuns}p`
                : (b.batterRuns ?? b.totalBallRuns ?? b.totalRuns ?? 0).toString();

              return (
                <span
                  key={idx}
                  className={`min-w-7 h-7 px-1 rounded-full flex items-center justify-center text-xs font-bold ${
                    isW
                      ? 'bg-red-600 text-white'
                      : isBoundary
                      ? 'bg-emerald-600 text-white'
                      : b.extraType === 'wide'
                      ? 'bg-sky-600 text-white'
                      : b.extraType === 'noball'
                      ? 'bg-indigo-600 text-white'
                      : b.extraType === 'bye' || b.extraType === 'legbye'
                      ? 'bg-amber-600 text-white'
                      : (b.batterRuns === 0 || b.totalBallRuns === 0)
                      ? 'bg-slate-800 text-slate-400 border border-slate-700'
                      : 'bg-slate-700 text-white'
                  }`}
                  title={b.commentary || `${b.overNumber || 0}.${b.ballNumberInOver || 0}`}
                >
                  {badgeText}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Scorecards Tabs */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white">Full Match Scorecard</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveScorecardInnings(1)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                activeScorecardInnings === 1
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              1st Innings ({match.innings1?.battingTeamName || teamAShort})
            </button>
            <button
              onClick={() => setActiveScorecardInnings(2)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                activeScorecardInnings === 2
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              2nd Innings ({match.innings2?.battingTeamName || teamBShort})
            </button>
          </div>
        </div>

        {/* Scorecard Table */}
        {(() => {
          const inn = activeScorecardInnings === 1 ? match.innings1 : match.innings2;
          if (!inn) {
            return <p className="text-xs text-slate-500 py-4 text-center">Innings not started yet</p>;
          }

          return (
            <div className="space-y-4">
              {/* Batsmen Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-800/80 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Batter</th>
                      <th className="py-2 px-2">Dismissal</th>
                      <th className="py-2 px-2 text-right">R</th>
                      <th className="py-2 px-2 text-right">B</th>
                      <th className="py-2 px-2 text-right">4s</th>
                      <th className="py-2 px-2 text-right">6s</th>
                      <th className="py-2 px-2 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {(inn.batsmen || []).map((b) => (
                      <tr key={b.playerId} className="hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-semibold text-white">{(b as any).playerName || b.name}</td>
                        <td className="py-2 px-2 text-slate-400 text-[11px]">
                          {b.isOut && b.dismissal ? ((b.dismissal as any).text || (b.dismissal as any).howOut || 'out') : !b.isOut ? 'not out' : 'did not bat'}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-white">{b.runs ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{b.balls ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{b.fours ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{b.sixes ?? 0}</td>
                        <td className="py-2 px-2 text-right font-mono text-slate-400">{(Number(b.strikeRate) || 0).toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Total & Extras */}
              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between text-xs font-semibold">
                <span>
                  Extras: {inn.extras?.total ?? 0} (w {inn.extras?.wides ?? 0}, nb {inn.extras?.noBalls ?? 0}, b {inn.extras?.byes ?? 0}, lb {inn.extras?.legByes ?? 0})
                </span>
                <span className="text-sm font-bold text-emerald-400">
                  Total: {inn.totalRuns ?? 0}/{inn.wickets ?? 0} ({inn.oversBowled || '0.0'} Overs)
                </span>
              </div>

              {/* Bowlers Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-800/80 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Bowler</th>
                      <th className="py-2 px-2 text-right">O</th>
                      <th className="py-2 px-2 text-right">M</th>
                      <th className="py-2 px-2 text-right">R</th>
                      <th className="py-2 px-2 text-right">W</th>
                      <th className="py-2 px-2 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {(inn.bowlers || []).map((bw) => (
                      <tr key={bw.playerId} className="hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-semibold text-white">{(bw as any).playerName || bw.name}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{bw.overs || (bw as any).oversBowled || '0.0'}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{bw.maidens ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{bw.runs ?? 0}</td>
                        <td className="py-2 px-2 text-right font-bold text-emerald-400">{bw.wickets ?? 0}</td>
                        <td className="py-2 px-2 text-right font-mono text-slate-400">{(Number(bw.economy) || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
