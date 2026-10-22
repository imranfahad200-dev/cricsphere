import React, { useState, useEffect } from 'react';
import {
  competitorResearchService,
  FeatureParityItem,
  CompetitorResearchRun,
} from '../../services/competitorResearchService';
import { aiAgentService } from '../../services/aiAgentService';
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
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'P0' | 'P1' | 'P2' | 'P3' | 'PARTIAL' | 'MISSING' | 'IMPLEMENTED'>('ALL');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [stagingItemId, setStagingItemId] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await competitorResearchService.getParityMatrix();
      setMatrix(data.matrix);
      setLatestRun(data.latestRun);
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
      setStatusMessage('✓ Competitor research cycle completed and parity matrix updated.');
    } catch (err: any) {
      setStatusMessage(`Error executing research: ${err.message}`);
    } finally {
      setIsResearching(false);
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
 *
 * Where:
 * u = overs remaining
 * w = wickets lost (0 to 9)
 * R0(w) = asymptotic total resource remaining with w wickets lost
 * b(w) = exponential decay factor
 */

export interface DlsInterruption {
  inningsNumber: 1 | 2;
  oversCompletedBeforeInterruption: number; // e.g. 14.2
  wicketsLostAtInterruption: number;
  oversLostToWeather: number; // e.g. 6
}

export interface DlsCalculationInput {
  scheduledOversPerSide: number; // e.g. 20 (T20) or 50 (ODI)
  team1FinalRuns: number; // e.g. 165
  team1OversBatted: number;
  team1WicketsLost: number;
  team2RevisedMaxOvers: number; // e.g. 14
  team2WicketsLostAtInterruption?: number;
  minimumOversForOfficialResult?: number; // e.g. 5 for T20, 20 for ODI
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

// Standard Resource Parameters R0 and b for wickets lost (0 to 9)
const DLS_R0: number[] = [100.0, 93.4, 85.1, 74.9, 62.7, 49.0, 34.9, 22.0, 11.9, 4.7];
const DLS_B: number[] = [0.035, 0.038, 0.042, 0.047, 0.053, 0.061, 0.072, 0.088, 0.115, 0.165];

/**
 * Calculates percentage of resources remaining given overs available (u) and wickets lost (w).
 */
export function calculateDlsResourcePercentage(oversRemaining: number, wicketsLost: number): number {
  if (oversRemaining <= 0 || wicketsLost >= 10) return 0.0;
  const safeWickets = Math.max(0, Math.min(9, Math.floor(wicketsLost)));
  const r0 = DLS_R0[safeWickets];
  const b = DLS_B[safeWickets];
  const res = r0 * (1.0 - Math.exp(-b * Math.max(0, oversRemaining)));
  return Math.min(100.0, Math.max(0.0, Number(res.toFixed(2))));
}

/**
 * Calculates revised target score for Team 2 in rain-interrupted limited overs matches.
 */
export function calculateDlsTarget(input: DlsCalculationInput): DlsCalculationResult {
  const minOvers = input.minimumOversForOfficialResult ?? (input.scheduledOversPerSide <= 20 ? 5 : 20);

  // Check minimum overs threshold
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

  // Initial resources allocated for scheduled overs
  const scheduledResource = calculateDlsResourcePercentage(input.scheduledOversPerSide, 0);

  // Calculate Team 1 total resource consumed
  const team1OversRemaining = Math.max(0, input.scheduledOversPerSide - input.team1OversBatted);
  const team1ResourceLost = calculateDlsResourcePercentage(team1OversRemaining, input.team1WicketsLost);
  const team1ResourceConsumed = Number((scheduledResource - team1ResourceLost).toFixed(2));

  // Calculate Team 2 total resource available
  const team2ResourceAvailable = calculateDlsResourcePercentage(input.team2RevisedMaxOvers, 0);

  let targetRuns = 0;
  let notes = '';

  if (team2ResourceAvailable <= team1ResourceConsumed) {
    // Team 2 has fewer resources than Team 1 (most common: delayed second innings)
    const ratio = team2ResourceAvailable / Math.max(1, team1ResourceConsumed);
    targetRuns = Math.floor(input.team1FinalRuns * ratio) + 1;
    notes = \`Standard DLS reduction: Team 2 has \${team2ResourceAvailable}% resource vs Team 1 \${team1ResourceConsumed}% resource. Target set to \${targetRuns}.\`;
  } else {
    // Team 2 has more resources than Team 1 (Team 1 innings was prematurely terminated)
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
        '', // new file creation
        dlsCode,
        'Stage Standard Duckworth-Lewis-Stern (DLS) Target Engine',
        'P0 competitive parity upgrade for CricHQ rain-interrupted target calculation'
      );

      setStatusMessage(`✓ Staged change request ${stageRes.changeRequest.id} successfully in isolated Git worktree! Navigate to the Approvals tab to review the diff and authorize.`);
      if (onStageChangeSuccess) onStageChangeSuccess();
    } catch (err: any) {
      setStatusMessage(`Failed to stage change: ${err.message}`);
    } finally {
      setStagingItemId(null);
    }
  };

  const filteredItems = matrix.filter((item) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'P0') return item.priority === 'P0';
    if (activeFilter === 'P1') return item.priority === 'P1';
    if (activeFilter === 'P2') return item.priority === 'P2';
    if (activeFilter === 'P3') return item.priority === 'P3';
    if (activeFilter === 'PARTIAL') return item.status === 'PARTIAL';
    if (activeFilter === 'MISSING') return item.status === 'MISSING';
    if (activeFilter === 'IMPLEMENTED') return item.status === 'IMPLEMENTED_AND_VERIFIED';
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'IMPLEMENTED_AND_VERIFIED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            IMPLEMENTED & VERIFIED
          </span>
        );
      case 'PARTIAL':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800 flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-400" />
            PARTIAL IMPLEMENTATION
          </span>
        );
      case 'MISSING':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-950 text-red-300 border border-red-800 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-400" />
            COMPETITOR GAP (MISSING)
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
      {/* Top Banner / Scheduler Status */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/60 border border-slate-800 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white tracking-wide">
                Competitive Intelligence & Feature Parity Engine
              </h3>
            </div>
            <p className="text-xs text-slate-300">
              Continuous benchmarking of CricSphere against the 5 leading grassroots, board, and broadcast cricket platforms.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunResearchNow}
              disabled={isResearching}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-indigo-950/40 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResearching ? 'animate-spin' : ''}`} />
              <span>{isResearching ? 'Running Grounded Research...' : 'Research Now'}</span>
            </button>
          </div>
        </div>

        {/* Runtime note */}
        <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>Target Market: <strong className="text-slate-200">Pakistan (Google Play) & Global Academy Tech</strong></span>
          <span>Last Run: <strong className="text-slate-200">{latestRun ? new Date(latestRun.timestamp).toLocaleString() : 'Just now'}</strong></span>
          <span className="text-indigo-300">Grounding: Official Public Manifests & Verified Documentation</span>
        </div>

        {statusMessage && (
          <div className="p-3 rounded-xl bg-slate-950 border border-indigo-900/60 text-xs text-indigo-200">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Top 5 Researched Competitor Profile Cards */}
      {latestRun && latestRun.competitorsResearched && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Verified Top 5 Researched Competitor Landscape
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {latestRun.competitorsResearched.map((comp, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{comp.name}</span>
                  <a
                    href={comp.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="text-[11px] text-slate-400">{comp.market}</div>

                {/* Parity percentage meter */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">CricSphere Parity</span>
                    <span className="font-bold text-indigo-300">{comp.cricsphereParityPercentage}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all"
                      style={{ width: `${comp.cricsphereParityPercentage}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Observed Features:</span>
                  <ul className="text-[11px] text-slate-300 space-y-0.5 list-disc pl-4">
                    {comp.keyFeaturesObserved.slice(0, 3).map((feat, fIdx) => (
                      <li key={fIdx}>{feat}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feature Parity Matrix Table & Filter */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            Feature-Parity Matrix & Prioritized Backlog ({filteredItems.length} Items)
          </h4>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'All Features' },
              { id: 'P0', label: 'P0: Core Integrity' },
              { id: 'P1', label: 'P1: Essential Gaps' },
              { id: 'PARTIAL', label: 'Partial Gaps' },
              { id: 'MISSING', label: 'Missing Gaps' },
              { id: 'IMPLEMENTED', label: 'Verified Complete' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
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
                  <span className="text-slate-400 block mb-0.5 font-semibold">Competitor Benchmarks:</span>
                  <div className="flex flex-wrap gap-2 text-slate-300">
                    {item.competitors.map((c, cIdx) => (
                      <span key={cIdx} className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        {c.competitorApp} ({c.market})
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
                  Module: <span className="font-mono text-indigo-300">{item.cricsphereModule}</span> | Effort: <strong className="text-slate-300">{item.effort}</strong>
                </div>

                {item.status !== 'IMPLEMENTED_AND_VERIFIED' && (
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
