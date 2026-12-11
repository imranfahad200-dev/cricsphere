import React, { useState, useEffect } from 'react';
import { CricketMatch, MatchSquad } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import {
  ArrowLeft,
  Share2,
  Calendar,
  MapPin,
  Clock,
  Trophy,
  RefreshCw,
  FileDown,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { LiveAdScoreboardBanner } from './broadcast/graphics/LiveAdScoreboardBanner';
import { formatDeliveryBadge } from '../utils/deliveryNotation';
import { ScorecardView } from './ScorecardView';
import { ShareScorecardModal } from './ShareScorecardModal';
import { calculateRunRate, resolveSafeBatterName, resolveSafeBowlerName } from '../utils/scorecardShare';
import {
  generateScorecardImageBlob,
  generateScorecardPdfBlob,
  triggerBlobDownload,
} from '../utils/scorecardExport';
import { Back3DButton } from './common/Back3DButton';

interface PublicScoreboardViewProps {
  matchId: string;
  onBack: () => void;
  onOpenScoring?: () => void;
  onOpenAdvertising?: (matchId: string) => void;
  canScore?: boolean;
}

const PublicTeamCrest: React.FC<{ squad?: MatchSquad; fallbackName: string; accentClass: string }> = ({
  squad,
  fallbackName,
  accentClass,
}) => {
  const [imgBroken, setImgBroken] = useState(false);
  const logoSrc = squad?.logo || squad?.teamLogo;
  const monogram = (squad?.shortName || fallbackName || 'TM').slice(0, 3).toUpperCase();

  if (logoSrc && !imgBroken) {
    return (
      <img
        src={logoSrc}
        alt={fallbackName}
        onError={() => setImgBroken(true)}
        className="w-10 h-10 rounded-xl object-cover bg-slate-950 border border-slate-700/80 shrink-0"
      />
    );
  }

  return (
    <div
      className={`w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 ${accentClass}`}
    >
      {monogram}
    </div>
  );
};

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
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [quickExportBusy, setQuickExportBusy] = useState<'pdf' | 'image' | null>(null);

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
            <h3 className="text-base font-bold text-white">Loading Match Scorecard...</h3>
            <p className="text-xs text-slate-400">Syncing latest score and ball-by-ball updates</p>
          </div>
        ) : (
          <div className="space-y-3 flex flex-col items-center">
            <h3 className="text-base font-bold text-white">Match not found</h3>
            <Back3DButton onClick={onBack} label="Back" />
          </div>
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

  const recentBalls = currentInnings?.balls ? currentInnings.balls.slice(-18) : [];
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
      chaseEquation = `${match.innings2.battingTeamName || teamBName} need ${runsNeeded} runs in ${ballsRemaining} balls`;
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-16">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Back3DButton onClick={onBack} label="Back" />

        <div className="flex flex-wrap items-center gap-2">
          {onOpenAdvertising && (
            <button
              type="button"
              onClick={() => onOpenAdvertising(match.id)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold whitespace-nowrap transition"
            >
              <span className="hidden sm:inline">Advertise on Match</span>
              <span className="sm:hidden">Advertise</span>
            </button>
          )}

          {canScore && onOpenScoring && (
            <button
              type="button"
              onClick={onOpenScoring}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap transition"
            >
              Scoring Console
            </button>
          )}

          <button
            type="button"
            disabled={quickExportBusy !== null}
            onClick={async () => {
              setQuickExportBusy('pdf');
              try {
                const { blob, filename } = await generateScorecardPdfBlob(match);
                triggerBlobDownload(blob, filename);
              } finally {
                setQuickExportBusy(null);
              }
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
            title="Download Full Match PDF"
          >
            {quickExportBusy === 'pdf' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>PDF</span>
          </button>

          <button
            type="button"
            disabled={quickExportBusy !== null}
            onClick={async () => {
              setQuickExportBusy('image');
              try {
                const { blob, filename } = await generateScorecardImageBlob(match);
                triggerBlobDownload(blob, filename);
              } finally {
                setQuickExportBusy(null);
              }
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
            title="Download Full Match Image (PNG)"
          >
            {quickExportBusy === 'image' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>Image</span>
          </button>

          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition shadow-sm"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* CREX-Aligned Hero Scorecard Card */}
      <div className="rounded-xl bg-[#0B111E] border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-black uppercase tracking-wider ${
                isLive
                  ? 'text-red-400'
                  : match.status === 'Completed'
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {match.status === 'Completed' ? 'Final' : match.status}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 font-medium">
              {match.format} · {match.totalOvers} Ov · {match.ballType}
            </span>
          </div>

          {match.tournamentName && (
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>{match.tournamentName}</span>
            </div>
          )}
        </div>

        <div>
          <h1 className="text-lg md:text-2xl font-black text-white tracking-tight">
            {match.matchTitle || `${teamAName} vs ${teamBName}`}
          </h1>
          <div className="mt-1 text-xs text-slate-400 flex flex-wrap items-center gap-2.5">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              {match.venue || 'Cricket Ground'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1 font-mono tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              {match.date || 'Today'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1 font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              {match.time || 'Live'}
            </span>
          </div>
        </div>

        {/* Team Scores */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-lg bg-[#0F172A] border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PublicTeamCrest
                squad={match.teamA}
                fallbackName={teamAName}
                accentClass="bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-200 uppercase tracking-wider truncate">
                  {teamAName}
                </div>
                <div className="text-[11px] font-mono text-slate-400">{teamAShort}</div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl md:text-3xl font-black font-mono tabular-nums text-white">
                {teamAInnings ? `${teamAInnings.totalRuns ?? 0}-${teamAInnings.wickets ?? 0}` : '—'}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400">
                {teamAInnings ? `(${teamAInnings.oversBowled || '0.0'})` : 'Yet to Bat'}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#0F172A] border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PublicTeamCrest
                squad={match.teamB}
                fallbackName={teamBName}
                accentClass="bg-sky-500/15 border-sky-500/30 text-sky-300"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-200 uppercase tracking-wider truncate">
                  {teamBName}
                </div>
                <div className="text-[11px] font-mono text-slate-400">{teamBShort}</div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl md:text-3xl font-black font-mono tabular-nums text-emerald-400">
                {teamBInnings ? `${teamBInnings.totalRuns ?? 0}-${teamBInnings.wickets ?? 0}` : '—'}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-400">
                {teamBInnings ? `(${teamBInnings.oversBowled || '0.0'})` : 'Yet to Bat'}
              </div>
            </div>
          </div>
        </div>

        {/* Status / Result / Toss / Rates */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-bold text-emerald-300">
            {match.result?.summaryText || chaseEquation || match.statusNote || 'Match in progress'}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-400 font-mono tabular-nums">
            <span>
              CRR: <strong className="text-white">{crr}</strong>
            </span>
            {match.currentInningsNumber === 2 && match.innings1 && (
              <span>
                RRR: <strong className="text-amber-400">{rrr}</strong>
              </span>
            )}
            {match.toss && (
              <span className="font-sans text-slate-400">
                Toss: {match.toss.winnerTeamName} opt to {match.toss.decision.toLowerCase()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Live Advertiser Rotator */}
      <LiveAdScoreboardBanner
        matchId={match.id}
        onOpenAdvertising={onOpenAdvertising}
      />

      {/* Active Batters & Current Bowler (CREX Live Strip) */}
      {currentInnings && match.status !== 'Completed' && (striker || nonStriker || bowler) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#0B111E] border border-slate-800 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Batters
            </h3>
            <div className="space-y-2">
              {striker && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-emerald-950/25 border border-emerald-800/40 text-xs">
                  <span className="font-bold text-white truncate">
                    {resolveSafeBatterName(striker)}*
                  </span>
                  <span className="font-mono tabular-nums text-slate-200 shrink-0">
                    <strong className="text-emerald-300">{striker.runs ?? 0}</strong> ({striker.balls ?? 0}) · {striker.fours ?? 0}x4 · {striker.sixes ?? 0}x6 · SR {(striker.strikeRate ?? 0).toFixed(1)}
                  </span>
                </div>
              )}

              {nonStriker && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 text-xs">
                  <span className="font-medium text-slate-200 truncate">
                    {resolveSafeBatterName(nonStriker)}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">
                    {nonStriker.runs ?? 0} ({nonStriker.balls ?? 0}) · {nonStriker.fours ?? 0}x4 · {nonStriker.sixes ?? 0}x6
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B111E] border border-slate-800 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Bowler
            </h3>
            {bowler ? (
              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 text-xs flex items-center justify-between gap-2">
                <span className="font-bold text-white truncate">{resolveSafeBowlerName(bowler)}</span>
                <span className="font-mono tabular-nums text-slate-200 shrink-0">
                  {bowler.overs || (bowler as any).oversBowled || '0.0'} O · {bowler.maidens ?? 0} M · {bowler.runs ?? 0} R ·{' '}
                  <strong className="text-emerald-400">{bowler.wickets ?? 0} W</strong> · ER {(bowler.economy ?? 0).toFixed(2)}
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No active bowler assigned</p>
            )}
          </div>
        </div>
      )}

      {/* Recent Balls Strip */}
      {recentBalls.length > 0 && (
        <div className="p-4 rounded-xl bg-[#0B111E] border border-slate-800 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Recent Balls
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {recentBalls.map((b: any, idx) => {
              const formatted = formatDeliveryBadge(b, {
                widePenalty: match.rules?.wideRuns || 1,
                noBallPenalty: match.rules?.noBallRuns || 1,
              });

              return (
                <span
                  key={idx}
                  className={`min-w-7 h-7 px-2 rounded-md flex items-center justify-center text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
                    formatted.kind === 'wicket'
                      ? 'bg-red-600 text-white'
                      : formatted.kind === 'six'
                      ? 'bg-emerald-600 text-white'
                      : formatted.kind === 'four'
                      ? 'bg-sky-600 text-white'
                      : formatted.kind === 'wide'
                      ? 'bg-indigo-600 text-white'
                      : formatted.kind === 'noball'
                      ? 'bg-purple-600 text-white'
                      : formatted.kind === 'bye' || formatted.kind === 'legbye'
                      ? 'bg-amber-600 text-white'
                      : formatted.kind === 'dot'
                      ? 'bg-slate-800 text-slate-400 border border-slate-700'
                      : 'bg-slate-700 text-white'
                  }`}
                  title={formatted.tooltip || `${b.overNumber || 0}.${b.ballNumberInOver || 0}`}
                >
                  {formatted.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Pro Scorecard (Batting, Extras, Yet to Bat, Bowling, FoW, Partnerships, Overs, XI & Info) */}
      <ScorecardView
        match={match}
        showHeader={false}
        showShareButton={false}
        hideSponsorSlot={true}
      />

      {/* Share Scorecard Modal */}
      <ShareScorecardModal
        match={match}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />
    </div>
  );
};
