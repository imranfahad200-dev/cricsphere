import React, { useState } from 'react';
import { Player, MatchRecord } from '../types';
import { db } from '../services/db';
import { X, Award } from 'lucide-react';

interface LogMatchModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  onClose: () => void;
}

export const LogMatchModal: React.FC<LogMatchModalProps> = ({
  players,
  preSelectedPlayerId,
  onClose,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players[0]?.id || '');
  const [matchDate, setMatchDate] = useState(new Date().toISOString().split('T')[0]);
  const [opponent, setOpponent] = useState('Lahore Regional Academy U19');
  const [matchType, setMatchType] = useState<'T20' | '50-Over (ODI)' | 'Multi-Day / Two-Day' | 'Practice Match' | 'Super Over'>('50-Over (ODI)');
  const [venue, setVenue] = useState('National Cricket Stadium Ground #2');
  const [result, setResult] = useState<'Won' | 'Lost' | 'Tied' | 'Draw'>('Won');

  // Batting stats
  const [runs, setRuns] = useState(48);
  const [ballsFaced, setBallsFaced] = useState(38);
  const [fours, setFours] = useState(5);
  const [sixes, setSixes] = useState(2);
  const [dismissal, setDismissal] = useState('Caught behind at 3rd slip');
  const [battingPosition, setBattingPosition] = useState(3);

  // Bowling stats
  const [overs, setOvers] = useState(7);
  const [maidens, setMaidens] = useState(1);
  const [runsConceded, setRunsConceded] = useState(32);
  const [wickets, setWickets] = useState(2);
  const [dotBalls, setDotBalls] = useState(24);

  // Fielding stats
  const [catches, setCatches] = useState(1);
  const [runOuts, setRunOuts] = useState(0);
  const [stumpings, setStumpings] = useState(0);

  const [coachReview, setCoachReview] = useState(
    'Very solid game control in middle overs. Rotated strike nicely and seized boundary scoring opportunities.'
  );

  const strikeRate = ballsFaced > 0 ? Number(((runs / ballsFaced) * 100).toFixed(1)) : 0;
  const economy = overs > 0 ? Number((runsConceded / overs).toFixed(2)) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const record: Omit<MatchRecord, 'id'> = {
      playerId,
      matchDate,
      opponent,
      matchType,
      venue,
      result,
      runs: Number(runs),
      ballsFaced: Number(ballsFaced),
      fours: Number(fours),
      sixes: Number(sixes),
      strikeRate,
      dismissal,
      battingPosition: Number(battingPosition),
      overs: Number(overs),
      maidens: Number(maidens),
      runsConceded: Number(runsConceded),
      wickets: Number(wickets),
      economy,
      dotBalls: Number(dotBalls),
      catches: Number(catches),
      runOuts: Number(runOuts),
      stumpings: Number(stumpings),
      extras: 0,
      fieldingErrors: 0,
      coachReview,
    };

    db.addMatchRecord(record);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-black text-white">Log Match Performance Scorecard</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 flex-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Player</label>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.primaryRole})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Match Date</label>
              <input
                type="date"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-slate-300 font-bold mb-1">Opponent Team</label>
              <input
                type="text"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Match Format</label>
              <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="T20">T20</option>
                <option value="50-Over">50-Over</option>
                <option value="Multi-Day">Multi-Day</option>
                <option value="Practice Match">Practice Match</option>
              </select>
            </div>
          </div>

          {/* Batting Inputs */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
              Batting Performance (SR: {strikeRate})
            </span>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-slate-400 mb-0.5">Runs</label>
                <input
                  type="number"
                  value={runs}
                  onChange={(e) => setRuns(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Balls</label>
                <input
                  type="number"
                  value={ballsFaced}
                  onChange={(e) => setBallsFaced(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">4s / 6s</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={fours}
                    onChange={(e) => setFours(Number(e.target.value))}
                    className="w-1/2 px-1 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                  />
                  <input
                    type="number"
                    value={sixes}
                    onChange={(e) => setSixes(Number(e.target.value))}
                    className="w-1/2 px-1 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Batting Pos</label>
                <input
                  type="number"
                  value={battingPosition}
                  onChange={(e) => setBattingPosition(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
            </div>
            <div>
              <input
                type="text"
                placeholder="Dismissal mode (e.g. Not Out, Bowled, Caught)..."
                value={dismissal}
                onChange={(e) => setDismissal(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
              />
            </div>
          </div>

          {/* Bowling Inputs */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">
              Bowling Performance (Econ: {economy})
            </span>
            <div className="grid grid-cols-5 gap-2">
              <div>
                <label className="block text-slate-400 mb-0.5">Overs</label>
                <input
                  type="number"
                  step="0.1"
                  value={overs}
                  onChange={(e) => setOvers(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Maidens</label>
                <input
                  type="number"
                  value={maidens}
                  onChange={(e) => setMaidens(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Runs</label>
                <input
                  type="number"
                  value={runsConceded}
                  onChange={(e) => setRunsConceded(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Wickets</label>
                <input
                  type="number"
                  value={wickets}
                  onChange={(e) => setWickets(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Dots</label>
                <input
                  type="number"
                  value={dotBalls}
                  onChange={(e) => setDotBalls(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
            </div>
          </div>

          {/* Fielding */}
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
              Fielding Impact
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-400 mb-0.5">Catches</label>
                <input
                  type="number"
                  value={catches}
                  onChange={(e) => setCatches(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Run Outs</label>
                <input
                  type="number"
                  value={runOuts}
                  onChange={(e) => setRunOuts(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Stumpings</label>
                <input
                  type="number"
                  value={stumpings}
                  onChange={(e) => setStumpings(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Head Coach Match Review</label>
            <textarea
              rows={2}
              value={coachReview}
              onChange={(e) => setCoachReview(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition shadow-lg shadow-purple-950"
            >
              Log Match Performance
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
