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
  const [match, setMatch] = useState<CricketMatch | undefined>(() =>
    cricketEngine.getMatch(matchId)
  );
  const [copied, setCopied] = useState(false);
  const [activeScorecardInnings, setActiveScorecardInnings] = useState<1 | 2>(1);

  const refreshMatch = () => {
    setMatch(cricketEngine.getMatch(matchId));
  };

  useEffect(() => {
    refreshMatch();
    const unsub = cricketEngine.subscribe(refreshMatch);
    // Also poll server every 6 seconds for live updates
    const interval = setInterval(() => {
      fetch(`/api/matches/${matchId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setMatch(data);
        })
        .catch(() => {});
    }, 6000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [matchId]);

  if (!match) {
    return (
      <div className="p-8 text-center text-slate-300">
        <h3 className="text-base font-bold text-white mb-2">Match not found</h3>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const isLive = match.status === 'Live' || match.status === 'Innings Break';
  const currentInnings = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
  const striker = currentInnings?.batsmen.find((b) => b.playerId === currentInnings.currentStrikerId);
  const nonStriker = currentInnings?.batsmen.find((b) => b.playerId === currentInnings.currentNonStrikerId);
  const bowler = currentInnings?.bowlers.find((b) => b.playerId === currentInnings.currentBowlerId);

  // Recent balls
  const recentBalls = currentInnings?.balls ? currentInnings.balls.slice(-18) : [];

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Run rates
  const calculateRunRate = (runs: number, oversStr: string) => {
    const [ov, b] = oversStr.split('.').map(Number);
    const totalBalls = (ov || 0) * 6 + (b || 0);
    if (totalBalls === 0) return '0.00';
    return ((runs / totalBalls) * 6).toFixed(2);
  };

  const crr = currentInnings ? calculateRunRate(currentInnings.totalRuns, currentInnings.oversBowled) : '0.00';

  let rrr = '0.00';
  if (match.currentInningsNumber === 2 && match.innings2 && match.innings1) {
    const target = match.innings1.totalRuns + 1;
    const runsNeeded = target - match.innings2.totalRuns;
    const [ov, b] = match.innings2.oversBowled.split('.').map(Number);
    const ballsRemaining = match.totalOvers * 6 - ((ov || 0) * 6 + (b || 0));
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
          {match.matchTitle}
        </h1>
        <p className="text-xs text-slate-400 flex items-center gap-3">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            {match.venue}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            {match.date}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            {match.time}
          </span>
        </p>

        {/* Live Score Display */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              {match.teamA.teamName} ({match.teamA.shortName})
            </div>
            <div className="text-2xl md:text-3xl font-black text-white">
              {match.innings1 ? `${match.innings1.totalRuns}/${match.innings1.wickets}` : '0/0'}
              <span className="text-sm font-normal text-slate-400 ml-2">
                ({match.innings1 ? match.innings1.oversBowled : '0.0'} ov)
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              {match.teamB.teamName} ({match.teamB.shortName})
            </div>
            <div className="text-2xl md:text-3xl font-black text-emerald-400">
              {match.innings2 ? `${match.innings2.totalRuns}/${match.innings2.wickets}` : 'Yet to bat'}
              {match.innings2 && (
                <span className="text-sm font-normal text-slate-400 ml-2">
                  ({match.innings2.oversBowled} ov)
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

      {/* 📢 ADVERTISE ON THIS LIVE INTERACTIVE CALLOUT */}
      {onOpenAdvertising && (
        <div
          onClick={() => onOpenAdvertising(match.id)}
          className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-emerald-950/40 to-slate-900 border border-amber-500/30 hover:border-amber-500/60 transition cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 text-lg group-hover:scale-105 transition">
              📢
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-amber-300 transition">
                  Advertise on This Live Match
                </h4>
                <span className="text-[10px] text-amber-400/90 font-bold" dir="rtl">
                  اس لائیو میچ میں اپنا اشتہار دکھائیں
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Put your shop, brand, or personal greeting in front of cricket fans while the match is live.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs transition shadow shrink-0 self-end sm:self-center"
          >
            Create Ad Now
          </button>
        </div>
      )}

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
              1st Innings ({match.teamA.shortName})
            </button>
            <button
              onClick={() => setActiveScorecardInnings(2)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                activeScorecardInnings === 2
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              2nd Innings ({match.teamB.shortName})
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
                    {inn.batsmen.map((b) => (
                      <tr key={b.playerId} className="hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-semibold text-white">{(b as any).playerName || b.name}</td>
                        <td className="py-2 px-2 text-slate-400 text-[11px]">
                          {b.isOut && b.dismissal ? ((b.dismissal as any).text || (b.dismissal as any).howOut || 'out') : !b.isOut ? 'not out' : 'did not bat'}
                        </td>
                        <td className="py-2 px-2 text-right font-bold text-white">{b.runs ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{b.balls ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{b.fours ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{b.sixes ?? 0}</td>
                        <td className="py-2 px-2 text-right font-mono text-slate-400">{(b.strikeRate ?? 0).toFixed(1)}</td>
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
                    {inn.bowlers.map((bw) => (
                      <tr key={bw.playerId} className="hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-semibold text-white">{(bw as any).playerName || bw.name}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{bw.overs || (bw as any).oversBowled || '0.0'}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{bw.maidens ?? 0}</td>
                        <td className="py-2 px-2 text-right text-slate-300">{bw.runs ?? 0}</td>
                        <td className="py-2 px-2 text-right font-bold text-emerald-400">{bw.wickets ?? 0}</td>
                        <td className="py-2 px-2 text-right font-mono text-slate-400">{(bw.economy ?? 0).toFixed(2)}</td>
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
