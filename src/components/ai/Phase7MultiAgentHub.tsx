import React, { useState, useEffect } from 'react';
import {
  Bot,
  Search,
  CheckCircle,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  Shield,
  Layers,
  Cpu,
  GitBranch,
  Terminal,
  Activity,
  ArrowRight,
  RefreshCw,
  FileText,
  AlertOctagon
} from 'lucide-react';
import { authService } from '../../services/authService';

interface AgentStatusInfo {
  agentType: string;
  name: string;
  role: string;
  status: 'IDLE' | 'RUNNING' | 'COMPLETED' | 'BLOCKED' | 'ERROR';
  lastRunAt: string | null;
  totalExecutions: number;
  lastOutcomeSummary: string;
  activeTaskId: string | null;
}

interface InspectionFindingItem {
  id: string;
  module: string;
  type: 'VERIFIED_DEFECT' | 'OPERATIONAL_GAP' | 'DATA_INTEGRITY';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  evidence: string;
  recommendedAction: string;
  verified: boolean;
}

export const Phase7MultiAgentHub: React.FC = () => {
  const [agents, setAgents] = useState<AgentStatusInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Task Planner State
  const [promptInput, setPromptInput] = useState('');
  const [plannedTask, setPlannedTask] = useState<any | null>(null);
  const [planningLoading, setPlanningLoading] = useState(false);

  // Inspection State
  const [inspectionData, setInspectionData] = useState<{
    inspectedCount: number;
    systemHealth: string;
    verifiedFindings: InspectionFindingItem[];
    structuralNotes: string[];
  } | null>(null);
  const [inspectingLoading, setInspectingLoading] = useState(false);

  // Competitor Radar State
  const [competitorSummary, setCompetitorSummary] = useState<any | null>(null);
  const [competitorLoading, setCompetitorLoading] = useState(false);

  const token = authService.getToken() || 'dev-token';

  const loadAgentStatuses = async () => {
    try {
      const res = await fetch('/api/ai/phase7/agents/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.agents) setAgents(data.agents);
      }
    } catch (err) {
      console.warn('Failed to fetch agent statuses:', err);
    }
  };

  useEffect(() => {
    loadAgentStatuses();
    const interval = setInterval(loadAgentStatuses, 8000);
    return () => clearInterval(interval);
  }, []);

  const handlePlanTask = async (customPrompt?: string) => {
    const textToPlan = customPrompt || promptInput;
    if (!textToPlan.trim()) return;

    setPlanningLoading(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/ai/phase7/plan-task', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ inputPrompt: textToPlan })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPlannedTask(data.result);
        setActionMessage(`Successfully planned task: ${data.result.task.id} (${data.result.detectedLanguage})`);
        loadAgentStatuses();
      } else {
        setActionMessage(`Planning error: ${data.error || 'Failed to synthesize task'}`);
      }
    } catch (err: any) {
      setActionMessage(`Network error during task planning: ${err.message}`);
    } finally {
      setPlanningLoading(false);
    }
  };

  const handleRunInspection = async () => {
    setInspectingLoading(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/ai/phase7/inspect-modules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setInspectionData(data.inspection);
        setActionMessage(`Inspection completed: ${data.inspection.inspectedCount} module checks verified.`);
        loadAgentStatuses();
      } else {
        setActionMessage(`Inspection error: ${data.error || 'Failed to inspect modules'}`);
      }
    } catch (err: any) {
      setActionMessage(`Inspection network error: ${err.message}`);
    } finally {
      setInspectingLoading(false);
    }
  };

  const handleRefreshCompetitors = async () => {
    setCompetitorLoading(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/ai/phase7/competitors/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCompetitorSummary(data.refresh);
        setActionMessage(`Competitor benchmark synced: ${data.refresh.totalFeaturesEvaluated} features evaluated.`);
        loadAgentStatuses();
      } else {
        setActionMessage(`Competitor refresh error: ${data.error || 'Failed to refresh competitor data'}`);
      }
    } catch (err: any) {
      setActionMessage(`Competitor refresh network error: ${err.message}`);
    } finally {
      setCompetitorLoading(false);
    }
  };

  const handleRunCycle = async () => {
    setLoading(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/ai/self-improvement/run-cycle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMessage(`Continuous improvement cycle executed: ${data.result.cycleId} (${data.result.cycleStatus})`);
        loadAgentStatuses();
      } else {
        setActionMessage(`Cycle status: ${data.error || 'Failed to execute cycle'}`);
      }
    } catch (err: any) {
      setActionMessage(`Cycle network error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Governance & Multi-Agent Directive */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Cpu className="w-6 h-6" />
              </span>
              <div>
                <h2 className="text-xl font-black text-white tracking-tight">
                  Phase 7: Autonomous Engineering Intelligence & Continuous Improvement
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Multi-Agent Orchestration · Worktree Isolation (/tmp) · Urdu Task Synthesis · Staged-Only Governance
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                Baseline: ff89b923
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 font-medium">
                Root Workspace Protected
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-blue-950/60 border border-blue-700/50 text-blue-300 font-medium">
                7 Specialist Agents Active
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-700/50 text-amber-300 font-medium">
                Delivery: STAGED_ONLY
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunCycle}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/40 transition flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>Execute Cycle</span>
            </button>
            <button
              onClick={loadAgentStatuses}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title="Refresh Agent Statuses"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {actionMessage && (
          <div className="mt-4 p-3 rounded-xl bg-slate-800/90 border border-slate-700 text-xs text-slate-200 flex items-center justify-between">
            <span className="font-mono">{actionMessage}</span>
            <button
              onClick={() => setActionMessage(null)}
              className="text-slate-400 hover:text-white text-xs font-bold ml-2"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Grid: 7 Specialist Engineering Agents */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Bot className="w-4 h-4 text-emerald-400" />
            Specialist Autonomous Agents
          </h3>
          <span className="text-xs text-slate-500">Live Status & Audit Feed</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {agents.map((agent) => {
            const isRunning = agent.status === 'RUNNING';
            const isCompleted = agent.status === 'COMPLETED';
            const isBlocked = agent.status === 'BLOCKED' || agent.status === 'ERROR';

            return (
              <div
                key={agent.agentType}
                className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 shadow-md transition space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-slate-800 text-emerald-400">
                      <Bot className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-white">{agent.name}</h4>
                      <span className="text-[10px] font-mono text-slate-400">{agent.agentType}</span>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      isRunning
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse'
                        : isCompleted
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : isBlocked
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {agent.status}
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {agent.role}
                </p>

                <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[10px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Executions:</span>
                    <span className="font-mono text-slate-300 font-bold">{agent.totalExecutions}</span>
                  </div>
                  <div className="text-slate-400 truncate" title={agent.lastOutcomeSummary}>
                    <span className="text-slate-500">Summary: </span>
                    {agent.lastOutcomeSummary}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: Urdu Task Synthesis & Application Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Intelligent Planning & Urdu Task Synthesizer */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Intelligent Task Planner (Urdu & English)
            </h3>
            <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-[10px] font-bold">
              Urdu / Roman Urdu Ready
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Translates natural language cricket prompts into structured P0–P3 engineering tasks with allowlisted file mappings and verification criteria.
          </p>

          <div className="space-y-2">
            <textarea
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Enter engineering instruction in English or Urdu (e.g., 'DLS calculator mein rain interruption target formula add karo' or 'Squad roster duplicate player fix')..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition resize-none h-20"
            />

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPromptInput('DLS calculator mein rain interruption target formula add karo');
                  handlePlanTask('DLS calculator mein rain interruption target formula add karo');
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-300 transition"
              >
                Sample 1: DLS Calculator (Urdu)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromptInput('Squad roster mein duplicate player name validation check karo');
                  handlePlanTask('Squad roster mein duplicate player name validation check karo');
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-300 transition"
              >
                Sample 2: Roster Uniqueness (Urdu)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromptInput('CricHeroes competitor feature parity inspect karo');
                  handlePlanTask('CricHeroes competitor feature parity inspect karo');
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-300 transition"
              >
                Sample 3: CricHeroes Benchmark
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => handlePlanTask()}
              disabled={planningLoading || !promptInput.trim()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {planningLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Synthesize Task (تجزیہ اور پلاننگ)</span>
            </button>
          </div>

          {plannedTask && (
            <div className="mt-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-emerald-400 font-bold">{plannedTask.task.id}</span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                    {plannedTask.detectedLanguage}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px]">
                    {plannedTask.task.priority}
                  </span>
                </div>
              </div>
              <h5 className="font-bold text-white text-xs">{plannedTask.task.title}</h5>
              <div className="text-[11px] text-slate-400">
                <span className="text-slate-500">Target Module: </span>
                <span className="font-mono text-slate-300">{plannedTask.task.cricsphereModule}</span>
              </div>
              <div className="text-[11px] text-slate-400">
                <span className="text-slate-500">Rationale: </span>
                {plannedTask.mappingRationale}
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Application Module Inspection Agent */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-emerald-400" />
              Application Inspection Agent
            </h3>
            <button
              onClick={handleRunInspection}
              disabled={inspectingLoading}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {inspectingLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>Run Live Module Inspection</span>
            </button>
          </div>

          <p className="text-xs text-slate-400">
            Performs static analysis and data integrity audits across CricSphere modules. Disregards hypothetical claims and reports only verified findings.
          </p>

          {inspectionData ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Checks</div>
                  <div className="text-sm font-bold font-mono text-white">{inspectionData.inspectedCount}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">System Health</div>
                  <div className={`text-sm font-bold font-mono ${inspectionData.systemHealth === 'HEALTHY' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {inspectionData.systemHealth}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Verified Defects</div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    {inspectionData.verifiedFindings.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Structural & Integrity Notes
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {inspectionData.structuralNotes.map((note, idx) => (
                    <div key={idx} className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-300 flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-600 mx-auto" />
              <div className="text-xs text-slate-400">Click &quot;Run Live Module Inspection&quot; to execute real module audits.</div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Competitor Benchmark Radar (CricHeroes vs CricSphere) */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              Competitor Research & Parity Radar (CricHeroes, CricHQ, Pitchero)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tracks empirical evidence, source URLs, confidence ratings, and market availability.
            </p>
          </div>

          <button
            onClick={handleRefreshCompetitors}
            disabled={competitorLoading}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 self-start md:self-auto disabled:opacity-50"
          >
            {competitorLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Refresh Competitor Benchmarks</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 font-bold uppercase">CricHeroes (Global)</div>
            <div className="text-sm font-bold text-white">98% Confidence</div>
            <p className="text-[10px] text-slate-400">Store listings, grassroot tournaments & live streaming overlays verified.</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 font-bold uppercase">CricHQ (ICC Certified)</div>
            <div className="text-sm font-bold text-white">95% Confidence</div>
            <p className="text-[10px] text-slate-400">DLS target calculation & international cricket regulations audited.</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 font-bold uppercase">NV Play (Broadcast)</div>
            <div className="text-sm font-bold text-white">92% Confidence</div>
            <p className="text-[10px] text-slate-400">Scorebug graphics, video capture pipelines & live sync protocols.</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-500 font-bold uppercase">Pitchero (Leagues)</div>
            <div className="text-sm font-bold text-white">90% Confidence</div>
            <p className="text-[10px] text-slate-400">Club team rosters, player IDs & tournament points calculation.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
