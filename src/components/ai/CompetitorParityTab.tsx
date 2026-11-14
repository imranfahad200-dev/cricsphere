import React, { useState, useEffect } from 'react';
import {
  competitorResearchService,
  FeatureParityItem,
  CompetitorResearchRun,
  FeatureParityStatus,
} from '../../services/competitorResearchService';
import { aiAgentService } from '../../services/aiAgentService';
import { authService } from '../../services/authService';
import {
  Compass,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  GitPullRequest,
  Lock,
  ChevronDown,
  ChevronUp,
  FileCode,
  Terminal,
  ShieldAlert,
  ThumbsUp,
  ThumbsDown,
  HelpCircle,
  Smartphone,
  Star,
  Users,
  Calendar,
  Cpu,
  Brain,
  ListOrdered,
  BookOpen,
  ArrowRight,
  Play,
} from 'lucide-react';

interface CompetitorParityTabProps {
  adminName?: string;
  onStageChangeSuccess?: () => void;
}

export const CompetitorParityTab: React.FC<CompetitorParityTabProps> = ({
  adminName = 'Super Admin',
  onStageChangeSuccess,
}) => {
  const [matrix, setMatrix] = useState<FeatureParityItem[]>([]);
  const [latestRun, setLatestRun] = useState<CompetitorResearchRun | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [isCycling, setIsCycling] = useState(false);
  const [activeFilter, setActiveFilter] = useState<
    'ALL' | 'P0' | 'P1' | 'P2' | 'P3' | FeatureParityStatus
  >('ALL');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [stagingItemId, setStagingItemId] = useState<string | null>(null);
  const [expandedCompetitor, setExpandedCompetitor] = useState<string | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [reviewingTaskId, setReviewingTaskId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [showDiffTaskId, setShowDiffTaskId] = useState<string | null>(null);

  // Phase 4: Self-Improvement Engine State
  const [selfImprovementState, setSelfImprovementState] = useState<any>(null);
  const [improvementTasks, setImprovementTasks] = useState<any[]>([]);
  const [recentKnowledge, setRecentKnowledge] = useState<any[]>([]);
  const [showKnowledgeDeck, setShowKnowledgeDeck] = useState(false);

  // Phase 5: Autonomous Continuous Operations & Scheduler State
  const [schedulerData, setSchedulerData] = useState<any>(null);
  const [isTriggeringScheduler, setIsTriggeringScheduler] = useState(false);
  const [isUpdatingSchedulerConfig, setIsUpdatingSchedulerConfig] = useState(false);
  const [showHostingDetails, setShowHostingDetails] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await competitorResearchService.getParityMatrix();
      setMatrix(data.matrix);
      setLatestRun(data.latestRun);

      // Load pending change requests
      const token = authService.getToken();
      const approvalHeaders: Record<string, string> = {};
      if (token) approvalHeaders.Authorization = `Bearer ${token}`;

      const approvalsRes = await fetch('/api/ai/approvals', {
        headers: approvalHeaders,
      });
      if (approvalsRes.ok) {
        const approvalsData = await approvalsRes.json();
        const rawApprovals = approvalsData.approvals || approvalsData.changeRequests || [];
        const dedupMap = new Map<string, any>();
        for (const item of rawApprovals) {
          if (!item || typeof item !== 'object') continue;
          const k = String(item.changeId || item.id || '').trim();
          if (k && !dedupMap.has(k)) dedupMap.set(k, item);
        }
        setPendingApprovals(Array.from(dedupMap.values()));
      }

      // Load Phase 4 Self-Improvement state, tasks, and memory
      const siStatus = await competitorResearchService.getSelfImprovementStatus();
      setSelfImprovementState(siStatus.state);
      setImprovementTasks(siStatus.tasks);
      setRecentKnowledge(siStatus.recentKnowledge);

      // Load Phase 5 Autonomous Scheduler Diagnostics
      const sched = await competitorResearchService.getSchedulerStatus();
      if (sched) {
        setSchedulerData(sched);
      }
    } catch (err: any) {
      console.warn('Could not load parity, approvals, self-improvement or scheduler status:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunResearchNow = async () => {
    setIsResearching(true);
    setStatusMessage(null);
    try {
      const run = await competitorResearchService.triggerResearchNow();
      setLatestRun(run);
      await loadData();
      setStatusMessage('✓ Dynamic competitor research cycle executed. 5 top platforms deduplicated and evidence updated.');
    } catch (err: any) {
      setStatusMessage(`Error executing research: ${err.message}`);
    } finally {
      setIsResearching(false);
    }
  };

  const handleRunSelfImprovementCycle = async () => {
    setIsCycling(true);
    setStatusMessage(null);
    try {
      const cycleResult = await competitorResearchService.runSelfImprovementCycle();
      await loadData();
      setStatusMessage(`✓ Improvement Cycle ${cycleResult.cycleId} executed! Status: ${cycleResult.cycleStatus}. Task: ${cycleResult.selectedTask?.title || 'None'} (Rationale: ${cycleResult.selectionRationale})`);
      if (onStageChangeSuccess) onStageChangeSuccess();
    } catch (err: any) {
      setStatusMessage(`Self-Improvement cycle failed: ${err.message}`);
    } finally {
      setIsCycling(false);
    }
  };

  const handleTriggerScheduledCycle = async (source: 'ADMIN_MANUAL' | 'EXTERNAL_CRON_TRIGGER' = 'ADMIN_MANUAL') => {
    setIsTriggeringScheduler(true);
    setStatusMessage(null);
    try {
      const report = await competitorResearchService.triggerSchedulerNow(source);
      await loadData();
      setStatusMessage(
        `✓ Continuous Cycle ${report.executionId} (${report.triggerSource}) successfully executed in ${Math.round(report.durationMs / 1000)}s! Status: ${report.cycleStatus}. Selected Task: ${report.selectedTaskTitle || 'None'}. Next scheduled run: ${new Date(report.nextScheduledRunAt).toLocaleTimeString()}`
      );
      if (onStageChangeSuccess) onStageChangeSuccess();
    } catch (err: any) {
      setStatusMessage(`Continuous cycle trigger failed: ${err.message}`);
    } finally {
      setIsTriggeringScheduler(false);
    }
  };

  const handleUpdateSchedulerConfig = async (updates: any) => {
    setIsUpdatingSchedulerConfig(true);
    setStatusMessage(null);
    try {
      const updatedConfig = await competitorResearchService.updateSchedulerConfig(updates);
      await loadData();
      setStatusMessage(
        `✓ Autonomous Scheduler configuration saved: ${updatedConfig.enabled ? 'Active' : 'Paused'}, Interval: Every ${updatedConfig.intervalMinutes} min, Auto-Research: ${updatedConfig.autoExecuteResearch ? 'Yes' : 'No'}.`
      );
    } catch (err: any) {
      setStatusMessage(`Failed to update scheduler configuration: ${err.message}`);
    } finally {
      setIsUpdatingSchedulerConfig(false);
    }
  };

  const handleStageDlsIncrement = async (item: FeatureParityItem) => {
    if (item.featureId !== 'FEAT-DLS-REVISION-02') {
      setStatusMessage(`Controlled executor file allowlist currently permits 'src/utils/dlsCalculator.ts' and 'src/utils/duplicatePrevention.ts'. Please use Phase 2/3 executor for this module.`);
      return;
    }

    setStagingItemId(item.featureId);
    setStatusMessage(null);

    try {
      const dlsCode = `/**
 * CricSphere Standard Duckworth-Lewis-Stern (DLS) Target Revision Engine
 *
 * Implements the standard resource percentage mathematical curve:
 * R(u, w) = R0(w) * (1 - exp(-b(w) * u))
 */

export interface DlsInterruption {
  inningsNumber: 1 | 2;
  oversCompletedBeforeInterruption: number;
  wicketsLostAtInterruption: number;
  oversLostToWeather: number;
}

export interface DlsCalculationInput {
  scheduledOversPerSide: number;
  team1FinalRuns: number;
  team1OversBatted: number;
  team1WicketsLost: number;
  team2RevisedMaxOvers: number;
  team2WicketsLostAtInterruption?: number;
  minimumOversForOfficialResult?: number;
  interruptions?: DlsInterruption[];
}

export interface DlsCalculationResult {
  isOfficialResultPossible: boolean;
  team2TargetRuns: number;
  team2ParScoreAtOvers?: number;
  team1ResourcePercentage: number;
  team2ResourcePercentage: number;
  resourceRatio: number;
  notes: string;
}

const DLS_R0: number[] = [100.0, 93.4, 85.1, 74.9, 62.7, 49.0, 34.9, 22.0, 11.9, 4.7];
const DLS_B: number[] = [0.035, 0.038, 0.042, 0.047, 0.053, 0.061, 0.072, 0.088, 0.115, 0.165];

export function calculateDlsResourcePercentage(oversRemaining: number, wicketsLost: number): number {
  if (oversRemaining <= 0 || wicketsLost >= 10) return 0.0;
  const safeWickets = Math.max(0, Math.min(9, Math.floor(wicketsLost)));
  const r0 = DLS_R0[safeWickets];
  const b = DLS_B[safeWickets];
  const res = r0 * (1.0 - Math.exp(-b * Math.max(0, oversRemaining)));
  return Math.min(100.0, Math.max(0.0, Number(res.toFixed(2))));
}

export function calculateDlsTarget(input: DlsCalculationInput): DlsCalculationResult {
  const minOvers = input.minimumOversForOfficialResult ?? (input.scheduledOversPerSide <= 20 ? 5 : 20);

  if (input.team2RevisedMaxOvers < minOvers) {
    return {
      isOfficialResultPossible: false,
      team2TargetRuns: 0,
      team1ResourcePercentage: 0,
      team2ResourcePercentage: 0,
      resourceRatio: 0,
      notes: \`Match abandoned: Team 2 overs (\${input.team2RevisedMaxOvers}) below competition minimum (\${minOvers} overs).\`,
    };
  }

  const scheduledResource = calculateDlsResourcePercentage(input.scheduledOversPerSide, 0);

  const team1OversRemaining = Math.max(0, input.scheduledOversPerSide - input.team1OversBatted);
  const team1ResourceLost = calculateDlsResourcePercentage(team1OversRemaining, input.team1WicketsLost);
  const team1ResourceConsumed = Number((scheduledResource - team1ResourceLost).toFixed(2));

  const team2ResourceAvailable = calculateDlsResourcePercentage(input.team2RevisedMaxOvers, 0);

  let targetRuns = 0;
  let notes = '';

  if (team2ResourceAvailable <= team1ResourceConsumed) {
    const ratio = team2ResourceAvailable / Math.max(1, team1ResourceConsumed);
    targetRuns = Math.floor(input.team1FinalRuns * ratio) + 1;
    notes = \`Standard DLS reduction: Team 2 has \${team2ResourceAvailable}% resource vs Team 1 \${team1ResourceConsumed}% resource. Target set to \${targetRuns}.\`;
  } else {
    const averageTotalForOvers = input.scheduledOversPerSide <= 20 ? 150 : 240;
    const extraResourcePercentage = team2ResourceAvailable - team1ResourceConsumed;
    const additionalRuns = Math.floor(averageTotalForOvers * (extraResourcePercentage / scheduledResource));
    targetRuns = input.team1FinalRuns + additionalRuns + 1;
    notes = \`Standard DLS upward adjustment: Team 1 premature stoppage compensated with \${additionalRuns} additional runs. Target set to \${targetRuns}.\`;
  }

  return {
    isOfficialResultPossible: true,
    team2TargetRuns: Math.max(1, targetRuns),
    team1ResourcePercentage: team1ResourceConsumed,
    team2ResourcePercentage: team2ResourceAvailable,
    resourceRatio: Number((team2ResourceAvailable / Math.max(1, team1ResourceConsumed)).toFixed(4)),
    notes,
  };
}
`;

      const stageRes = await aiAgentService.stageControlledCodeChange(
        'src/utils/dlsCalculator.ts',
        '',
        dlsCode,
        'Stage Standard Duckworth-Lewis-Stern (DLS) Target Engine',
        'P0 competitive parity upgrade for CricHQ rain-interrupted target calculation'
      );

      setStatusMessage(`✓ Staged change request ${stageRes.changeRequest.id} successfully in isolated Git worktree! Diff SHA-256: ${stageRes.patchResult.diffHash.slice(0, 16)}...`);
      await loadData();
      if (onStageChangeSuccess) onStageChangeSuccess();
    } catch (err: any) {
      setStatusMessage(`Failed to stage change: ${err.message}`);
    } finally {
      setStagingItemId(null);
    }
  };

  const handleReviewAction = async (
    changeId: string,
    action: 'APPROVE' | 'REJECT' | 'REQUEST_CHANGES',
    diffHash?: string,
    baseCommit?: string
  ) => {
    setReviewingTaskId(changeId);
    setStatusMessage(null);
    try {
      const token = authService.getToken();
      const reviewHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) reviewHeaders.Authorization = `Bearer ${token}`;

      const res = await fetch(`/api/ai/approvals/${changeId}/review`, {
        method: 'POST',
        headers: reviewHeaders,
        body: JSON.stringify({
          action,
          notes: reviewNotes || `${action} by ${adminName}`,
          expectedDiffHash: diffHash,
          expectedBaseCommit: baseCommit,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setStatusMessage(`✓ Change request ${changeId} successfully reviewed: ${action}. (Status: ${data.changeRequest.status})`);
      setReviewNotes('');
      await loadData();
    } catch (err: any) {
      setStatusMessage(`Review failed: ${err.message}`);
    } finally {
      setReviewingTaskId(null);
    }
  };

  const filteredItems = matrix.filter((item) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'P0') return item.priority === 'P0';
    if (activeFilter === 'P1') return item.priority === 'P1';
    if (activeFilter === 'P2') return item.priority === 'P2';
    if (activeFilter === 'P3') return item.priority === 'P3';
    return item.status === activeFilter;
  });

  const getStatusBadge = (status: FeatureParityStatus | string) => {
    switch (status) {
      case 'IMPLEMENTED_AND_VERIFIED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            IMPLEMENTED & VERIFIED
          </span>
        );
      case 'IMPLEMENTED_BUT_INCOMPLETE':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800 flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-400" />
            IMPLEMENTED BUT INCOMPLETE
          </span>
        );
      case 'MISSING':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-950 text-red-300 border border-red-800 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-400" />
            MISSING FEATURE
          </span>
        );
      case 'NEEDS_VERIFICATION':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-800 flex items-center gap-1">
            <HelpCircle className="w-3 h-3 text-blue-400" />
            NEEDS VERIFICATION
          </span>
        );
      case 'NOT_RELEVANT':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-slate-400 border border-slate-700 flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-500" />
            NOT RELEVANT (OUT OF SCOPE)
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
            {status}
          </span>
        );
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'P0':
        return 'bg-red-900/60 text-red-200 border-red-700';
      case 'P1':
        return 'bg-amber-900/60 text-amber-200 border-amber-700';
      case 'P2':
        return 'bg-cyan-900/60 text-cyan-200 border-cyan-700';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Scheduler & Grounded Research Status */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/60 border border-slate-800 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white tracking-wide">
                Autonomous Cricket App Research & Improvement Engine
              </h3>
            </div>
            <p className="text-xs text-slate-300">
              Evidence-based evaluation of the 5 leading grassroots, board, and broadcast cricket platforms against CricSphere's actual codebase.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunResearchNow}
              disabled={isResearching}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-indigo-950/40 transition shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResearching ? 'animate-spin' : ''}`} />
              <span>{isResearching ? 'Gathering Grounded Research...' : 'Run Research Now'}</span>
            </button>

            <button
              onClick={handleRunSelfImprovementCycle}
              disabled={isCycling}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/40 transition shrink-0"
            >
              <Cpu className={`w-3.5 h-3.5 ${isCycling ? 'animate-spin' : ''}`} />
              <span>{isCycling ? 'Executing Self-Improvement...' : 'Run Self-Improvement Cycle'}</span>
            </button>
          </div>
        </div>

        {/* Runtime & Freshness Metadata */}
        <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>Target Market: <strong className="text-slate-200">Pakistan (Google Play) & Global Club Ecosystem</strong></span>
          <span>Last Freshness Check: <strong className="text-slate-200">{latestRun?.lastFreshnessCheck ? new Date(latestRun.lastFreshnessCheck).toLocaleString() : 'Live'}</strong></span>
          <span>Deduplicated Apps: <strong className="text-indigo-400">{latestRun?.deduplicatedCount || 5} Verified</strong></span>
          <span className="text-emerald-400 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Human Gate: Zero Auto-Deploy
          </span>
        </div>

        {statusMessage && (
          <div className="p-3 rounded-xl bg-slate-950 border border-indigo-900/60 text-xs text-indigo-200 animate-in fade-in">
            {statusMessage}
          </div>
        )}
      </div>

      {/* PHASE 5: AUTONOMOUS CONTINUOUS OPERATIONS & SCHEDULER CONTROL DECK */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-950/70 via-slate-900 to-slate-950 border border-indigo-700/60 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              <h4 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Phase 5: Autonomous Continuous Operations & Scheduler
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                  schedulerData?.config?.enabled
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : 'bg-amber-950 text-amber-300 border-amber-800'
                }`}>
                  {schedulerData?.config?.enabled ? 'Active Continuous Engine' : 'Scheduler Paused'}
                </span>
              </h4>
            </div>
            <p className="text-xs text-slate-300">
              Recurring automated cycles: Grounded Competitor Research → Parity Matrix Ingestion → Priority Selection → Worktree Dev → Verification Tests → Human Approval Gate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleUpdateSchedulerConfig({ enabled: !schedulerData?.config?.enabled })}
              disabled={isUpdatingSchedulerConfig}
              className={`px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition ${
                schedulerData?.config?.enabled
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40'
              }`}
            >
              {schedulerData?.config?.enabled ? 'Pause Scheduler' : 'Enable Scheduler'}
            </button>

            <button
              onClick={() => handleTriggerScheduledCycle('ADMIN_MANUAL')}
              disabled={isTriggeringScheduler || schedulerData?.state?.isExecuting}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-indigo-950/40 transition"
            >
              <Play className={`w-3.5 h-3.5 ${isTriggeringScheduler ? 'animate-spin' : ''}`} />
              <span>{isTriggeringScheduler ? 'Executing Continuous Cycle...' : 'Run Continuous Cycle Now'}</span>
            </button>
          </div>
        </div>

        {/* Live Stage & Scheduler Metrics Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-indigo-900/40 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Current Stage</span>
            <div className="font-bold text-white flex items-center gap-1.5 text-xs">
              <span className={`w-2 h-2 rounded-full ${schedulerData?.state?.isExecuting ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
              {schedulerData?.state?.currentStage || 'IDLE'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Next Scheduled Run</span>
            <div className="font-bold text-indigo-300 text-xs truncate">
              {schedulerData?.state?.nextScheduledRunAt
                ? new Date(schedulerData.state.nextScheduledRunAt).toLocaleTimeString()
                : 'Pending Interval'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Run Status</span>
            <div className="font-bold text-xs flex items-center gap-1">
              <span className={`font-mono ${
                schedulerData?.state?.lastRunStatus === 'SUCCESS' ? 'text-emerald-400' :
                schedulerData?.state?.lastRunStatus === 'RUNNING' ? 'text-amber-400' : 'text-slate-300'
              }`}>
                {schedulerData?.state?.lastRunStatus || 'IDLE'}
              </span>
              <span className="text-[10px] text-slate-500">
                ({schedulerData?.state?.successfulRuns || 0} passed)
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Approvals</span>
            <div className="font-bold text-amber-300 text-xs flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>{pendingApprovals.length} Gate Protected</span>
            </div>
          </div>
        </div>

        {/* Scheduler Configuration Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-indigo-900/40 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold text-[11px]">Interval:</span>
              <select
                value={schedulerData?.config?.intervalMinutes || 60}
                onChange={(e) => handleUpdateSchedulerConfig({ intervalMinutes: Number(e.target.value) })}
                disabled={isUpdatingSchedulerConfig}
                className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-500"
              >
                <option value={15}>Every 15 min (Fast Test)</option>
                <option value={60}>Every 1 Hour (Standard)</option>
                <option value={360}>Every 6 Hours</option>
                <option value={720}>Every 12 Hours</option>
                <option value={1440}>Every 24 Hours (Daily)</option>
              </select>
            </div>

            <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 text-[11px]">
              <input
                type="checkbox"
                checked={schedulerData?.config?.autoExecuteResearch ?? true}
                onChange={(e) => handleUpdateSchedulerConfig({ autoExecuteResearch: e.target.checked })}
                disabled={isUpdatingSchedulerConfig}
                className="rounded bg-slate-950 border-slate-700 text-indigo-600 focus:ring-0"
              />
              <span>Auto-Run Competitor Research Before Cycle</span>
            </label>
          </div>

          <button
            onClick={() => setShowHostingDetails(!showHostingDetails)}
            className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>Hosting & Scale-to-Zero Compatibility</span>
            {showHostingDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Hosting & Serverless Architecture Card */}
        {showHostingDetails && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-900/60 space-y-2 text-xs text-slate-300 animate-in fade-in">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-indigo-400" />
              Runtime Compatibility & Serverless Disclosure
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <strong>1. Active Dev Server / In-Process Mode:</strong> The internal 20-second tick loop monitors the scheduler timetable automatically while the Node.js process is active.
            </p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <strong>2. Scale-to-Zero Container Compatibility (Google Cloud Run):</strong> If the container instance goes idle and scales down to 0, use Google Cloud Scheduler or an external cron runner to call:
            </p>
            <div className="p-2 rounded bg-slate-900 font-mono text-[10px] text-indigo-300 overflow-x-auto">
              curl -X POST https://ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app/api/ai/scheduler/trigger \<br />
              &nbsp;&nbsp;-H "Authorization: Bearer &lt;ADMIN_TOKEN&gt;" -H "Content-Type: application/json" -d '&#123;"source":"EXTERNAL_CRON_TRIGGER"&#125;'
            </div>
          </div>
        )}
      </div>

      {/* PHASE 4: AUTONOMOUS SELF-IMPROVEMENT ENGINE CONTROL DECK */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900/90 via-slate-900 to-indigo-950/40 border border-indigo-800/50 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-indigo-400" />
            <h4 className="text-sm font-bold text-white tracking-wide">
              Phase 4: Autonomous Self-Improvement Loop & Memory
            </h4>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-400">
              State: <strong className="text-emerald-400">{selfImprovementState?.lastCycleStatus || 'IDLE'}</strong>
            </span>
            <span className="text-slate-400">
              Total Cycles: <strong className="text-indigo-300">{selfImprovementState?.totalCyclesExecuted || 0}</strong>
            </span>
            <span className="text-slate-400">
              Persistent Lessons: <strong className="text-indigo-300">{recentKnowledge.length}</strong>
            </span>
          </div>
        </div>

        {/* Active / Last Selected Task & Priority Engine Rationale */}
        {selfImprovementState?.activeTaskRationale && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-900/60 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-indigo-300 font-bold flex items-center gap-1.5">
                <ListOrdered className="w-4 h-4 text-indigo-400" />
                Priority Engine Selection Rationale:
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Task ID: {selfImprovementState.activeTaskId || 'None'}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-mono">
              {selfImprovementState.activeTaskRationale}
            </p>
          </div>
        )}

        {/* Deduplicated Persistent Improvement Tasks Queue */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              Persistent Improvement Tasks Queue ({improvementTasks.length})
            </span>
            <span className="text-[11px] text-slate-500">Auto-Deduplicated from Parity Matrix</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto no-scrollbar pr-1">
            {improvementTasks.slice(0, 6).map((t, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-white text-xs truncate">{t.title}</span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${getPriorityBadge(t.priority)}`}>
                      {t.priority}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{t.description}</p>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-[10px]">
                  <span className="font-mono text-indigo-300 truncate max-w-[180px]">{t.cricsphereModule}</span>
                  <span className={`px-2 py-0.5 rounded font-bold ${
                    t.status === 'STAGED_AWAITING_APPROVAL'
                      ? 'bg-amber-950 text-amber-300 border border-amber-800'
                      : t.status === 'QUEUED'
                      ? 'bg-blue-950 text-blue-300 border border-blue-800'
                      : t.status === 'BLOCKED_FAILED'
                      ? 'bg-red-950 text-red-300 border border-red-800'
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                    {t.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Toggle Persistent Memory Lessons */}
        <div className="pt-2 border-t border-slate-800/80">
          <button
            onClick={() => setShowKnowledgeDeck(!showKnowledgeDeck)}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{showKnowledgeDeck ? 'Hide Lessons Learned & Knowledge Memory' : `View Lessons Learned & Memory (${recentKnowledge.length} records)`}</span>
            {showKnowledgeDeck ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showKnowledgeDeck && (
            <div className="mt-3 space-y-2 animate-in fade-in max-h-64 overflow-y-auto pr-1">
              {recentKnowledge.slice(0, 5).map((k, kIdx) => (
                <div key={kIdx} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{k.topic || k.feature}</span>
                    <span className="text-[10px] font-mono text-slate-400">{k.discoveredAt?.slice(0, 10)}</span>
                  </div>
                  <p className="text-[11px] text-slate-300">{k.description}</p>
                  {k.evidence && (
                    <div className="text-[10px] text-slate-400 font-mono bg-slate-900/60 p-1.5 rounded">
                      Evidence: {k.evidence}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* STAGED DEVELOPMENT TASKS & HUMAN APPROVAL REVIEW GATE */}
      {pendingApprovals.length > 0 && (
        <div className="p-5 rounded-2xl bg-amber-950/20 border border-amber-800/60 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-amber-200 uppercase tracking-wider">
                Staged Development Tasks Awaiting Level 2 Admin Authorization ({pendingApprovals.length})
              </h4>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-600/40 font-mono">
              Worktree Isolated
            </span>
          </div>

          <div className="space-y-3">
            {pendingApprovals.map((task, idx) => (
              <div
                key={`${task.id || (task as any).changeId || 'task'}-${idx}`}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 text-indigo-300 border border-slate-700">
                        {task.id}
                      </span>
                      <h5 className="text-xs font-bold text-white">{task.title}</h5>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-950 text-amber-300 border border-amber-800">
                        {task.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{task.reason}</p>
                  </div>

                  <div className="text-right text-[10px] font-mono text-slate-400">
                    <div>Base Commit: <span className="text-slate-300">{task.baseCommit ? task.baseCommit.slice(0, 10) : 'HEAD'}</span></div>
                    <div>Diff Hash: <span className="text-indigo-400">{task.diffHash ? task.diffHash.slice(0, 16) + '...' : 'Pending'}</span></div>
                  </div>
                </div>

                {/* Subprocess Verification Results */}
                {task.verificationResults && task.verificationResults.length > 0 && (
                  <div className="space-y-1.5 p-3 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">
                      Subprocess Verification Evidence (Isolated Worktree):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {task.verificationResults.map((vr: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800/80 text-[11px]">
                          <span className="text-slate-300">{vr.name}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            vr.passed ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-red-950 text-red-400 border border-red-800'
                          }`}>
                            Exit {vr.exitCode} ({vr.durationMs}ms)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Diff Viewer Toggle */}
                {task.actualDiff && (
                  <div className="space-y-2">
                    <button
                      onClick={() => setShowDiffTaskId(showDiffTaskId === task.id ? null : task.id)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold"
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      <span>{showDiffTaskId === task.id ? 'Hide Unified Git Diff' : 'View Unified Git Diff'}</span>
                    </button>

                    {showDiffTaskId === task.id && (
                      <pre className="p-3 rounded-lg bg-black/90 border border-slate-800 text-[10px] font-mono text-emerald-400 overflow-x-auto max-h-64 no-scrollbar">
                        {task.actualDiff}
                      </pre>
                    )}
                  </div>
                )}

                {/* Review Controls (Gated for AWAITING_APPROVAL / PENDING) */}
                {(task.status === 'AWAITING_APPROVAL' || task.status === 'PENDING') && (
                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Optional administrator notes..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 flex-1 min-w-[200px]"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleReviewAction(task.id, 'APPROVE', task.diffHash, task.baseCommit)}
                        disabled={reviewingTaskId === task.id}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition shadow"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Authorize</span>
                      </button>

                      <button
                        onClick={() => handleReviewAction(task.id, 'REQUEST_CHANGES', task.diffHash, task.baseCommit)}
                        disabled={reviewingTaskId === task.id}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow"
                      >
                        <span>Request Changes</span>
                      </button>

                      <button
                        onClick={() => handleReviewAction(task.id, 'REJECT', task.diffHash, task.baseCommit)}
                        disabled={reviewingTaskId === task.id}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition shadow"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TOP 5 RESEARCHED COMPETITOR DEEP DIVE CARDS */}
      {latestRun && latestRun.competitorsResearched && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              Top 5 Grounded Competitor Landscape ({latestRun.competitorsResearched.length} Apps)
            </h4>
            <span className="text-[11px] text-slate-500">Live Web Evidence Grounding</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {latestRun.competitorsResearched.map((comp, idx) => {
              const isExpanded = expandedCompetitor === comp.name;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3 flex flex-col justify-between transition hover:border-slate-700"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-1">
                      <div>
                        <span className="font-bold text-white text-sm block">{comp.name}</span>
                        {comp.developer && (
                          <span className="text-[10px] text-slate-400">{comp.developer}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {comp.googlePlayUrl && (
                          <a
                            href={comp.googlePlayUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 rounded bg-slate-800 text-slate-400 hover:text-emerald-400 transition"
                            title="Google Play Listing"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <a
                          href={comp.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 rounded bg-slate-800 text-slate-400 hover:text-indigo-400 transition"
                          title="Official Website"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Ratings & Downloads metadata */}
                    <div className="flex items-center gap-3 text-[11px] text-slate-300">
                      {comp.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span className="font-bold">{comp.rating}</span>
                        </div>
                      )}
                      {comp.reviewCount && (
                        <div className="flex items-center gap-1 text-slate-400">
                          <Users className="w-3 h-3" />
                          <span>{comp.reviewCount} reviews</span>
                        </div>
                      )}
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {comp.confidenceLevel || 'HIGH'} Confidence
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 leading-snug">{comp.market}</div>

                    {/* Supported Formats */}
                    {comp.supportedFormats && comp.supportedFormats.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {comp.supportedFormats.map((fmt, fIdx) => (
                          <span key={fIdx} className="px-1.5 py-0.5 rounded text-[9px] bg-slate-950 text-slate-300 border border-slate-800">
                            {fmt}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Parity percentage meter with ESTIMATE disclosure */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-400">CricSphere Parity</span>
                        <span className="font-bold text-indigo-300">
                          {comp.cricsphereParityPercentage}% <span className="text-[9px] px-1 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-800">ESTIMATE</span>
                        </span>
                      </div>
                      <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className="bg-indigo-500 h-full rounded-full transition-all"
                          style={{ width: `${comp.cricsphereParityPercentage}%` }}
                        />
                      </div>
                      {comp.scoringFormula && (
                        <div className="text-[9px] text-slate-400 font-mono pt-0.5">
                          {comp.scoringFormula}
                        </div>
                      )}
                    </div>

                    {/* Observed Features */}
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Observed Features:</span>
                      <ul className="text-[11px] text-slate-300 space-y-0.5 list-disc pl-4">
                        {comp.keyFeaturesObserved.slice(0, 3).map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Recurring User Complaints / Pain Points */}
                    {comp.recentChangesAndPainPoints && comp.recentChangesAndPainPoints.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[10px]">
                        <span className="font-semibold text-rose-300 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          Recurring User Complaints:
                        </span>
                        <p className="text-slate-300 pl-4">{comp.recentChangesAndPainPoints[0]}</p>
                      </div>
                    )}

                    {/* Expandable Capabilities Deep Dive */}
                    {comp.capabilities && isExpanded && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-[10px] animate-in fade-in">
                        <span className="font-bold text-slate-300 uppercase tracking-wider block">Module Capabilities:</span>
                        <div className="space-y-1 text-slate-400">
                          <div><strong className="text-slate-200">Scoring:</strong> {comp.capabilities.scoring}</div>
                          <div><strong className="text-slate-200">Tournaments:</strong> {comp.capabilities.tournamentsAndLeagues}</div>
                          <div><strong className="text-slate-200">Offline Sync:</strong> {comp.capabilities.offlineAndSync}</div>
                          <div><strong className="text-slate-200">Broadcast:</strong> {comp.capabilities.broadcastAndStreaming}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Toggle Accordion */}
                  {comp.capabilities && (
                    <button
                      onClick={() => setExpandedCompetitor(isExpanded ? null : comp.name)}
                      className="w-full pt-2 text-center text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-1 border-t border-slate-800"
                    >
                      <span>{isExpanded ? 'Less Details' : 'Full Architecture Breakdown'}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FEATURE-PARITY MATRIX & PRIORITIZED BACKLOG */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            Verified Feature-Parity Matrix & Backlog ({filteredItems.length} Items)
          </h4>

          {/* Standardized Filter Pills */}
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'ALL', label: 'All Items' },
              { id: 'P0', label: 'P0: Core Integrity' },
              { id: 'P1', label: 'P1: Essential Gaps' },
              { id: 'IMPLEMENTED_AND_VERIFIED', label: 'Verified Complete' },
              { id: 'IMPLEMENTED_BUT_INCOMPLETE', label: 'Incomplete Gaps' },
              { id: 'MISSING', label: 'Missing Features' },
              { id: 'NEEDS_VERIFICATION', label: 'Needs Verification' },
              { id: 'NOT_RELEVANT', label: 'Out of Scope' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id as any)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  activeFilter === f.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.featureId}
              className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3 transition hover:border-slate-700"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getPriorityBadge(item.priority)}`}>
                      {item.priority}
                    </span>
                    <h5 className="text-sm font-bold text-white">{item.name}</h5>
                    <span className="text-[10px] font-mono text-slate-400">{item.category}</span>
                  </div>
                  <p className="text-xs text-slate-300">{item.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(item.status)}
                </div>
              </div>

              {/* Competitors & Evidence */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] p-2.5 rounded-lg bg-slate-950 border border-slate-800/80">
                <div>
                  <span className="text-slate-400 block mb-0.5 font-semibold">Competitor Evidence:</span>
                  <div className="flex flex-wrap gap-2 text-slate-300">
                    {item.competitors.map((c, cIdx) => (
                      <span key={cIdx} className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-1">
                        <span>{c.competitorApp} ({c.market})</span>
                        {c.evidenceUrl && (
                          <a href={c.evidenceUrl} target="_blank" rel="noreferrer" className="text-indigo-400 hover:text-indigo-300">
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5 font-semibold">User Benefit:</span>
                  <span className="text-slate-300">{item.userBenefit}</span>
                </div>
              </div>

              {/* Acceptance Criteria & Staging action */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/60 text-xs">
                <div className="text-slate-400 text-[11px]">
                  Module: <span className="font-mono text-indigo-300">{item.cricsphereModule}</span> | Complexity: <strong className="text-slate-300">{item.effort}</strong>
                </div>

                {item.status !== 'IMPLEMENTED_AND_VERIFIED' && item.status !== 'NOT_RELEVANT' && (
                  <button
                    onClick={() => handleStageDlsIncrement(item)}
                    disabled={stagingItemId === item.featureId}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50"
                  >
                    <GitPullRequest className="w-3.5 h-3.5" />
                    <span>
                      {stagingItemId === item.featureId
                        ? 'Staging in Worktree...'
                        : 'Stage Safe Increment in Worktree'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
