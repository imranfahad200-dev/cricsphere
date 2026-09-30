import React, { useState } from 'react';
import { Player, FitnessRecord } from '../types';
import { db } from '../services/db';
import { X, Activity } from 'lucide-react';

interface LogFitnessModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  onClose: () => void;
}

export const LogFitnessModal: React.FC<LogFitnessModalProps> = ({
  players,
  preSelectedPlayerId,
  onClose,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [weightKg, setWeightKg] = useState(68);
  const [heightCm, setHeightCm] = useState(178);

  const [yoYoTestLevel, setYoYoTestLevel] = useState('19.4');
  const [beepTestLevel, setBeepTestLevel] = useState('13.1');
  const [sprint20mSec, setSprint20mSec] = useState(2.95);
  const [sprint40mSec, setSprint40mSec] = useState(5.2);
  const [run2kmMinSec, setRun2kmMinSec] = useState('7:45');
  const [pushUpsCount, setPushUpsCount] = useState(48);
  const [verticalJumpCm, setVerticalJumpCm] = useState(52);
  const [plankSec, setPlankSec] = useState(120);
  const [coachNotes, setCoachNotes] = useState('High aerobic capacity. Improved Yo-Yo test score by 0.6 levels.');

  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  // Calculate overall fitness score roughly
  const overallFitnessScore = Math.min(
    100,
    Math.round(Number(yoYoTestLevel) * 4 + (60 / sprint20mSec) + pushUpsCount * 0.4)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const record: Omit<FitnessRecord, 'id'> = {
      playerId,
      date,
      weightKg: Number(weightKg),
      heightCm: Number(heightCm),
      bmi,
      yoYoTestLevel,
      beepTestLevel,
      sprint20mSec: Number(sprint20mSec),
      sprint40mSec: Number(sprint40mSec),
      run1kmMinSec: '3:45',
      run2kmMinSec,
      pushUpsCount: Number(pushUpsCount),
      sitUpsCount: 42,
      squatsCount: 50,
      plankSec: Number(plankSec),
      verticalJumpCm: Number(verticalJumpCm),
      broadJumpCm: 215,
      agilityTestSec: 15.4,
      reactionTestMs: 225,
      flexibilityScore: 8,
      mobilityScore: 8,
      overallFitnessScore,
      coachNotes,
    };

    db.addFitnessRecord(record);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-black text-white">Log Physical Fitness & Yo-Yo Test</h3>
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
                    {p.name} ({p.group})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Test Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Biometrics */}
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <label className="block text-slate-400 mb-0.5">Weight (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-0.5">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-0.5">Calculated BMI</label>
              <div className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-teal-400 font-bold">
                {bmi}
              </div>
            </div>
          </div>

          {/* Fitness Tests */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider block">
              Physical Test Results
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-slate-400 mb-0.5">Yo-Yo Test Level</label>
                <input
                  type="text"
                  value={yoYoTestLevel}
                  onChange={(e) => setYoYoTestLevel(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Beep Test Level</label>
                <input
                  type="text"
                  value={beepTestLevel}
                  onChange={(e) => setBeepTestLevel(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">20m Sprint (s)</label>
                <input
                  type="number"
                  step="0.01"
                  value={sprint20mSec}
                  onChange={(e) => setSprint20mSec(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">2km Run (min:s)</label>
                <input
                  type="text"
                  value={run2kmMinSec}
                  onChange={(e) => setRun2kmMinSec(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Push-ups Count</label>
                <input
                  type="number"
                  value={pushUpsCount}
                  onChange={(e) => setPushUpsCount(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Vertical Jump (cm)</label>
                <input
                  type="number"
                  value={verticalJumpCm}
                  onChange={(e) => setVerticalJumpCm(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Plank Hold (s)</label>
                <input
                  type="number"
                  value={plankSec}
                  onChange={(e) => setPlankSec(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-0.5">Calculated Rating</label>
                <div className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-amber-400 font-black">
                  {overallFitnessScore}/100
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Coach Physical Conditioning Notes</label>
            <textarea
              rows={2}
              value={coachNotes}
              onChange={(e) => setCoachNotes(e.target.value)}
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
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold transition shadow-lg shadow-teal-950"
            >
              Record Fitness Test
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
