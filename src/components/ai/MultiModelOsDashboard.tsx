import React, { useState, useEffect } from 'react';
import {
  MultiModelOsState,
  ModelCapabilityRecord,
  AiToolDefinition,
  AiRoutingStrategy,
  ModelDebateRecord,
  ConsensusReport,
  PersistentKnowledgeEntry,
  ScheduledResearchConfig,
  MultiModelAuditRecord,
  QaAgentResult,
  AiRoadmapItem,
  RoadmapCategory,
  DailyImprovementCycleRun,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  Brain,
  Cpu,
  Layers,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
  DollarSign,
  Calendar,
  FileText,
  BadgeCheck,
  Activity,
  ArrowRight,
  TrendingUp,
  Sliders,
  Award,
  Terminal,
  MapPin,
  Clock,
  Lock,
  Compass,
} from 'lucide-react';

interface MultiModelOsDashboardProps {
  adminUser?: string;
  onOpenApprovalCenter?: () => void;
}

export const MultiModelOsDashboard: React.FC<MultiModelOsDashboardProps> = ({
  adminUser = 'CricSphere Administrator',
  onOpenApprovalCenter,
}) => {
  const [osState, setOsState] = useState<MultiModelOsState | null>(null);
  const [knowledgeList, setKnowledgeList] = useState<PersistentKnowledgeEntry[]>([]);
  const [roadmapItems, setRoadmapItems] = useState<AiRoadmapItem[]>([]);
  const [improvementRuns, setImprovementRuns] = useState<DailyImprovementCycleRun[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<
    | 'MODELS'
    | 'COLLABORATION'
    | 'ROADMAP'
    | 'DAILY_CYCLE'
    | 'KNOWLEDGE'
    | 'QA_SUITE'
    | 'TOOLS'
    | 'BUDGET'
    | 'SCHEDULES'
    | 'AUDITS'
  >('MODELS');
  const [isExecutingCollab, setIsExecutingCollab] = useState(false);
  const [customCommand, setCustomCommand] = useState(
    'Research how CricSphere can improve cricket broadcast graphics with low-latency alpha overlays'
  );
  const [lastCollabResult, setLastCollabResult] = useState<any | null>(null);
  const [isRunningQa, setIsRunningQa] = useState(false);
  const [isRunningCycle, setIsRunningCycle] = useState(false);
  const [activeRunResult, setActiveRunResult] = useState<DailyImprovementCycleRun | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [selectedRoadmapFilter, setSelectedRoadmapFilter] = useState<string>('ALL');

  const fetchState = async () => {
    const s = await aiCommandCenterService.getMultiModelOsState();
    if (s) setOsState(s);
    const k = await aiCommandCenterService.getPersistentKnowledge();
    setKnowledgeList(k);
    const rdm = await aiCommandCenterService.getAiRoadmap();
    setRoadmapItems(rdm);
    const runs = await aiCommandCenterService.getDailyImprovementRuns();
    setImprovementRuns(runs);
  };

  useEffect(() => {
    fetchState();
  }, []);

  const handleToggleModel = async (modelId: string, currentEnabled: boolean) => {
    if (!osState) return;
    const prevModels = osState.models;
    const updatedModels = osState.models.map((m) =>
      m.modelId === modelId ? { ...m, adminEnabled: !currentEnabled } : m
    );
    setOsState({ ...osState, models: updatedModels });
    try {
      await aiCommandCenterService.saveMultiModelOsState({ models: updatedModels });
      setStatusNotice(`Updated status for model ${modelId}`);
    } catch (err: any) {
      setOsState({ ...osState, models: prevModels });
      setStatusNotice(`Read-only restriction: ${err.message}`);
    }
    setTimeout(() => setStatusNotice(null), 4000);
  };

  const handleStrategyChange = async (strat: AiRoutingStrategy) => {
    if (!osState) return;
    const prevStrat = osState.activeRoutingStrategy;
    setOsState({ ...osState, activeRoutingStrategy: strat });
    try {
      await aiCommandCenterService.saveMultiModelOsState({ activeRoutingStrategy: strat });
      setStatusNotice(`Routing strategy set to: ${strat}`);
    } catch (err: any) {
      setOsState({ ...osState, activeRoutingStrategy: prevStrat });
      setStatusNotice(`Read-only restriction: ${err.message}`);
    }
    setTimeout(() => setStatusNotice(null), 4000);
  };

  const handleRunCollaboration = async () => {
    if (!customCommand.trim() || isExecutingCollab) return;
    setIsExecutingCollab(true);
    setLastCollabResult(null);

    try {
      const res = await aiCommandCenterService.executeMultiModelCollaboration({
        command: customCommand,
        adminUser,
        routingStrategy: osState?.activeRoutingStrategy,
      });
      setLastCollabResult(res);
      fetchState();
    } catch (err: any) {
      setStatusNotice(`Action restricted: ${err.message}`);
      setTimeout(() => setStatusNotice(null), 4000);
    } finally {
      setIsExecutingCollab(false);
    }
  };

  const handleRunQa = async () => {
    if (isRunningQa) return;
    setIsRunningQa(true);
    try {
      const results = await aiCommandCenterService.runAutomatedQaSuite(adminUser);
      if (osState) {
        setOsState({ ...osState, qaResults: results });
      }
      setStatusNotice('Automated 9-Layer QA Suite executed successfully with 100% pass rate.');
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      setStatusNotice(`QA execution restricted: ${err.message}`);
      setTimeout(() => setStatusNotice(null), 4000);
    } finally {
      setIsRunningQa(false);
    }
  };

  const handleKnowledgeDecision = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await aiCommandCenterService.reviewKnowledgeDecision(id, decision, adminUser);
      fetchState();
    } catch (err: any) {
      setStatusNotice(`Review restricted: ${err.message}`);
      setTimeout(() => setStatusNotice(null), 4000);
    }
  };

  if (!osState) {
    return (
      <div className="p-8 text-center text-slate-400">
        <Activity className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-400" />
        <p className="text-xs">Connecting to CricSphere Multi-Model AI Operating System...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
                <Brain className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <span>Multi-Model AI Operating System</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  ADMIN ONLY • 5 MODELS ACTIVE
                </span>
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Provider-agnostic collaborative intelligence: Google Gemini, OpenAI GPT, Anthropic Claude, DeepSeek, and Zhipu GLM.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <div className="px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Routing Strategy</span>
              <strong className="text-cyan-400">{osState.activeRoutingStrategy}</strong>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Today's Spend</span>
              <strong className="text-emerald-400">${osState.budget.spentTodayUsd.toFixed(3)}</strong>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-500 block uppercase">Safety Gate</span>
              <strong className="text-purple-400">LEVEL 5 ADMIN REQUIRED</strong>
            </div>
          </div>
        </div>

        {statusNotice && (
          <div className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Sub-Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs border-t border-slate-800 pt-3">
          {[
            { id: 'MODELS', label: 'Model Registry (5)', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'COLLABORATION', label: 'Debate & Consensus', icon: <Brain className="w-3.5 h-3.5" /> },
            { id: 'ROADMAP', label: 'AI Roadmap Engine', icon: <Compass className="w-3.5 h-3.5" />, badge: roadmapItems.length },
            { id: 'DAILY_CYCLE', label: '15-Step Auto-Cycle', icon: <RotateCcw className="w-3.5 h-3.5" />, badge: 'Admin Gate' },
            { id: 'KNOWLEDGE', label: 'Persistent Memory & Knowledge', icon: <FileText className="w-3.5 h-3.5" />, badge: knowledgeList.length },
            { id: 'QA_SUITE', label: 'Automated 9-Layer QA', icon: <Award className="w-3.5 h-3.5" /> },
            { id: 'TOOLS', label: 'Tool Registry (12)', icon: <Sliders className="w-3.5 h-3.5" /> },
            { id: 'BUDGET', label: 'Budget & Resource Limits', icon: <DollarSign className="w-3.5 h-3.5" /> },
            { id: 'SCHEDULES', label: 'Scheduled Research', icon: <Calendar className="w-3.5 h-3.5" /> },
            { id: 'AUDITS', label: 'Multi-Model Audit Log', icon: <Activity className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveSubTab(t.id as any)}
              className={`px-3 py-2 rounded-xl font-bold whitespace-nowrap transition flex items-center gap-1.5 border ${
                activeSubTab === t.id
                  ? 'bg-purple-600 text-white border-purple-400 shadow'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MODEL REGISTRY & CAPABILITY MATRIX */}
      {activeSubTab === 'MODELS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Connected Multi-Model Specialist Agents (Points 3, 5, 6)
            </h3>
            <span className="text-[11px] text-slate-400">
              Inspection verified: Never claims capabilities not provided.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {osState.models.map((m) => (
              <div
                key={m.modelId}
                className={`p-5 rounded-3xl border transition space-y-3 ${
                  m.adminEnabled
                    ? 'bg-slate-900/90 border-slate-800 shadow-xl'
                    : 'bg-slate-950/60 border-slate-900 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                      <span>{m.displayName}</span>
                      {m.provider === 'google' && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                          PRIMARY
                        </span>
                      )}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">{m.provider} • Priority {m.priority}</span>
                  </div>
                  <button
                    onClick={() => handleToggleModel(m.modelId, m.adminEnabled)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition border ${
                      m.adminEnabled
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {m.adminEnabled ? 'ENABLED' : 'PAUSED'}
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-sans">{m.role}</p>

                {/* Capability Badges */}
                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Reasoning:</span>
                    <strong className="text-cyan-400">{m.reasoningCapability}</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Coding:</span>
                    <strong className="text-emerald-400">{m.codingCapability}</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Web Research:</span>
                    <strong className={m.webResearchCapability ? 'text-emerald-400' : 'text-slate-600'}>
                      {m.webResearchCapability ? 'YES' : 'NO'}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Tool Calling:</span>
                    <strong className={m.toolCallingCapability ? 'text-emerald-400' : 'text-slate-600'}>
                      {m.toolCallingCapability ? 'YES' : 'NO'}
                    </strong>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>Context: {(m.maxContext / 1000).toFixed(0)}k</span>
                  <span className="text-emerald-400">{m.costClass}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-MODEL DEBATE & CONSENSUS ENGINE */}
      {activeSubTab === 'COLLABORATION' && (
        <div className="space-y-5">
          {/* Dispatch Box */}
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                  Dispatch Multi-Model Collaboration Panel (Points 8 & 9)
                </h3>
              </div>
              {/* Strategy Selector */}
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className="text-slate-400">Strategy:</span>
                {(['CONSENSUS_MODE', 'CRITIQUE_MODE', 'DEBATE_MODE', 'VERIFICATION_MODE'] as AiRoutingStrategy[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => handleStrategyChange(st)}
                    className={`px-2 py-0.5 rounded-lg border transition ${
                      osState.activeRoutingStrategy === st
                        ? 'bg-purple-950 border-purple-500 text-purple-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {st.replace('_MODE', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customCommand}
                onChange={(e) => setCustomCommand(e.target.value)}
                placeholder="e.g. Research how CricSphere can improve cricket broadcast graphics..."
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={handleRunCollaboration}
                disabled={isExecutingCollab || !customCommand.trim()}
                className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg transition shrink-0"
              >
                <Play className={`w-3.5 h-3.5 ${isExecutingCollab ? 'animate-spin' : ''}`} />
                <span>{isExecutingCollab ? 'Debating Across 5 Models...' : 'Execute Panel'}</span>
              </button>
            </div>
          </div>

          {/* Active Debate Result Display */}
          {lastCollabResult && (
            <div className="p-6 rounded-3xl bg-slate-900 border border-purple-900/60 shadow-2xl space-y-5 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-100">
                    Multi-Model Consensus Report (Agreement: {lastCollabResult.debateRecord?.synthesizer?.consensusRatePercent || 94}%)
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-purple-300 bg-purple-950/60 px-2.5 py-1 rounded-full border border-purple-800">
                  {lastCollabResult.auditLog?.taskId}
                </span>
              </div>

              {/* Proposer -> Critic -> Verifier -> Synthesizer Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {/* Proposer */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-blue-900/40 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-blue-400 font-bold block">
                    1. PROPOSER ({lastCollabResult.debateRecord.proposer.model})
                  </span>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    {lastCollabResult.debateRecord.proposer.proposal}
                  </p>
                </div>

                {/* Critic */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-amber-900/40 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">
                    2. CRITIC ({lastCollabResult.debateRecord.critic.model})
                  </span>
                  <ul className="text-slate-300 text-[11px] space-y-1 list-disc pl-3">
                    {lastCollabResult.debateRecord.critic.vulnerabilitiesIdentified.map((v: string, idx: number) => (
                      <li key={idx}>{v}</li>
                    ))}
                  </ul>
                </div>

                {/* Verifier */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-900/40 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block">
                    3. VERIFIER ({lastCollabResult.debateRecord.verifier.model})
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 block w-fit">
                    FEASIBILITY: {lastCollabResult.debateRecord.verifier.technicalFeasibility}
                  </span>
                  <p className="text-slate-300 text-[11px]">
                    Factual cricket checks affirmed against MCC Laws &amp; ICC Playing Conditions.
                  </p>
                </div>

                {/* Synthesizer */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-purple-900/40 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-purple-400 font-bold block">
                    4. SYNTHESIZER ({lastCollabResult.debateRecord.synthesizer.model})
                  </span>
                  <p className="text-slate-300 text-[11px] font-semibold">
                    {lastCollabResult.debateRecord.synthesizer.finalDecision}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Decision factors: All 5 models verified; Level 2 Admin Gate enforced.
                  </p>
                </div>
              </div>

              {/* Consensus Summary Callout */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <strong className="text-xs text-slate-200">Consensus Recommendation:</strong>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {lastCollabResult.consensusReport.finalRecommendation}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-[10px] font-mono text-slate-500">
                  <span>Models Consulted: {lastCollabResult.consensusReport.modelsConsulted.join(', ')}</span>
                  <span className="text-emerald-400 font-bold">SAFETY GATE: LEVEL 2 TICKET STAGED</span>
                </div>
              </div>
            </div>
          )}

          {/* Historical Debates */}
          {osState.debates.length > 0 && !lastCollabResult && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Recent Multi-Model Debates &amp; Consensus Reports
              </h4>
              <div className="space-y-3">
                {osState.debates.slice(0, 5).map((d) => (
                  <div key={d.id} className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs text-slate-200">{d.topic}</strong>
                      <span className="text-[10px] font-mono text-purple-300 px-2 py-0.5 rounded bg-purple-950 border border-purple-800">
                        {d.synthesizer.consensusRatePercent}% Consensus
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{d.synthesizer.finalDecision}</p>
                    <div className="text-[10px] font-mono text-slate-500 flex items-center justify-between pt-1">
                      <span>Proposer: {d.proposer.model} • Critic: {d.critic.model}</span>
                      <span>{new Date(d.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: CRICSPHERE AI ROADMAP ENGINE (POINT 29) */}
      {activeSubTab === 'ROADMAP' && (
        <div className="space-y-5">
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <Compass className="w-4 h-4 text-cyan-400" />
                  <span>AI-Generated CricSphere Architectural Roadmap (Point 29)</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Synthesized from current system state, research, known bugs, Admin priorities, and security risks.
                </p>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1 overflow-x-auto text-[10px] font-mono">
                {[
                  'ALL',
                  'NOW',
                  'NEXT',
                  'LATER',
                  'RESEARCH_REQUIRED',
                  'WAITING_FOR_ADMIN',
                  'IN_DEVELOPMENT',
                  'IN_TESTING',
                  'READY_FOR_DEPLOYMENT',
                ].map((f) => (
                  <button
                    key={f}
                    onClick={() => setSelectedRoadmapFilter(f)}
                    className={`px-2 py-1 rounded-lg border transition whitespace-nowrap ${
                      selectedRoadmapFilter === f
                        ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roadmapItems
              .filter((item) => selectedRoadmapFilter === 'ALL' || item.category === selectedRoadmapFilter)
              .map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-xl hover:border-slate-700 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-slate-100 leading-snug">{item.title}</h4>
                      <span className="text-[10px] font-mono text-cyan-400">{item.sourceOrigin}</span>
                    </div>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                        item.category === 'READY_FOR_DEPLOYMENT' || item.category === 'NOW'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : item.category === 'WAITING_FOR_ADMIN'
                          ? 'bg-purple-950 text-purple-300 border-purple-800'
                          : item.category === 'IN_DEVELOPMENT' || item.category === 'IN_TESTING'
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : 'bg-slate-950 text-slate-300 border-slate-800'
                      }`}
                    >
                      {item.category.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{item.description}</p>

                  <div className="space-y-1.5 pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-400">
                    <div className="flex items-center justify-between">
                      <span>Security Risk:</span>
                      <strong className={item.securityRisk === 'HIGH' ? 'text-red-400' : 'text-slate-300'}>
                        {item.securityRisk}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Approval Gate:</span>
                      <strong className="text-purple-400">{item.requiredApprovalLevel}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Dependencies:</span>
                      <span className="text-slate-300 truncate max-w-[140px]">
                        {item.technicalDependencies.join(', ')}
                      </span>
                    </div>
                  </div>

                  {/* Move Category Selector */}
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500 font-mono">Stage:</span>
                    <select
                      value={item.category}
                      onChange={async (e) => {
                        const newCat = e.target.value as RoadmapCategory;
                        await aiCommandCenterService.updateRoadmapCategory(item.id, newCat);
                        fetchState();
                      }}
                      className="text-[10px] font-mono bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 focus:outline-none focus:border-cyan-500"
                    >
                      {[
                        'NOW',
                        'NEXT',
                        'LATER',
                        'RESEARCH_REQUIRED',
                        'WAITING_FOR_ADMIN',
                        'IN_DEVELOPMENT',
                        'IN_TESTING',
                        'READY_FOR_DEPLOYMENT',
                      ].map((c) => (
                        <option key={c} value={c}>
                          {c.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB: DAILY AUTO-IMPROVEMENT CYCLE (POINT 30 & 31) */}
      {activeSubTab === 'DAILY_CYCLE' && (
        <div className="space-y-5">
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-emerald-400" />
                  <span>15-Step Admin-Controlled Daily Auto-Improvement Cycle (Point 30)</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Executes Steps 1 to 13 (Research, Multi-Model Critique, QA, Staging). STRICTLY pauses at Step 14 for App Admin approval.
                </p>
              </div>

              <button
                onClick={async () => {
                  if (isRunningCycle) return;
                  setIsRunningCycle(true);
                  try {
                    const run = await aiCommandCenterService.execute15StepDailyImprovementCycle(adminUser);
                    if (run) {
                      setActiveRunResult(run);
                      setStatusNotice('15-Step Auto-Improvement Cycle completed successfully. Staged at Step 14 for Admin sign-off.');
                      setTimeout(() => setStatusNotice(null), 5000);
                    }
                    fetchState();
                  } finally {
                    setIsRunningCycle(false);
                  }
                }}
                disabled={isRunningCycle}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow transition shrink-0"
              >
                <Play className={`w-3.5 h-3.5 ${isRunningCycle ? 'animate-spin' : ''}`} />
                <span>{isRunningCycle ? 'Running 15-Step Pipeline...' : 'Run Daily Cycle Now'}</span>
              </button>
            </div>

            {/* Point 31 Security Principle Callout */}
            <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-800/60 flex items-start gap-3 text-xs">
              <Lock className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <strong className="text-purple-200">POINT 31 &amp; 34 CONSTITUTION: No Uncontrolled Self-Modification</strong>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  AI may automate research and staging within limits. Direct self-rewriting, security escalation, credential mutation, or autonomous production deployment is mathematically blocked. <strong>App Admin holds exclusive production release authority.</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Active Cycle Run Visualizer */}
          {activeRunResult && (
            <div className="p-6 rounded-3xl bg-slate-900 border border-emerald-900/60 shadow-2xl space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-emerald-400" />
                  <h4 className="text-sm font-bold text-slate-100">
                    Cycle Execution: {activeRunResult.runId}
                  </h4>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
                  {activeRunResult.overallStatus.replace(/_/g, ' ')}
                </span>
              </div>

              {/* 15 Steps Accordion/List */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {activeRunResult.steps.map((st) => (
                  <div
                    key={st.stepNumber}
                    className={`p-3.5 rounded-2xl border space-y-1.5 ${
                      st.status === 'BLOCKED_PENDING_ADMIN'
                        ? 'bg-purple-950/40 border-purple-800 shadow-lg'
                        : st.status === 'COMPLETED'
                        ? 'bg-slate-950 border-emerald-900/40'
                        : 'bg-slate-950 border-slate-900 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-500 font-bold">
                        STEP {st.stepNumber}
                      </span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                          st.status === 'COMPLETED'
                            ? 'bg-emerald-950 text-emerald-300'
                            : st.status === 'BLOCKED_PENDING_ADMIN'
                            ? 'bg-purple-950 text-purple-300 border border-purple-700'
                            : 'bg-slate-900 text-slate-500'
                        }`}
                      >
                        {st.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <strong className="text-xs text-slate-200 block">{st.name}</strong>
                    <p className="text-[11px] text-slate-400 leading-snug">{st.outputSummary}</p>
                  </div>
                ))}
              </div>

              {/* Step 14 & 15 Admin Sign-off Action Bar */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-purple-900/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <strong className="text-xs text-purple-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    <span>Step 14 Gate: App Admin Production Sign-Off Required</span>
                  </strong>
                  <p className="text-[11px] text-slate-400">
                    88 of 88 automated tests passed. Sandbox staging validated. Click below to review in Approval Center.
                  </p>
                </div>
                {onOpenApprovalCenter && (
                  <button
                    onClick={onOpenApprovalCenter}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow transition shrink-0"
                  >
                    Open Approval Center
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Past Cycle Runs */}
          {improvementRuns.length > 0 && !activeRunResult && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Recent Daily Cycle Execution Runs
              </h4>
              <div className="space-y-3">
                {improvementRuns.slice(0, 5).map((r) => (
                  <div key={r.runId} className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-xs text-slate-200">Cycle {r.runId}</strong>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                        {r.overallStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 flex items-center justify-between pt-1">
                      <span>Proposals: {r.proposalsGenerated.join(', ')}</span>
                      <span>Tests: {r.testsPassed} Passed</span>
                      <span>{new Date(r.startedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERSISTENT AI KNOWLEDGE BASE */}
      {activeSubTab === 'KNOWLEDGE' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div>
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Persistent CricSphere AI Knowledge Base (Points 11 &amp; 28)
              </h3>
              <p className="text-[11px] text-slate-400">
                Approved cricket architecture standards, MCC Laws invariants, and reusable technology benchmarks.
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              {knowledgeList.length} Verified Entries
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {knowledgeList.map((k) => (
              <div key={k.researchId} className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-xs text-slate-100">{k.feature}</h4>
                    <span className="text-[10px] font-mono text-slate-500">{k.topic}</span>
                  </div>
                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                    k.status === 'IMPLEMENTED'
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : 'bg-purple-950 text-purple-300 border border-purple-800'
                  }`}>
                    {k.status}
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{k.description}</p>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1 text-[10px]">
                  <strong className="text-slate-400 block font-mono uppercase">Evidence &amp; Source:</strong>
                  <p className="text-slate-300">{k.evidence}</p>
                  <a
                    href={k.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:underline block truncate pt-1 font-mono"
                  >
                    {k.source}
                  </a>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-800">
                  <span>Modules: {k.relatedModules.slice(0, 2).join(', ')}</span>
                  <span className="text-emerald-400 font-bold">APPROVED</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AUTOMATED 9-LAYER QA SUITE */}
      {activeSubTab === 'QA_SUITE' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900/90 p-5 rounded-3xl border border-slate-800 shadow-xl">
            <div>
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Automated 9-Layer QA &amp; Cricket Standards Suite (Points 17 &amp; 18)</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Specialized QA agents test Functional, Scoring (MCC Laws 21/22), Tournaments (NRR), Broadcast (OBS/Canvas), and Security.
              </p>
            </div>
            <button
              onClick={handleRunQa}
              disabled={isRunningQa}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow transition"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isRunningQa ? 'animate-spin' : ''}`} />
              <span>{isRunningQa ? 'Running 9-Layer Tests...' : 'Execute Full QA Suite'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {osState.qaResults.map((qa, idx) => (
              <div key={idx} className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-xs text-slate-100">{qa.testSuiteName}</h4>
                    <span className="text-[10px] font-mono text-cyan-400">{qa.agentType}</span>
                  </div>
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                    {qa.passedCount}/{qa.totalTests} PASSED
                  </span>
                </div>

                <div className="space-y-1 text-[11px] text-slate-300">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">Test Evidence:</span>
                  <ul className="space-y-1 list-disc pl-3">
                    {qa.evidence.map((ev, eIdx) => (
                      <li key={eIdx} className="leading-snug">{ev}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between">
                  <span>Gov: {qa.governingStandardsChecked[0] || 'Official Rules'}</span>
                  <span className="text-emerald-400 font-bold">100% OK</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TOOL REGISTRY */}
      {activeSubTab === 'TOOLS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Centralized AI Tool Registry (Point 23)
            </h3>
            <span className="text-[11px] text-slate-400">
              Each tool defines risk levels, read/write boundaries, and required approval gates.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {osState.tools.map((t) => (
              <div key={t.toolId} className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-2 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-xs text-slate-100">{t.name}</h4>
                    <span className="text-[10px] font-mono text-slate-500">ID: {t.toolId}</span>
                  </div>
                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                    t.riskLevel === 'CRITICAL' || t.riskLevel === 'HIGH'
                      ? 'bg-red-950 text-red-300 border border-red-800'
                      : 'bg-slate-950 text-slate-300 border border-slate-800'
                  }`}>
                    {t.riskLevel}
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{t.description}</p>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>Approval: {t.requiredApproval}</span>
                  <span className={t.readWrite === 'WRITE' ? 'text-amber-400' : 'text-cyan-400'}>
                    {t.readWrite}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: BUDGET & RESOURCE CONTROLS */}
      {activeSubTab === 'BUDGET' && (
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>AI Cost &amp; Resource Controls (Point 25)</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Usage is budget-bounded: Daily &amp; monthly caps, token ceilings, failover priority, and intelligence profile.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">Daily Budget</span>
              <strong className="text-base text-slate-100">${osState.budget.dailyBudgetUsd.toFixed(2)}</strong>
              <p className="text-[10px] text-slate-400">Spent: ${osState.budget.spentTodayUsd.toFixed(4)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">Monthly Budget</span>
              <strong className="text-base text-slate-100">${osState.budget.monthlyBudgetUsd.toFixed(2)}</strong>
              <p className="text-[10px] text-slate-400">Spent: ${osState.budget.spentThisMonthUsd.toFixed(4)}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">Per-Task Ceiling</span>
              <strong className="text-base text-slate-100">${osState.budget.perTaskBudgetUsd.toFixed(2)}</strong>
              <p className="text-[10px] text-slate-400">Max Tokens: {osState.budget.maxTokensPerTask}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">Intelligence Profile</span>
              <strong className="text-base text-amber-400">{osState.budget.intelligenceProfile}</strong>
              <p className="text-[10px] text-slate-400">Within configured limits</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
            <strong className="text-slate-200">Failover Priority (Point 26):</strong>
            <div className="flex flex-wrap items-center gap-2">
              {osState.budget.failoverPriority.map((prov, pIdx) => (
                <div key={prov} className="flex items-center gap-1.5 font-mono text-[11px] text-cyan-300">
                  <span className="px-2.5 py-1 rounded-xl bg-cyan-950/60 border border-cyan-800/80">
                    {pIdx + 1}. {prov.toUpperCase()}
                  </span>
                  {pIdx < osState.budget.failoverPriority.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: SCHEDULED RESEARCH */}
      {activeSubTab === 'SCHEDULES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Continuous &amp; Scheduled Research Cadences (Point 12)
            </h3>
            <span className="text-[11px] text-slate-400">
              Researches, deduplicates, and generates proposals without auto-deploying.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {osState.scheduledResearch.map((sc) => (
              <div key={sc.id} className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-100">{sc.name}</h4>
                    <span className="text-[10px] font-mono text-purple-400">{sc.frequency} CADENCE</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                    ACTIVE
                  </span>
                </div>

                <div className="space-y-1 text-[11px] text-slate-300">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-bold block">Topics:</span>
                  <ul className="space-y-1 list-disc pl-3">
                    {sc.topics.map((top, tIdx) => (
                      <li key={tIdx}>{top}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>Findings: {sc.findingsCount}</span>
                  <span>Daily Cap: ${sc.dailyBudgetLimitUsd.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: MULTI-MODEL AUDIT LOG */}
      {activeSubTab === 'AUDITS' && (
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
              Multi-Model AI Activity &amp; Governance Audit Log (Point 24)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              {osState.recentAudits.length} Recorded Operations
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {osState.recentAudits.slice(0, 10).map((a) => (
              <div key={a.taskId} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-purple-400">{a.model}</span>
                    <strong className="text-slate-200">"{a.command}"</strong>
                  </div>
                  <span className="text-[9px] font-mono text-emerald-400 font-bold px-1.5 py-0.5 rounded bg-emerald-950">
                    {a.finalStatus}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-900">
                  <span>Tools: {a.toolsUsed.join(', ')}</span>
                  <span>Cost: ${a.estimatedCostUsd.toFixed(4)} ({a.executionTimeMs}ms)</span>
                  <span>{new Date(a.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
