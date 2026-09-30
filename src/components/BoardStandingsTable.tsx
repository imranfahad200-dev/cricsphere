import React from 'react';
import { boardService } from '../services/boardService';
import { Trophy, TrendingUp, Shield, Award, AlertCircle } from 'lucide-react';

interface BoardStandingsTableProps {
  competitionId: string;
  onSelectTeam?: (teamId: string) => void;
}

export const BoardStandingsTable: React.FC<BoardStandingsTableProps> = ({
  competitionId,
  onSelectTeam,
}) => {
  const competition = boardService.getCompetitionById(competitionId);
  const rows = boardService.getCompetitionPointsTable(competitionId);

  if (!competition) {
    return (
      <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
        <Trophy className="w-10 h-10 text-slate-500 mx-auto" />
        <h4 className="text-base font-bold text-white">No Competition Selected</h4>
        <p className="text-xs text-slate-400">
          Select or create an official sanctioned competition to view the points table and net run rate standings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Competition Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-black">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-white text-base leading-tight">{competition.name}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Season {competition.season} • {competition.type} ({competition.format}, {competition.totalOvers} ov)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300">
            Win: 2 pts • Tie/NR: 1 pt
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
              competition.status === 'Active' || competition.status === 'IN_PROGRESS'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
            }`}
          >
            {competition.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Standings Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/80 text-slate-400 font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 text-center w-12">Pos</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-3 text-center">P</th>
                <th className="py-3 px-3 text-center text-emerald-400">W</th>
                <th className="py-3 px-3 text-center text-rose-400">L</th>
                <th className="py-3 px-3 text-center text-amber-400">T</th>
                <th className="py-3 px-3 text-center text-slate-400">NR</th>
                <th className="py-3 px-3 text-center font-black text-white bg-slate-800/40">PTS</th>
                <th className="py-3 px-4 text-right">NRR</th>
                <th className="py-3 px-3 text-center hidden sm:table-cell">Form</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500 italic">
                    No teams currently registered or scheduled in this competition.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const isQualifyingZone = idx < 2; // Top 2 qualify
                  const isPositiveNrr = row.netRunRate >= 0;

                  return (
                    <tr
                      key={row.teamId}
                      className={`hover:bg-slate-850/60 transition ${
                        isQualifyingZone ? 'bg-emerald-950/10' : ''
                      }`}
                    >
                      {/* Position */}
                      <td className="py-3.5 px-3 text-center font-bold font-mono">
                        <div className="flex items-center justify-center gap-1">
                          {isQualifyingZone && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" title="Qualification Zone" />
                          )}
                          <span className={isQualifyingZone ? 'text-emerald-400 font-black' : 'text-slate-400'}>
                            {row.position}
                          </span>
                        </div>
                      </td>

                      {/* Team */}
                      <td className="py-3.5 px-4 font-bold text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-black text-[11px] text-emerald-400 overflow-hidden shrink-0">
                            {row.teamLogo ? (
                              <img src={row.teamLogo} alt="" className="w-full h-full object-cover" />
                            ) : (
                              row.teamName.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <button
                              onClick={() => onSelectTeam?.(row.teamId)}
                              className="font-bold text-white hover:text-emerald-400 transition text-left block"
                            >
                              {row.teamName}
                            </button>
                            <span className="text-[10px] text-slate-400 font-normal">
                              Runs: {row.runsScored}/{row.oversFaced} ov
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Matches Played */}
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-300">
                        {row.played}
                      </td>

                      {/* Won */}
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-emerald-400">
                        {row.won}
                      </td>

                      {/* Lost */}
                      <td className="py-3.5 px-3 text-center font-mono text-rose-400">
                        {row.lost}
                      </td>

                      {/* Tied */}
                      <td className="py-3.5 px-3 text-center font-mono text-amber-400">
                        {row.tied}
                      </td>

                      {/* No Result */}
                      <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                        {row.noResult}
                      </td>

                      {/* Points */}
                      <td className="py-3.5 px-3 text-center font-mono font-black text-white bg-slate-800/40 text-sm">
                        {row.points}
                      </td>

                      {/* Net Run Rate */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold">
                        <span className={isPositiveNrr ? 'text-emerald-400' : 'text-rose-400'}>
                          {isPositiveNrr ? `+${row.netRunRate.toFixed(3)}` : row.netRunRate.toFixed(3)}
                        </span>
                      </td>

                      {/* Form Guide */}
                      <td className="py-3.5 px-3 text-center hidden sm:table-cell">
                        <div className="flex items-center justify-center gap-1">
                          {row.form.length === 0 ? (
                            <span className="text-slate-600 font-mono text-[10px]">-</span>
                          ) : (
                            row.form.map((result, rIdx) => (
                              <span
                                key={rIdx}
                                className={`w-4 h-4 rounded text-[9px] font-black flex items-center justify-center ${
                                  result === 'W'
                                    ? 'bg-emerald-500 text-slate-950'
                                    : result === 'L'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-amber-500 text-slate-950'
                                }`}
                              >
                                {result}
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

        {/* Footnote */}
        <div className="bg-slate-950/90 px-4 py-2.5 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
            <span>Top 2 Teams qualify for Championship Playoffs</span>
          </div>
          <span className="font-mono text-slate-500">
            NRR = (Runs Scored / Overs Faced) - (Runs Conceded / Overs Bowled)
          </span>
        </div>
      </div>
    </div>
  );
};
