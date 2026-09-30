import React, { useState } from 'react';
import { Player, BowlingAssessment } from '../types';
import { db } from '../services/db';
import { X, Sparkles, AlertTriangle } from 'lucide-react';

interface BowlingAssessmentModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  onClose: () => void;
  onOpenAiCoachWithProblem?: (prob: string, player: Player) => void;
  onOpenAddCorrectionPlan?: (prob: string, playerId: string) => void;
}

export const BowlingAssessmentModal: React.FC<BowlingAssessmentModalProps> = ({
  players,
  preSelectedPlayerId,
  onClose,
  onOpenAiCoachWithProblem,
  onOpenAddCorrectionPlan,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players?.[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [coachName, setCoachName] = useState('Waqas Munir');

  const selectedPlayer = (players || []).find((p) => p.id === playerId);
  const isSpin = Boolean(
    selectedPlayer?.bowlingStyle?.toLowerCase().includes('spin') ||
    selectedPlayer?.primaryRole?.toLowerCase().includes('spin')
  );

  const [params, setParams] = useState<Record<string, number>>({
    runUp: 8,
    runUpRhythm: 8,
    approachSpeed: 8,
    gather: 8,
    loadingPosition: 8,
    frontArm: 7,
    bowlingArm: 8,
    headPosition: 7,
    bodyAlignment: 8,
    hipRotation: 8,
    shoulderRotation: 8,
    frontLegStability: 7,
    releasePoint: 8,
    followThrough: 8,
    seamPosition: 8,
    wristPosition: 8,
    line: 8,
    length: 8,
    pace: 8,
    swing: 8,
    seamMovement: 8,
    accuracy: 8,
    variations: 8,
    yorker: 8,
    bouncer: 8,
    slowerBall: 8,
    defensiveBowling: 8,
    attackingBowling: 8,
    // Spin specifics
    revolutions: 8,
    flight: 8,
    drift: 8,
    dip: 8,
    turn: 8,
    armBall: 8,
  });

  const [selectedProblems, setSelectedProblems] = useState<string[]>([]);
  const [customProblem, setCustomProblem] = useState('');
  const [notes, setNotes] = useState('');

  const commonBowlingFlaws = [
    'Falling away to the offside at delivery release',
    'Collapsing front leg at landing (lack of brace)',
    'Poor front-arm pull (pulling across chest instead of down)',
    'Late release point causing short-pitched delivery',
    'Low bowling arm slot reducing steep bounce',
    'Inconsistent release point & wobbly wrist seam',
    'Overstriding in the delivery stride causing decelerated gather',
    'Short follow-through with abrupt stop stressing lower back',
    'Spin bowler pushing ball flat without completing body pivot',
  ];

  const toggleProblem = (prob: string) => {
    setSelectedProblems((prev) =>
      prev.includes(prob) ? prev.filter((p) => p !== prob) : [...prev, prob]
    );
  };

  const handleParamChange = (param: string, val: number) => {
    setParams((prev) => ({ ...prev, [param]: val }));
  };

  const values = Object.values(params) as number[];
  const avgParam = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const overallScore = Math.round(avgParam * 10);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalProblems = customProblem ? [...selectedProblems, customProblem] : selectedProblems;

    const assessment: Omit<BowlingAssessment, 'id'> = {
      playerId,
      date,
      coachId: 'coach-2',
      coachName,
      isSpinBowler: !!isSpin,
      runUp: params.runUp,
      runUpRhythm: params.runUpRhythm,
      approachSpeed: params.approachSpeed,
      gather: params.gather,
      loadingPosition: params.loadingPosition,
      frontArm: params.frontArm,
      bowlingArm: params.bowlingArm,
      headPosition: params.headPosition,
      bodyAlignment: params.bodyAlignment,
      hipRotation: params.hipRotation,
      shoulderRotation: params.shoulderRotation,
      frontLegStability: params.frontLegStability,
      releasePoint: params.releasePoint,
      followThrough: params.followThrough,
      seamPosition: params.seamPosition,
      wristPosition: params.wristPosition,
      line: params.line,
      length: params.length,
      pace: params.pace,
      swing: params.swing,
      seamMovement: params.seamMovement,
      accuracy: params.accuracy,
      variations: params.variations,
      yorker: params.yorker,
      bouncer: params.bouncer,
      slowerBall: params.slowerBall,
      defensiveBowling: params.defensiveBowling,
      attackingBowling: params.attackingBowling,
      revolutions: isSpin ? params.revolutions : undefined,
      flight: isSpin ? params.flight : undefined,
      drift: isSpin ? params.drift : undefined,
      dip: isSpin ? params.dip : undefined,
      turn: isSpin ? params.turn : undefined,
      armBall: isSpin ? params.armBall : undefined,
      overallBowlingScore: overallScore,
      identifiedProblems: finalProblems,
      notes,
    };

    db.addBowlingAssessment(assessment);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-white">Bowling Biomechanics & Action Assessment</h3>
            <p className="text-xs text-slate-400">Pace / Spin Mechanics, Run-up, Gather, Release & Flaw Diagnostics</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-4 my-3 text-xs flex-1">
          {/* Player & Coach selection */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Select Bowler</label>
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
              <label className="block text-slate-300 font-medium mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Bowling Coach</label>
              <input
                type="text"
                value={coachName}
                onChange={(e) => setCoachName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-800/40 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-blue-300">
                Calculated Bowling Score: {isSpin ? 'Spin Specialist' : 'Pace & Movement'}
              </span>
              <p className="text-[10px] text-slate-400">Normalized biomechanical performance rating</p>
            </div>
            <div className="text-2xl font-black text-amber-400">
              {overallScore} <span className="text-xs text-slate-400">/ 100</span>
            </div>
          </div>

          {/* Parameters Group 1: Approach & Gather */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              1. Run-up, Gather & Action Frame (1-10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { k: 'runUp', l: 'Run-up Smoothness' },
                { k: 'runUpRhythm', l: 'Rhythm & Tempo' },
                { k: 'approachSpeed', l: 'Approach Speed' },
                { k: 'gather', l: 'Gather & Coiling' },
                { k: 'loadingPosition', l: 'Loading Position' },
                { k: 'frontArm', l: 'Front Arm Frame & Pull' },
                { k: 'bodyAlignment', l: 'Body Alignment' },
                { k: 'headPosition', l: 'Head Stability' },
                { k: 'frontLegStability', l: 'Front-Leg Brace Pivot' },
              ].map((item) => (
                <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 truncate">{item.l}</span>
                    <span className="text-blue-400 font-bold">{params[item.k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={params[item.k]}
                    onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 accent-blue-500 rounded-lg cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Group 2: Release & Execution */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              2. Release Point, Seam & Pace (1-10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { k: 'releasePoint', l: 'Release Height & Extension' },
                { k: 'wristPosition', l: 'Wrist Cock / Snap' },
                { k: 'seamPosition', l: 'Seam Presentation' },
                { k: 'pace', l: 'Pace / Acceleration' },
                { k: 'swing', l: 'Conventional Swing' },
                { k: 'seamMovement', l: 'Seam Movement off Pitch' },
                { k: 'line', l: 'Line Control (5th Stump)' },
                { k: 'length', l: 'Good Length Target' },
                { k: 'followThrough', l: 'Follow-Through Deceleration' },
              ].map((item) => (
                <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 truncate">{item.l}</span>
                    <span className="text-blue-400 font-bold">{params[item.k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={params[item.k]}
                    onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 accent-blue-500 rounded-lg cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Group 3: Variations & Tactics */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              3. Variations & Weaponry (1-10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { k: 'yorker', l: 'Toe-Crushing Yorker' },
                { k: 'bouncer', l: 'Sharp Bouncer' },
                { k: 'slowerBall', l: 'Deceptive Slower Ball' },
                { k: 'accuracy', l: 'Death Overs Accuracy' },
                { k: 'defensiveBowling', l: 'Containment Bowling' },
                { k: 'attackingBowling', l: 'Wicket-Taking Aggression' },
              ].map((item) => (
                <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 truncate">{item.l}</span>
                    <span className="text-blue-400 font-bold">{params[item.k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={params[item.k]}
                    onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 accent-blue-500 rounded-lg cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Spin Parameters if spin */}
          {isSpin && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <h4 className="text-[11px] font-bold text-purple-400 uppercase tracking-wider">
                4. Spin Craft: Flight, Drift & Revolutions (1-10)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { k: 'revolutions', l: 'Revolutions per Minute' },
                  { k: 'flight', l: 'Air Flight & Curve' },
                  { k: 'drift', l: 'Late Drift into Batter' },
                  { k: 'dip', l: 'Sharp Vertical Dip' },
                  { k: 'turn', l: 'Turn off Pitch' },
                  { k: 'armBall', l: 'Arm Ball / Carrom Ball' },
                ].map((item) => (
                  <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300 truncate">{item.l}</span>
                      <span className="text-purple-400 font-bold">{params[item.k]}/10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={params[item.k]}
                      onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-850 accent-purple-500 rounded-lg cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bowling Flaws & Problem Detection */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-[11px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              Identify Bowling Biomechanical Flaws
            </h4>
            <div className="space-y-1.5">
              {commonBowlingFlaws.map((flaw) => {
                const isSelected = selectedProblems.includes(flaw);
                return (
                  <button
                    type="button"
                    key={flaw}
                    onClick={() => toggleProblem(flaw)}
                    className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between border transition ${
                      isSelected
                        ? 'bg-red-500/10 border-red-500/40 text-red-300 font-medium'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{flaw}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${isSelected ? 'bg-red-500 text-white' : 'text-slate-600'}`}>
                      {isSelected ? 'Flagged' : '+ Flag'}
                    </span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Other biomechanical flaw..."
              value={customProblem}
              onChange={(e) => setCustomProblem(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Coach Technical Evaluation</label>
            <textarea
              rows={2}
              placeholder="Action consistency, workload remarks, match preparedness..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
            {selectedPlayer && onOpenAiCoachWithProblem && (
              <button
                type="button"
                onClick={() => {
                  const p = selectedProblems[0] || customProblem || 'Falling away to offside at delivery release';
                  onOpenAiCoachWithProblem(p, selectedPlayer);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 text-amber-300 font-semibold border border-amber-500/30 hover:bg-slate-700 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>AI Biomechanics Diagnosis</span>
              </button>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-lg shadow-blue-950"
              >
                Save Bowling Assessment
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
