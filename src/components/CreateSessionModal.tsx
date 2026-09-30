import React, { useState } from 'react';
import { Player, PlayerGroup, SessionType } from '../types';
import { db } from '../services/db';
import { X, Calendar, Clock } from 'lucide-react';

interface CreateSessionModalProps {
  players: Player[];
  onClose: () => void;
}

export const CreateSessionModal: React.FC<CreateSessionModalProps> = ({ players, onClose }) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('18:30');
  const [group, setGroup] = useState<PlayerGroup>('Under-19');
  const [coachName, setCoachName] = useState('Imran Fahad');
  const [sessionType, setSessionType] = useState<SessionType>('Batting');
  const [objective, setObjective] = useState(
    'Back-foot punch mechanics against hard new ball & short-pitched delivery evasion'
  );
  const [notes, setNotes] = useState(
    'Net 1: Throwdowns with plastic ball. Net 2: Bowling machine 130kph. Net 3: Live pace bowlers.'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-populate roster with active players in this group
    const groupPlayers = players.filter((p) => p.group === group);
    const initialRecords = groupPlayers.map((p) => ({
      playerId: p.id,
      status: 'Present' as const,
      performanceScore: 8,
      effortScore: 8,
      disciplineScore: 9,
      coachObservations: '',
    }));

    db.addSession({
      date,
      startTime,
      endTime,
      group,
      coachId: 'coach-1',
      coachName,
      sessionType,
      objective,
      notes,
      records: initialRecords,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Schedule Academy Practice Session</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Session Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Training Squad Group</label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Under-13">Under-13</option>
                <option value="Under-16">Under-16</option>
                <option value="Under-19">Under-19</option>
                <option value="Senior">Senior</option>
                <option value="Elite High Performance">Elite High Performance</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Session Focus Type</label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Batting">Batting Technique & Range</option>
                <option value="Bowling">Bowling Biomechanics & Target</option>
                <option value="Fielding">Fielding & Catching Drills</option>
                <option value="Wicketkeeping">Wicketkeeping Specialization</option>
                <option value="Fitness">Fitness & Yo-Yo Conditioning</option>
                <option value="Match Simulation">Match Scenario Simulation</option>
                <option value="Tactical Training">Tactical Field Placements</option>
                <option value="Running Between Wickets">Running Between Wickets</option>
                <option value="Warm-up">Warm-up & Agility</option>
                <option value="Recovery">Active Recovery & Mobility</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Conducting Coach</label>
            <input
              type="text"
              value={coachName}
              onChange={(e) => setCoachName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Session Core Objective *</label>
            <input
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Drills, Equipment & Net Allocations</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-950"
            >
              Confirm Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
