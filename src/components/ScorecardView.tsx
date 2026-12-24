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
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1:
      return `${num}st`;
    case 2:
      return `${num}nd`;
    case 3:
      return `${num}rd`;
    default:
      return `${num}th`;
  }
}

function getPlayerRoleTags(squad: MatchSquad | undefined, playerId: string): string {
  if (!squad || !playerId) return '';
  const tags: string[] = [];
  if (squad.captainId === playerId) tags.push('c');
  if (squad.wicketkeeperId === playerId) tags.push('wk');
  return tags.length > 0 ? ` (${tags.join('&')})` : '';
}

function shortCricketName(fullName?: string): string {
  const clean = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const parts = clean.split(' ');
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const firstInitial = parts[0].charAt(0).toUpperCase();
  return `${firstInitial}. ${last}`;
}

function formatCompactDismissal(dismissal?: {
  type?: string;
  bowlerName?: string;
  fielderName?: string;
  description?: string;
  text?: string;
  howOut?: string;
}): string {
  const typeLower = String(dismissal?.type || '').trim().toLowerCase();
  const bowler = shortCricketName(dismissal?.bowlerName);
  const fielder = shortCricketName(dismissal?.fielderName);

  if (typeLower === 'caught') {
    if (fielder && bowler) {
      return fielder.toLowerCase() === bowler.toLowerCase()
        ? `c&b ${bowler}`
        : `c ${fielder} b ${bowler}`;
    }
    if (bowler) return `c b ${bowler}`;
    if (fielder) return `c ${fielder}`;
    return 'c';
  }
  if (typeLower === 'bowled') return bowler ? `b ${bowler}` : 'bowled';
  if (typeLower === 'lbw') return bowler ? `lbw b ${bowler}` : 'lbw';
  if (typeLower === 'stumped') {
    if (fielder && bowler) return `st ${fielder} b ${bowler}`;
    if (bowler) return `st b ${bowler}`;
    if (fielder) return `st ${fielder}`;
    return 'st';
  }
  if (typeLower === 'run out') return fielder ? `ro (${fielder})` : 'ro';
  if (typeLower === 'hit wicket') return bowler ? `hw b ${bowler}` : 'hw';
  if (typeLower === 'retired hurt') return 'ret. hurt';
  if (typeLower === 'retired out') return 'ret. out';
  if (typeLower === 'timed out') return 'timed out';
  if (typeLower === 'obstructing the field') return 'obstr.';

  return formatDismissalLine(dismissal, true)
    .replace(/\bcaught\b/gi, 'c')
    .replace(/\brun out\b/gi, 'ro')
    .replace(/\bhit wicket\b/gi, 'hw')
    .replace(/\bstumped\b/gi, 'st')
    .replace(/\bretired hurt\b/gi, 'ret. hurt')
    .replace(/\bretired out\b/gi, 'ret. out');
}

const TeamCrest: React.FC<{ squad?: MatchSquad; fallbackName: string; crestClass: string }> = ({
  squad,
  fallbackName,
  crestClass,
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
        className="w-8 h-8 rounded-lg object-cover border cs-sc-divider shrink-0"
      />
    );
  }

  return (
    <div
      className={`w-8 h-8 rounded-lg border flex items-center justify-center text-[10px] font-black tracking-tight shrink-0 ${crestClass}`}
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

  const hasFoW = Boolean(innings.fallOfWickets && innings.fallOfWickets.length > 0);
  const hasPartnerships = Boolean(innings.partnerships && innings.partnerships.length > 0);

  return (
    <div className="cs-sc-body">
      {/* Compact Innings Banner */}
      <div className="px-3 sm:px-4 py-2 cs-sc-header border-b flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h4 className="text-xs sm:text-sm font-extrabold cs-sc-text tracking-tight truncate">
            {battingTeamName}
          </h4>
          <span className="text-[11px] font-semibold cs-sc-text-muted whitespace-nowrap">
            {inningsNumber === 1 ? '1st Innings' : '2nd Innings'}
          </span>
          <span className="text-[11px] font-mono tabular-nums cs-sc-text-secondary flex flex-wrap items-center gap-x-1.5">
            <span>· CRR {runRate}</span>
            {inningsNumber === 2 && target ? <span>· Target {target}</span> : null}
            {inningsNumber === 2 &&
            requiredRunRate &&
            runsNeeded !== undefined &&
            runsNeeded > 0 &&
            ballsRemaining !== undefined ? (
              <span className="cs-sc-gold font-bold">
                · Need {runsNeeded} ({ballsRemaining}b) · RRR {requiredRunRate}
              </span>
            ) : null}
            {notOutCount > 0 && (
              <span className="font-sans cs-sc-accent font-semibold">
                · {notOutCount} not out
              </span>
            )}
          </span>
        </div>

        <div className="flex items-baseline gap-1.5 font-mono tabular-nums shrink-0">
          <span className="text-base sm:text-lg font-black cs-sc-text leading-none">
            {innings.totalRuns ?? 0}/{innings.wickets ?? 0}
          </span>
          <span className="text-[11px] cs-sc-text-muted">
            ({innings.oversBowled || '0.0'}/{innings.maxOvers || match.totalOvers})
          </span>
        </div>
      </div>

      {/* SMART 2-COLUMN COMPACT GRID — Batting Left, Bowling / FoW / Partnerships Right */}
      <div
        data-capture-batting-grid="true"
        className="p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start"
      >
        {/* LEFT COLUMN (7 cols): BATTING + EXTRAS + TOTAL + DID NOT BAT */}
        <section
          aria-label="Batting Scorecard"
          data-capture-batting-col="true"
          className="lg:col-span-7 cs-sc-section rounded-xl overflow-hidden min-w-0"
        >
          <div className="px-3 py-1.5 cs-sc-section-title flex items-center justify-between gap-2">
            <h5 className="text-[11px] font-extrabold uppercase tracking-wider cs-sc-text">
              Batting
            </h5>
            <span className="text-[11px] font-mono tabular-nums cs-sc-text-muted">
              {battedBatsmen.length} {battedBatsmen.length === 1 ? 'batter' : 'batters'}
              {notOutCount > 0 ? ` · ${notOutCount}*` : ''}
            </span>
          </div>

          <div className="overflow-x-auto" data-capture-expand="true">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="cs-sc-subbar text-[11px] font-bold uppercase tracking-wide">
                  <th className="py-1.5 pl-3 pr-2">Batter</th>
                  <th className="py-1.5 px-1.5 text-right w-10 cs-sc-text">R</th>
                  <th className="py-1.5 px-1.5 text-right w-10">B</th>
                  <th className="py-1.5 px-1.5 text-right w-9">4s</th>
                  <th className="py-1.5 px-1.5 text-right w-9">6s</th>
                  <th className="py-1.5 pl-1.5 pr-3 text-right w-14">SR</th>
                </tr>
              </thead>
              <tbody className="divide-y cs-sc-divider">
                {battedBatsmen.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-5 px-3 text-center text-xs cs-sc-text-muted">
                      {innings.manualTargetOnly ||
                      (innings.isCompleted &&
                        (innings.balls?.length || 0) === 0 &&
                        (innings.totalRuns || 0) > 0)
                        ? `1st innings not scored ball-by-ball. Target set at ${(innings.totalRuns ?? 0) + 1} (${innings.totalRuns ?? 0}/${innings.wickets ?? 0} in ${innings.oversBowled || '0.0'} ov).`
                        : 'No batters have batted in this innings yet.'}
                    </td>
                  </tr>
                ) : (
                  battedBatsmen.map((b) => {
                    const roleTag = getPlayerRoleTags(battingSquad, b.playerId);
                    const isRetiredHurt = !b.isOut && b.dismissal?.type === 'Retired Hurt';
                    const isNotOut = !b.isOut && !isRetiredHurt;
                    const dismissalText = b.isOut
                      ? formatCompactDismissal({
                          type: b.dismissal?.type,
                          bowlerName: b.dismissal?.bowlerName,
                          fielderName: b.dismissal?.fielderName,
                          description: b.dismissal?.description || (b as any).dismissalInfo,
                          text: (b.dismissal as any)?.text,
                          howOut: (b.dismissal as any)?.howOut,
                        })
                      : isRetiredHurt
                      ? 'ret. hurt'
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
                              ? 'cs-sc-row-active'
                              : isRetiredHurt
                              ? 'cs-sc-row-retired'
                              : 'cs-sc-row'
                          }`}
                        >
                          <td className="py-1.5 pl-3 pr-2 align-middle">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                              <span
                                className={`text-[14px] sm:text-[15px] tracking-tight ${
                                  isNotOut
                                    ? 'font-extrabold cs-sc-text'
                                    : isRetiredHurt
                                    ? 'font-bold cs-sc-gold'
                                    : 'font-bold cs-sc-text'
                                }`}
                              >
                                {resolveSafeBatterName(b)}
                                {roleTag && (
                                  <span className="font-normal cs-sc-text-muted text-[11px]">
                                    {roleTag}
                                  </span>
                                )}
                                {isNotOut && <span className="ml-0.5 cs-sc-accent font-black">*</span>}
                              </span>

                              {isNotOut && (
                                <span className="cs-sc-pill-notout inline-flex items-center px-1.5 py-[1px] rounded text-[9px] font-bold tracking-wide leading-tight">
                                  not out
                                </span>
                              )}
                              {isRetiredHurt && (
                                <span className="cs-sc-pill-retired inline-flex items-center px-1.5 py-[1px] rounded text-[9px] font-bold tracking-wide leading-tight">
                                  ret. hurt
                                </span>
                              )}
                            </div>

                            {b.isOut && (
                              <div className="text-[9.5px] sm:text-[10px] cs-sc-text-muted leading-[1.2] mt-[1px] truncate max-w-[260px] sm:max-w-[340px]">
                                {dismissalText}
                              </div>
                            )}
                          </td>

                          <td
                            className={`py-1.5 px-1.5 text-right align-middle text-[13.5px] sm:text-[14px] font-mono tabular-nums ${
                              isNotOut
                                ? 'font-black cs-sc-text'
                                : isRetiredHurt
                                ? 'font-bold cs-sc-gold'
                                : 'font-extrabold cs-sc-text'
                            }`}
                          >
                            {b.runs ?? 0}
                          </td>
                          <td className="py-1.5 px-1.5 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-secondary">
                            {b.balls ?? 0}
                          </td>
                          <td className="py-1.5 px-1.5 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-muted">
                            {b.fours ?? 0}
                          </td>
                          <td className="py-1.5 px-1.5 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-muted">
                            {b.sixes ?? 0}
                          </td>
                          <td
                            className={`py-1.5 pl-1.5 pr-3 text-right align-middle text-xs font-mono tabular-nums whitespace-nowrap ${
                              isNotOut ? 'cs-sc-accent font-bold' : 'cs-sc-text-muted'
                            }`}
                          >
                            <span className="inline-flex items-center justify-end gap-0.5">
                              <span>{(Number(b.strikeRate) || 0).toFixed(1)}</span>
                              <span data-capture-ignore="true" className="inline-flex">
                                {isRowExpanded ? (
                                  <ChevronUp className="w-3 h-3 cs-sc-text-muted shrink-0" />
                                ) : (
                                  <ChevronDown className="w-3 h-3 cs-sc-text-muted opacity-70 shrink-0" />
                                )}
                              </span>
                            </span>
                          </td>
                        </tr>

                        {isRowExpanded && (
                          <tr className="cs-sc-inset-row">
                            <td
                              colSpan={6}
                              className="px-3 py-1.5 text-[11px] cs-sc-text-secondary font-mono tabular-nums"
                            >
                              Boundaries:{' '}
                              <strong className="cs-sc-text">{boundaryRuns}</strong> (
                              {(b.runs ?? 0) > 0
                                ? Math.round((boundaryRuns / (b.runs || 1)) * 100)
                                : 0}
                              %) · Running:{' '}
                              <strong className="cs-sc-text">{runningRuns}</strong>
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

          {/* Extras & Total Summary */}
          <div className="cs-sc-inset-row px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <span className="font-semibold cs-sc-text-secondary">Extras</span>
            <span className="font-mono tabular-nums cs-sc-text-muted">
              <strong className="cs-sc-text font-extrabold mr-1.5">{ex.total ?? 0}</strong>
              (b {ex.byes ?? 0}, lb {ex.legByes ?? 0}, w {ex.wides ?? 0}, nb {ex.noBalls ?? 0}, p{' '}
              {ex.penalty ?? 0})
            </span>
          </div>

          <div className="cs-sc-total-row px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
            <span className="font-extrabold cs-sc-text uppercase tracking-wide">Total</span>
            <span className="font-mono tabular-nums font-black cs-sc-accent">
              {innings.totalRuns ?? 0}/{innings.wickets ?? 0}
              <span className="ml-1.5 text-[11px] font-semibold cs-sc-text-secondary">
                ({innings.oversBowled || '0.0'} ov · CRR {runRate})
              </span>
            </span>
          </div>

          {/* Did Not Bat / Yet to Bat */}
          {didNotBat.length > 0 && (
            <div className="px-3 py-2 cs-sc-inset-row text-[11px] leading-snug">
              <span className="font-bold cs-sc-text mr-1.5">{didNotBatTitle}:</span>
              <span className="cs-sc-text-secondary">
                {didNotBat
                  .map((p) => `${p.name}${p.roleTag ? ` (${p.roleTag})` : ''}`)
                  .join(', ')}
              </span>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN (5 cols): BOWLING + FALL OF WICKETS + PARTNERSHIPS (Excluded from batting-only Share Image) */}
        <div
          data-capture-non-batting="true"
          className="lg:col-span-5 space-y-2.5 min-w-0"
        >
          {/* Bowling Section Card */}
          <section aria-label="Bowling Scorecard" className="cs-sc-section rounded-xl overflow-hidden">
            <div className="px-3 py-1.5 cs-sc-section-title flex items-center justify-between gap-2">
              <h5 className="text-[11px] font-extrabold uppercase tracking-wider cs-sc-text">
                Bowling
              </h5>
              <span className="text-[11px] font-semibold cs-sc-text-muted">
                {bowlingSquad?.shortName || battingShortName}
              </span>
            </div>

            <div className="overflow-x-auto" data-capture-expand="true">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="cs-sc-subbar text-[11px] font-bold uppercase tracking-wide">
                    <th className="py-1.5 pl-3 pr-2">Bowler</th>
                    <th className="py-1.5 px-1.5 text-right w-10">O</th>
                    <th className="py-1.5 px-1 text-right w-8">M</th>
                    <th className="py-1.5 px-1.5 text-right w-9">R</th>
                    <th className="py-1.5 px-1.5 text-right w-9 cs-sc-text">W</th>
                    <th className="py-1.5 pl-1 pr-3 text-right w-12">ER</th>
                  </tr>
                </thead>
                <tbody className="divide-y cs-sc-divider">
                  {(innings.bowlers || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 px-3 text-center text-xs cs-sc-text-muted">
                        No bowlers recorded yet.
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
                            bw.isActive ? 'cs-sc-row-bowler-active' : 'cs-sc-row'
                          }`}
                        >
                          <td className="py-1.5 pl-3 pr-2 align-middle">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                              <span className="text-[12.5px] font-semibold cs-sc-text">
                                {resolveSafeBowlerName(bw)}
                                {roleTag && (
                                  <span className="font-normal cs-sc-text-muted text-[11px]">
                                    {roleTag}
                                  </span>
                                )}
                              </span>
                              {bw.isActive && (
                                <span className="cs-sc-pill-bowling inline-flex items-center px-1.5 py-[1px] rounded text-[9.5px] font-bold leading-tight">
                                  bowling
                                </span>
                              )}
                            </div>
                            {hasWdOrNb && (
                              <div className="text-[10.5px] font-mono tabular-nums cs-sc-text-muted leading-tight">
                                wd {bw.wides ?? 0} · nb {bw.noBalls ?? 0}
                              </div>
                            )}
                          </td>
                          <td className="py-1.5 px-1.5 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-secondary">
                            {bw.overs || (bw as any).oversBowled || '0.0'}
                          </td>
                          <td className="py-1.5 px-1 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-muted">
                            {bw.maidens ?? 0}
                          </td>
                          <td className="py-1.5 px-1.5 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-secondary">
                            {bw.runs ?? 0}
                          </td>
                          <td
                            className={`py-1.5 px-1.5 text-right align-middle text-[13px] font-mono tabular-nums ${
                              wickets > 0 ? 'font-black cs-sc-accent' : 'font-semibold cs-sc-text-muted'
                            }`}
                          >
                            {wickets}
                          </td>
                          <td className="py-1.5 pl-1 pr-3 text-right align-middle text-xs font-mono tabular-nums cs-sc-text-muted">
                            {(Number(bw.economy) || 0).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Fall of Wickets Section Card */}
          {hasFoW && (
            <section aria-label="Fall of Wickets" className="cs-sc-section rounded-xl overflow-hidden">
              <div className="px-3 py-1.5 cs-sc-section-title flex items-center justify-between gap-2">
                <h5 className="text-[11px] font-extrabold uppercase tracking-wider cs-sc-text">
                  Fall of Wickets
                </h5>
                <span className="text-[11px] font-mono tabular-nums cs-sc-text-muted">
                  {innings.fallOfWickets.length}
                </span>
              </div>
              <div className="p-2.5 flex flex-wrap gap-1.5">
                {innings.fallOfWickets.map((fow) => (
                  <span
                    key={fow.wicketNumber}
                    className="cs-sc-fow-chip rounded-md px-2 py-1 text-[11px] leading-tight inline-flex items-baseline gap-1"
                  >
                    <strong className="font-mono tabular-nums cs-sc-text font-extrabold">
                      {fow.teamScore}-{fow.wicketNumber}
                    </strong>
                    <span className="truncate max-w-[110px]">{fow.playerName}</span>
                    <span className="font-mono tabular-nums cs-sc-text-muted">
                      ({fow.overs})
                    </span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Partnerships Section Card */}
          {hasPartnerships && (
            <section aria-label="Partnerships" className="cs-sc-section rounded-xl overflow-hidden">
              <div className="px-3 py-1.5 cs-sc-section-title flex items-center justify-between gap-2">
                <h5 className="text-[11px] font-extrabold uppercase tracking-wider cs-sc-text">
                  Partnerships
                </h5>
                <span className="text-[11px] font-mono tabular-nums cs-sc-text-muted">
                  {innings.partnerships.length}
                </span>
              </div>
              <div className="divide-y cs-sc-divider">
                {innings.partnerships.map((p, idx) => {
                  const widthPct = Math.max(
                    8,
                    Math.round(((p.runs || 0) / maxPartnershipRuns) * 100)
                  );
                  return (
                    <div key={idx} className="px-3 py-1.5 space-y-1 text-[11.5px]">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate ${
                            p.isCurrent ? 'font-bold cs-sc-accent' : 'cs-sc-text-secondary font-medium'
                          }`}
                        >
                          <span className="cs-sc-text-muted font-mono mr-1.5">
                            {p.isCurrent ? 'Now' : getOrdinalWicketLabel(idx)}
                          </span>
                          {p.batter1Name} &amp; {p.batter2Name}
                        </span>
                        <span className="font-mono tabular-nums font-extrabold cs-sc-text shrink-0">
                          {p.runs}
                          <span className="font-normal cs-sc-text-muted ml-0.5">({p.balls})</span>
                        </span>
                      </div>
                      <div className="h-1 rounded-full cs-sc-track overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            p.isCurrent ? 'bg-emerald-500' : 'bg-sky-500'
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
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
      <div className="p-6 text-center cs-sc-card rounded-2xl">
        <p className="cs-sc-text-muted text-sm">Scorecard unavailable for this match.</p>
      </div>
    );
  }

  if (!analytics1 && !analytics2) {
    return (
      <div className="p-6 text-center cs-sc-card rounded-2xl">
        <p className="cs-sc-text-muted text-sm">Innings data not yet available for this match.</p>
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
      // Ensure Share Image always captures the batting side scorecard even if triggered from Overs/Playing XI tab
      if (activeSubTab !== 'scorecard') {
        setActiveSubTab('scorecard');
        await new Promise<void>((resolve) =>
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))
        );
      }
      if (!scorecardCaptureRef.current) return;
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
    <div className="space-y-2.5">
      {/* COMPACT EXTERNAL CONTROLS BAR (Tabs + Innings Switcher + Share in one clean row on desktop) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <div className="cs-sc-tab-rail inline-flex items-center gap-0.5 p-0.5 rounded-xl shrink-0">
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
                  className={`min-h-[34px] px-3 rounded-[10px] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'cs-sc-tab-active shadow-sm' : 'cs-sc-tab-idle'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {(activeSubTab === 'scorecard' || activeSubTab === 'overs') && analytics1 && (
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedInnings(1)}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border whitespace-nowrap cursor-pointer ${
                  selectedInnings === 1 ? 'cs-sc-innings-active' : 'cs-sc-innings-idle'
                }`}
              >
                <span className="truncate max-w-[90px]">{analytics1.battingShortName} 1st</span>
                <span className="font-mono tabular-nums font-black">
                  {analytics1.innings.totalRuns ?? 0}/{analytics1.innings.wickets ?? 0}
                </span>
              </button>

              <button
                type="button"
                disabled={!analytics2}
                onClick={() => analytics2 && setSelectedInnings(2)}
                className={`min-h-[34px] px-2.5 sm:px-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  selectedInnings === 2 && analytics2
                    ? 'cs-sc-innings-active'
                    : 'cs-sc-innings-idle'
                }`}
              >
                <span className="truncate max-w-[90px]">
                  {analytics2?.battingShortName || teamBShort} 2nd
                </span>
                <span className="font-mono tabular-nums font-black">
                  {analytics2 && hasInn2Activity
                    ? `${analytics2.innings.totalRuns ?? 0}/${analytics2.innings.wickets ?? 0}`
                    : 'YTB'}
                </span>
              </button>
            </div>
          )}
        </div>

        {showShareButton && (
          <button
            type="button"
            disabled={captureBusy}
            onClick={handleShareOrSaveImage}
            title="Share Batting Scorecard Image"
            className="cs-accent-cta min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-65 cursor-pointer shrink-0"
          >
            {captureBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : captureNotice === 'downloaded' || captureNotice === 'shared' ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Share2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {captureBusy
                ? 'Saving...'
                : captureNotice === 'downloaded'
                ? 'Saved'
                : captureNotice === 'shared'
                ? 'Shared'
                : captureNotice === 'error'
                ? 'Retry'
                : 'Share Image'}
            </span>
          </button>
        )}
      </div>

      {/* THEME-ADAPTIVE SCORECARD CAPTURE CONTAINER */}
      <div
        ref={scorecardCaptureRef}
        className="cs-sc-card rounded-2xl overflow-hidden transition-colors duration-200"
      >
        {/* COMPACT MATCH HEADER */}
        {showHeader && (
          <div className="cs-sc-header border-b px-3 sm:px-4 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-sm sm:text-base font-extrabold cs-sc-text tracking-tight truncate">
                  {match.matchTitle || `${teamAShort} vs ${teamBShort}`}
                </h3>
                {metaLine && (
                  <p className="text-[11px] cs-sc-text-muted truncate">{metaLine}</p>
                )}
              </div>
              <span
                className={`text-[11px] font-extrabold uppercase tracking-wider shrink-0 ${
                  match.status === 'Live'
                    ? 'cs-sc-live'
                    : match.status === 'Completed'
                    ? 'cs-sc-accent'
                    : 'cs-sc-gold'
                }`}
              >
                {match.status === 'Completed' ? 'Final' : match.status}
              </span>
            </div>

            {/* Compact Dual-Innings Score Strip (Side-by-Side even on mobile) */}
            <div className="grid grid-cols-2 gap-2">
              {analytics1 && (
                <div className="cs-sc-score-tile flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <TeamCrest
                      squad={
                        analytics1.innings.battingTeamId === match.teamB?.teamId
                          ? match.teamB
                          : match.teamA
                      }
                      fallbackName={analytics1.battingTeamName}
                      crestClass="cs-sc-crest-a"
                    />
                    <div className="min-w-0">
                      <div className="text-[11.5px] sm:text-xs font-extrabold cs-sc-text truncate">
                        {analytics1.battingTeamName}
                      </div>
                      <div className="text-[10px] cs-sc-text-muted leading-tight">1st Inn</div>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-sm sm:text-lg font-black cs-sc-text leading-none">
                      {analytics1.innings.totalRuns ?? 0}/{analytics1.innings.wickets ?? 0}
                    </div>
                    <div className="text-[10px] cs-sc-text-muted mt-0.5">
                      ({analytics1.innings.oversBowled || '0.0'})
                    </div>
                  </div>
                </div>
              )}

              <div className="cs-sc-score-tile flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <TeamCrest
                    squad={
                      analytics2?.innings.battingTeamId === match.teamA?.teamId
                        ? match.teamA
                        : match.teamB
                    }
                    fallbackName={analytics2?.battingTeamName || teamBName}
                    crestClass="cs-sc-crest-b"
                  />
                  <div className="min-w-0">
                    <div className="text-[11.5px] sm:text-xs font-extrabold cs-sc-text truncate">
                      {analytics2?.battingTeamName || teamBName}
                    </div>
                    <div className="text-[10px] cs-sc-text-muted leading-tight">2nd Inn</div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-sm sm:text-lg font-black cs-sc-accent leading-none">
                    {analytics2 && hasInn2Activity
                      ? `${analytics2.innings.totalRuns ?? 0}/${analytics2.innings.wickets ?? 0}`
                      : '—'}
                  </div>
                  <div className="text-[10px] cs-sc-text-muted mt-0.5">
                    {analytics2 && hasInn2Activity
                      ? `(${analytics2.innings.oversBowled || '0.0'})`
                      : 'Yet to bat'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: FULL COMPACT SCORECARD */}
        {activeSubTab === 'scorecard' && (
          <SingleTeamScorecardSheet match={match} analytics={activeAnalytics} />
        )}

        {/* TAB 2: OVERS TIMELINE */}
        {activeSubTab === 'overs' && (
          <div className="cs-sc-body">
            <div className="px-3 sm:px-4 py-2 cs-sc-header border-b flex items-center justify-between">
              <h4 className="text-xs font-extrabold cs-sc-text">
                {activeAnalytics.battingTeamName} · {activeInningsLabel} Overs
              </h4>
              <span className="text-[11px] font-mono tabular-nums cs-sc-text-muted">
                {activeAnalytics.overSummaries.length}{' '}
                {activeAnalytics.overSummaries.length === 1 ? 'ov' : 'overs'}
              </span>
            </div>

            {activeAnalytics.overSummaries.length > 0 ? (
              <div className="p-2.5 sm:p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                {[...activeAnalytics.overSummaries].reverse().map((ov) => (
                  <div
                    key={ov.overNumber}
                    className="cs-sc-section rounded-xl px-3 py-2 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono tabular-nums font-black cs-sc-info shrink-0">
                          Ov {ov.overNumber}
                        </span>
                        <span className="font-semibold cs-sc-text truncate">{ov.bowlerName}</span>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] cs-sc-text-muted shrink-0">
                        {ov.runsInOver}r{ov.wicketsInOver > 0 ? ` · ${ov.wicketsInOver}W` : ''} ·{' '}
                        <strong className="cs-sc-text">{ov.cumulativeScore}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {ov.deliveries.map((d, dIdx) => {
                        const formatted = formatDeliveryBadge(d, {
                          widePenalty: match.rules?.wideRuns || 1,
                          noBallPenalty: match.rules?.noBallRuns || 1,
                        });
                        return (
                          <span
                            key={d.id || dIdx}
                            className={`min-w-6 h-6 px-1.5 rounded flex items-center justify-center text-[11px] font-bold font-mono tabular-nums whitespace-nowrap ${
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
              <p className="text-xs cs-sc-text-muted py-6 text-center">
                Over-by-over deliveries will appear once the innings starts.
              </p>
            )}
          </div>
        )}

        {/* TAB 3: PLAYING XI & MATCH INFO */}
        {activeSubTab === 'info' && (
          <div className="p-2.5 sm:p-3 space-y-2.5 cs-sc-body">
            <div className="p-3 cs-sc-section rounded-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11.5px] cs-sc-text-secondary">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 cs-sc-text-muted shrink-0" />
                  <span className="truncate">
                    <strong className="cs-sc-text">{match.venue || 'Cricket Ground'}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Calendar className="w-3.5 h-3.5 cs-sc-text-muted shrink-0" />
                  <span className="font-mono tabular-nums truncate">
                    {match.date || 'Scheduled'}
                    {match.time ? ` · ${match.time}` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Shield className="w-3.5 h-3.5 cs-sc-text-muted shrink-0" />
                  <span className="truncate">
                    <strong className="cs-sc-text">{match.format}</strong> ({match.totalOvers} ov ·{' '}
                    {match.ballType})
                  </span>
                </div>
                {match.toss && (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Users className="w-3.5 h-3.5 cs-sc-text-muted shrink-0" />
                    <span className="truncate">
                      Toss: <strong className="cs-sc-text">{match.toss.winnerTeamName}</strong> (
                      {match.toss.decision.toLowerCase()})
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {[
                { label: teamAName, squad: match.teamA },
                { label: teamBName, squad: match.teamB },
              ].map(({ label, squad }, idx) => {
                const playerIds =
                  squad?.playingXI && squad.playingXI.length > 0
                    ? squad.playingXI
                    : squad?.squadPlayerIds || [];
                return (
                  <div key={idx} className="cs-sc-section rounded-xl overflow-hidden">
                    <div className="px-3 py-1.5 cs-sc-section-title flex items-center justify-between">
                      <h4 className="text-[11px] font-extrabold uppercase tracking-wider cs-sc-text truncate">
                        {label} · Playing XI
                      </h4>
                      <span className="text-[11px] font-mono tabular-nums cs-sc-text-muted">
                        {playerIds.length}
                      </span>
                    </div>
                    {playerIds.length > 0 ? (
                      <div className="divide-y cs-sc-divider">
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
                              className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs cs-sc-row"
                            >
                              <span className="cs-sc-text font-medium truncate">
                                <span className="font-mono tabular-nums cs-sc-text-muted mr-1.5">
                                  {pIdx + 1}.
                                </span>
                                {resolveSquadPlayerName(squad, pid)}
                                {roles.length > 0 && (
                                  <span className="ml-1 cs-sc-accent font-bold">
                                    ({roles.join('&')})
                                  </span>
                                )}
                              </span>
                              {snapRole && (
                                <span className="text-[10.5px] cs-sc-text-muted shrink-0">
                                  {snapRole}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs cs-sc-text-muted p-3">Playing XI not announced yet.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* COMPACT FOOTER: Result / POTM / Toss */}
        <div className="px-3 sm:px-4 py-2 cs-sc-header border-t flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0">
            {(match.result?.summaryText || match.statusNote) && (
              <span className="font-extrabold cs-sc-accent">
                {match.result?.summaryText || match.statusNote}
              </span>
            )}
            {match.result?.playerOfTheMatchName && (
              <span className="inline-flex items-center gap-1 cs-sc-gold font-bold">
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>
                  POTM: {match.result.playerOfTheMatchName}
                  {match.result.playerOfTheMatchPerformance
                    ? ` (${match.result.playerOfTheMatchPerformance})`
                    : ''}
                </span>
              </span>
            )}
            {match.toss && (
              <span className="cs-sc-text-muted">
                Toss: {match.toss.winnerTeamName} opt to {match.toss.decision.toLowerCase()}
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-bold cs-sc-text-muted shrink-0">CricSphere</span>
        </div>
      </div>

      {/* Official Scorecard Sponsor Placement (kept outside screenshot capture) */}
      {!hideSponsorSlot && (
        <div className="pt-0.5">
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
