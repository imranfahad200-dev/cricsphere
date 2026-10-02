import React, { useState } from 'react';
import { Player, TargetPriority } from '../types';
import { db } from '../services/db';
import { X, Target } from 'lucide-react';

type TargetCategory = 'Batting' | 'Bowling' | 'Fielding' | 'Wicketkeeping' | 'Fitness' | 'Mental';

interface SmartTargetModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  onClose: () => void;
}

export const SmartTargetModal: React.FC<SmartTargetModalProps> = ({
  players,
  preSelectedPlayerId,
  onClose,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players[0]?.id || '');
  const [category, setCategory] = useState<TargetCategory>('Batting');
  const [problem, setProblem] = useState('Poor back-foot punch execution against rising balls outside off');
  const [objective, setObjective] = useState('Achieve consistent ground-punches through cover-point');
  const [targetValue, setTargetValue] = useState('80% shots kept down along ground in 50 balls');
  const [currentValue, setCurrentValue] = useState('45% aerial risk');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [drillOrExercise, setDrillOrExercise] = useState(
    'Drop-ball back-foot punch drill from chest height + 60 throwdowns'
  );
  const [priority, setPriority] = useState<TargetPriority>('High');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    db.addTarget({
      playerId,
      category,
      problem,
      objective,
      targetValue,
      currentValue,
      deadline,
      drillOrExercise,
      priority,
      status: 'In Progress',
      progress: 25,
      coachName: 'CricSphere Coach',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Assign SMART Player Target</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 flex-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Target Player</label>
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
              <label className="block text-slate-300 font-bold mb-1">Discipline Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Batting">Batting Technique</option>
                <option value="Bowling">Bowling Biomechanics</option>
                <option value="Fielding">Fielding & Reflexes</option>
                <option value="Wicketkeeping">Wicketkeeping</option>
                <option value="Fitness">Fitness & Stamina</option>
                <option value="Mental">Mental Resilience</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Identified Flaw / Weakness *</label>
            <input
              type="text"
              required
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">SMART Objective *</label>
            <input
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Target Measurable Metric</label>
              <input
                type="text"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Current Baseline Value</label>
              <input
                type="text"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Prescribed Remedial Drill</label>
            <textarea
              rows={2}
              value={drillOrExercise}
              onChange={(e) => setDrillOrExercise(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Target Completion Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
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
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-950"
            >
              Assign SMART Target
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
