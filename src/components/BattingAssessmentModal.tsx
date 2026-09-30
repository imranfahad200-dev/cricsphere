import React, { useState } from 'react';
import { Player, BattingAssessment } from '../types';
import { db } from '../services/db';
import { X, Sparkles, Check } from 'lucide-react';

interface BattingAssessmentModalProps {
  players: Player[];
  preSelectedPlayerId?: string;
  onClose: () => void;
  onOpenAiCoachWithProblem?: (prob: string, player: Player) => void;
}

export const BattingAssessmentModal: React.FC<BattingAssessmentModalProps> = ({
  players,
  preSelectedPlayerId,
  onClose,
  onOpenAiCoachWithProblem,
}) => {
  const [playerId, setPlayerId] = useState(preSelectedPlayerId || players?.[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [coachName, setCoachName] = useState('Imran Fahad');

  // 24 parameters state
  const [params, setParams] = useState<Record<string, number>>({
    stance: 8,
    grip: 8,
    headPosition: 8,
    balance: 8,
    backlift: 8,
    footwork: 8,
    frontFootPlay: 8,
    backFootPlay: 8,
    drive: 8,
    cut: 8,
    pull: 8,
    hook: 7,
    sweep: 7,
    defense: 8,
    runningBetweenWickets: 9,
    strikeRotation: 8,
    shotSelection: 8,
    againstPace: 8,
    againstSpin: 8,
    shortBallHandling: 7,
    swingHandling: 7,
    spinReading: 8,
    powerHitting: 8,
    finishingAbility: 8,
  });

  const [selectedProblems, setSelectedProblems] = useState<string[]>([]);
  const [customProblem, setCustomProblem] = useState('');
  const [notes, setNotes] = useState('');

  const commonBattingFlaws = [
    'Head falling over towards off-side on front-foot drive',
    'Hard hands pushing at seaming ball away from body',
    'Dominant bottom hand causing slice or aerial edge',
    'Late foot movement against express pace (>135kph)',
    'Early commitment to front foot on short pitch deliveries',
    'Inability to pick wrist spin googly / arm ball',
    'Collapsing back knee on pull shot',
    'Stiff stance causing delayed backlift tempo',
  ];

  const toggleProblem = (prob: string) => {
    setSelectedProblems((prev) =>
      prev.includes(prob) ? prev.filter((p) => p !== prob) : [...prev, prob]
    );
  };

  const handleParamChange = (param: string, val: number) => {
    setParams((prev) => ({ ...prev, [param]: val }));
  };

  // Calculate overall batting score out of 100
  const values = Object.values(params) as number[];
  const avgParam = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const overallScore = Math.round(avgParam * 10);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalProblems = customProblem
      ? [...selectedProblems, customProblem]
      : selectedProblems;

    const assessment: Omit<BattingAssessment, 'id'> = {
      playerId,
      date,
      coachId: 'coach-1',
      coachName,
      stance: params.stance,
      grip: params.grip,
      headPosition: params.headPosition,
      balance: params.balance,
      backlift: params.backlift,
      footwork: params.footwork,
      frontFootPlay: params.frontFootPlay,
      backFootPlay: params.backFootPlay,
      drive: params.drive,
      cut: params.cut,
      pull: params.pull,
      hook: params.hook,
      sweep: params.sweep,
      defense: params.defense,
      runningBetweenWickets: params.runningBetweenWickets,
      strikeRotation: params.strikeRotation,
      shotSelection: params.shotSelection,
      againstPace: params.againstPace,
      againstSpin: params.againstSpin,
      shortBallHandling: params.shortBallHandling,
      swingHandling: params.swingHandling,
      spinReading: params.spinReading,
      powerHitting: params.powerHitting,
      finishingAbility: params.finishingAbility,
      overallBattingScore: overallScore,
      identifiedProblems: finalProblems,
      notes,
    };

    db.addBattingAssessment(assessment);
    onClose();
  };

  const selectedPlayerObj = (players || []).find((p) => p.id === playerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-white">Comprehensive Batting Technical Assessment</h3>
            <p className="text-xs text-slate-400">24-Parameter Biomechanical & Tactical Scoring</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-4 my-3 text-xs flex-1">
          {/* Player & Coach selection */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Select Player</label>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.group} • {p.battingStyle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Assessment Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Evaluating Coach</label>
              <input
                type="text"
                value={coachName}
                onChange={(e) => setCoachName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Current Score Output Indicator */}
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/40 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-emerald-300">Calculated Batting Rating</span>
              <p className="text-[10px] text-slate-400">Based on standard Academy technical weighting</p>
            </div>
            <div className="text-2xl font-black text-amber-400">
              {overallScore} <span className="text-xs text-slate-400">/ 100</span>
            </div>
          </div>

          {/* Technical Parameters Grids */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              1. Fundamentals & Footwork (1-10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { k: 'stance', l: 'Stance' },
                { k: 'grip', l: 'Grip' },
                { k: 'headPosition', l: 'Head Position' },
                { k: 'balance', l: 'Balance' },
                { k: 'backlift', l: 'Backlift' },
                { k: 'footwork', l: 'Footwork' },
                { k: 'frontFootPlay', l: 'Front-Foot Play' },
                { k: 'backFootPlay', l: 'Back-Foot Play' },
                { k: 'runningBetweenWickets', l: 'Running B/W Wickets' },
              ].map((item) => (
                <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">{item.l}</span>
                    <span className="text-emerald-400 font-bold">{params[item.k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={params[item.k]}
                    onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 accent-emerald-500 rounded-lg cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider pt-2">
              2. Stroke Execution & Shot Range (1-10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { k: 'drive', l: 'Cover / Straight Drive' },
                { k: 'cut', l: 'Square Cut' },
                { k: 'pull', l: 'Pull Shot' },
                { k: 'hook', l: 'Hook Shot' },
                { k: 'sweep', l: 'Sweep / Reverse' },
                { k: 'defense', l: 'Solid Defense' },
                { k: 'powerHitting', l: 'Power Hitting' },
                { k: 'finishingAbility', l: 'Finishing Ability' },
                { k: 'strikeRotation', l: 'Strike Rotation' },
              ].map((item) => (
                <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">{item.l}</span>
                    <span className="text-emerald-400 font-bold">{params[item.k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={params[item.k]}
                    onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 accent-emerald-500 rounded-lg cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <h4 className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider pt-2">
              3. Match Awareness & Pace/Spin Adaptability (1-10)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { k: 'shotSelection', l: 'Shot Selection' },
                { k: 'againstPace', l: 'Against High Pace' },
                { k: 'againstSpin', l: 'Against Spin' },
                { k: 'shortBallHandling', l: 'Short-Ball Handling' },
                { k: 'swingHandling', l: 'Swing / Seam Handling' },
                { k: 'spinReading', l: 'Spin Reading & Hands' },
              ].map((item) => (
                <div key={item.k} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">{item.l}</span>
                    <span className="text-emerald-400 font-bold">{params[item.k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={params[item.k]}
                    onChange={(e) => handleParamChange(item.k, Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 accent-emerald-500 rounded-lg cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Identified Flaws & Problem Detection */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
              4. Problem Identification (Select Flaws)
            </h4>
            <div className="space-y-1.5">
              {commonBattingFlaws.map((flaw) => {
                const isSelected = selectedProblems.includes(flaw);
                return (
                  <button
                    type="button"
                    key={flaw}
                    onClick={() => toggleProblem(flaw)}
                    className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between border transition ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 font-medium'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>{flaw}</span>
                    <div className={`w-4 h-4 rounded flex items-center justify-center border ${isSelected ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-700'}`}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Or type custom flaw observation..."
              value={customProblem}
              onChange={(e) => setCustomProblem(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Coach Notes */}
          <div>
            <label className="block text-slate-300 font-medium mb-1">Coach Notes & Recommendations</label>
            <textarea
              rows={2}
              placeholder="Technical summary, practice frequency, tournament readiness..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
            {selectedPlayerObj && onOpenAiCoachWithProblem && (
              <button
                type="button"
                onClick={() => {
                  const p = selectedProblems[0] || customProblem || 'Head falling over on front-foot drive';
                  onOpenAiCoachWithProblem(p, selectedPlayerObj);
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
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-950"
              >
                Save Assessment
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
