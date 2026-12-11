import React, { useMemo, useState } from 'react';
import { CricketMatch, MatchSquad } from '../types';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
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
        onError={() => setImgBroken(true)}
        className="w-10 h-10 rounded-xl object-cover bg-slate-950 border border-slate-700/80 shrink-0"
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

const InningsFullSection: React.FC<{
  match: CricketMatch;
  analytics: InningsAnalytics;
  sectionLabel: string;
}> = ({ match, analytics, sectionLabel }) => {
  const {
    innings,
    inningsNumber,
    battingTeamName,
    runRate,
    target,
    runsNeeded,
    ballsRemaining,
    requiredRunRate,
    topBatters,
    topBowlers,
    didNotBat,
  } = analytics;

  const partnershipMaxRuns = Math.max(
    1,
    ...(innings.partnerships || []).map((p) => p.runs || 0)
  );

  return (
    <section className="space-y-3 rounded-2xl border border-slate-800/90 bg-slate-900/50 p-3 sm:p-4">
      {/* Innings Total & Run Rate Strip */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            {sectionLabel} · {battingTeamName}
          </div>
          <div className="flex items-baseline gap-2.5 mt-0.5">
            <h4 className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-white">
              {innings.totalRuns ?? 0}
              <span className="text-lg text-slate-400 font-semibold">/{innings.wickets ?? 0}</span>
            </h4>
            <span className="text-xs sm:text-sm font-mono tabular-nums text-slate-400">
              ({innings.oversBowled || '0.0'} / {innings.maxOvers || match.totalOvers} ov)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-5 text-right">
          <div>
            <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">CRR</p>
            <p className="text-base font-black font-mono tabular-nums text-white">{runRate}</p>
          </div>
          {inningsNumber === 2 && target && (
            <div>
              <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Target</p>
              <p className="text-base font-black font-mono tabular-nums text-emerald-400">{target}</p>
            </div>
          )}
          {inningsNumber === 2 &&
            requiredRunRate &&
            runsNeeded !== undefined &&
            runsNeeded > 0 &&
            ballsRemaining !== undefined && (
              <div>
                <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">RRR</p>
                <p className="text-base font-black font-mono tabular-nums text-amber-400">
                  {requiredRunRate}
                </p>
              </div>
            )}
        </div>
      </div>

      {/* Quick Top Performers Strip */}
      {(topBatters.length > 0 || topBowlers.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {topBatters.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Top Batters
              </div>
              {topBatters.map((b) => (
                <div key={b.playerId} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white truncate">
                    {resolveSafeBatterName(b)}
                    {!b.isOut ? '*' : ''}
                  </span>
                  <span className="font-mono tabular-nums text-slate-300 shrink-0">
                    <strong className="text-emerald-400">{b.runs ?? 0}</strong> ({b.balls ?? 0}) ·{' '}
                    {b.fours ?? 0}x4 · {b.sixes ?? 0}x6
                  </span>
                </div>
              ))}
            </div>
          )}

          {topBowlers.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Top Bowlers
              </div>
              {topBowlers.map((bw) => (
                <div key={bw.playerId} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white truncate">
                    {resolveSafeBowlerName(bw)}
                  </span>
                  <span className="font-mono tabular-nums text-slate-300 shrink-0">
                    <strong className="text-emerald-400">
                      {bw.wickets ?? 0}/{bw.runs ?? 0}
                    </strong>{' '}
                    ({bw.overs || (bw as any).oversBowled || '0.0'} ov) · Econ{' '}
                    {(bw.economy ?? 0).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BATTING SCORECARD TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <h5 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Batting · {battingTeamName}
          </h5>
          <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
            R · B · 4s · 6s · SR
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-950/50">
                <th className="py-2 px-4">Batter</th>
                <th className="py-2 px-3">Dismissal</th>
                <th className="py-2 px-2.5 text-right">R</th>
                <th className="py-2 px-2.5 text-right">B</th>
                <th className="py-2 px-2.5 text-right">4s</th>
                <th className="py-2 px-2.5 text-right">6s</th>
                <th className="py-2 px-4 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(innings.batsmen || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-5 px-4 text-center text-xs text-slate-500">
                    No batters recorded in this innings yet.
                  </td>
                </tr>
              ) : (
                (innings.batsmen || []).map((b) => (
                  <tr
                    key={b.playerId}
                    className={`hover:bg-slate-800/35 transition ${
                      b.isStriker && !b.isOut ? 'bg-emerald-950/20' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 font-semibold text-white whitespace-nowrap">
                      <span>{resolveSafeBatterName(b)}</span>
                      {!b.isOut && b.isStriker && (
                        <span className="ml-1 text-emerald-400 font-black">*</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-400 min-w-[140px]">
                      {b.isOut ? (
                        b.dismissal?.description ||
                        (b.dismissal as any)?.text ||
                        (b.dismissal as any)?.howOut ||
                        'out'
                      ) : (
                        <span className="text-emerald-400 font-semibold">not out</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-black font-mono tabular-nums text-white">
                      {b.runs ?? 0}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {b.balls ?? 0}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {b.fours ?? 0}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {b.sixes ?? 0}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                      {(Number(b.strikeRate) || 0).toFixed(1)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Extras & Total Rows */}
        <div className="px-4 py-3 bg-slate-950/60 border-t border-slate-800 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
            <span>Extras</span>
            <span className="font-mono tabular-nums text-slate-200">
              <strong className="text-white">{innings.extras?.total ?? 0}</strong>{' '}
              (b {innings.extras?.byes ?? 0}, lb {innings.extras?.legByes ?? 0}, w{' '}
              {innings.extras?.wides ?? 0}, nb {innings.extras?.noBalls ?? 0}, p{' '}
              {innings.extras?.penalty ?? 0})
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-black text-white pt-1.5 border-t border-slate-800/80">
            <span>Total</span>
            <span className="font-mono tabular-nums">
              {innings.totalRuns ?? 0}/{innings.wickets ?? 0}{' '}
              <span className="text-xs font-normal text-slate-400">
                ({innings.oversBowled || '0.0'} Overs · RR {runRate})
              </span>
            </span>
          </div>
        </div>

        {/* Yet to Bat */}
        {didNotBat.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 text-xs leading-relaxed">
            <span className="text-slate-400 font-bold mr-2">Yet to Bat:</span>
            <span className="text-slate-200">
              {didNotBat
                .map((p) => (p.roleTag ? `${p.name} (${p.roleTag})` : p.name))
                .join(', ')}
            </span>
          </div>
        )}
      </div>

      {/* BOWLING SCORECARD TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <h5 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Bowling
          </h5>
          <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
            O · M · R · W · Econ · WD · NB
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-950/50">
                <th className="py-2 px-4">Bowler</th>
                <th className="py-2 px-2.5 text-right">O</th>
                <th className="py-2 px-2.5 text-right">M</th>
                <th className="py-2 px-2.5 text-right">R</th>
                <th className="py-2 px-2.5 text-right text-white">W</th>
                <th className="py-2 px-2.5 text-right">Econ</th>
                <th className="py-2 px-2.5 text-right">WD</th>
                <th className="py-2 px-4 text-right">NB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(innings.bowlers || []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-5 px-4 text-center text-xs text-slate-500">
                    No bowlers recorded in this innings yet.
                  </td>
                </tr>
              ) : (
                (innings.bowlers || []).map((bw) => (
                  <tr
                    key={bw.playerId}
                    className={`hover:bg-slate-800/35 transition ${
                      bw.isActive ? 'bg-emerald-950/20' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 font-semibold text-white whitespace-nowrap">
                      <span>{resolveSafeBowlerName(bw)}</span>
                      {bw.isActive && (
                        <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          Bowling
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {bw.overs || (bw as any).oversBowled || '0.0'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-400">
                      {bw.maidens ?? 0}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {bw.runs ?? 0}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-black font-mono tabular-nums text-emerald-400">
                      {bw.wickets ?? 0}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-300">
                      {(Number(bw.economy) || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-400">
                      {bw.wides ?? 0}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-400">
                      {bw.noBalls ?? 0}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* FALL OF WICKETS & PARTNERSHIPS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Fall of Wickets */}
        <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
          <h5 className="text-xs font-black uppercase tracking-wider text-slate-200 mb-2.5 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            <span>Fall of Wickets</span>
          </h5>
          {innings.fallOfWickets && innings.fallOfWickets.length > 0 ? (
            <div className="divide-y divide-slate-800/70">
              {innings.fallOfWickets.map((fow) => (
                <div
                  key={fow.wicketNumber}
                  className="flex items-center justify-between gap-2 py-1.5 text-xs"
                >
                  <span className="font-black font-mono tabular-nums text-white shrink-0">
                    {fow.teamScore}/{fow.wicketNumber}
                  </span>
                  <span className="text-slate-300 truncate flex-1">{fow.playerName}</span>
                  <span className="text-slate-400 font-mono tabular-nums shrink-0">
                    {fow.overs} ov
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No wickets fallen in this innings.</p>
          )}
        </div>

        {/* Partnerships */}
        <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
          <h5 className="text-xs font-black uppercase tracking-wider text-slate-200 mb-2.5 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Partnerships</span>
          </h5>
          {innings.partnerships && innings.partnerships.length > 0 ? (
            <div className="space-y-2.5">
              {innings.partnerships.map((p, idx) => {
                const widthPct = Math.max(
                  8,
                  Math.round(((p.runs || 0) / partnershipMaxRuns) * 100)
                );
                return (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-slate-200 font-semibold">
                        <span>
                          {p.batter1Name} &amp; {p.batter2Name}
                        </span>
                        {p.isCurrent && (
                          <span className="ml-1.5 text-[10px] font-bold uppercase text-emerald-400">
                            Current
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums font-bold text-white shrink-0">
                        {p.runs} <span className="text-slate-400 font-normal">({p.balls}b)</span>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          p.isCurrent ? 'bg-emerald-400' : 'bg-sky-500/80'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No partnerships recorded yet.</p>
          )}
        </div>
      </div>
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
      <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl">
        <p className="text-slate-400 text-sm">Scorecard unavailable for this match.</p>
      </div>
    );
  }

  if (!analytics1 && !analytics2) {
    return (
      <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl">
        <p className="text-slate-400 text-sm">Innings data not yet available for this match.</p>
      </div>
    );
  }

  const teamAName = match.teamA?.teamName || (match.teamA as any)?.name || 'Team A';
  const teamBName = match.teamB?.teamName || (match.teamB as any)?.name || 'Team B';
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
    match.format ? `${match.format} · ${match.totalOvers} Overs` : `${match.totalOvers} Overs`,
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
      ? `${analytics2.battingTeamName} need ${analytics2.runsNeeded} runs in ${analytics2.ballsRemaining} balls · RRR ${analytics2.requiredRunRate}`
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
      {/* Match Broadcast Summary Header */}
      {showHeader && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-lg">
          {/* Competition & Export Action Top Strip */}
          <div className="px-4 sm:px-5 py-3 bg-slate-950/70 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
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
                  {match.status}
                </span>
                {metaLine && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400 truncate">{metaLine}</span>
                  </>
                )}
              </div>
              {match.matchTitle && (
                <h3 className="text-sm sm:text-base font-black text-white truncate">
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
                  className="min-h-[40px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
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
                  className="min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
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
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
              </div>
            )}
          </div>

          {/* Side-by-side Scoreboard Grid */}
          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest
                  squad={match.teamA}
                  fallbackName={teamAName}
                  accentClass="bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{teamAName}</div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {match.teamA?.shortName || 'TEAM A'}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-white">
                  {teamAInnings ? `${teamAInnings.totalRuns ?? 0}/${teamAInnings.wickets ?? 0}` : '—'}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-400">
                  {teamAInnings ? `(${teamAInnings.oversBowled || '0.0'} ov)` : 'Yet to bat'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest
                  squad={match.teamB}
                  fallbackName={teamBName}
                  accentClass="bg-sky-500/15 border-sky-500/30 text-sky-300"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{teamBName}</div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {match.teamB?.shortName || 'TEAM B'}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-emerald-400">
                  {teamBInnings ? `${teamBInnings.totalRuns ?? 0}/${teamBInnings.wickets ?? 0}` : '—'}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-400">
                  {teamBInnings ? `(${teamBInnings.oversBowled || '0.0'} ov)` : 'Yet to bat'}
                </div>
              </div>
            </div>
          </div>

          {/* Result / Chase / Toss Footer Strip */}
          {(match.result?.summaryText || chaseSummary || match.statusNote || match.toss) && (
            <div className="px-4 sm:px-5 py-2.5 bg-slate-950/40 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-bold text-emerald-300">
                {match.result?.summaryText || chaseSummary || match.statusNote || 'Match scheduled'}
              </div>
              {match.toss && (
                <div className="text-slate-400">
                  Toss: {match.toss.winnerTeamName} chose to {match.toss.decision.toLowerCase()}
                </div>
              )}
            </div>
          )}

          {/* Player of the Match Highlight */}
          {match.result?.playerOfTheMatchName && (
            <div className="px-4 sm:px-5 py-2.5 bg-amber-500/10 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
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

      {/* Unified Scope Switcher (Full Match Single-Screen + Optional Innings Focus) & Sub-Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl flex-1">
          <button
            type="button"
            onClick={() => setInningsScope('all')}
            className={`min-h-[42px] py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 sm:flex-initial ${
              inningsScope === 'all'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Full Match</span>
          </button>

          {analytics1 && (
            <button
              type="button"
              onClick={() => setInningsScope(1)}
              className={`min-h-[42px] py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 ${
                inningsScope === 1
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="truncate">{analytics1.battingShortName}</span>
              <span className="font-mono tabular-nums opacity-85">
                {analytics1.innings.totalRuns ?? 0}/{analytics1.innings.wickets ?? 0}
              </span>
            </button>
          )}

          {analytics2 && (
            <button
              type="button"
              onClick={() => setInningsScope(2)}
              className={`min-h-[42px] py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 ${
                inningsScope === 2
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="truncate">{analytics2.battingShortName}</span>
              <span className="font-mono tabular-nums opacity-85">
                {hasInn2Activity
                  ? `${analytics2.innings.totalRuns ?? 0}/${analytics2.innings.wickets ?? 0}`
                  : 'Upcoming'}
              </span>
            </button>
          )}
        </div>

        {/* Sub-Tabs + Export Actions when Header hidden */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl flex-1 sm:flex-initial">
            {[
              { id: 'scorecard' as const, label: 'Scorecard' },
              { id: 'overs' as const, label: 'Overs' },
              { id: 'info' as const, label: 'XI & Info' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition flex-1 sm:flex-initial ${
                  activeSubTab === tab.id
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!showHeader && showShareButton && (
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="min-h-[40px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap transition shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>PDF / Image</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: FULL SINGLE-SCREEN SCORECARD (BOTH INNINGS COMPLETE ON ONE SCREEN) */}
      {activeSubTab === 'scorecard' && (
        <div className="space-y-5">
          {visibleInningsList.map(({ analytics, label }) => (
            <InningsFullSection
              key={analytics.inningsNumber}
              match={match}
              analytics={analytics}
              sectionLabel={label}
            />
          ))}

          {inningsScope === 'all' && !hasInn2Activity && (
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 flex items-center justify-between gap-2">
              <span className="font-bold text-slate-300">
                2nd Innings · {teamBName}
              </span>
              <span className="font-mono">Yet to bat</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OVER-BY-OVER PROGRESSION */}
      {activeSubTab === 'overs' && (
        <div className="space-y-4">
          {visibleInningsList.map(({ analytics, label }) => (
            <div
              key={analytics.inningsNumber}
              className="p-4 sm:p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-200 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <span>
                    {label} · Over-by-Over ({analytics.battingTeamName})
                  </span>
                </h4>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {analytics.overSummaries.length}{' '}
                  {analytics.overSummaries.length === 1 ? 'Over' : 'Overs'}
                </span>
              </div>

              {analytics.overSummaries.length > 0 ? (
                <div className="divide-y divide-slate-800">
                  {[...analytics.overSummaries].reverse().map((ov) => (
                    <div
                      key={ov.overNumber}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center justify-between sm:justify-start gap-3">
                        <span className="font-mono tabular-nums text-xs font-black text-emerald-400 min-w-[54px]">
                          Ov {ov.overNumber}
                        </span>
                        <div className="text-xs">
                          <span className="font-semibold text-white">{ov.bowlerName}</span>
                          <span className="text-slate-400 font-mono tabular-nums ml-2">
                            {ov.runsInOver} runs
                            {ov.wicketsInOver > 0 ? ` · ${ov.wicketsInOver}W` : ''} · Score{' '}
                            <strong className="text-slate-200">{ov.cumulativeScore}</strong>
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
                              className={`min-w-7 h-7 px-2 rounded-lg flex items-center justify-center text-xs font-bold font-mono tabular-nums whitespace-nowrap ${
                                formatted.kind === 'wicket'
                                  ? 'bg-red-600 text-white'
                                  : formatted.kind === 'four' || formatted.kind === 'six'
                                  ? 'bg-emerald-600 text-white'
                                  : formatted.kind === 'wide'
                                  ? 'bg-sky-600 text-white'
                                  : formatted.kind === 'noball'
                                  ? 'bg-indigo-600 text-white'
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
                <p className="text-xs text-slate-500 py-4 text-center">
                  Ball-by-ball over progression will appear once deliveries are bowled.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: PLAYING XI & MATCH INFO */}
      {activeSubTab === 'info' && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
              Match Details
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
                  Overs · {match.ballType})
                </span>
              </div>
              {match.toss && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Users className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>
                    Toss: <strong className="text-white">{match.toss.winnerTeamName}</strong>{' '}
                    elected to {match.toss.decision}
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
                  className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2.5"
                >
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-200">
                    {label} · Playing XI
                  </h4>
                  {playerIds.length > 0 ? (
                    <div className="divide-y divide-slate-800/60">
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
                            className="py-1.5 flex items-center justify-between gap-2 text-xs"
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
                    <p className="text-xs text-slate-500">Playing XI not announced yet.</p>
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
