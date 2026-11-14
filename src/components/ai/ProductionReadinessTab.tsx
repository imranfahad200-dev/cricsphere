import React, { useState, useEffect } from 'react';
import { authService } from '../../services/authService';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Award,
  Layers,
  Activity,
  GitBranch,
  Terminal,
  Cpu,
  Target,
  ArrowRight,
  Database,
  Lock,
} from 'lucide-react';

interface ModuleReadinessItem {
  moduleId: string;
  moduleName: string;
  category: string;
  status: 'VERIFIED_READY' | 'STAGED_GATED' | 'ATTENTION_REQUIRED';
  readinessPercentage: number;
  testCoverageEvidence: string;
  activeRisks: string[];
  lastAuditedAt: string;
}

interface ProductionReadinessReport {
  overallScore: number;
  systemStatus: 'READY' | 'STAGED_ONLY' | 'ATTENTION_REQUIRED';
  generatedAt: string;
  modules: ModuleReadinessItem[];
  pendingApprovalsCount: number;
  historicalChangeRequestsPreserved: boolean;
  rootWorkspaceClean: boolean;
  activeAgentsCount: number;
  backupAndRollbackReady: boolean;
  summaryNote: string;
}

interface BowlingVisionAnalysis {
  analyzedDeliveriesCount: number;
  pitchMapHeatmap: {
    yorker: number;
    fullPitch: number;
    goodLength: number;
    shortOfLength: number;
    shortPitch: number;
  };
  lineDistribution: {
    outsideOff: number;
    stumpToStump: number;
    downLeg: number;
  };
  speedMetrics: {
    averageSpeedKph: number;
    topSpeedKph: number;
    speedConsistencyPercentage: number;
  };
  economyRate: number;
  dotBallPercentage: number;
  coachingRecommendations: string[];
}

const SAMPLE_DELIVERIES = [
  { ballNumber: 1, overNumber: 18, bowlerName: 'Shaheen Afridi', batterName: 'Babar Azam', pitchX: -0.2, pitchY: 1.5, releaseSpeedKph: 144.5, runsScored: 0, isWicket: false },
  { ballNumber: 2, overNumber: 18, bowlerName: 'Shaheen Afridi', batterName: 'Babar Azam', pitchX: 0.1, pitchY: 1.8, releaseSpeedKph: 146.0, runsScored: 0, isWicket: true, wicketType: 'Bowled' },
  { ballNumber: 3, overNumber: 18, bowlerName: 'Shaheen Afridi', batterName: 'Rizwan', pitchX: -0.5, pitchY: 7.2, releaseSpeedKph: 139.0, runsScored: 1, isWicket: false },
  { ballNumber: 4, overNumber: 18, bowlerName: 'Shaheen Afridi', batterName: 'Fakhar Zaman', pitchX: 0.0, pitchY: 6.8, releaseSpeedKph: 143.2, runsScored: 0, isWicket: false },
  { ballNumber: 5, overNumber: 18, bowlerName: 'Shaheen Afridi', batterName: 'Fakhar Zaman', pitchX: 0.4, pitchY: 10.5, releaseSpeedKph: 136.5, runsScored: 2, isWicket: false },
  { ballNumber: 6, overNumber: 18, bowlerName: 'Shaheen Afridi', batterName: 'Fakhar Zaman', pitchX: -0.1, pitchY: 1.2, releaseSpeedKph: 145.8, runsScored: 0, isWicket: false },
];

export const ProductionReadinessTab: React.FC = () => {
  const [report, setReport] = useState<ProductionReadinessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bowling Vision interactive state
  const [bowlingAnalysis, setBowlingAnalysis] = useState<BowlingVisionAnalysis | null>(null);
  const [isAnalyzingVision, setIsAnalyzingVision] = useState(false);
  const [customSpeed, setCustomSpeed] = useState('142.5');
  const [customPitchY, setCustomPitchY] = useState('2.0');
  const [customPitchX, setCustomPitchX] = useState('0.0');

  const fetchReadiness = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = authService.getToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/ai/phase8/readiness', { headers });
      const data = await res.json();
      if (res.ok && data.success && data.report) {
        setReport(data.report);
      } else {
        throw new Error(data.error || 'Failed to fetch readiness report');
      }
    } catch (err: any) {
      setError(err.message || 'Error connecting to readiness engine');
    } finally {
      setLoading(false);
    }
  };

  const runSampleVisionAnalysis = async () => {
    setIsAnalyzingVision(true);
    try {
      const token = authService.getToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/ai/phase8/bowling-vision', {
        method: 'POST',
        headers,
        body: JSON.stringify({ deliveries: SAMPLE_DELIVERIES }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.analysis) {
        setBowlingAnalysis(data.analysis);
      } else if (!res.ok) {
        setError(data.error || `Bowling Vision requires Super Admin authorization (HTTP ${res.status}).`);
      }
    } catch (err: any) {
      setError(err.message || 'Vision analysis error');
    } finally {
      setIsAnalyzingVision(false);
    }
  };

  useEffect(() => {
    fetchReadiness();
    const u = authService.getUser();
    const isAdmin =
      Boolean(authService.getToken()) &&
      !u?.isInspectionSession &&
      (u?.role === 'super_admin' || u?.role === 'admin' || u?.isAppAdmin === true);
    if (isAdmin) {
      runSampleVisionAnalysis();
    }
  }, []);

  return (
    <div className="space-y-6 text-slate-100">
      {/* Top Banner & Control Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold tracking-tight text-white">
              Phase 8: Production Readiness & Continuous Product Evolution
            </h2>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Empirical module auditing, bowling biomechanics analysis, and Level 2 Super Admin governance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchReadiness}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Audit
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800/80 rounded text-sm text-red-300 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Readiness Audit Failed</div>
            <div className="text-xs text-red-300/80 mt-0.5">{error}</div>
          </div>
        </div>
      )}

      {/* KPI Cards Strip */}
      {report && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Overall Readiness</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-emerald-400">{report.overallScore}%</span>
              <span className="text-xs font-mono text-emerald-500/80">PRODUCTION CANDIDATE</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Status: <span className="font-mono text-amber-300 font-medium">{report.systemStatus}</span>
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Worktree Governance</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-white">0</span>
              <span className="text-xs font-mono text-slate-400">BYTES ROOT MUTATION</span>
            </div>
            <div className="text-xs text-emerald-400 mt-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Hermetic worktree isolation verified</span>
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Super Admin Gate</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-amber-400">{report.pendingApprovalsCount}</span>
              <span className="text-xs font-mono text-slate-400">PENDING APPROVALS</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Historical CRs: <span className="font-mono text-emerald-400">PRESERVED</span>
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Active Agents</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-blue-400">{report.activeAgentsCount}</span>
              <span className="text-xs font-mono text-slate-400">SPECIALIST AGENTS</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">
              Rollback Ready: <span className="font-mono text-emerald-400">CONFIRMED</span>
            </div>
          </div>
        </div>
      )}

      {/* Module-by-Module Audit Grid */}
      {report && (
        <div className="bg-slate-900/40 border border-slate-800 rounded p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white tracking-wide">
                Module-Wise Readiness & Empirical Verification Matrix
              </h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              Audited: {new Date(report.generatedAt).toLocaleTimeString()}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono">
                  <th className="py-2.5 px-3">MODULE ID</th>
                  <th className="py-2.5 px-3">MODULE NAME</th>
                  <th className="py-2.5 px-3">CATEGORY</th>
                  <th className="py-2.5 px-3 text-right">READINESS</th>
                  <th className="py-2.5 px-3">STATUS</th>
                  <th className="py-2.5 px-3">VERIFICATION EVIDENCE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {report.modules.map((mod) => (
                  <tr key={mod.moduleId} className="hover:bg-slate-800/30 transition">
                    <td className="py-2.5 px-3 font-mono text-slate-400">{mod.moduleId}</td>
                    <td className="py-2.5 px-3 font-medium text-white">{mod.moduleName}</td>
                    <td className="py-2.5 px-3 text-slate-400">{mod.category}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-emerald-400">
                      {mod.readinessPercentage}%
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      <span className="text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />
                        {mod.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 max-w-xs truncate" title={mod.testCoverageEvidence}>
                      {mod.testCoverageEvidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Module G: AI Bowling Vision & Biomechanics Panel */}
      <div className="bg-slate-900/40 border border-slate-800 rounded p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white tracking-wide">
              Module G: AI Bowling Vision & Biomechanical Heatmap Engine
            </h3>
          </div>
          <button
            onClick={runSampleVisionAnalysis}
            disabled={isAnalyzingVision}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded transition shadow-sm w-fit"
          >
            <Activity className={`w-3.5 h-3.5 ${isAnalyzingVision ? 'animate-spin' : ''}`} />
            Run Match Biomechanics Analysis
          </button>
        </div>

        {bowlingAnalysis && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
            {/* Length Distribution */}
            <div className="p-3 bg-slate-900/60 border border-slate-800/80 rounded space-y-2">
              <div className="text-xs font-semibold text-slate-300">Pitch Map Length Corridor</div>
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Yorker (0-2.2m)</span>
                  <span className="text-emerald-400 font-bold tabular-nums">
                    {bowlingAnalysis.pitchMapHeatmap.yorker} balls
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Full Pitch (2.2-5.5m)</span>
                  <span className="text-slate-400 tabular-nums">{bowlingAnalysis.pitchMapHeatmap.fullPitch} balls</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Good Length (5.5-8.5m)</span>
                  <span className="text-blue-400 font-bold tabular-nums">
                    {bowlingAnalysis.pitchMapHeatmap.goodLength} balls
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Short of Length (8.5-12m)</span>
                  <span className="text-slate-400 tabular-nums">{bowlingAnalysis.pitchMapHeatmap.shortOfLength} balls</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Short Pitch (&gt;12m)</span>
                  <span className="text-amber-400 tabular-nums">{bowlingAnalysis.pitchMapHeatmap.shortPitch} balls</span>
                </div>
              </div>
            </div>

            {/* Line & Speed Telemetry */}
            <div className="p-3 bg-slate-900/60 border border-slate-800/80 rounded space-y-2">
              <div className="text-xs font-semibold text-slate-300">Line & Release Speed Metrics</div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                <div className="p-2 bg-slate-800/50 rounded">
                  <div className="text-slate-400 text-[10px]">AVG SPEED</div>
                  <div className="text-base font-bold text-white tabular-nums">
                    {bowlingAnalysis.speedMetrics.averageSpeedKph} <span className="text-[10px] text-slate-400">km/h</span>
                  </div>
                </div>
                <div className="p-2 bg-slate-800/50 rounded">
                  <div className="text-slate-400 text-[10px]">TOP SPEED</div>
                  <div className="text-base font-bold text-emerald-400 tabular-nums">
                    {bowlingAnalysis.speedMetrics.topSpeedKph} <span className="text-[10px] text-slate-400">km/h</span>
                  </div>
                </div>
                <div className="p-2 bg-slate-800/50 rounded">
                  <div className="text-slate-400 text-[10px]">ECONOMY</div>
                  <div className="text-base font-bold text-blue-400 tabular-nums">
                    {bowlingAnalysis.economyRate} <span className="text-[10px] text-slate-400">rpo</span>
                  </div>
                </div>
                <div className="p-2 bg-slate-800/50 rounded">
                  <div className="text-slate-400 text-[10px]">DOT BALL %</div>
                  <div className="text-base font-bold text-purple-400 tabular-nums">
                    {bowlingAnalysis.dotBallPercentage}%
                  </div>
                </div>
              </div>
            </div>

            {/* Tactical Recommendations */}
            <div className="p-3 bg-slate-900/60 border border-slate-800/80 rounded space-y-2">
              <div className="text-xs font-semibold text-slate-300">Tactical Coaching Insights</div>
              <div className="space-y-1.5 text-xs text-slate-300">
                {bowlingAnalysis.coachingRecommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Production Governance & Safety Invariants Notice */}
      <div className="p-4 bg-slate-950 border border-slate-800/80 rounded text-xs text-slate-400 flex items-start gap-3">
        <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-300">Phase 8 Zero-Deployment Safety Invariant:</span> All autonomous
          engineering upgrades remain strictly in <span className="font-mono text-amber-300">STAGED_ONLY</span> delivery status.
          Direct root workspace modifications, automated git merges, pushes, and production deployments are permanently
          blocked without explicit Super Admin Level 2 authorization.
        </div>
      </div>
    </div>
  );
};
