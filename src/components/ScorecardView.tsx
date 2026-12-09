import React, { useState } from 'react';
import { CricketMatch, MatchInnings } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { Shield, Award, Users, ChevronRight, Activity } from 'lucide-react';
import { SponsorAdSlot } from './sponsors/SponsorAdSlot';

interface ScorecardViewProps {
  match: CricketMatch;
}

export const ScorecardView: React.FC<ScorecardViewProps> = ({ match }) => {
  const [selectedInningsNum, setSelectedInningsNum] = useState<1 | 2>(
    match?.currentInningsNumber || 1
  );

  if (!match) {
    return (
      <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl">
        <p className="text-slate-400 text-sm">Scorecard unavailable for this match.</p>
      </div>
    );
  }

  const innings: MatchInnings | undefined =
    selectedInningsNum === 1 ? match.innings1 : match.innings2;

  if (!innings) {
    return (
      <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl">
        <p className="text-slate-400 text-sm">Innings data not yet available for this match.</p>
      </div>
    );
  }

  // Calculate overs decimal for run rate
  const [ovPart, bPart] = (innings.oversBowled || '0.0').split('.');
  const oversCompleted = parseInt(ovPart || '0', 10) + parseInt(bPart || '0', 10) / 6;
  const runRate = oversCompleted > 0 ? ((innings.totalRuns ?? 0) / oversCompleted).toFixed(2) : '0.00';

  // Did not bat players
  const battingSquad = innings.battingTeamId === match.teamA?.teamId ? match.teamA : match.teamB;
  const battedPlayerIds = (innings.batsmen || []).map((b) => b.playerId);
  const didNotBat = (battingSquad?.playingXI || []).filter((id) => !battedPlayerIds.includes(id));

  return (
    <div className="space-y-6">
      {/* Innings Switcher Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-900 border border-slate-800 rounded-xl">
        <button
          onClick={() => setSelectedInningsNum(1)}
          className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 ${
            selectedInningsNum === 1
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <span>1st Innings: {match.innings1?.battingTeamName || match.teamA?.teamName || 'Team 1'}</span>
          <span className="opacity-80">({match.innings1?.totalRuns ?? 0}/{match.innings1?.wickets ?? 0})</span>
        </button>

        {match.innings2 && (
          <button
            onClick={() => setSelectedInningsNum(2)}
            className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 ${
              selectedInningsNum === 2
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>2nd Innings: {match.innings2.battingTeamName || match.teamB?.teamName || 'Team 2'}</span>
            <span className="opacity-80">({match.innings2.totalRuns ?? 0}/{match.innings2.wickets ?? 0})</span>
          </button>
        )}
      </div>

      {/* Innings Summary Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            {innings.battingTeamName} Batting
          </span>
          <div className="flex items-baseline gap-3 mt-0.5">
            <h3 className="text-3xl font-black text-white">
              {innings.totalRuns}
              <span className="text-xl text-slate-400 font-normal">/{innings.wickets}</span>
            </h3>
            <span className="text-sm font-semibold text-slate-400">
              ({innings.oversBowled} / {innings.maxOvers} ov)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-right">
          <div>
            <p className="text-xs text-slate-400 font-medium">Run Rate</p>
            <p className="text-base font-bold text-white">{runRate}</p>
          </div>
          {innings.target && (
            <div className="pl-4 border-l border-slate-800">
              <p className="text-xs text-slate-400 font-medium">Target</p>
              <p className="text-base font-bold text-emerald-400">{innings.target}</p>
            </div>
          )}
        </div>
      </div>

      {/* BATTING SCORECARD TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Batting</h4>
          <span className="text-xs text-slate-500">R: Runs | B: Balls | SR: Strike Rate</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-950/40">
                <th className="py-2.5 px-4">Batter</th>
                <th className="py-2.5 px-3">Dismissal</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right">B</th>
                <th className="py-2.5 px-3 text-right">4s</th>
                <th className="py-2.5 px-3 text-right">6s</th>
                <th className="py-2.5 px-4 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(innings.batsmen || []).map((b) => (
                <tr key={b.playerId} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{b.name}</span>
                      {b.isStriker && !b.isOut && (
                        <span className="text-emerald-400 font-bold">*</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-400 max-w-xs truncate">
                    {b.isOut ? (
                      b.dismissal?.description || 'Out'
                    ) : (
                      <span className="text-emerald-400 font-medium">not out</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-black text-white">{b.runs}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{b.balls ?? 0}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{b.fours ?? 0}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{b.sixes ?? 0}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-300">{(b.strikeRate ?? 0).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Extras & Total Rows */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>
              Extras: <strong className="text-white">{innings.extras?.total ?? 0}</strong> (b {innings.extras?.byes ?? 0}, lb {innings.extras?.legByes ?? 0}, w {innings.extras?.wides ?? 0}, nb {innings.extras?.noBalls ?? 0}, p {innings.extras?.penalty ?? 0})
            </span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold text-white pt-2 border-t border-slate-800/80">
            <span>Total</span>
            <span>
              {innings.totalRuns ?? 0}/{innings.wickets ?? 0}{' '}
              <span className="text-slate-400 font-normal">({innings.oversBowled || '0.0'} Overs, RR: {runRate})</span>
            </span>
          </div>
        </div>

        {/* Did Not Bat */}
        {didNotBat.length > 0 && (
          <div className="p-4 bg-slate-900 border-t border-slate-800 text-xs">
            <span className="text-slate-400 font-semibold block mb-1">Yet to Bat:</span>
            <div className="flex flex-wrap gap-1.5">
              {didNotBat.map((id) => {
                const snapName = battingSquad?.playerSnapshots?.[id]?.name;
                const engineName = cricketEngine.getPlayerName(id, match);
                const resolvedName =
                  snapName || (engineName && engineName !== id ? engineName : id.replace(/^(ply|rwp|lqe|ijs)-/, 'Player '));
                return (
                  <span
                    key={id}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700/60 text-xs"
                  >
                    {resolvedName}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* BOWLING SCORECARD TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Bowling</h4>
          <span className="text-xs text-slate-500">O: Overs | M: Maidens | R: Runs | W: Wickets | Econ: Economy</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800/80 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-950/40">
                <th className="py-2.5 px-4">Bowler</th>
                <th className="py-2.5 px-3 text-right">O</th>
                <th className="py-2.5 px-3 text-right">M</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right font-bold text-white">W</th>
                <th className="py-2.5 px-3 text-right">Econ</th>
                <th className="py-2.5 px-3 text-right">WD</th>
                <th className="py-2.5 px-4 text-right">NB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(innings.bowlers || []).map((bw) => (
                <tr key={bw.playerId} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{bw.name}</span>
                      {bw.isActive && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right text-slate-300 font-mono">{bw.overs}</td>
                  <td className="py-3 px-3 text-right text-slate-400">{bw.maidens}</td>
                  <td className="py-3 px-3 text-right text-slate-300">{bw.runs ?? 0}</td>
                  <td className="py-3 px-3 text-right font-black text-emerald-400">{bw.wickets ?? 0}</td>
                  <td className="py-3 px-3 text-right font-mono text-slate-300">{(bw.economy ?? 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-right text-slate-400">{bw.wides ?? 0}</td>
                  <td className="py-3 px-4 text-right text-slate-400">{bw.noBalls ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FALL OF WICKETS & PARTNERSHIPS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Fall of Wickets */}
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            Fall of Wickets
          </h4>
          {innings.fallOfWickets && innings.fallOfWickets.length > 0 ? (
            <div className="space-y-2">
              {innings.fallOfWickets.map((fow) => (
                <div
                  key={fow.wicketNumber}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40 text-xs"
                >
                  <span className="font-bold text-white">
                    {fow.wicketNumber}-{fow.teamScore}
                  </span>
                  <span className="text-slate-400 truncate max-w-[120px]">{fow.playerName}</span>
                  <span className="text-slate-500 font-mono">ov {fow.overs}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No wickets fallen in this innings.</p>
          )}
        </div>

        {/* Partnerships */}
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            Key Partnerships
          </h4>
          {innings.partnerships && innings.partnerships.length > 0 ? (
            <div className="space-y-2">
              {innings.partnerships.map((p, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2 rounded-xl text-xs ${
                    p.isCurrent
                      ? 'bg-emerald-950/30 border border-emerald-500/30 text-white'
                      : 'bg-slate-800/40 text-slate-300'
                  }`}
                >
                  <div className="truncate max-w-[150px]">
                    <span className="font-semibold text-slate-200">{p.batter1Name} & {p.batter2Name}</span>
                    {p.isCurrent && <span className="ml-1 text-[10px] text-emerald-400 font-bold">(Current)</span>}
                  </div>
                  <span className="font-mono font-bold text-white">
                    {p.runs} <span className="text-slate-500 font-normal">({p.balls}b)</span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">No partnerships recorded yet.</p>
          )}
        </div>
      </div>

      {/* Official Scorecard Sponsor Placement */}
      <SponsorAdSlot
        placement="scorecard"
        variant="compact_strip"
        tournamentId={match.tournamentId}
        matchId={match.id}
      />
    </div>
  );
};
