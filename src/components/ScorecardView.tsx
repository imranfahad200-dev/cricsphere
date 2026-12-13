import React, { useEffect, useMemo, useState } from 'react';
import { CricketMatch, MatchSquad } from '../types';
import {
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileDown,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Share2,
  Shield,
  Users,
} from 'lucide-react';
import { SponsorAdSlot } from './sponsors/SponsorAdSlot';
import { ShareScorecardModal } from './ShareScorecardModal';
import { formatDeliveryBadge } from '../utils/deliveryNotation';
import {
  computeInningsAnalytics,
  formatDismissalLine,
  InningsAnalytics,
  resolveSafeBatterName,
  resolveSafeBowlerName,
  resolveSquadPlayerName,
} from '../utils/scorecardShare';
import {
  generateScorecardImageBlob,
  generateScorecardPdfBlob,
  triggerBlobDownload,
} from '../utils/scorecardExport';

interface ScorecardViewProps {
  match: CricketMatch;
  showHeader?: boolean;
  showShareButton?: boolean;
  hideSponsorSlot?: boolean;
  initialTab?: 'scorecard' | 'overs' | 'info';
  initialInningsScope?: 'all' | 1 | 2;
}

function getOrdinalWicketLabel(index: number): string {
  const num = index + 1;
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th Wkt`;
  switch (num % 10) {
    case 1:
      return `${num}st Wkt`;
    case 2:
      return `${num}nd Wkt`;
    case 3:
      return `${num}rd Wkt`;
    default:
      return `${num}th Wkt`;
  }
}

function getPlayerRoleTags(squad: MatchSquad | undefined, playerId: string): string {
  if (!squad || !playerId) return '';
  const tags: string[] = [];
  if (squad.captainId === playerId) tags.push('c');
  if (squad.wicketkeeperId === playerId) tags.push('wk');
  return tags.length > 0 ? ` (${tags.join(' & ')})` : '';
}

const TeamCrest: React.FC<{ squad?: MatchSquad; fallbackName: string; accentClass: string }> = ({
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
        referrerPolicy="no-referrer"
        onError={() => setImgBroken(true)}
        className="w-10 h-10 rounded-full object-cover bg-slate-950 border border-white/20 shrink-0"
      />
    );
  }

  return (
    <div
      className={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-black tracking-tight shrink-0 ${accentClass}`}
    >
      {monogram}
    </div>
  );
};

const SingleTeamScorecardSheet: React.FC<{
  match: CricketMatch;
  analytics: InningsAnalytics;
}> = ({ match, analytics }) => {
  const [expandedBatterId, setExpandedBatterId] = useState<string | null>(null);

  const {
    innings,
    inningsNumber,
    battingTeamName,
    runRate,
    target,
    runsNeeded,
    ballsRemaining,
    requiredRunRate,
    didNotBat,
  } = analytics;

  const battingSquad =
    innings.battingTeamId === match.teamA?.teamId
      ? match.teamA
      : innings.battingTeamId === match.teamB?.teamId
      ? match.teamB
      : inningsNumber === 1
      ? match.teamA
      : match.teamB;

  const bowlingSquad =
    innings.bowlingTeamId === match.teamA?.teamId
      ? match.teamA
      : innings.bowlingTeamId === match.teamB?.teamId
      ? match.teamB
      : battingSquad?.teamId === match.teamA?.teamId
      ? match.teamB
      : match.teamA;

  const maxPartnershipRuns = Math.max(
    1,
    ...(innings.partnerships || []).map((p) => p.runs || 0)
  );

  const didNotBatTitle =
    innings.isCompleted || match.status === 'Completed' ? 'Did Not Bat' : 'Yet to Bat';

  const ex = innings.extras || {
    byes: 0,
    legByes: 0,
    wides: 0,
    noBalls: 0,
    penalty: 0,
    total: 0,
  };

  return (
    <div className="space-y-0">
      {/* Total Score Summary Row (Matching Screenshot) */}
      <div className="px-4 py-3 bg-[#F3F5F8] border-b border-slate-200 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">Total Score</div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
            {battingTeamName} · CRR {runRate}
            {inningsNumber === 2 && target ? ` · Target ${target}` : ''}
            {inningsNumber === 2 &&
            requiredRunRate &&
            runsNeeded !== undefined &&
            runsNeeded > 0 &&
            ballsRemaining !== undefined
              ? ` · Need ${runsNeeded} (${ballsRemaining}b) · RRR ${requiredRunRate}`
              : ''}
          </div>
        </div>
        <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 shrink-0">
          {innings.totalRuns ?? 0}-{innings.wickets ?? 0}{' '}
          <span className="font-semibold text-slate-700">({innings.oversBowled || '0.0'})</span>
        </div>
      </div>

      {/* 1. BATTING TABLE (Crisp White Single-Page Sheet) */}
      <div className="bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pl-4 pr-2 text-[#1D63DC] font-semibold">Batter ↓</th>
                <th className="py-2.5 px-2 text-right w-10">R</th>
                <th className="py-2.5 px-2 text-right w-10">B</th>
                <th className="py-2.5 px-2 text-right w-10">4s</th>
                <th className="py-2.5 px-2 text-right w-10">6s</th>
                <th className="py-2.5 pl-2 pr-4 text-right w-16">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {(innings.batsmen || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 px-4 text-center text-xs text-slate-500">
                    No batters recorded in this innings yet.
                  </td>
                </tr>
              ) : (
                (innings.batsmen || []).map((b) => {
                  const roleTag = getPlayerRoleTags(battingSquad, b.playerId);
                  const dismissalText = b.isOut
                    ? formatDismissalLine(
                        {
                          type: b.dismissal?.type,
                          bowlerName: b.dismissal?.bowlerName,
                          fielderName: b.dismissal?.fielderName,
                          description: b.dismissal?.description || (b as any).dismissalInfo,
                          text: (b.dismissal as any)?.text,
                          howOut: (b.dismissal as any)?.howOut,
                        },
                        true
                      )
                    : b.dismissal?.type === 'Retired Hurt'
                    ? 'retired hurt'
                    : 'Not out';
                  const isRowExpanded = expandedBatterId === b.playerId;
                  const boundaryRuns = (b.fours ?? 0) * 4 + (b.sixes ?? 0) * 6;
                  const runningRuns = Math.max(0, (b.runs ?? 0) - boundaryRuns);

                  return (
                    <React.Fragment key={b.playerId}>
                      <tr
                        onClick={() =>
                          setExpandedBatterId(isRowExpanded ? null : b.playerId)
                        }
                        className={`cursor-pointer hover:bg-slate-50 transition ${
                          !b.isOut && b.isStriker ? 'bg-sky-50/60' : ''
                        }`}
                      >
                        <td className="py-2.5 pl-4 pr-2 align-top">
                          <div className="text-[13px] sm:text-sm font-semibold text-slate-900 leading-snug">
                            <span>
                              {resolveSafeBatterName(b)}
                              {roleTag}
                            </span>
                            {!b.isOut && b.isStriker && (
                              <span className="ml-1 text-[#06529A] font-black">*</span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] sm:text-xs mt-0.5 leading-snug ${
                              b.isOut ? 'text-slate-500' : 'text-emerald-600 font-semibold'
                            }`}
                          >
                            {dismissalText}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right align-top text-[13px] sm:text-sm font-bold font-mono tabular-nums text-slate-900">
                          {b.runs ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-600">
                          {b.balls ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-600">
                          {b.fours ?? 0}
                        </td>
                        <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-600">
                          {b.sixes ?? 0}
                        </td>
                        <td className="py-2.5 pl-2 pr-3 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-600">
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{(Number(b.strikeRate) || 0).toFixed(2)}</span>
                            {isRowExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                          </span>
                        </td>
                      </tr>

                      {isRowExpanded && (
                        <tr className="bg-slate-50/90">
                          <td colSpan={6} className="px-4 py-2 text-[11px] text-slate-600 font-mono tabular-nums">
                            Boundaries: <strong className="text-slate-900">{boundaryRuns}</strong> runs (
                            {(b.runs ?? 0) > 0 ? Math.round((boundaryRuns / (b.runs || 1)) * 100) : 0}%) · Running:{' '}
                            <strong className="text-slate-900">{runningRuns}</strong> runs
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Extras & Total Summary Rows */}
        <div className="bg-[#F8FAFC] border-t border-slate-200 divide-y divide-slate-200/80">
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">Extras</span>
            <span className="font-mono tabular-nums text-slate-700">
              <strong className="text-slate-900 font-bold mr-1.5">{ex.total ?? 0}</strong>
              <span className="text-slate-500">
                (b {ex.byes ?? 0}, lb {ex.legByes ?? 0}, w {ex.wides ?? 0}, nb {ex.noBalls ?? 0}, p{' '}
                {ex.penalty ?? 0})
              </span>
            </span>
          </div>

          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm bg-white">
            <span className="font-bold text-slate-900">Total</span>
            <span className="font-mono tabular-nums font-bold text-slate-900">
              {innings.totalRuns ?? 0}-{innings.wickets ?? 0}
              <span className="ml-2 text-xs font-normal text-slate-500">
                ({innings.oversBowled || '0.0'} Ov, CRR: {runRate})
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. DID NOT BAT / YET TO BAT */}
      {didNotBat.length > 0 && (
        <div className="px-4 py-3 bg-white border-t border-slate-200 space-y-2">
          <h5 className="text-xs font-bold text-slate-800">{didNotBatTitle}</h5>
          <div className="flex flex-wrap gap-1.5">
            {didNotBat.map((p) => (
              <span
                key={p.playerId}
                className="px-2.5 py-1 rounded-md bg-[#F3F5F8] border border-slate-200 text-xs font-medium text-slate-800"
              >
                {p.name}
                {p.roleTag ? ` (${p.roleTag})` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3. BOWLING TABLE (Exact Single-Page Light Layout: Bowler | O | M | R | W | ER) */}
      <div className="bg-white border-t-8 border-[#F3F5F8]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pl-4 pr-2 text-[#1D63DC] font-semibold">Bowler</th>
                <th className="py-2.5 px-2 text-right w-11">O</th>
                <th className="py-2.5 px-2 text-right w-10">M</th>
                <th className="py-2.5 px-2 text-right w-10">R</th>
                <th className="py-2.5 px-2 text-right w-10 text-slate-900">W</th>
                <th className="py-2.5 pl-2 pr-4 text-right w-14">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {(innings.bowlers || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 px-4 text-center text-xs text-slate-500">
                    No bowlers recorded in this innings yet.
                  </td>
                </tr>
              ) : (
                (innings.bowlers || []).map((bw) => {
                  const roleTag = getPlayerRoleTags(bowlingSquad, bw.playerId);
                  const hasWdOrNb = (bw.wides ?? 0) > 0 || (bw.noBalls ?? 0) > 0;
                  return (
                    <tr
                      key={bw.playerId}
                      className={`hover:bg-slate-50 transition ${bw.isActive ? 'bg-sky-50/60' : ''}`}
                    >
                      <td className="py-2.5 pl-4 pr-2 align-top">
                        <div className="text-[13px] sm:text-sm font-semibold text-slate-900">
                          <span>
                            {resolveSafeBowlerName(bw)}
                            {roleTag}
                          </span>
                          {bw.isActive && (
                            <span className="ml-1.5 text-[10px] font-bold text-emerald-600">
                              Bowling
                            </span>
                          )}
                        </div>
                        {hasWdOrNb && (
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                            wd {bw.wides ?? 0}, nb {bw.noBalls ?? 0}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-700">
                        {bw.overs || (bw as any).oversBowled || '0.0'}
                      </td>
                      <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-500">
                        {bw.maidens ?? 0}
                      </td>
                      <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-700">
                        {bw.runs ?? 0}
                      </td>
                      <td className="py-2.5 px-2 text-right align-top text-[13px] sm:text-sm font-bold font-mono tabular-nums text-[#06529A]">
                        {bw.wickets ?? 0}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-600">
                        {(Number(bw.economy) || 0).toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. FALL OF WICKETS & 5. PARTNERSHIPS (All on the same single page) */}
      <div className="bg-white border-t-8 border-[#F3F5F8] grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Fall of Wickets */}
        <div>
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
            <h5 className="text-xs font-bold text-[#1D63DC]">Fall of Wickets</h5>
          </div>
          {innings.fallOfWickets && innings.fallOfWickets.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 bg-white">
                  <th className="py-2 pl-4 pr-2">Batter</th>
                  <th className="py-2 px-2 text-right">Score</th>
                  <th className="py-2 pl-2 pr-4 text-right">Overs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {innings.fallOfWickets.map((fow) => (
                  <tr key={fow.wicketNumber} className="text-xs hover:bg-slate-50">
                    <td className="py-2 pl-4 pr-2 font-medium text-slate-800 truncate max-w-[180px]">
                      {fow.playerName}
                    </td>
                    <td className="py-2 px-2 text-right font-bold font-mono tabular-nums text-slate-900">
                      {fow.teamScore}-{fow.wicketNumber}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums text-slate-500">
                      {fow.overs}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-500 p-4">No wickets fallen in this innings.</p>
          )}
        </div>

        {/* Partnerships */}
        <div>
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
            <h5 className="text-xs font-bold text-[#1D63DC]">Partnerships</h5>
          </div>
          {innings.partnerships && innings.partnerships.length > 0 ? (
            <div className="divide-y divide-slate-200/70">
              {innings.partnerships.map((p, idx) => {
                const widthPct = Math.max(
                  12,
                  Math.round(((p.runs || 0) / maxPartnershipRuns) * 100)
                );
                return (
                  <div key={idx} className="px-4 py-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {p.isCurrent ? 'Current Partnership' : getOrdinalWicketLabel(idx)}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {p.runs} ({p.balls})
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 truncate">
                        {p.batter1Name}
                      </span>
                      <span className="font-medium text-slate-800 truncate text-right">
                        {p.batter2Name}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          p.isCurrent ? 'bg-emerald-500' : 'bg-[#06529A]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 p-4">No partnerships recorded yet.</p>
          )}
        </div>
      </div>

      {/* Match Result / Toss Footer */}
      {(match.result?.summaryText || match.toss || match.result?.playerOfTheMatchName) && (
        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="font-semibold text-slate-900">
            {match.result?.summaryText || match.statusNote || 'Match Scorecard'}
            {match.result?.playerOfTheMatchName && (
              <span className="ml-2 text-amber-700 font-bold">
                · POTM: {match.result.playerOfTheMatchName}
                {match.result.playerOfTheMatchPerformance ? ` (${match.result.playerOfTheMatchPerformance})` : ''}
              </span>
            )}
          </div>
          {match.toss && (
            <div className="text-slate-500">
              Toss: {match.toss.winnerTeamName} opt to {match.toss.decision.toLowerCase()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ScorecardView: React.FC<ScorecardViewProps> = ({
  match,
  showHeader = true,
  showShareButton = true,
  hideSponsorSlot = false,
  initialTab = 'scorecard',
  initialInningsScope = 'all',
}) => {
  const analytics1 = useMemo(
    () => (match ? computeInningsAnalytics(match, 1) : undefined),
    [match]
  );
  const analytics2 = useMemo(
    () => (match && match.innings2 ? computeInningsAnalytics(match, 2) : undefined),
    [match]
  );

  const hasInn2Activity = Boolean(
    analytics2 &&
      ((analytics2.innings.totalRuns ?? 0) > 0 ||
        (analytics2.innings.wickets ?? 0) > 0 ||
        (analytics2.innings.batsmen || []).length > 0 ||
        (analytics2.innings.bowlers || []).length > 0)
  );

  // Default to ONE team's complete scorecard at a time (active innings)
  const [selectedInnings, setSelectedInnings] = useState<1 | 2>(() => {
    if (initialInningsScope === 2 && analytics2) return 2;
    if (initialInningsScope === 1) return 1;
    return hasInn2Activity ? 2 : 1;
  });

  useEffect(() => {
    if (initialInningsScope === 1 || initialInningsScope === 2) {
      setSelectedInnings(initialInningsScope);
    } else if (hasInn2Activity && selectedInnings !== 2) {
      // Keep user's manual selection once changed; only switch automatically if match transitions to 2nd innings and user hasn't clicked
    }
  }, [initialInningsScope, hasInn2Activity]);

  const [activeSubTab, setActiveSubTab] = useState<'scorecard' | 'overs' | 'info'>(initialTab);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [quickExportBusy, setQuickExportBusy] = useState<'pdf' | 'image' | null>(null);

  if (!match) {
    return (
      <div className="p-8 text-center bg-[#0B111E] border border-slate-800 rounded-xl">
        <p className="text-slate-400 text-sm">Scorecard unavailable for this match.</p>
      </div>
    );
  }

  if (!analytics1 && !analytics2) {
    return (
      <div className="p-8 text-center bg-[#0B111E] border border-slate-800 rounded-xl">
        <p className="text-slate-400 text-sm">Innings data not yet available for this match.</p>
      </div>
    );
  }

  const teamAName = match.teamA?.teamName || (match.teamA as any)?.name || 'Team A';
  const teamBName = match.teamB?.teamName || (match.teamB as any)?.name || 'Team B';
  const teamAShort = match.teamA?.shortName || teamAName.slice(0, 4).toUpperCase();
  const teamBShort = match.teamB?.shortName || teamBName.slice(0, 4).toUpperCase();

  const activeAnalytics =
    selectedInnings === 2 && analytics2 ? analytics2 : analytics1 || analytics2!;
  const activeInningsLabel = activeAnalytics.inningsNumber === 1 ? '1st Inn' : '2nd Inn';
  const activeSquad =
    activeAnalytics.innings.battingTeamId === match.teamA?.teamId
      ? match.teamA
      : activeAnalytics.innings.battingTeamId === match.teamB?.teamId
      ? match.teamB
      : activeAnalytics.inningsNumber === 1
      ? match.teamA
      : match.teamB;

  const metaLine = [
    match.tournamentName || match.boardName || match.competitionName,
    match.format ? `${match.format} · ${match.totalOvers} Ov` : `${match.totalOvers} Ov`,
    match.venue,
    match.date,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleQuickPdfDownload = async () => {
    setQuickExportBusy('pdf');
    try {
      const { blob, filename } = await generateScorecardPdfBlob(match);
      triggerBlobDownload(blob, filename);
    } finally {
      setQuickExportBusy(null);
    }
  };

  const handleQuickImageDownload = async () => {
    setQuickExportBusy('image');
    try {
      const { blob, filename } = await generateScorecardImageBlob(match);
      triggerBlobDownload(blob, filename);
    } finally {
      setQuickExportBusy(null);
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800/80 shadow-xl bg-[#F3F5F8]">
      {/* DARK NAVY MATCH HEADER + UNDERLINE SUB-TABS (Matching Screenshot) */}
      <div className="bg-[#0B192E] text-white">
        {showHeader && (
          <>
            {/* Top Match Title + Export Actions */}
            <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  {match.matchTitle || `${teamAShort} vs ${teamBShort}`}
                  <span className="ml-2 text-[11px] font-semibold text-slate-400">
                    {match.status === 'Completed' ? 'Final' : match.status}
                  </span>
                </div>
                {metaLine && (
                  <div className="text-[11px] text-slate-400 truncate">{metaLine}</div>
                )}
              </div>

              {showShareButton && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={quickExportBusy !== null}
                    onClick={handleQuickPdfDownload}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1 whitespace-nowrap transition disabled:opacity-60"
                    title="Download Scorecard PDF"
                  >
                    {quickExportBusy === 'pdf' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5 text-rose-400" />
                    )}
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={quickExportBusy !== null}
                    onClick={handleQuickImageDownload}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1 whitespace-nowrap transition disabled:opacity-60"
                    title="Download Scorecard Image"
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
                    className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1 whitespace-nowrap transition"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              )}
            </div>

            {/* Sub-Tabs Strip inside Header (Scorecard, Overs, Playing XI) */}
            <div className="px-4 flex items-center gap-6 border-b border-white/10">
              {[
                { id: 'scorecard' as const, label: 'Scorecard' },
                { id: 'overs' as const, label: 'Overs' },
                { id: 'info' as const, label: 'Playing XI' },
              ].map((tab) => {
                const active = activeSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSubTab(tab.id)}
                    className={`min-h-[40px] py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition relative ${
                      active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#EF4444] rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Team Hero Score Row (Matching Screenshot: Crest + NZ 1st Inn + 378-6 141.5 | Innings/CRR) */}
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest
                  squad={activeSquad}
                  fallbackName={activeAnalytics.battingTeamName}
                  accentClass="bg-[#06529A]/40 border-sky-400/40 text-sky-200"
                />
                <div className="min-w-0">
                  <div className="text-xs text-slate-300 font-semibold flex items-center gap-1.5">
                    <span className="font-bold text-white">{activeAnalytics.battingShortName}</span>
                    <span>{activeInningsLabel}</span>
                  </div>
                  <div className="flex items-baseline gap-2 font-mono tabular-nums mt-0.5">
                    <span className="text-2xl font-black text-white leading-none">
                      {activeAnalytics.innings.totalRuns ?? 0}-{activeAnalytics.innings.wickets ?? 0}
                    </span>
                    <span className="text-xs font-semibold text-slate-300">
                      {activeAnalytics.innings.oversBowled || '0.0'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  CRR
                </div>
                <div className="text-xl font-black font-mono tabular-nums text-amber-300 leading-tight">
                  {activeAnalytics.runRate}
                </div>
              </div>
            </div>
          </>
        )}

        {!showHeader && (
          <div className="px-4 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-6">
              {[
                { id: 'scorecard' as const, label: 'Scorecard' },
                { id: 'overs' as const, label: 'Overs' },
                { id: 'info' as const, label: 'Playing XI' },
              ].map((tab) => {
                const active = activeSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSubTab(tab.id)}
                    className={`min-h-[40px] py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition relative ${
                      active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#EF4444] rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            {showShareButton && (
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="min-h-[32px] px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1 whitespace-nowrap transition"
              >
                <Share2 className="w-3 h-3" />
                <span>PDF / Image</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* TWO-TEAM INNINGS SWITCHER (1 Team Complete Scorecard per Page) */}
      {(activeSubTab === 'scorecard' || activeSubTab === 'overs') && (
        <div className="px-3.5 pt-3 pb-2 bg-[#F3F5F8] border-b border-slate-200/70">
          <div className="grid grid-cols-2 gap-2.5">
            {analytics1 && (
              <button
                type="button"
                onClick={() => setSelectedInnings(1)}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 border ${
                  selectedInnings === 1
                    ? 'bg-[#06529A] border-[#06529A] text-white shadow-sm'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{analytics1.battingShortName} 1st Inn</span>
                <span className="font-mono tabular-nums opacity-90">
                  {analytics1.innings.totalRuns ?? 0}-{analytics1.innings.wickets ?? 0}
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={!analytics2}
              onClick={() => analytics2 && setSelectedInnings(2)}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 border ${
                selectedInnings === 2 && analytics2
                  ? 'bg-[#06529A] border-[#06529A] text-white shadow-sm'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-55'
              }`}
            >
              <span className="truncate">
                {(analytics2?.battingShortName || teamBShort)} 2nd Inn
              </span>
              <span className="font-mono tabular-nums opacity-90">
                {analytics2 && hasInn2Activity
                  ? `${analytics2.innings.totalRuns ?? 0}-${analytics2.innings.wickets ?? 0}`
                  : 'Yet to Bat'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: SINGLE-TEAM COMPLETE ORGANIZED SCORECARD */}
      {activeSubTab === 'scorecard' && (
        <SingleTeamScorecardSheet match={match} analytics={activeAnalytics} />
      )}

      {/* TAB 2: SELECTED TEAM OVERS TIMELINE */}
      {activeSubTab === 'overs' && (
        <div className="bg-white">
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800">
              {activeAnalytics.battingTeamName} ({activeInningsLabel}) Overs
            </h4>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {activeAnalytics.overSummaries.length}{' '}
              {activeAnalytics.overSummaries.length === 1 ? 'Ov' : 'Overs'}
            </span>
          </div>

          {activeAnalytics.overSummaries.length > 0 ? (
            <div className="divide-y divide-slate-200">
              {[...activeAnalytics.overSummaries].reverse().map((ov) => (
                <div
                  key={ov.overNumber}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <span className="font-mono tabular-nums text-xs font-bold text-[#06529A] min-w-[52px]">
                      Ov {ov.overNumber}
                    </span>
                    <div className="text-xs">
                      <span className="font-semibold text-slate-900">{ov.bowlerName}</span>
                      <span className="text-slate-500 font-mono tabular-nums ml-2">
                        {ov.runsInOver} runs
                        {ov.wicketsInOver > 0 ? ` · ${ov.wicketsInOver}W` : ''} ·{' '}
                        <strong className="text-slate-900">
                          {ov.cumulativeScore.replace('/', '-')}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {ov.deliveries.map((d, dIdx) => {
                      const formatted = formatDeliveryBadge(d, {
                        widePenalty: match.rules?.wideRuns || 1,
                        noBallPenalty: match.rules?.noBallRuns || 1,
                      });
                      return (
                        <span
                          key={d.id || dIdx}
                          className={`min-w-7 h-7 px-2 rounded-full flex items-center justify-center text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
                            formatted.kind === 'wicket'
                              ? 'bg-[#EF233C] text-white'
                              : formatted.kind === 'six'
                              ? 'bg-[#EC0068] text-white'
                              : formatted.kind === 'four'
                              ? 'bg-[#0288D1] text-white'
                              : formatted.kind === 'wide' || formatted.kind === 'noball' || formatted.kind === 'bye' || formatted.kind === 'legbye'
                              ? 'bg-[#FFB300] text-slate-950'
                              : formatted.kind === 'dot'
                              ? 'bg-slate-200 text-slate-600'
                              : 'bg-slate-700 text-white'
                          }`}
                          title={formatted.tooltip}
                        >
                          {formatted.label === '•' ? '0' : formatted.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">
              Over-by-over deliveries will appear once the innings starts.
            </p>
          )}
        </div>
      )}

      {/* TAB 3: PLAYING XI & MATCH INFO */}
      {activeSubTab === 'info' && (
        <div className="p-3.5 space-y-3 bg-[#F3F5F8] text-slate-900">
          <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Match Info
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Venue: <strong className="text-slate-900">{match.venue || 'Cricket Ground'}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-mono tabular-nums">
                  {match.date || 'Scheduled'} {match.time ? `· ${match.time}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Format: <strong className="text-slate-900">{match.format}</strong> ({match.totalOvers}{' '}
                  Ov · {match.ballType})
                </span>
              </div>
              {match.toss && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Users className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Toss: <strong className="text-slate-900">{match.toss.winnerTeamName}</strong> opt to{' '}
                    {match.toss.decision.toLowerCase()}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { label: teamAName, squad: match.teamA },
              { label: teamBName, squad: match.teamB },
            ].map(({ label, squad }, idx) => {
              const playerIds =
                squad?.playingXI && squad.playingXI.length > 0
                  ? squad.playingXI
                  : squad?.squadPlayerIds || [];
              return (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200">
                    <h4 className="text-xs font-bold text-slate-900">
                      {label} · Playing XI
                    </h4>
                  </div>
                  {playerIds.length > 0 ? (
                    <div className="divide-y divide-slate-200/80 px-4">
                      {playerIds.map((pid, pIdx) => {
                        const roles: string[] = [];
                        if (squad?.captainId === pid) roles.push('c');
                        if (squad?.wicketkeeperId === pid) roles.push('wk');
                        const snapRole =
                          squad?.playerSnapshots?.[pid]?.primaryRole ||
                          squad?.playerSnapshots?.[pid]?.role;
                        return (
                          <div
                            key={pid}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="text-slate-800 font-medium">
                              <span className="font-mono tabular-nums text-slate-400 mr-2">
                                {pIdx + 1}.
                              </span>
                              {resolveSquadPlayerName(squad, pid)}
                              {roles.length > 0 && (
                                <span className="ml-1.5 text-[#06529A] font-bold">
                                  ({roles.join(' & ')})
                                </span>
                              )}
                            </span>
                            {snapRole && (
                              <span className="text-[11px] text-slate-500 shrink-0">{snapRole}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 p-4">Playing XI not announced yet.</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Scorecard Sponsor Placement */}
      {!hideSponsorSlot && (
        <div className="p-3 bg-[#F3F5F8] border-t border-slate-200">
          <SponsorAdSlot
            placement="scorecard"
            variant="compact_strip"
            tournamentId={match.tournamentId}
            matchId={match.id}
          />
        </div>
      )}

      {/* Share / PDF / Image Modal */}
      {showShareButton && (
        <ShareScorecardModal
          match={match}
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
        />
      )}
    </div>
  );
};
