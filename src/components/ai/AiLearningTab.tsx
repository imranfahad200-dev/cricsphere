import React, { useState } from 'react';
import {
  ResearchRecord,
  LearningCycleRecord,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Sparkles,
  BookOpen,
  ArrowRight,
  RefreshCw,
  GitBranch,
  Cpu,
  Lock,
  Unlock,
  Layers,
  History
} from 'lucide-react';

interface AiLearningTabProps {
  adminName?: string;
  onViewEvolutionHistory?: () => void;
}

export const AiLearningTab: React.FC<AiLearningTabProps> = ({
  adminName = 'Super Admin',
  onViewEvolutionHistory,
}) => {
  const [isSelfLearningOn, setIsSelfLearningOn] = useState(() =>
    aiCommandCenterService.isSelfLearningEnabled()
  );
  const [knowledgeVersion, setKnowledgeVersion] = useState(() =>
    aiCommandCenterService.getKnowledgeVersion()
  );
  const [library, setLibrary] = useState<ResearchRecord[]>(() =>
    aiCommandCenterService.getResearchLibrary()
  );
  const [selectedResearchIds, setSelectedResearchIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [lastCycle, setLastCycle] = useState<LearningCycleRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const approvedResearch = library.filter((r) => r.adminDecision === 'APPROVED');

  const handleToggleSelfLearning = (targetVal: boolean) => {
    try {
      setError(null);
      setSuccessMsg(null);
      const res = aiCommandCenterService.setSelfLearning(
        targetVal,
        adminName,
        `Admin switched Self-Learning to ${targetVal ? 'ON' : 'OFF'}`
      );
      setIsSelfLearningOn(res);
      setSuccessMsg(
        `AI Self-Learning successfully set to ${res ? 'ON' : 'OFF'}.`
      );
    } catch (e: any) {
      setError(e.message || 'Failed to toggle self-learning.');
    }
  };

  const toggleSelectResearch = (id: string) => {
    if (selectedResearchIds.includes(id)) {
      setSelectedResearchIds(selectedResearchIds.filter((item) => item !== id));
    } else {
      setSelectedResearchIds([...selectedResearchIds, id]);
    }
  };

  const handleRunCycle = () => {
    if (!isSelfLearningOn) {
      setError('AI Self-Learning is OFF. Please switch it ON first.');
      return;
    }
    if (selectedResearchIds.length === 0) {
      setError('Please select at least one approved research record to learn from.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsExecuting(true);

    try {
      const cycle = aiCommandCenterService.runLearningCycle(
        selectedResearchIds,
        adminName,
        notes
      );
      setLastCycle(cycle);
      setKnowledgeVersion(cycle.newKnowledgeVersion);
      setSuccessMsg(
        `Learning cycle executed successfully! Knowledge updated to ${cycle.newKnowledgeVersion}.`
      );
      setSelectedResearchIds([]);
      setNotes('');
    } catch (e: any) {
      setError(e.message || 'Failed to execute learning cycle.');
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Self-Learning Master Control Card */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                AI Self-Learning Engine
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    isSelfLearningOn
                      ? 'bg-emerald-950 text-emerald-400 border-emerald-800 animate-pulse'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  {isSelfLearningOn ? 'LEARNING ACTIVE' : 'LEARNING OFF (STANDBY)'}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Authorized AI evolution gate. When enabled, the AI incorporates approved research to improve its heuristics.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-300">AI Self-Learning:</span>
            <button
              onClick={() => handleToggleSelfLearning(!isSelfLearningOn)}
              className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-lg ${
                isSelfLearningOn
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              {isSelfLearningOn ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>ENABLED (ON)</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>DISABLED (OFF)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] text-slate-400 block">Current Knowledge Version</span>
            <strong className="text-amber-400 font-mono text-sm block">{knowledgeVersion}</strong>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] text-slate-400 block">Eligible Approved Research</span>
            <strong className="text-emerald-400 font-bold text-sm block">
              {approvedResearch.length} Available
            </strong>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] text-slate-400 block">Safety Guard</span>
            <strong className="text-slate-200 font-bold text-xs block flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Admin Gate Enforced
            </strong>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2 shadow">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {/* Execute Learning Cycle Card */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
              Trigger New Learning Cycle
            </h3>
          </div>
          {onViewEvolutionHistory && (
            <button
              onClick={onViewEvolutionHistory}
              className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
            >
              <History className="w-3.5 h-3.5" />
              <span>View Past Evolution History</span>
            </button>
          )}
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Select the approved research records you wish the AI to synthesize into the next knowledge profile version:
        </p>

        {/* Approved Research Selection */}
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {approvedResearch.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-slate-400 text-xs">
              No approved research records found. Please approve research in the Research Library first.
            </div>
          ) : (
            approvedResearch.map((item) => {
              const isSelected = selectedResearchIds.includes(item.researchId);
              return (
                <div
                  key={item.researchId}
                  onClick={() => toggleSelectResearch(item.researchId)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-amber-950/40 border-amber-600 text-amber-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-purple-400">{item.researchId}</span>
                      <strong className="text-slate-100">{item.topic}</strong>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{item.summary}</p>
                  </div>

                  <div className="shrink-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-0 bg-slate-900 border-slate-700"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Optional Notes */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300">Admin Authorization Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Authorized learning cycle to absorb modern broadcast lower-thirds standards..."
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <button
          onClick={handleRunCycle}
          disabled={isExecuting || !isSelfLearningOn || selectedResearchIds.length === 0}
          className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-950/40 transition"
        >
          {isExecuting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
              <span>Synthesizing Research &amp; Upgrading Knowledge...</span>
            </>
          ) : (
            <>
              <GraduationCap className="w-4 h-4 text-slate-950" />
              <span>Execute Learning Cycle ({selectedResearchIds.length} Selected)</span>
            </>
          )}
        </button>
      </div>

      {/* Latest Cycle Output */}
      {lastCycle && (
        <div className="bg-slate-900/90 rounded-3xl border border-amber-900/60 p-5 shadow-2xl space-y-3 text-xs">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h4 className="font-bold text-slate-100 uppercase tracking-wider">
              Learning Cycle {lastCycle.learningCycleId} Result
            </h4>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-amber-400 block">
              What Was Learned:
            </span>
            <p className="text-slate-200 leading-relaxed">{lastCycle.whatWasLearned}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-cyan-400 block">What Changed:</span>
              <p className="text-slate-300">{lastCycle.whatChanged}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-purple-400 block">Why It Changed:</span>
              <p className="text-slate-300">{lastCycle.whyItChanged}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
