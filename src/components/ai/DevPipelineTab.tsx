// Part 2: Controlled Development Pipeline & Multi-Agent System View
import React, { useState } from 'react';
import {
  PipelineStage,
  ChangeRequest,
  AgentId,
} from '../../types/aiAgentTypes';
import { aiDevelopmentPipelineService } from '../../services/aiDevelopmentPipelineService';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  GitPullRequest,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ShieldAlert,
  Play,
  ArrowRight,
  Code,
  Terminal,
  Cpu,
  RefreshCw,
  Eye,
  Sliders,
  Sparkles,
  ChevronRight,
  Clock,
  Check,
  FileCode2,
} from 'lucide-react';

interface DevPipelineTabProps {
  adminName?: string;
  onOpenStaging?: (stagingVersion: string) => void;
  onOpenApprovals?: () => void;
}

const PIPELINE_STAGES: { stage: PipelineStage; label: string; agent: string; desc: string }[] = [
  { stage: 'RESEARCH', label: '1. Research', agent: 'Research Agent', desc: 'Gathers sports tech, platforms & rules' },
  { stage: 'ANALYSIS', label: '2. Analysis', agent: 'Product Analyst', desc: 'Identifies feature gaps & maturity needs' },
  { stage: 'FEATURE_PROPOSAL', label: '3. Proposal', agent: 'Product Analyst', desc: 'Creates formal Feature Discovery record' },
  { stage: 'ARCHITECTURE', label: '4. Architecture', agent: 'Architect Agent', desc: 'Maps dependencies & migration strategy' },
  { stage: 'DEVELOPMENT', label: '5. Development', agent: 'Development Agent', desc: 'Executes 8-step safety flow in sandbox' },
  { stage: 'QA', label: '6. QA Suite', agent: 'QA Agent', desc: 'Runs 10-category automated tests' },
  { stage: 'SECURITY', label: '7. Security', agent: 'Security Agent', desc: 'Verifies 11-tier RBAC & zero secret leakage' },
  { stage: 'STAGING', label: '8. Staging', agent: 'Release Agent', desc: 'Packages immutable staging sandbox build' },
  { stage: 'APP_ADMIN_APPROVAL', label: '9. Admin Gate', agent: 'Admin Approval Agent', desc: 'Requires explicit App Admin signature' },
  { stage: 'PRODUCTION', label: '10. Production', agent: 'Release Agent', desc: 'Zero-downtime release with safe rollback' },
];

export const DevPipelineTab: React.FC<DevPipelineTabProps> = ({
  adminName = 'Super Admin',
  onOpenStaging,
  onOpenApprovals,
}) => {
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>(() =>
    aiDevelopmentPipelineService.getChangeRequests()
  );
  const [selectedChangeId, setSelectedChangeId] = useState<string>(
    changeRequests[0]?.changeId || ''
  );
  const [safetyFlowResult, setSafetyFlowResult] = useState<{
    changeId: string;
    steps: { stepNumber: number; title: string; status: 'DONE'; details: string }[];
    stagingBuildVersion: string;
    success: boolean;
  } | null>(null);
  const [isRunningSafetyFlow, setIsRunningSafetyFlow] = useState(false);
  const [selectedAgentDetail, setSelectedAgentDetail] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const connectedAgents = aiDevelopmentPipelineService.getConnectedAgents();
  const selectedCR = changeRequests.find((c) => c.changeId === selectedChangeId) || changeRequests[0];

  const handleRunSafetyFlow = (changeId: string) => {
    setIsRunningSafetyFlow(true);
    setFeedbackMessage(null);
    setTimeout(() => {
      const res = aiDevelopmentPipelineService.executeDevelopmentAgentSafetyFlow(changeId);
      setSafetyFlowResult(res);
      setChangeRequests(aiDevelopmentPipelineService.getChangeRequests());
      setIsRunningSafetyFlow(false);
      setFeedbackMessage(`Development Agent 8-Step Safety Flow executed successfully. Staging build ${res.stagingBuildVersion} ready for preview.`);
    }, 1200);
  };

  const handleAdvanceStage = (stage: PipelineStage) => {
    if (!selectedCR) return;
    const res = aiDevelopmentPipelineService.advanceChangeRequestStage(selectedCR.changeId, stage, adminName);
    setFeedbackMessage(res.message);
    setChangeRequests(aiDevelopmentPipelineService.getChangeRequests());
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-mono font-bold uppercase tracking-wider">
              PART 2 OF 2: AUTONOMOUS UPGRADE ENGINE
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
              13 AGENTS ONLINE
            </span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <GitPullRequest className="w-5 h-5 text-indigo-400" />
            Controlled Development Pipeline
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            Governing Principle: <span className="font-bold text-emerald-400">"AI HAS CAPABILITY. APP ADMIN HAS AUTHORITY."</span> Every upgrade advances through a deterministic 10-stage lifecycle. Direct AI deployments to production are strictly blocked.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenApprovals && (
            <button
              onClick={onOpenApprovals}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-amber-950/30"
            >
              <ShieldAlert className="w-4 h-4" />
              Approval Center
            </button>
          )}
          {onOpenStaging && (
            <button
              onClick={() => onOpenStaging('v1.2.0-staging.1')}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-indigo-950/30"
            >
              <Eye className="w-4 h-4" />
              Staging Sandbox
            </button>
          )}
        </div>
      </div>

      {feedbackMessage && (
        <div className="p-4 rounded-xl bg-indigo-950/70 border border-indigo-500/40 text-xs text-indigo-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {feedbackMessage}
          </span>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-slate-400 hover:text-white text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 10-Stage Pipeline Stepper */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center justify-between">
          <span>10-Stage Controlled Development Lifecycle</span>
          <span className="text-[11px] font-normal text-slate-400">
            Selected: <strong className="text-white">{selectedCR?.changeId || 'None'}</strong>
          </span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {PIPELINE_STAGES.map((st, idx) => {
            const isCurrent = selectedCR?.status === st.stage || (idx === 7 && selectedCR?.status === 'STAGING') || (idx === 8 && selectedCR?.status === 'WAITING_FOR_ADMIN');
            const isApproved = selectedCR?.status === 'DEPLOYED' || (idx < 7 && selectedCR?.status === 'STAGING');

            return (
              <button
                key={st.stage}
                onClick={() => handleAdvanceStage(st.stage)}
                className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition relative overflow-hidden group ${
                  isCurrent
                    ? 'bg-indigo-950/80 border-indigo-500 text-white shadow-lg shadow-indigo-950/50'
                    : isApproved
                    ? 'bg-slate-950/60 border-emerald-800/50 text-slate-300 hover:border-emerald-600'
                    : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono font-bold text-slate-400 group-hover:text-indigo-300">
                    {idx + 1}
                  </span>
                  {isApproved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  {isCurrent && <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />}
                </div>
                <div className="text-[11px] font-bold text-slate-200 truncate">{st.label.replace(/^\d+\.\s*/, '')}</div>
                <div className="text-[9px] text-slate-400 truncate mt-0.5">{st.agent}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Active Change Request & 8-Step Safety Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Change Requests Selector */}
        <div className="lg:col-span-1 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-indigo-400" />
                Change Requests ({changeRequests.length})
              </h3>
              <button
                onClick={() => setChangeRequests(aiDevelopmentPipelineService.getChangeRequests())}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                title="Refresh Change Requests"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {changeRequests.map((cr, idx) => (
                <div
                  key={`${cr.changeId || (cr as any).id || 'cr'}-${idx}`}
                  onClick={() => setSelectedChangeId(cr.changeId)}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition ${
                    selectedChangeId === cr.changeId
                      ? 'bg-indigo-950/40 border-indigo-500 shadow-md'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-indigo-300">
                      {cr.changeId}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        cr.status === 'STAGING' || cr.status === 'WAITING_FOR_ADMIN'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : cr.status === 'DEPLOYED'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {cr.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-200 line-clamp-2">
                    {cr.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                    <span>By: {cr.requestedBy}</span>
                    <span>•</span>
                    <span>Risk: {cr.regressionRisk}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Action: Trigger 8-Step Safety Flow */}
          {selectedCR && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/40 to-slate-900 border border-indigo-800/40 space-y-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Development Agent Action
                </h4>
              </div>
              <p className="text-[11px] text-slate-300">
                Execute the strict 8-step safety flow to read source, map dependencies, create a snapshot checkpoint, run QA tests, and prepare a staging build.
              </p>
              <button
                onClick={() => handleRunSafetyFlow(selectedCR.changeId)}
                disabled={isRunningSafetyFlow}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/40 transition"
              >
                <Play className={`w-3.5 h-3.5 ${isRunningSafetyFlow ? 'animate-spin' : ''}`} />
                <span>{isRunningSafetyFlow ? 'Executing 8 Safety Steps...' : 'Execute 8-Step Safety Flow'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Center & Right Column: Detailed Change Request Report & 8 Safety Steps */}
        <div className="lg:col-span-2 space-y-4">
          {selectedCR ? (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-sm font-bold text-indigo-300">
                      {selectedCR.changeId}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-mono">
                      Staging: {selectedCR.stagingVersion || 'Pending'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {selectedCR.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Admin Decision:</span>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      selectedCR.adminDecision === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : selectedCR.adminDecision === 'REJECTED'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {selectedCR.adminDecision}
                  </span>
                </div>
              </div>

              {/* Description & Reason */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-850">
                  <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">
                    Description
                  </div>
                  <p className="text-slate-300 leading-relaxed">{selectedCR.description}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-850">
                  <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">
                    Cricket / Business Reason
                  </div>
                  <p className="text-slate-300 leading-relaxed">{selectedCR.reason}</p>
                </div>
              </div>

              {/* Metadata Grid (All Required Fields) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Requested By</span>
                  <span className="font-semibold text-slate-200">{selectedCR.requestedBy}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">AI Agent</span>
                  <span className="font-semibold text-slate-200">{String(selectedCR.aiAgent)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Regression Risk</span>
                  <span className="font-semibold text-emerald-400">{selectedCR.regressionRisk}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Staging Version</span>
                  <span className="font-semibold text-indigo-300 font-mono">{selectedCR.stagingVersion}</span>
                </div>
              </div>

              {/* Affected Modules & Research References */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-2">
                    Affected Modules & Subsystems
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCR.affectedModules.map((m, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-indigo-950/60 border border-indigo-800/40 text-indigo-300 text-[11px]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-2">
                    Research Library References
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCR.researchReferences.map((ref, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-800/40 text-emerald-300 text-[11px] font-mono"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Impact Analysis Tabs */}
              <div className="space-y-2 text-xs">
                <div className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  Technical Impact Breakdown
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="font-bold text-slate-300 block mb-0.5">Frontend Impact:</span>
                    <span className="text-slate-400">{selectedCR.frontendImpact}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="font-bold text-slate-300 block mb-0.5">Backend Impact:</span>
                    <span className="text-slate-400">{selectedCR.backendImpact}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="font-bold text-slate-300 block mb-0.5">Database Impact:</span>
                    <span className="text-slate-400">{selectedCR.databaseImpact}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="font-bold text-slate-300 block mb-0.5">Security & RBAC:</span>
                    <span className="text-slate-400">{selectedCR.securityImpact}</span>
                  </div>
                </div>
              </div>

              {/* Test & Rollback Plans */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="font-bold text-emerald-400 block mb-1">Test Plan (QA Suite):</span>
                  <span className="text-slate-300">{selectedCR.testPlan}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="font-bold text-amber-400 block mb-1">Safe Rollback Plan:</span>
                  <span className="text-slate-300">{selectedCR.rollbackPlan}</span>
                </div>
              </div>

              {/* Safety Flow Execution Log (if run) */}
              {safetyFlowResult && safetyFlowResult.changeId === selectedCR.changeId && (
                <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-600/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Development Agent 8-Step Safety Flow Log
                    </h4>
                    <span className="font-mono text-[10px] text-indigo-300 font-bold">
                      Staging: {safetyFlowResult.stagingBuildVersion}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {safetyFlowResult.steps.map((st) => (
                      <div
                        key={st.stepNumber}
                        className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 flex items-start gap-2.5 text-xs"
                      >
                        <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5">
                          {st.stepNumber}
                        </span>
                        <div>
                          <div className="font-bold text-slate-200">{st.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{st.details}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900 rounded-2xl border border-slate-800">
              Select a Change Request to view the full pipeline specification.
            </div>
          )}
        </div>
      </div>

      {/* The 13 Connected Agents Fleet Card */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              The 13 Connected Agents of CricSphere
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              All 13 agents are connected directly to the Part 1 Command Center, sharing the unified App Knowledge Base and operating strictly under App Admin authority.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold">
            13 / 13 ONLINE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {connectedAgents.map((ag) => (
            <div
              key={ag.agentNumber}
              onClick={() => setSelectedAgentDetail(selectedAgentDetail === ag.agentNumber ? null : ag.agentNumber)}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 hover:border-indigo-600/60 transition cursor-pointer space-y-2 group"
            >
              <div className="flex items-center justify-between">
                <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 font-mono text-[10px] font-bold flex items-center justify-center">
                  {ag.agentNumber}
                </span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 uppercase">
                  {ag.stage}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition">
                  {ag.name}
                </h4>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                  {ag.role}
                </p>
              </div>

              <div className="flex flex-wrap gap-1 pt-1">
                {ag.capabilities.map((cap, cIdx) => (
                  <span
                    key={cIdx}
                    className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 text-[9px] font-mono"
                  >
                    {cap}
                  </span>
                ))}
              </div>

              {selectedAgentDetail === ag.agentNumber && (
                <div className="pt-2 border-t border-slate-850 space-y-1.5 text-[10px] text-slate-300">
                  <div className="font-bold text-indigo-300 uppercase font-mono">Key Responsibilities:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                    {ag.responsibilities.map((r, rIdx) => (
                      <li key={rIdx}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
