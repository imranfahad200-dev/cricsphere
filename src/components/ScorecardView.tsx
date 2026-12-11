import React, { useMemo, useState } from 'react';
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
        className="w-10 h-10 rounded-full object-cover bg-slate-950 border border-slate-700/80 shrink-0"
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

const CrexInningsSection: React.FC<{
  match: CricketMatch;
  analytics: InningsAnalytics;
  sectionLabel: string;
  defaultExpanded?: boolean;
}> = ({ match, analytics, sectionLabel, defaultExpanded = true }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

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
    <section className="rounded-xl border border-slate-800 bg-[#0B111E] overflow-hidden shadow-lg">
      {/* CREX Innings Accordion Header Bar */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full px-4 py-3 bg-[#121C30] hover:bg-[#16223A] border-b border-slate-800 flex items-center justify-between gap-3 text-left transition min-h-[54px]"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-3 min-w-0">
          <TeamCrest
            squad={battingSquad}
            fallbackName={battingTeamName}
            accentClass={
              inningsNumber === 1
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : 'bg-sky-500/15 border-sky-500/35 text-sky-300'
            }
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">
              {battingTeamName}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>{sectionLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{battingShortName}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-base sm:text-lg font-black font-mono tabular-nums text-white leading-tight">
              {innings.totalRuns ?? 0}-{innings.wickets ?? 0}
              <span className="ml-1.5 text-xs font-semibold text-slate-400">
                ({innings.oversBowled || '0.0'})
              </span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400">
              CRR: <strong className="text-slate-200">{runRate}</strong>
              {inningsNumber === 2 && target ? ` · Target: ${target}` : ''}
              {inningsNumber === 2 &&
              requiredRunRate &&
              runsNeeded !== undefined &&
              runsNeeded > 0 &&
              ballsRemaining !== undefined
                ? ` · RRR: ${requiredRunRate}`
                : ''}
            </div>
          </div>
          <span className="text-slate-400">
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="divide-y divide-slate-800/80">
          {/* 1. BATTING TABLE (CREX Style: Batter + Dismissal subline | R | B | 4s | 6s | SR) */}
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F172A] border-b border-slate-800 text-[11px] font-bold text-slate-400">
                    <th className="py-2.5 pl-4 pr-2">Batter</th>
                    <th className="py-2.5 px-2 text-right w-11">R</th>
                    <th className="py-2.5 px-2 text-right w-11">B</th>
                    <th className="py-2.5 px-2 text-right w-11">4s</th>
                    <th className="py-2.5 px-2 text-right w-11">6s</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-16">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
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
                        ? b.dismissal?.description ||
                          (b.dismissal as any)?.text ||
                          (b.dismissal as any)?.howOut ||
                          'out'
                        : 'Not out';
                      return (
                        <tr
                          key={b.playerId}
                          className={`hover:bg-slate-800/35 transition ${
                            b.isStriker && !b.isOut ? 'bg-emerald-950/15' : ''
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-2 align-top">
                            <div className="text-xs sm:text-sm font-semibold text-white leading-snug">
                              <span>
                                {resolveSafeBatterName(b)}
                                {roleTag}
                              </span>
                              {!b.isOut && b.isStriker && (
                                <span className="ml-1 text-emerald-400 font-black">*</span>
                              )}
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 leading-snug ${
                                b.isOut ? 'text-slate-400' : 'text-emerald-400 font-medium'
                              }`}
                            >
                              {dismissalText}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-black font-mono tabular-nums text-white">
                            {b.runs ?? 0}
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                            {b.balls ?? 0}
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                            {b.fours ?? 0}
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                            {b.sixes ?? 0}
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                            {(Number(b.strikeRate) || 0).toFixed(1)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Extras & Total Rows (Exact CREX Format) */}
            <div className="bg-[#090F1B] border-t border-slate-800 divide-y divide-slate-800/70">
              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-300">Extras</span>
                <span className="font-mono tabular-nums text-slate-300">
                  <strong className="text-white font-bold mr-1.5">{ex.total ?? 0}</strong>
                  <span className="text-slate-400">
                    (b {ex.byes ?? 0}, lb {ex.legByes ?? 0}, w {ex.wides ?? 0}, nb{' '}
                    {ex.noBalls ?? 0}, p {ex.penalty ?? 0})
                  </span>
                </span>
              </div>

              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm bg-[#0D1526]">
                <span className="font-bold text-white">Total</span>
                <span className="font-mono tabular-nums font-black text-white">
                  {innings.totalRuns ?? 0}-{innings.wickets ?? 0}
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    ({innings.oversBowled || '0.0'} Ov, CRR: {runRate})
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* 2. DID NOT BAT / YET TO BAT (CREX Grid) */}
          {didNotBat.length > 0 && (
            <div className="p-4 bg-[#0B111E] space-y-2.5">
              <h5 className="text-xs font-bold text-slate-300 tracking-wide">
                {didNotBatTitle}
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {didNotBat.map((p) => {
                  const snapRole =
                    battingSquad?.playerSnapshots?.[p.playerId]?.primaryRole ||
                    battingSquad?.playerSnapshots?.[p.playerId]?.role;
                  const initials = p.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0] || '')
                    .join('')
                    .toUpperCase();
                  return (
                    <div
                      key={p.playerId}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-[#101829] border border-slate-800/80"
                    >
                      <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 flex items-center justify-center shrink-0">
                        {initials || 'P'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {p.name}
                          {p.roleTag ? ` (${p.roleTag})` : ''}
                        </div>
                        {snapRole && (
                          <div className="text-[10px] text-slate-400 truncate">{snapRole}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. BOWLING TABLE (Exact CREX Columns: Bowler | O | M | R | W | ER) */}
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F172A] border-b border-slate-800 text-[11px] font-bold text-slate-400">
                    <th className="py-2.5 pl-4 pr-2">Bowler</th>
                    <th className="py-2.5 px-2 text-right w-12">O</th>
                    <th className="py-2.5 px-2 text-right w-11">M</th>
                    <th className="py-2.5 px-2 text-right w-11">R</th>
                    <th className="py-2.5 px-2 text-right w-11 text-white">W</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-14">ER</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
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
                          className={`hover:bg-slate-800/35 transition ${
                            bw.isActive ? 'bg-emerald-950/15' : ''
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-2 align-top">
                            <div className="text-xs sm:text-sm font-semibold text-white">
                              <span>
                                {resolveSafeBowlerName(bw)}
                                {roleTag}
                              </span>
                              {bw.isActive && (
                                <span className="ml-1.5 text-[10px] font-bold text-emerald-400">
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
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                            {bw.overs || (bw as any).oversBowled || '0.0'}
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-400">
                            {bw.maidens ?? 0}
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
                            {bw.runs ?? 0}
                          </td>
                          <td className="py-2.5 px-2 text-right align-top text-xs sm:text-sm font-black font-mono tabular-nums text-emerald-400">
                            {bw.wickets ?? 0}
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right align-top text-xs sm:text-sm font-mono tabular-nums text-slate-300">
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

          {/* 4. FALL OF WICKETS (Exact CREX 3-Col Table: Batter | Score | Overs) & 5. PARTNERSHIPS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800/80">
            {/* Fall of Wickets */}
            <div>
              <div className="px-4 py-2.5 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between">
                <h5 className="text-xs font-bold text-slate-200">Fall of Wickets</h5>
              </div>
              {innings.fallOfWickets && innings.fallOfWickets.length > 0 ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/70 text-[11px] font-semibold text-slate-400 bg-[#0B111E]">
                      <th className="py-2 pl-4 pr-2">Batter</th>
                      <th className="py-2 px-2 text-right">Score</th>
                      <th className="py-2 pl-2 pr-4 text-right">Overs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {innings.fallOfWickets.map((fow) => (
                      <tr key={fow.wicketNumber} className="text-xs hover:bg-slate-800/25">
                        <td className="py-2 pl-4 pr-2 font-medium text-slate-200 truncate max-w-[180px]">
                          {fow.playerName}
                        </td>
                        <td className="py-2 px-2 text-right font-bold font-mono tabular-nums text-white">
                          {fow.teamScore}-{fow.wicketNumber}
                        </td>
                        <td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums text-slate-400">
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

            {/* Partnerships (CREX Dual-Batter Bar Format) */}
            <div>
              <div className="px-4 py-2.5 bg-[#0F172A] border-b border-slate-800 flex items-center justify-between">
                <h5 className="text-xs font-bold text-slate-200">Partnerships</h5>
              </div>
              {innings.partnerships && innings.partnerships.length > 0 ? (
                <div className="divide-y divide-slate-800/60">
                  {innings.partnerships.map((p, idx) => {
                    const widthPct = Math.max(
                      12,
                      Math.round(((p.runs || 0) / maxPartnershipRuns) * 100)
                    );
                    return (
                      <div key={idx} className="px-4 py-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-semibold text-slate-300">
                            {p.isCurrent ? 'Current Partnership' : getOrdinalWicketLabel(idx)}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-white">
                            {p.runs} ({p.balls})
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-200 truncate">
                            {p.batter1Name}
                          </span>
                          <span className="font-medium text-slate-200 truncate text-right">
                            {p.batter2Name}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              p.isCurrent ? 'bg-emerald-400' : 'bg-sky-500'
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
        </div>
      )}
    </section>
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
  const [inningsScope, setInningsScope] = useState<'all' | 1 | 2>(initialInningsScope);
  const [activeSubTab, setActiveSubTab] = useState<'scorecard' | 'overs' | 'info'>(initialTab);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [quickExportBusy, setQuickExportBusy] = useState<'pdf' | 'image' | null>(null);

  const analytics1 = useMemo(
    () => (match ? computeInningsAnalytics(match, 1) : undefined),
    [match]
  );
  const analytics2 = useMemo(
    () => (match && match.innings2 ? computeInningsAnalytics(match, 2) : undefined),
    [match]
  );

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

  const teamAInnings =
    match.innings1?.battingTeamId === match.teamB?.teamId && match.teamB?.teamId
      ? match.innings2
      : match.innings1;
  const teamBInnings =
    match.innings1?.battingTeamId === match.teamB?.teamId && match.teamB?.teamId
      ? match.innings1
      : match.innings2;

  const hasInn2Activity = Boolean(
    analytics2 &&
      ((analytics2.innings.totalRuns ?? 0) > 0 ||
        (analytics2.innings.wickets ?? 0) > 0 ||
        (analytics2.innings.batsmen || []).length > 0 ||
        (analytics2.innings.bowlers || []).length > 0)
  );

  const visibleInningsList: Array<{ analytics: InningsAnalytics; label: string }> = [];
  if (inningsScope === 'all') {
    if (analytics1) visibleInningsList.push({ analytics: analytics1, label: '1st Innings' });
    if (analytics2 && hasInn2Activity) {
      visibleInningsList.push({ analytics: analytics2, label: '2nd Innings' });
    }
  } else if (inningsScope === 1 && analytics1) {
    visibleInningsList.push({ analytics: analytics1, label: '1st Innings' });
  } else if (inningsScope === 2 && analytics2) {
    visibleInningsList.push({ analytics: analytics2, label: '2nd Innings' });
  } else if (analytics1) {
    visibleInningsList.push({ analytics: analytics1, label: '1st Innings' });
  }

  const metaLine = [
    match.tournamentName || match.boardName || match.competitionName,
    match.format ? `${match.format} · ${match.totalOvers} Ov` : `${match.totalOvers} Ov`,
    match.ballType,
    match.venue,
    match.date,
  ]
    .filter(Boolean)
    .join(' · ');

  const chaseSummary =
    match.currentInningsNumber === 2 &&
    !match.result?.summaryText &&
    analytics2?.runsNeeded !== undefined &&
    analytics2.ballsRemaining !== undefined &&
    analytics2.runsNeeded > 0
      ? `${analytics2.battingTeamName} need ${analytics2.runsNeeded} runs in ${analytics2.ballsRemaining} balls · RRR: ${analytics2.requiredRunRate}`
      : null;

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
    <div className="space-y-4">
      {/* CREX Match Header */}
      {showHeader && (
        <div className="rounded-xl bg-[#0B111E] border border-slate-800 overflow-hidden shadow-lg">
          {/* Top Context + PDF/Image Share Strip */}
          <div className="px-4 py-3 bg-[#10192D] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`font-black uppercase tracking-wider ${
                    match.status === 'Live' || match.status === 'Innings Break'
                      ? 'text-red-400'
                      : match.status === 'Completed'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  {match.status === 'Completed' ? 'Final' : match.status}
                </span>
                {metaLine && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400 truncate">{metaLine}</span>
                  </>
                )}
              </div>
              {match.matchTitle && (
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  {match.matchTitle}
                </h3>
              )}
            </div>

            {showShareButton && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={quickExportBusy !== null}
                  onClick={handleQuickPdfDownload}
                  className="min-h-[40px] px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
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
                  onClick={handleQuickImageDownload}
                  className="min-h-[40px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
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
                  className="min-h-[40px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
              </div>
            )}
          </div>

          {/* CREX Side-by-Side Teams Score Strip */}
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest
                  squad={match.teamA}
                  fallbackName={teamAName}
                  accentClass="bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{teamAName}</div>
                  <div className="text-[11px] font-mono text-slate-400">{teamAShort}</div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-white">
                  {teamAInnings ? `${teamAInnings.totalRuns ?? 0}-${teamAInnings.wickets ?? 0}` : '—'}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-400">
                  {teamAInnings ? `(${teamAInnings.oversBowled || '0.0'})` : 'Yet to bat'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest
                  squad={match.teamB}
                  fallbackName={teamBName}
                  accentClass="bg-sky-500/15 border-sky-500/30 text-sky-300"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{teamBName}</div>
                  <div className="text-[11px] font-mono text-slate-400">{teamBShort}</div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-emerald-400">
                  {teamBInnings ? `${teamBInnings.totalRuns ?? 0}-${teamBInnings.wickets ?? 0}` : '—'}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-400">
                  {teamBInnings ? `(${teamBInnings.oversBowled || '0.0'})` : 'Yet to bat'}
                </div>
              </div>
            </div>
          </div>

          {/* Match Status / Result / Toss Strip */}
          {(match.result?.summaryText || chaseSummary || match.statusNote || match.toss) && (
            <div className="px-4 py-2.5 bg-[#090F1B] border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold text-emerald-300">
                {match.result?.summaryText || chaseSummary || match.statusNote || 'Match scheduled'}
              </div>
              {match.toss && (
                <div className="text-slate-400">
                  Toss: {match.toss.winnerTeamName} opt to {match.toss.decision.toLowerCase()}
                </div>
              )}
            </div>
          )}

          {/* Player of the Match */}
          {match.result?.playerOfTheMatchName && (
            <div className="px-4 py-2.5 bg-amber-500/10 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <Award className="w-4 h-4 shrink-0" />
                <span>Player of the Match: {match.result.playerOfTheMatchName}</span>
              </div>
              {match.result.playerOfTheMatchPerformance && (
                <span className="font-mono tabular-nums text-amber-200/90">
                  {match.result.playerOfTheMatchPerformance}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* CREX Underline Sub-Tabs + Team Innings Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* CREX Primary Match Sub-Tabs */}
        <div className="flex items-center border-b border-slate-800 gap-6 px-1">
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
                className={`min-h-[42px] py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition relative ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Innings Filter Switcher + Quick Share */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#0B111E] border border-slate-800 rounded-lg flex-1 sm:flex-initial">
            <button
              type="button"
              onClick={() => setInningsScope('all')}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition ${
                inningsScope === 'all'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Innings
            </button>

            {analytics1 && (
              <button
                type="button"
                onClick={() => setInningsScope(1)}
                className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  inningsScope === 1
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{analytics1.battingShortName}</span>
                <span className="font-mono tabular-nums">
                  {analytics1.innings.totalRuns ?? 0}-{analytics1.innings.wickets ?? 0}
                </span>
              </button>
            )}

            {analytics2 && (
              <button
                type="button"
                onClick={() => setInningsScope(2)}
                className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  inningsScope === 2
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{analytics2.battingShortName}</span>
                <span className="font-mono tabular-nums">
                  {hasInn2Activity
                    ? `${analytics2.innings.totalRuns ?? 0}-${analytics2.innings.wickets ?? 0}`
                    : 'Yet to Bat'}
                </span>
              </button>
            )}
          </div>

          {!showHeader && showShareButton && (
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="min-h-[40px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>PDF / Image</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: FULL CREX SCORECARD */}
      {activeSubTab === 'scorecard' && (
        <div className="space-y-4">
          {visibleInningsList.map(({ analytics, label }) => (
            <CrexInningsSection
              key={analytics.inningsNumber}
              match={match}
              analytics={analytics}
              sectionLabel={label}
              defaultExpanded={true}
            />
          ))}

          {inningsScope === 'all' && !hasInn2Activity && (
            <div className="px-4 py-3 rounded-xl bg-[#0B111E] border border-slate-800 text-xs text-slate-400 flex items-center justify-between gap-2">
              <span className="font-bold text-slate-300">
                2nd Innings · {teamBName}
              </span>
              <span className="font-mono">Yet to Bat</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CREX OVERS TIMELINE */}
      {activeSubTab === 'overs' && (
        <div className="space-y-4">
          {visibleInningsList.map(({ analytics, label }) => (
            <div
              key={analytics.inningsNumber}
              className="bg-[#0B111E] border border-slate-800 rounded-xl overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#121C30] border-b border-slate-800 flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-white">
                  {label} · {analytics.battingTeamName} Overs
                </h4>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {analytics.overSummaries.length}{' '}
                  {analytics.overSummaries.length === 1 ? 'Ov' : 'Overs'}
                </span>
              </div>

              {analytics.overSummaries.length > 0 ? (
                <div className="divide-y divide-slate-800/70">
                  {[...analytics.overSummaries].reverse().map((ov) => (
                    <div
                      key={ov.overNumber}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center justify-between sm:justify-start gap-3">
                        <span className="font-mono tabular-nums text-xs font-black text-emerald-400 min-w-[52px]">
                          Ov {ov.overNumber}
                        </span>
                        <div className="text-xs">
                          <span className="font-semibold text-white">{ov.bowlerName}</span>
                          <span className="text-slate-400 font-mono tabular-nums ml-2">
                            {ov.runsInOver} runs
                            {ov.wicketsInOver > 0 ? ` · ${ov.wicketsInOver}W` : ''} ·{' '}
                            <strong className="text-slate-200">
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
                              title={formatted.tooltip}
                            >
                              {formatted.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-5 text-center">
                  Over-by-over deliveries will appear once the innings starts.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: PLAYING XI & MATCH INFO */}
      {activeSubTab === 'info' && (
        <div className="space-y-4">
          <div className="p-4 bg-[#0B111E] border border-slate-800 rounded-xl space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Match Info
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  Venue: <strong className="text-white">{match.venue || 'Cricket Ground'}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="font-mono tabular-nums">
                  {match.date || 'Scheduled'} {match.time ? `· ${match.time}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Shield className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  Format: <strong className="text-white">{match.format}</strong> ({match.totalOvers}{' '}
                  Ov · {match.ballType})
                </span>
              </div>
              {match.toss && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Users className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Toss: <strong className="text-white">{match.toss.winnerTeamName}</strong> opt to{' '}
                    {match.toss.decision.toLowerCase()}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  className="bg-[#0B111E] border border-slate-800 rounded-xl overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#121C30] border-b border-slate-800">
                    <h4 className="text-xs font-bold text-white">
                      {label} · Playing XI
                    </h4>
                  </div>
                  {playerIds.length > 0 ? (
                    <div className="divide-y divide-slate-800/60 px-4">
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
                                <span className="ml-1.5 text-emerald-400 font-bold">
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
        <SponsorAdSlot
          placement="scorecard"
          variant="compact_strip"
          tournamentId={match.tournamentId}
          matchId={match.id}
        />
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
