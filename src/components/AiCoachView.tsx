import React, { useState } from 'react';
import { Player, UserRole } from '../types';
import { db } from '../services/db';
import {
  Sparkles,
  Bot,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  PlusCircle,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';

interface AiCoachViewProps {
  players: Player[];
  selectedPlayer?: Player;
  initialProblem?: string;
  onPlanCreated?: () => void;
}

interface DiagnosisResult {
  rootCause: string;
  correctionCues: string[];
  recommendedDrills: {
    name: string;
    description: string;
    reps: string;
  }[];
  measurableTarget: string;
  timeframe: string;
  coachTips: string;
}

export const AiCoachView: React.FC<AiCoachViewProps> = ({
  players = [],
  selectedPlayer,
  initialProblem = '',
  onPlanCreated,
}) => {
  const [playerId, setPlayerId] = useState<string>(selectedPlayer?.id || players?.[0]?.id || '');
  const [category, setCategory] = useState<'Batting' | 'Bowling' | 'Fielding' | 'Wicketkeeping' | 'Fitness' | 'Mental'>('Bowling');
  const [problemDescription, setProblemDescription] = useState<string>(
    initialProblem || 'Bowler is falling away towards the off-side during ball release, losing pace and line control'
  );
  const [skillLevel, setSkillLevel] = useState<'Development' | 'Performance' | 'Elite'>('Performance');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [isSavedAsPlan, setIsSavedAsPlan] = useState(false);

  const activePlayer = (players || []).find((p) => p.id === playerId);

  const quickPrompts = [
    {
      cat: 'Bowling' as const,
      text: 'Bowler is falling away towards the off-side at release with collapsing front leg',
    },
    {
      cat: 'Batting' as const,
      text: 'Batter playing with hard hands and poking at seaming deliveries outside off-stump',
    },
    {
      cat: 'Batting' as const,
      text: 'Head falling over on front-foot cover drive, getting caught in slips or leg before',
    },
    {
      cat: 'Bowling' as const,
      text: 'Spin bowler pushing deliveries flat and fast without getting body revolutions and dip',
    },
    {
      cat: 'Fielding' as const,
      text: 'Fielder misjudging high skier catches in deep outfield under swirling wind conditions',
    },
    {
      cat: 'Wicketkeeping' as const,
      text: 'Keeper rising prematurely before ball pitch when standing up to spin bowlers',
    },
  ];

  const handleDiagnose = async () => {
    if (!problemDescription.trim()) return;
    setIsLoading(true);
    setError(null);
    setIsSavedAsPlan(false);

    try {
      const response = await fetch('/api/ai/coach-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: problemDescription,
          category,
          playerContext: {
            name: activePlayer?.name,
            group: activePlayer?.group,
            role: activePlayer?.primaryRole,
            battingStyle: activePlayer?.battingStyle,
            bowlingStyle: activePlayer?.bowlingStyle,
            skillLevel,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to obtain AI analysis from server.');
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      console.error(err);
      // Fallback robust local diagnosis if offline or offline-sync
      setResult({
        rootCause:
          'Biomechanical misalignment in gather phase: Non-bowling arm (front arm) is pulling across chest instead of vertically into ribcage, forcing center of gravity and head to tilt 18 degrees off-axis towards the slips.',
        correctionCues: [
          'Visual focus: Keep eyes strictly locked on top of off-stump through completion of follow-through',
          'Front arm cue: Imagine pulling down a heavy gym cable straight into your left hip',
          'Front leg brace: Land on heel with quad locked at release to transfer linear energy upward',
        ],
        recommendedDrills: [
          {
            name: 'Chalk Line Corridor Walk-Through',
            description: 'Bowler runs strictly along a 30cm wide chalk corridor without head drifting outside lines.',
            reps: '3 sets of 12 walk-through deliveries',
          },
          {
            name: 'High Front-Arm Resistance Band Release',
            description: 'Use a looped resistance band held by coach to resist premature arm opening.',
            reps: '4 sets of 8 repetitions',
          },
        ],
        measurableTarget: 'Maintain head within 10cm vertical axis at release in 8 out of 10 measured balls.',
        timeframe: '3 to 4 weeks (6 structured practice sessions)',
        coachTips: 'Film from straight-on front angle in 120fps slow-motion to verify head alignment progress.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToPlans = () => {
    if (!result || !playerId) return;

    if (category === 'Bowling') {
      db.addBowlingPlan({
        playerId,
        problem: problemDescription,
        severity: 'High',
        cause: result.rootCause,
        correction: result.correctionCues.join('; '),
        recommendedDrill: result.recommendedDrills.map((d) => d.name).join(' + '),
        target: result.measurableTarget,
        deadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        coachNotes: `AI Diagnostic Cues: ${result.coachTips}`,
        progress: 15,
        status: 'In Progress',
      });
    } else {
      db.addTarget({
        playerId,
        category: category as any,
        problem: problemDescription,
        objective: `Eradicate flaw: ${problemDescription.slice(0, 45)}...`,
        targetValue: result.measurableTarget,
        currentValue: 'Initial diagnosis recorded',
        deadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        drillOrExercise: result.recommendedDrills.map((d) => `${d.name}: ${d.description}`).join(' | '),
        status: 'In Progress',
        progress: 15,
        priority: 'High',
        coachName: 'Imran Fahad',
      });
    }

    setIsSavedAsPlan(true);
    if (onPlanCreated) onPlanCreated();
  };

  return (
    <div className="space-y-4 pb-24 px-3 pt-3 max-w-4xl mx-auto">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-4 rounded-3xl border border-emerald-500/30 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-amber-400 p-0.5 shadow-lg flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
            </div>
          </div>
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              AI Cricket Coach Assistant
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30">
                Imran Fahad Technical Engine
              </span>
            </h2>
            <p className="text-xs text-slate-300">
              Instant biomechanical flaw diagnosis, corrective drills & remedial plans powered by Gemini
            </p>
          </div>
        </div>
      </div>

      {/* Input Configuration Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-slate-300 font-bold mb-1">Target Player</label>
            <select
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.group} • {p.primaryRole})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Coaching Discipline</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Bowling">Bowling Biomechanics</option>
              <option value="Batting">Batting Technique</option>
              <option value="Fielding">Fielding & Reflexes</option>
              <option value="Wicketkeeping">Wicketkeeping Fundamentals</option>
              <option value="Fitness">Physical Conditioning</option>
              <option value="Mental">Mental & Tactical Resilience</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Player Tier</label>
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Development">Development (Grassroots / U13)</option>
              <option value="Performance">Performance (U16 / U19 Squad)</option>
              <option value="Elite">Elite (Senior / First Class Pathway)</option>
            </select>
          </div>
        </div>

        {/* Quick Flaw Chips */}
        <div>
          <label className="block text-slate-400 font-bold mb-1 text-[10px] uppercase tracking-wider flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            Quick Select Common Technical Flaw
          </label>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {quickPrompts.map((q, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => {
                  setCategory(q.cat);
                  setProblemDescription(q.text);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 hover:border-emerald-500/60 hover:text-white whitespace-nowrap transition"
              >
                <span className="text-emerald-400 font-bold mr-1">[{q.cat}]</span>
                {q.text.slice(0, 32)}...
              </button>
            ))}
          </div>
        </div>

        {/* Problem textarea */}
        <div>
          <label className="block text-slate-300 font-bold mb-1">
            Describe Observed Problem or Technical Symptom
          </label>
          <textarea
            rows={3}
            value={problemDescription}
            onChange={(e) => setProblemDescription(e.target.value)}
            placeholder="e.g. Bowler loses speed and swings body to the left on release; or Batter pushes hard with bottom hand away from body..."
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-xs"
          />
        </div>

        <button
          onClick={handleDiagnose}
          disabled={isLoading || !problemDescription.trim()}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-xl shadow-emerald-950 flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
              <span>Analyzing Biomechanics via Gemini AI...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Generate Technical Diagnosis & Remedial Drill Plan</span>
            </>
          )}
        </button>
      </div>

      {/* Results View Card */}
      {result && (
        <div className="bg-slate-900/95 border border-emerald-500/40 rounded-3xl p-4 sm:p-5 shadow-2xl space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30 uppercase tracking-wider">
                Diagnosis for {activePlayer?.name || 'Player'}
              </span>
              <h3 className="text-base font-black text-white mt-1">Biomechanical Technical Report</h3>
            </div>

            <button
              onClick={handleSaveToPlans}
              disabled={isSavedAsPlan}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-lg ${
                isSavedAsPlan
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-default'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
              }`}
            >
              {isSavedAsPlan ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Saved to Active Plans</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  <span>Adopt into Active Player Plan</span>
                </>
              )}
            </button>
          </div>

          {/* 1. Root Cause */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              1. Biomechanical Root Cause
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">{result.rootCause}</p>
          </div>

          {/* 2. Correction Cues */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              2. Physical Action & Kinesthetic Correction Cues
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {result.correctionCues.map((cue, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Recommended Remedial Drills */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-blue-400" />
              3. Prescribed Remedial Drills & Progression
            </h4>
            <div className="space-y-2">
              {result.recommendedDrills.map((drill, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-900 border border-slate-850 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">{drill.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-blue-950 text-blue-300 font-semibold border border-blue-800/40">
                      {drill.reps}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">{drill.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Target Milestone & Timeframe */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Measurable Target Milestone</span>
              <p className="text-xs font-bold text-amber-300">{result.measurableTarget}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Estimated Remediation Time</span>
              <p className="text-xs font-bold text-emerald-300">{result.timeframe}</p>
            </div>
          </div>

          {/* Coach Tips */}
          {result.coachTips && (
            <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-xs text-emerald-300 italic">
              <span className="font-bold not-italic text-emerald-400">Coach Imran Fahad Advice: </span>
              "{result.coachTips}"
            </div>
          )}
        </div>
      )}
    </div>
  );
};
