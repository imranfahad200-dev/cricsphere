import React, { useState } from 'react';
import { Player, ProblemSeverity, TargetStatus } from '../types';
import { db } from '../services/db';
import { X, AlertTriangle, ShieldCheck } from 'lucide-react';

interface BowlingCorrectionPlanModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  initialProblem?: string;
  initialCause?: string;
  initialCorrection?: string;
  initialDrill?: string;
  initialTarget?: string;
  onClose: () => void;
}

export const BowlingCorrectionPlanModal: React.FC<BowlingCorrectionPlanModalProps> = ({
  players,
  preSelectedPlayerId,
  initialProblem = '',
  initialCause = '',
  initialCorrection = '',
  initialDrill = '',
  initialTarget = '',
  onClose,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players[0]?.id || '');
  const [problem, setProblem] = useState(initialProblem || 'Falling away to the offside at delivery release');
  const [severity, setSeverity] = useState<ProblemSeverity>('High');
  const [cause, setCause] = useState(
    initialCause ||
      'Front arm pulling across chest towards fine leg instead of down; head and rotational force bleed sideways.'
  );
  const [correction, setCorrection] = useState(
    initialCorrection ||
      'Point non-bowling shoulder directly at target, tuck left elbow tightly into ribcage like pulling down a chain.'
  );
  const [recommendedDrill, setRecommendedDrill] = useState(
    initialDrill || 'Chalk line alignment corridor drill + 4-step walk-through release with high front-arm frame.'
  );
  const [target, setTarget] = useState(
    initialTarget || 'Head remains strictly upright inside the 20cm eye corridor at point of ball release.'
  );
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [coachNotes, setCoachNotes] = useState('Pace drops 5-7 km/h when head falls away. High priority.');
  const [progress, setProgress] = useState(40);
  const [status, setStatus] = useState<TargetStatus>('In Progress');

  // Pre-configured templates
  const presets: { name: string; cause: string; correction: string; drill: string; target: string; severity: ProblemSeverity }[] = [
    {
      name: 'Falling away to the offside at delivery release',
      severity: 'High',
      cause: 'Front arm pulling across chest towards fine leg instead of down; head tilts towards offside.',
      correction: 'Point non-bowling shoulder directly at target, pull front arm vertically down into ribcage.',
      drill: 'Chalk line corridor drill & mirror gather shadow practice.',
      target: 'Head remains strictly upright inside 20cm corridor at point of release in 85% of balls.',
    },
    {
      name: 'Collapsing front leg on delivery stride landing',
      severity: 'High',
      cause: 'Overstriding by 15cm causing front knee flexion >35 degrees, failing to create firm braking pivot.',
      correction: 'Shorten last stride slightly, plant front foot firmly with heel-first contact, lock quad muscles at plant.',
      drill: 'Step-up delivery plant onto 4-inch raised wooden board + weighted medicine ball throw.',
      target: 'Maintain front knee flexion under 15 degrees through release.',
    },
    {
      name: 'Low bowling arm slot & falling chest',
      severity: 'Medium',
      cause: 'Dropping bowling shoulder early and slinging ball from 2 o-clock position instead of 12 o-clock.',
      correction: 'Keep bowling arm brushing the right ear during extension; maintain high upright posture.',
      drill: 'High bar/rope hurdle delivery drill to force steep trajectory.',
      target: 'Reach 11:30 to 12:00 arm slot verified on slow-motion video analysis.',
    },
    {
      name: 'Inconsistent seam position & wobbly release',
      severity: 'Medium',
      cause: 'Wrist breaking backward or sideways during delivery cocking; thumb not under center seam.',
      correction: 'Lock wrist in upright neutral position with index & middle finger gripping seam firmly.',
      drill: 'Towel seam spin drill + 10-meter tennis ball vertical seam flick against net.',
      target: 'Continuous upright seam revolution on 90% of deliveries.',
    },
    {
      name: 'Run-up deceleration & loss of momentum',
      severity: 'Medium',
      cause: 'Stuttering or jumping sideways before delivery stride gather, dissipating kinetic energy.',
      correction: 'Establish rhythmic progressive acceleration with measured stride marks.',
      drill: 'Run-up marker cone pacing drill with metronome or audio cadence.',
      target: 'Consistent 18-step approach speed within 0.15s variance.',
    },
  ];

  const handleApplyPreset = (item: typeof presets[0]) => {
    setProblem(item.name);
    setSeverity(item.severity);
    setCause(item.cause);
    setCorrection(item.correction);
    setRecommendedDrill(item.drill);
    setTarget(item.target);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    db.addBowlingPlan({
      playerId,
      problem,
      severity,
      cause,
      correction,
      recommendedDrill,
      target,
      deadline,
      coachNotes,
      progress,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              Create Bowling Flaw Correction Plan
            </h3>
            <p className="text-xs text-slate-400">Targeted biomechanical diagnosis, drills and milestone</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 text-xs flex-1">
          {/* Quick presets picker */}
          <div>
            <label className="block text-slate-400 font-bold mb-1 uppercase tracking-wider text-[10px]">
              Load Common Biomechanical Flaw Preset
            </label>
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {presets.map((p) => (
                <button
                  type="button"
                  key={p.name}
                  onClick={() => handleApplyPreset(p)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300 hover:border-red-500/50 hover:text-white whitespace-nowrap transition"
                >
                  {p.name.slice(0, 30)}...
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Target Bowler</label>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.bowlingStyle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Flaw Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="High">High Severity (Immediate Hazard)</option>
                <option value="Medium">Medium Severity</option>
                <option value="Low">Low Severity (Fine Tuning)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Problem / Mechanical Fault *</label>
            <input
              type="text"
              required
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Biomechanical Root Cause</label>
            <textarea
              rows={2}
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Physical Correction & Action Cues</label>
            <textarea
              rows={2}
              value={correction}
              onChange={(e) => setCorrection(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Recommended Remedial Drill</label>
            <input
              type="text"
              value={recommendedDrill}
              onChange={(e) => setRecommendedDrill(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Target Milestone</label>
              <input
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Target Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Initial Progress ({progress}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 accent-red-500 rounded-lg cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Coach Notes</label>
            <input
              type="text"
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
              className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition shadow-lg shadow-red-950"
            >
              Save Correction Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
