import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CricketMatch, MatchSquad } from '../types';
import {
  Award,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Share2,
  Shield,
  Users,
} from 'lucide-react';
import { SponsorAdSlot } from './sponsors/SponsorAdSlot';
import { formatDeliveryBadge } from '../utils/deliveryNotation';
import {
  computeInningsAnalytics,
  formatDismissalLine,
  InningsAnalytics,
  resolveSafeBatterName,
  resolveSafeBowlerName,
  resolveSquadPlayerName,
} from '../utils/scorecardShare';
import { shareOrDownloadScorecardImage } from '../utils/scorecardCapture';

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
        crossOrigin="anonymous"
        onError={() => setImgBroken(true)}
        className="w-10 h-10 rounded-xl object-cover bg-slate-950 border border-white/15 shrink-0"
      />
    );
  }

  return (
    <div
      className={`w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-black tracking-tight shrink-0 ${accentClass}`}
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
    battingShortName,
    runRate,
    target,
    runsNeeded,
    ballsRemaining,
    requiredRunRate,
    battedBatsmen,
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
    innings.isCompleted || match.status === 'Completed' ? 'Did not bat' : 'Yet to bat';

  const ex = innings.extras || {
    byes: 0,
    legByes: 0,
    wides: 0,
    noBalls: 0,
    penalty: 0,
    total: 0,
  };

  const notOutCount = battedBatsmen.filter(
    (b) => !b.isOut && b.dismissal?.type !== 'Retired Hurt'
  ).length;

  return (
    <div className="bg-[#0B111E] text-slate-100">
      {/* Innings Banner */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#0F172A] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm sm:text-base font-bold text-white tracking-tight">
              {battingTeamName}
            </h4>
            <span className="text-xs text-slate-400">
              {inningsNumber === 1 ? '1st Innings' : '2nd Innings'}
            </span>
          </div>
          <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>CRR {runRate}</span>
            {inningsNumber === 2 && target ? <span>· Target {target}</span> : null}
            {inningsNumber === 2 &&
            requiredRunRate &&
            runsNeeded !== undefined &&
            runsNeeded > 0 &&
            ballsRemaining !== undefined ? (
              <span className="text-amber-300">
                · Need {runsNeeded} ({ballsRemaining}b) · RRR {requiredRunRate}
              </span>
            ) : null}
            {notOutCount > 0 && (
              <span className="font-sans text-emerald-400">
                · {notOutCount} not out
              </span>
            )}
          </div>
        </div>

        <div className="text-right shrink-0 font-mono tabular-nums">
          <div className="text-xl sm:text-2xl font-black text-white leading-none">
            {innings.totalRuns ?? 0}
            <span className="text-slate-400 font-bold">/</span>
            {innings.wickets ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {innings.oversBowled || '0.0'} / {innings.maxOvers || match.totalOvers} ov
          </div>
        </div>
      </div>

      {/* 1. BATTING TABLE */}
      <div>
        <div className="overflow-x-auto" data-capture-expand="true">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0E1626] border-b border-slate-800 text-xs font-semibold text-slate-400">
                <th className="py-2.5 pl-4 sm:pl-5 pr-3">Batter</th>
                <th className="py-2.5 px-2 text-right w-11 text-slate-200">R</th>
                <th className="py-2.5 px-2 text-right w-11">B</th>
                <th className="py-2.5 px-2 text-right w-10">4s</th>
                <th className="py-2.5 px-2 text-right w-10">6s</th>
                <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right w-16">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/75">
              {battedBatsmen.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-xs text-slate-400">
                    {innings.manualTargetOnly ||
                    (innings.isCompleted && (innings.balls?.length || 0) === 0 && (innings.totalRuns || 0) > 0)
                      ? `1st innings was not scored ball-by-ball. Target set manually at ${(innings.totalRuns ?? 0) + 1} runs (${innings.totalRuns ?? 0}/${innings.wickets ?? 0} in ${innings.oversBowled || '0.0'} ov).`
                      : 'No batters have batted in this innings yet.'}
                  </td>
                </tr>
              ) : (
                battedBatsmen.map((b) => {
                  const roleTag = getPlayerRoleTags(battingSquad, b.playerId);
                  const isRetiredHurt = !b.isOut && b.dismissal?.type === 'Retired Hurt';
                  const isNotOut = !b.isOut && !isRetiredHurt;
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
                    : isRetiredHurt
                    ? 'retired hurt'
                    : 'not out';
                  const isRowExpanded = expandedBatterId === b.playerId;
                  const boundaryRuns = (b.fours ?? 0) * 4 + (b.sixes ?? 0) * 6;
                  const runningRuns = Math.max(0, (b.runs ?? 0) - boundaryRuns);

                  return (
                    <React.Fragment key={b.playerId}>
                      <tr
                        onClick={() =>
                          setExpandedBatterId(isRowExpanded ? null : b.playerId)
                        }
                        className={`cursor-pointer transition-colors ${
                          isNotOut
                            ? 'bg-emerald-500/[0.11] hover:bg-emerald-500/[0.16]'
                            : isRetiredHurt
                            ? 'bg-amber-500/[0.08] hover:bg-amber-500/[0.12]'
                            : 'bg-[#0B111E] hover:bg-slate-900/80'
                        }`}
                      >
                        <td className="py-3 pl-4 sm:pl-5 pr-3 align-middle">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span
                              className={`text-sm leading-snug ${
                                isNotOut
                                  ? 'font-bold text-white'
                                  : isRetiredHurt
                                  ? 'font-semibold text-amber-100'
                                  : 'font-medium text-slate-300'
                              }`}
                            >
                              {resolveSafeBatterName(b)}
                              {roleTag && (
                                <span className="font-normal text-slate-400">{roleTag}</span>
                              )}
                              {isNotOut && (
                                <span className="ml-1 text-emerald-300 font-black">*</span>
                              )}
                            </span>

                            {isNotOut && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold tracking-wide text-emerald-200 leading-none">
                                not out
                              </span>
                            )}
                            {isRetiredHurt && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold tracking-wide text-amber-200 leading-none">
                                retired hurt
                              </span>
                            )}
                          </div>

                          {b.isOut && (
                            <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                              {dismissalText}
                            </div>
                          )}
                        </td>

                        <td
                          className={`py-3 px-2 text-right align-middle text-sm font-mono tabular-nums ${
                            isNotOut
                              ? 'font-black text-white'
                              : isRetiredHurt
                              ? 'font-bold text-amber-100'
                              : 'font-semibold text-slate-200'
                          }`}
                        >
                          {b.runs ?? 0}
                        </td>
                        <td
                          className={`py-3 px-2 text-right align-middle text-xs sm:text-sm font-mono tabular-nums ${
                            isNotOut ? 'text-emerald-100/90' : 'text-slate-400'
                          }`}
                        >
                          {b.balls ?? 0}
                        </td>
                        <td
                          className={`py-3 px-2 text-right align-middle text-xs sm:text-sm font-mono tabular-nums ${
                            isNotOut ? 'text-slate-200' : 'text-slate-400'
                          }`}
                        >
                          {b.fours ?? 0}
                        </td>
                        <td
                          className={`py-3 px-2 text-right align-middle text-xs sm:text-sm font-mono tabular-nums ${
                            isNotOut ? 'text-slate-200' : 'text-slate-400'
                          }`}
                        >
                          {b.sixes ?? 0}
                        </td>
                        <td
                          className={`py-3 pl-2 pr-4 sm:pr-5 text-right align-middle text-xs sm:text-sm font-mono tabular-nums ${
                            isNotOut ? 'text-emerald-200 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{(Number(b.strikeRate) || 0).toFixed(1)}</span>
                            <span data-capture-ignore="true" className="inline-flex">
                              {isRowExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                              )}
                            </span>
                          </span>
                        </td>
                      </tr>

                      {isRowExpanded && (
                        <tr className="bg-[#0F172A]">
                          <td
                            colSpan={6}
                            className="px-4 sm:px-5 py-2.5 text-xs text-slate-400 font-mono tabular-nums"
                          >
                            Boundaries:{' '}
                            <strong className="text-slate-100">{boundaryRuns}</strong> runs (
                            {(b.runs ?? 0) > 0
                              ? Math.round((boundaryRuns / (b.runs || 1)) * 100)
                              : 0}
                            %) · Running:{' '}
                            <strong className="text-slate-100">{runningRuns}</strong> runs
                            {isNotOut ? ' · Currently unbeaten' : ''}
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
        <div className="bg-[#0E1626] border-t border-slate-800 divide-y divide-slate-800/80">
          <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-300">Extras</span>
            <span className="font-mono tabular-nums text-slate-400">
              <strong className="text-white font-bold mr-2">{ex.total ?? 0}</strong>
              (b {ex.byes ?? 0}, lb {ex.legByes ?? 0}, w {ex.wides ?? 0}, nb {ex.noBalls ?? 0}, p{' '}
              {ex.penalty ?? 0})
            </span>
          </div>

          <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-sm bg-[#0F172A]">
            <span className="font-bold text-white">Total</span>
            <span className="font-mono tabular-nums font-bold text-emerald-300">
              {innings.totalRuns ?? 0}/{innings.wickets ?? 0}
              <span className="ml-2 text-xs font-normal text-slate-400">
                ({innings.oversBowled || '0.0'} ov · CRR {runRate})
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. DID NOT BAT / YET TO BAT (Clean International Style) */}
      {didNotBat.length > 0 && (
        <div className="px-4 sm:px-5 py-3.5 bg-[#0B111E] border-t border-slate-800">
          <div className="text-xs leading-relaxed text-slate-300">
            <span className="font-bold text-slate-200 mr-2">{didNotBatTitle}:</span>
            <span className="text-slate-400">
              {didNotBat
                .map((p) => `${p.name}${p.roleTag ? ` (${p.roleTag})` : ''}`)
                .join(', ')}
            </span>
          </div>
        </div>
      )}

      {/* 3. BOWLING TABLE */}
      <div className="border-t border-slate-800">
        <div className="px-4 sm:px-5 py-2.5 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between">
          <h5 className="text-xs font-bold text-slate-200">Bowling</h5>
          <span className="text-xs text-slate-400">{bowlingSquad?.shortName || battingShortName}</span>
        </div>
        <div className="overflow-x-auto" data-capture-expand="true">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0E1626] border-b border-slate-800 text-xs font-semibold text-slate-400">
                <th className="py-2.5 pl-4 sm:pl-5 pr-3">Bowler</th>
                <th className="py-2.5 px-2 text-right w-11">O</th>
                <th className="py-2.5 px-2 text-right w-10">M</th>
                <th className="py-2.5 px-2 text-right w-10">R</th>
                <th className="py-2.5 px-2 text-right w-10 text-slate-200">W</th>
                <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right w-16">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/75">
              {(innings.bowlers || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 px-4 text-center text-xs text-slate-400">
                    No bowlers recorded in this innings yet.
                  </td>
                </tr>
              ) : (
                (innings.bowlers || []).map((bw) => {
                  const roleTag = getPlayerRoleTags(bowlingSquad, bw.playerId);
                  const hasWdOrNb = (bw.wides ?? 0) > 0 || (bw.noBalls ?? 0) > 0;
                  const wickets = bw.wickets ?? 0;
                  return (
                    <tr
                      key={bw.playerId}
                      className={`transition-colors ${
                        bw.isActive ? 'bg-sky-500/[0.08]' : 'bg-[#0B111E]'
                      }`}
                    >
                      <td className="py-2.5 pl-4 sm:pl-5 pr-3 align-middle">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <span className="text-sm font-medium text-slate-100">
                            {resolveSafeBowlerName(bw)}
                            {roleTag && (
                              <span className="font-normal text-slate-400">{roleTag}</span>
                            )}
                          </span>
                          {bw.isActive && (
                            <span className="text-[11px] font-semibold text-sky-300">
                              bowling
                            </span>
                          )}
                        </div>
                        {hasWdOrNb && (
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                            wd {bw.wides ?? 0}, nb {bw.noBalls ?? 0}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right align-middle text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                        {bw.overs || (bw as any).oversBowled || '0.0'}
                      </td>
                      <td className="py-2.5 px-2 text-right align-middle text-xs sm:text-sm font-mono tabular-nums text-slate-400">
                        {bw.maidens ?? 0}
                      </td>
                      <td className="py-2.5 px-2 text-right align-middle text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                        {bw.runs ?? 0}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right align-middle text-sm font-mono tabular-nums ${
                          wickets > 0 ? 'font-black text-emerald-300' : 'font-semibold text-slate-400'
                        }`}
                      >
                        {wickets}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 sm:pr-5 text-right align-middle text-xs sm:text-sm font-mono tabular-nums text-slate-400">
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

      {/* 4. FALL OF WICKETS & 5. PARTNERSHIPS */}
      {((innings.fallOfWickets && innings.fallOfWickets.length > 0) ||
        (innings.partnerships && innings.partnerships.length > 0)) && (
        <div className="border-t border-slate-800 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* Fall of Wickets */}
          <div>
            <div className="px-4 sm:px-5 py-2.5 bg-[#0F172A] border-b border-slate-800">
              <h5 className="text-xs font-bold text-slate-200">Fall of wickets</h5>
            </div>
            {innings.fallOfWickets && innings.fallOfWickets.length > 0 ? (
              <div className="px-4 sm:px-5 py-3 text-xs leading-relaxed text-slate-300">
                {innings.fallOfWickets.map((fow, idx) => (
                  <span key={fow.wicketNumber} className="inline-block mr-3 mb-1.5">
                    <strong className="font-mono tabular-nums text-white">
                      {fow.teamScore}-{fow.wicketNumber}
                    </strong>{' '}
                    <span className="text-slate-300">({fow.playerName},</span>{' '}
                    <span className="font-mono tabular-nums text-slate-400">{fow.overs} ov)</span>
                    {idx < innings.fallOfWickets.length - 1 ? (
                      <span className="text-slate-600 ml-1">,</span>
                    ) : null}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-4 sm:px-5">No wickets fallen.</p>
            )}
          </div>

          {/* Partnerships */}
          <div>
            <div className="px-4 sm:px-5 py-2.5 bg-[#0F172A] border-b border-slate-800">
              <h5 className="text-xs font-bold text-slate-200">Partnerships</h5>
            </div>
            {innings.partnerships && innings.partnerships.length > 0 ? (
              <div className="divide-y divide-slate-800/75">
                {innings.partnerships.map((p, idx) => {
                  const widthPct = Math.max(
                    10,
                    Math.round(((p.runs || 0) / maxPartnershipRuns) * 100)
                  );
                  return (
                    <div key={idx} className="px-4 sm:px-5 py-2.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={p.isCurrent ? 'font-bold text-emerald-300' : 'text-slate-400'}>
                          {p.isCurrent ? 'Current partnership' : getOrdinalWicketLabel(idx)}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-white">
                          {p.runs} ({p.balls})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                        <span className="truncate">{p.batter1Name}</span>
                        <span className="truncate text-right">{p.batter2Name}</span>
                      </div>
                      <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            p.isCurrent ? 'bg-emerald-400' : 'bg-sky-400/80'
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-4 sm:px-5">No partnerships recorded yet.</p>
            )}
          </div>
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
  const scorecardCaptureRef = useRef<HTMLDivElement>(null);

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
        analytics2.battedBatsmen.length > 0 ||
        (analytics2.innings.bowlers || []).length > 0)
  );

  const [selectedInnings, setSelectedInnings] = useState<1 | 2>(() => {
    if (initialInningsScope === 2 && analytics2) return 2;
    if (initialInningsScope === 1) return 1;
    return hasInn2Activity ? 2 : 1;
  });

  useEffect(() => {
    if (initialInningsScope === 1 || initialInningsScope === 2) {
      setSelectedInnings(initialInningsScope);
    }
  }, [initialInningsScope]);

  const [activeSubTab, setActiveSubTab] = useState<'scorecard' | 'overs' | 'info'>(initialTab);
  const [captureBusy, setCaptureBusy] = useState(false);
  const [captureNotice, setCaptureNotice] = useState<'shared' | 'downloaded' | 'error' | null>(null);

  if (!match) {
    return (
      <div className="p-8 text-center bg-[#0B111E] border border-slate-800 rounded-2xl">
        <p className="text-slate-400 text-sm">Scorecard unavailable for this match.</p>
      </div>
    );
  }

  if (!analytics1 && !analytics2) {
    return (
      <div className="p-8 text-center bg-[#0B111E] border border-slate-800 rounded-2xl">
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

  const metaLine = [
    match.tournamentName || match.boardName || match.competitionName,
    match.format ? `${match.format} · ${match.totalOvers} ov` : `${match.totalOvers} ov`,
    match.venue,
    match.date,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleShareOrSaveImage = async () => {
    if (!scorecardCaptureRef.current || captureBusy) return;
    setCaptureBusy(true);
    setCaptureNotice(null);
    try {
      const outcome = await shareOrDownloadScorecardImage(scorecardCaptureRef.current, match);
      if (outcome === 'shared' || outcome === 'downloaded') {
        setCaptureNotice(outcome);
        window.setTimeout(() => setCaptureNotice(null), 2600);
      }
    } catch {
      setCaptureNotice('error');
      window.setTimeout(() => setCaptureNotice(null), 3000);
    } finally {
      setCaptureBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* CLEAN EXTERNAL CONTROLS BAR (Never appears in the captured scorecard image) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 bg-[#0F172A] border border-slate-800 rounded-xl">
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
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {showShareButton && (
          <button
            type="button"
            disabled={captureBusy}
            onClick={handleShareOrSaveImage}
            className="min-h-[40px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 text-xs font-bold flex items-center gap-2 whitespace-nowrap transition disabled:opacity-65 cursor-pointer"
          >
            {captureBusy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : captureNotice === 'downloaded' || captureNotice === 'shared' ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <Share2 className="w-4 h-4 shrink-0" />
            )}
            <span>
              {captureBusy
                ? 'Creating Image...'
                : captureNotice === 'downloaded'
                ? 'Image Saved'
                : captureNotice === 'shared'
                ? 'Shared'
                : captureNotice === 'error'
                ? 'Try Again'
                : 'Share / Save Image'}
            </span>
          </button>
        )}
      </div>

      {/* INNINGS SWITCHER (Outside captured screenshot) */}
      {(activeSubTab === 'scorecard' || activeSubTab === 'overs') && analytics1 && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSelectedInnings(1)}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 border whitespace-nowrap ${
              selectedInnings === 1
                ? 'bg-slate-100 border-slate-100 text-slate-950'
                : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <span className="truncate">{analytics1.battingShortName} 1st</span>
            <span className="font-mono tabular-nums font-bold">
              {analytics1.innings.totalRuns ?? 0}/{analytics1.innings.wickets ?? 0}
            </span>
          </button>

          <button
            type="button"
            disabled={!analytics2}
            onClick={() => analytics2 && setSelectedInnings(2)}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 border whitespace-nowrap ${
              selectedInnings === 2 && analytics2
                ? 'bg-slate-100 border-slate-100 text-slate-950'
                : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-700 disabled:opacity-50'
            }`}
          >
            <span className="truncate">
              {(analytics2?.battingShortName || teamBShort)} 2nd
            </span>
            <span className="font-mono tabular-nums font-bold">
              {analytics2 && hasInn2Activity
                ? `${analytics2.innings.totalRuns ?? 0}/${analytics2.innings.wickets ?? 0}`
                : 'Yet to bat'}
            </span>
          </button>
        </div>
      )}

      {/* EXACT FULL SCORECARD CAPTURE CONTAINER (Screenshot captures ONLY this card) */}
      <div
        ref={scorecardCaptureRef}
        data-theme-lock="dark"
        className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0B111E] text-slate-100 shadow-2xl"
      >
        {/* BROADCAST MATCH HEADER */}
        {showHeader && (
          <div className="bg-[#0D1628] border-b border-slate-800 px-4 sm:px-5 py-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                  {match.matchTitle || `${teamAShort} vs ${teamBShort}`}
                </h3>
                {metaLine && (
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{metaLine}</p>
                )}
              </div>
              <span
                className={`text-xs font-bold shrink-0 ${
                  match.status === 'Live'
                    ? 'text-rose-400'
                    : match.status === 'Completed'
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }`}
              >
                {match.status === 'Completed' ? 'Final' : match.status}
              </span>
            </div>

            {/* Dual-Innings Broadcast Score Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {analytics1 && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#0B111E] border border-slate-800/90">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamCrest
                      squad={
                        analytics1.innings.battingTeamId === match.teamB?.teamId
                          ? match.teamB
                          : match.teamA
                      }
                      fallbackName={analytics1.battingTeamName}
                      accentClass="bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-200 truncate">
                        {analytics1.battingTeamName}
                      </div>
                      <div className="text-[11px] text-slate-400">1st Innings</div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-lg font-black text-white leading-none">
                      {analytics1.innings.totalRuns ?? 0}/{analytics1.innings.wickets ?? 0}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      ({analytics1.innings.oversBowled || '0.0'})
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#0B111E] border border-slate-800/90">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TeamCrest
                    squad={
                      analytics2?.innings.battingTeamId === match.teamA?.teamId
                        ? match.teamA
                        : match.teamB
                    }
                    fallbackName={analytics2?.battingTeamName || teamBName}
                    accentClass="bg-sky-500/15 border-sky-500/30 text-sky-300"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 truncate">
                      {analytics2?.battingTeamName || teamBName}
                    </div>
                    <div className="text-[11px] text-slate-400">2nd Innings</div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-lg font-black text-white leading-none">
                    {analytics2 && hasInn2Activity
                      ? `${analytics2.innings.totalRuns ?? 0}/${analytics2.innings.wickets ?? 0}`
                      : '—'}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {analytics2 && hasInn2Activity
                      ? `(${analytics2.innings.oversBowled || '0.0'})`
                      : 'Yet to bat'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: FULL INTERNATIONAL SCORECARD */}
        {activeSubTab === 'scorecard' && (
          <SingleTeamScorecardSheet match={match} analytics={activeAnalytics} />
        )}

        {/* TAB 2: OVERS TIMELINE */}
        {activeSubTab === 'overs' && (
          <div className="bg-[#0B111E]">
            <div className="px-4 sm:px-5 py-3 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between">
              <h4 className="text-xs sm:text-sm font-bold text-white">
                {activeAnalytics.battingTeamName} · {activeInningsLabel} Overs
              </h4>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {activeAnalytics.overSummaries.length}{' '}
                {activeAnalytics.overSummaries.length === 1 ? 'ov' : 'overs'}
              </span>
            </div>

            {activeAnalytics.overSummaries.length > 0 ? (
              <div className="divide-y divide-slate-800/80">
                {[...activeAnalytics.overSummaries].reverse().map((ov) => (
                  <div
                    key={ov.overNumber}
                    className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center justify-between sm:justify-start gap-3">
                      <span className="font-mono tabular-nums text-xs font-bold text-sky-300 min-w-[52px]">
                        Ov {ov.overNumber}
                      </span>
                      <div className="text-xs">
                        <span className="font-semibold text-slate-100">{ov.bowlerName}</span>
                        <span className="text-slate-400 font-mono tabular-nums ml-2">
                          {ov.runsInOver} runs
                          {ov.wicketsInOver > 0 ? ` · ${ov.wicketsInOver}W` : ''} ·{' '}
                          <strong className="text-white">{ov.cumulativeScore}</strong>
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
                            className={`min-w-7 h-7 px-2 rounded-md flex items-center justify-center text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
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
                                ? 'bg-slate-800 text-slate-400'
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
              <p className="text-xs text-slate-400 py-8 text-center">
                Over-by-over deliveries will appear once the innings starts.
              </p>
            )}
          </div>
        )}

        {/* TAB 3: PLAYING XI & MATCH INFO */}
        {activeSubTab === 'info' && (
          <div className="p-4 sm:p-5 space-y-4 bg-[#0B111E]">
            <div className="p-4 bg-[#0F172A] border border-slate-800 rounded-xl space-y-2.5">
              <h4 className="text-xs font-bold text-slate-300">Match info</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Venue: <strong className="text-white">{match.venue || 'Cricket Ground'}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="font-mono tabular-nums">
                    {match.date || 'Scheduled'} {match.time ? `· ${match.time}` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Format: <strong className="text-white">{match.format}</strong> ({match.totalOvers}{' '}
                    ov · {match.ballType})
                  </span>
                </div>
                {match.toss && (
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>
                      Toss: <strong className="text-white">{match.toss.winnerTeamName}</strong> opt to{' '}
                      {match.toss.decision.toLowerCase()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                    className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-[#0E1626] border-b border-slate-800">
                      <h4 className="text-xs font-bold text-white">{label} · Playing XI</h4>
                    </div>
                    {playerIds.length > 0 ? (
                      <div className="divide-y divide-slate-800/75 px-4">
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
                              <span className="text-slate-200 font-medium">
                                <span className="font-mono tabular-nums text-slate-500 mr-2">
                                  {pIdx + 1}.
                                </span>
                                {resolveSquadPlayerName(squad, pid)}
                                {roles.length > 0 && (
                                  <span className="ml-1.5 text-emerald-300 font-bold">
                                    ({roles.join(' & ')})
                                  </span>
                                )}
                              </span>
                              {snapRole && (
                                <span className="text-[11px] text-slate-400 shrink-0">{snapRole}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 p-4">Playing XI not announced yet.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Result / Toss / POTM Footer inside Captured Image */}
        <div className="px-4 sm:px-5 py-3 bg-[#0D1628] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5 min-w-0">
            {(match.result?.summaryText || match.statusNote) && (
              <div className="font-bold text-emerald-300">
                {match.result?.summaryText || match.statusNote}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-400">
              {match.result?.playerOfTheMatchName && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Player of the Match: {match.result.playerOfTheMatchName}
                    {match.result.playerOfTheMatchPerformance
                      ? ` (${match.result.playerOfTheMatchPerformance})`
                      : ''}
                  </span>
                </span>
              )}
              {match.toss && (
                <span>
                  Toss: {match.toss.winnerTeamName} opt to {match.toss.decision.toLowerCase()}
                </span>
              )}
            </div>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">
            CricSphere
          </span>
        </div>
      </div>

      {/* Official Scorecard Sponsor Placement (kept outside screenshot capture) */}
      {!hideSponsorSlot && (
        <div className="pt-1">
          <SponsorAdSlot
            placement="scorecard"
            variant="compact_strip"
            tournamentId={match.tournamentId}
            matchId={match.id}
          />
        </div>
      )}
    </div>
  );
};
