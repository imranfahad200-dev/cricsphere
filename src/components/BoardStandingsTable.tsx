import React, { useEffect, useState } from 'react';
import { boardService } from '../services/boardService';
import { CricketMatch } from '../types';
import { CheckCircle2, Layers, Radio, Trophy } from 'lucide-react';

interface BoardStandingsTableProps {
  competitionId: string;
  onSelectTeam?: (teamId: string) => void;
  onOpenScorecard?: (match: CricketMatch) => void;
}

type StandingRow = {
  teamId: string;
  teamName: string;
  shortName?: string;
  teamLogo?: string;
  position: number;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
  runsScored: number;
  oversFaced: number;
  form: ('W' | 'L' | 'T' | 'NR')[];
};

export const BoardStandingsTable: React.FC<BoardStandingsTableProps> = ({
  competitionId,
  onSelectTeam,
  onOpenScorecard,
}) => {
  const [selectedPoolId, setSelectedPoolId] = useState<string>('ALL');

  useEffect(() => {
    setSelectedPoolId('ALL');
  }, [competitionId]);

  const competition = boardService.getCompetitionById(competitionId);
  const poolTables = boardService.getCompetitionPoolPointsTables(competitionId);
  const overallRows = boardService.getCompetitionPointsTable(competitionId);

  if (!competition) {
    return (
      <div className="p-8 text-center bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl space-y-3">
        <Trophy className="w-10 h-10 text-[var(--cs-text-muted)] mx-auto" />
        <h4 className="text-base font-extrabold text-[var(--cs-text)]">No Tournament Selected</h4>
        <p className="text-xs text-[var(--cs-text-secondary)]">
          Select or create a board tournament to view pool-wise standings and match results.
        </p>
      </div>
    );
  }

  const renderTable = (rows: StandingRow[], qualifiersCount = 2) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--cs-border)] bg-[var(--cs-surface-inset)] text-[var(--cs-text-muted)] font-mono text-[11px] uppercase tracking-wider">
            <th className="py-2.5 px-3 text-center w-12">Pos</th>
            <th className="py-2.5 px-4">Team</th>
            <th className="py-2.5 px-2.5 text-center">P</th>
            <th className="py-2.5 px-2.5 text-center text-[var(--cs-accent)]">W</th>
            <th className="py-2.5 px-2.5 text-center text-rose-500">L</th>
            <th className="py-2.5 px-2.5 text-center text-[var(--cs-gold)]">T</th>
            <th className="py-2.5 px-2.5 text-center">NR</th>
            <th className="py-2.5 px-3 text-center font-black text-[var(--cs-text)] bg-[var(--cs-surface-2)]">
              PTS
            </th>
            <th className="py-2.5 px-4 text-right">NRR</th>
            <th className="py-2.5 px-3 text-center hidden sm:table-cell">Form</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--cs-border)]">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={10}
                className="py-8 text-center text-[var(--cs-text-muted)] italic text-xs"
              >
                No teams assigned or match results recorded yet.
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => {
              const isQualifyingZone = idx < qualifiersCount;
              const isPositiveNrr = row.netRunRate >= 0;

              return (
                <tr
                  key={row.teamId}
                  className={`transition hover:bg-[var(--cs-surface-2)] ${
                    isQualifyingZone ? 'bg-[var(--cs-accent)]/6' : ''
                  }`}
                >
                  <td className="py-3 px-3 text-center font-bold font-mono tabular-nums">
                    <span
                      className={
                        isQualifyingZone
                          ? 'text-[var(--cs-accent)] font-black'
                          : 'text-[var(--cs-text-muted)]'
                      }
                    >
                      {row.position}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-bold text-[var(--cs-text)]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[var(--cs-surface-2)] border border-[var(--cs-border)] flex items-center justify-center font-black text-[11px] text-[var(--cs-accent)] overflow-hidden shrink-0">
                        {row.teamLogo ? (
                          <img src={row.teamLogo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          row.teamName.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectTeam?.(row.teamId)}
                          className="font-extrabold text-[var(--cs-text)] hover:text-[var(--cs-accent)] transition text-left block truncate cursor-pointer"
                        >
                          {row.teamName}
                        </button>
                        <span className="text-[10px] text-[var(--cs-text-muted)] font-mono tabular-nums">
                          Runs: {row.runsScored}/{row.oversFaced} ov
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-2.5 text-center font-mono tabular-nums font-bold text-[var(--cs-text-secondary)]">
                    {row.played}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono tabular-nums font-bold text-[var(--cs-accent)]">
                    {row.won}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono tabular-nums text-rose-500 font-semibold">
                    {row.lost}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono tabular-nums text-[var(--cs-gold)] font-semibold">
                    {row.tied}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono tabular-nums text-[var(--cs-text-muted)]">
                    {row.noResult}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums font-black text-[var(--cs-text)] bg-[var(--cs-surface-2)] text-sm">
                    {row.points}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                    <span
                      className={
                        isPositiveNrr ? 'text-[var(--cs-accent)]' : 'text-rose-500'
                      }
                    >
                      {isPositiveNrr
                        ? `+${row.netRunRate.toFixed(3)}`
                        : row.netRunRate.toFixed(3)}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-center hidden sm:table-cell">
                    <div className="flex items-center justify-center gap-1">
                      {row.form.length === 0 ? (
                        <span className="text-[var(--cs-text-muted)] font-mono text-[10px]">
                          -
                        </span>
                      ) : (
                        row.form.map((res, rIdx) => (
                          <span
                            key={rIdx}
                            className={`w-4 h-4 rounded text-[9px] font-black flex items-center justify-center ${
                              res === 'W'
                                ? 'bg-emerald-600 text-white'
                                : res === 'L'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-500 text-slate-950'
                            }`}
                          >
                            {res === 'NR' ? 'N' : res}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  const renderMatchResultList = (matches: CricketMatch[], heading: string) => {
    if (matches.length === 0) return null;
    return (
      <div className="border-t border-[var(--cs-border)] bg-[var(--cs-surface-2)] p-3.5 space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--cs-text-muted)]">
          {heading} ({matches.length})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {matches.map((m) => {
            const isLive = m.status === 'Live' || m.status === 'Innings Break';
            const isDone = m.status === 'Completed' || m.status === 'Abandoned';
            return (
              <div
                key={m.id}
                onClick={() => onOpenScorecard?.(m)}
                className={`p-3 rounded-xl bg-[var(--cs-surface)] border border-[var(--cs-border)] flex items-center justify-between gap-3 ${
                  onOpenScorecard ? 'cursor-pointer hover:border-[var(--cs-border-strong)] transition' : ''
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-extrabold text-[var(--cs-text)] truncate">
                    {m.teamA.shortName || m.teamA.teamName} vs{' '}
                    {m.teamB.shortName || m.teamB.teamName}
                  </div>
                  <div className="text-[11px] flex items-center gap-1.5 truncate">
                    {isDone ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-[var(--cs-accent)] shrink-0" />
                        <span className="text-[var(--cs-accent)] font-semibold truncate">
                          {m.result?.summaryText || m.status}
                        </span>
                      </>
                    ) : isLive ? (
                      <>
                        <Radio className="w-3 h-3 text-rose-500 shrink-0" />
                        <span className="text-rose-500 font-semibold truncate">
                          {m.statusNote || 'Live now'}
                        </span>
                      </>
                    ) : (
                      <span className="text-[var(--cs-text-muted)] font-mono tabular-nums">
                        {m.date || m.scheduledDate || 'Scheduled'} · {m.time || m.scheduledTime || 'TBD'}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-mono tabular-nums font-bold text-[var(--cs-text-secondary)] shrink-0">
                  {m.innings1.totalRuns}/{m.innings1.wickets}
                  {m.innings2 && (m.innings2.legalBallsBowled > 0 || m.innings2.totalRuns > 0)
                    ? ` · ${m.innings2.totalRuns}/${m.innings2.wickets}`
                    : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const hasPools = poolTables.pools.length > 0;
  const visiblePools =
    selectedPoolId === 'ALL'
      ? poolTables.pools
      : poolTables.pools.filter((p) => p.pool.id === selectedPoolId);

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Competition Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--cs-surface)] border border-[var(--cs-border)] p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[var(--cs-gold)]/15 border border-[var(--cs-gold)]/35 flex items-center justify-center text-[var(--cs-gold)] shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-black text-[var(--cs-text)] text-base leading-tight truncate">
              {competition.name}
            </h3>
            <p className="text-xs text-[var(--cs-text-secondary)] mt-0.5">
              Season {competition.season} · {competition.type} ({competition.format},{' '}
              {competition.totalOvers} ov)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono text-[var(--cs-text-muted)]">
            Win: {competition.pointsForWin ?? 2} pts · Tie/NR: {competition.pointsForTie ?? 1} pt
          </span>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/35">
            {competition.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Pool Selector Tab Rail */}
      {hasPools && (
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--cs-surface)] border border-[var(--cs-border)] p-2 rounded-2xl">
          <button
            type="button"
            onClick={() => setSelectedPoolId('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              selectedPoolId === 'ALL'
                ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] font-extrabold shadow-sm'
                : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)]'
            }`}
          >
            All Pools ({poolTables.pools.length})
          </button>
          {poolTables.pools.map(({ pool, matches }) => (
            <button
              key={pool.id}
              type="button"
              onClick={() => setSelectedPoolId(pool.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedPoolId === pool.id
                  ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] font-extrabold shadow-sm'
                  : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)]'
              }`}
            >
              {pool.poolName}{' '}
              <span className="font-mono tabular-nums opacity-75">({matches.length})</span>
            </button>
          ))}
        </div>
      )}

      {/* Separate Pool-Wise Standings & Results */}
      {hasPools ? (
        <div className="space-y-5">
          {visiblePools.map(({ pool, rows, matches, completedMatches, liveMatches, upcomingMatches }) => {
            const qualifiers = pool.qualifiersCount || 2;
            return (
              <div
                key={pool.id}
                className="bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-2xl overflow-hidden shadow-sm"
              >
                <div className="px-4 py-3 border-b border-[var(--cs-border)] bg-[var(--cs-surface-2)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[var(--cs-accent)]/15 border border-[var(--cs-accent)]/30 flex items-center justify-center text-[var(--cs-accent)]">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm sm:text-base font-extrabold text-[var(--cs-text)]">
                        {pool.poolName} — Points Table & Results
                      </h4>
                      <p className="text-[11px] font-mono tabular-nums text-[var(--cs-text-muted)]">
                        {rows.length} Teams · {matches.length} Matches · {completedMatches.length}{' '}
                        Completed · Top {qualifiers} qualify
                      </p>
                    </div>
                  </div>
                </div>

                {renderTable(rows, qualifiers)}

                {renderMatchResultList(
                  [...liveMatches, ...completedMatches, ...upcomingMatches],
                  `${pool.poolName} Results & Fixtures`
                )}

                <div className="bg-[var(--cs-surface-inset)] px-4 py-2 border-t border-[var(--cs-border)] text-[11px] text-[var(--cs-text-muted)] flex flex-wrap items-center justify-between gap-2">
                  <span>Top {qualifiers} in {pool.poolName} qualify for Playoffs</span>
                  <span className="font-mono">
                    NRR = (Runs Scored / Overs Faced) - (Runs Conceded / Overs Bowled)
                  </span>
                </div>
              </div>
            );
          })}

          {selectedPoolId === 'ALL' && poolTables.unassignedMatches.length > 0 && (
            <div className="bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-2xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-[var(--cs-border)] bg-[var(--cs-surface-2)]">
                <h4 className="text-sm font-extrabold text-[var(--cs-text)]">
                  Knockout / Unassigned Matches
                </h4>
              </div>
              {renderMatchResultList(poolTables.unassignedMatches, 'Results & Fixtures')}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-2xl overflow-hidden shadow-sm">
          {renderTable(overallRows, 2)}
          <div className="bg-[var(--cs-surface-inset)] px-4 py-2.5 border-t border-[var(--cs-border)] text-[11px] text-[var(--cs-text-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>Top 2 Teams qualify for Championship Playoffs</span>
            <span className="font-mono">
              NRR = (Runs Scored / Overs Faced) - (Runs Conceded / Overs Bowled)
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
