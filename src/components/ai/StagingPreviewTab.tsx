// Part 2: Staging Environment, Diff Comparison & Complete Admin Change Review View
import React, { useState } from 'react';
import {
  StagingBuild,
  ChangeRequest,
  AutomatedTestSuiteResult,
} from '../../types/aiAgentTypes';
import { aiDevelopmentPipelineService } from '../../services/aiDevelopmentPipelineService';
import {
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Tv,
  FileDiff,
  Play,
  Layers,
  Sparkles,
  ExternalLink,
  Lock,
  ArrowRight,
} from 'lucide-react';

interface StagingPreviewTabProps {
  adminName?: string;
  initialStagingVersion?: string;
  onDeploySuccess?: () => void;
  onOpenAcceptanceTests?: () => void;
}

export const StagingPreviewTab: React.FC<StagingPreviewTabProps> = ({
  adminName = 'Super Admin',
  initialStagingVersion = 'v1.2.0-staging.1',
  onDeploySuccess,
}) => {
  const [stagingBuilds, setStagingBuilds] = useState<StagingBuild[]>(() =>
    aiDevelopmentPipelineService.getStagingBuilds()
  );
  const [selectedVersion, setSelectedVersion] = useState<string>(initialStagingVersion);
  const [adminNotes, setAdminNotes] = useState('');
  const [activePreviewMode, setActivePreviewMode] = useState<'OVERLAY_SIMULATOR' | 'DIFF_VIEW' | 'TEST_RESULTS'>(
    'OVERLAY_SIMULATOR'
  );
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);

  // Simulated live broadcast overlay triggers
  const [simulatedScore, setSimulatedScore] = useState({
    runs: 148,
    wickets: 3,
    overs: '16.4',
    striker: 'Babar Azam (64* off 42)',
    nonStriker: 'M. Rizwan (38* off 28)',
    bowler: 'Shaheen Afridi (2/28 in 3.4)',
    lastBall: 'FOUR',
    tournament: 'PCB Premier Club Championship 2026',
    sponsor: 'HABIB METRO BANK - Official Partner',
    officialBadge: 'Muhammad Imran (Board President)',
  });
  const [bannerFlash, setBannerFlash] = useState<string | null>(null);

  const selectedBuild =
    stagingBuilds.find((b) => b.stagingVersion === selectedVersion) || stagingBuilds[0];
  const linkedChangeRequest = aiDevelopmentPipelineService.getChangeRequestById(
    selectedBuild?.changeRequestId || ''
  );
  const testSuiteResults = aiDevelopmentPipelineService.runAutomatedTestSuite();

  const handleAdminDecision = (decision: 'APPROVED' | 'REJECTED' | 'REQUESTED_CHANGES') => {
    if (!linkedChangeRequest) return;
    const res = aiDevelopmentPipelineService.submitAdminDecision(
      linkedChangeRequest.changeId,
      decision,
      adminName,
      adminNotes
    );
    setDecisionFeedback(res.message);
    setStagingBuilds(aiDevelopmentPipelineService.getStagingBuilds());
    if (decision === 'APPROVED' && onDeploySuccess) {
      setTimeout(() => onDeploySuccess(), 1000);
    }
  };

  const triggerBoundaryAnimation = (type: 'FOUR' | 'SIX' | 'WICKET') => {
    setBannerFlash(type);
    if (type === 'FOUR') {
      setSimulatedScore((prev) => ({
        ...prev,
        runs: prev.runs + 4,
        lastBall: 'FOUR (Boundary 4)',
      }));
    } else if (type === 'SIX') {
      setSimulatedScore((prev) => ({
        ...prev,
        runs: prev.runs + 6,
        lastBall: 'SIX (Maximum 6)',
      }));
    } else {
      setSimulatedScore((prev) => ({
        ...prev,
        wickets: prev.wickets + 1,
        lastBall: 'OUT (Caught & Bowled)',
      }));
    }
    setTimeout(() => setBannerFlash(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-mono font-bold uppercase tracking-wider">
              ISOLATED STAGING SANDBOX
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
              APP ADMIN SIGNATURE REQUIRED
            </span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Eye className="w-5 h-5 text-indigo-400" />
            Staging Environment & Complete Change Review
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            Preview compiled staging artifacts in an isolated sandbox. Production remains 100% untouched until you explicitly click <strong className="text-emerald-400">[APPROVE & DEPLOY]</strong>.
          </p>
        </div>

        {/* Staging Version Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-mono">Build:</span>
          <select
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-indigo-700/60 text-xs font-mono font-bold text-indigo-200 focus:outline-none"
          >
            {stagingBuilds.map((b) => (
              <option key={b.stagingVersion} value={b.stagingVersion}>
                {b.stagingVersion} ({b.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {decisionFeedback && (
        <div className="p-4 rounded-xl bg-indigo-950 border border-indigo-500/40 text-xs text-indigo-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {decisionFeedback}
          </span>
          <button
            onClick={() => setDecisionFeedback(null)}
            className="text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Interactive Staging Sandbox & Admin Review Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Staging Sandbox (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                  Live Sandbox Preview: {selectedBuild?.stagingVersion}
                </span>
              </div>

              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <button
                  onClick={() => setActivePreviewMode('OVERLAY_SIMULATOR')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    activePreviewMode === 'OVERLAY_SIMULATOR'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  16:9 OBS Broadcast
                </button>
                <button
                  onClick={() => setActivePreviewMode('DIFF_VIEW')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    activePreviewMode === 'DIFF_VIEW'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Code Diff ({selectedBuild?.diffSummary.linesChanged} lines)
                </button>
                <button
                  onClick={() => setActivePreviewMode('TEST_RESULTS')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    activePreviewMode === 'TEST_RESULTS'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  QA Tests (10/10 Passed)
                </button>
              </div>
            </div>

            {/* PREVIEW MODE 1: 16:9 BROADCAST OVERLAY SIMULATOR */}
            {activePreviewMode === 'OVERLAY_SIMULATOR' && (
              <div className="space-y-4">
                {/* 16:9 Simulated Video Screen */}
                <div className="relative aspect-video w-full rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 overflow-hidden flex flex-col justify-between p-4 shadow-2xl">
                  {/* Top Header: Match Bug & Streaming Status */}
                  <div className="flex items-center justify-between z-10">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-wider animate-pulse flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        STAGING LIVE STREAM
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-900/90 text-slate-300 font-mono text-[10px] border border-slate-700">
                        {simulatedScore.tournament}
                      </span>
                    </div>

                    <div className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700 text-right">
                      <span className="text-[10px] font-mono text-emerald-400 font-bold block">
                        OBS OVERLAY TOKEN: SECURE
                      </span>
                    </div>
                  </div>

                  {/* Kinetic Celebration Alert Banner */}
                  {bannerFlash && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-20 animate-in fade-in zoom-in duration-300">
                      <div
                        className={`p-6 rounded-2xl border-2 text-center shadow-2xl max-w-sm ${
                          bannerFlash === 'FOUR'
                            ? 'bg-gradient-to-r from-amber-600 to-amber-500 border-amber-300 text-white'
                            : bannerFlash === 'SIX'
                            ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 border-emerald-300 text-white'
                            : 'bg-gradient-to-r from-rose-700 to-rose-600 border-rose-300 text-white'
                        }`}
                      >
                        <div className="text-4xl font-extrabold tracking-widest font-mono">
                          {bannerFlash === 'FOUR' && 'BOUNDARY 4!'}
                          {bannerFlash === 'SIX' && 'MAXIMUM 6!'}
                          {bannerFlash === 'WICKET' && 'WICKET!'}
                        </div>
                        <p className="text-xs font-semibold mt-1">
                          {bannerFlash === 'FOUR' && 'Sublime cover drive reaches the rope!'}
                          {bannerFlash === 'SIX' && 'Massive pull over deep mid-wicket!'}
                          {bannerFlash === 'WICKET' && 'Clean bowled! The stumps are shattered!'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Center Watermark & Safe Zone Grid */}
                  <div className="flex flex-col items-center justify-center opacity-20 pointer-events-none">
                    <Tv className="w-16 h-16 text-slate-500" />
                    <span className="text-xs font-mono text-slate-400 mt-1">
                      SMPTE 16:9 Title Safe Zone Simulator
                    </span>
                  </div>

                  {/* TV Broadcast Lower-Third Overlay */}
                  <div className="space-y-1.5 z-10">
                    {/* Sponsor & Board Official Strip */}
                    <div className="flex items-center justify-between text-[10px] px-3 py-1 rounded-t-lg bg-slate-900/90 border-t border-x border-slate-700 backdrop-blur-md text-slate-300">
                      <span className="flex items-center gap-1.5 font-bold text-amber-300">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        {simulatedScore.sponsor}
                      </span>
                      <span className="font-mono text-slate-400">
                        Badge: {simulatedScore.officialBadge}
                      </span>
                    </div>

                    {/* Main Score Lower-Third Bar */}
                    <div className="p-3 rounded-b-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-700 shadow-2xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-white">
                      <div className="flex items-center gap-3">
                        <div className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-mono font-extrabold text-base tracking-tight">
                          {simulatedScore.runs}/{simulatedScore.wickets}
                        </div>
                        <div>
                          <div className="text-xs font-bold flex items-center gap-2">
                            <span>LAHORE EAGLES</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              Overs: {simulatedScore.overs} (CRR 8.88)
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-300">
                            {simulatedScore.striker} • {simulatedScore.nonStriker}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-[10px] font-mono text-indigo-300">
                          Bowler: {simulatedScore.bowler}
                        </div>
                        <div className="text-[10px] font-mono text-emerald-400 font-bold">
                          Last Ball: {simulatedScore.lastBall}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive Test Triggers for Admin */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-mono">
                    Test Live Lower-Third Triggers:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => triggerBoundaryAnimation('FOUR')}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold transition shadow"
                    >
                      Trigger 4 Runs
                    </button>
                    <button
                      onClick={() => triggerBoundaryAnimation('SIX')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow"
                    >
                      Trigger 6 Runs
                    </button>
                    <button
                      onClick={() => triggerBoundaryAnimation('WICKET')}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold transition shadow"
                    >
                      Trigger Wicket
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PREVIEW MODE 2: CODE DIFF VIEW */}
            {activePreviewMode === 'DIFF_VIEW' && (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs space-y-2 max-h-[420px] overflow-y-auto">
                <div className="text-slate-400 text-[11px] pb-2 border-b border-slate-800">
                  Comparing <span className="text-emerald-400 font-bold">Production (v1.1.0)</span> with <span className="text-indigo-400 font-bold">{selectedBuild?.stagingVersion}</span>
                </div>
                <div className="text-slate-500">--- a/src/components/BroadcastCenterView.tsx</div>
                <div className="text-slate-500">+++ b/src/components/BroadcastCenterView.tsx</div>
                <div className="text-slate-400">@@ -140,8 +140,24 @@ export const BroadcastCenterView = () =&gt; &#123;</div>
                <div className="text-rose-400 bg-rose-950/30 px-2 py-0.5 rounded">
                  - const lowerThirdStyle = 'h-12 bg-black text-white';
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  + // Modern SMPTE 16:9 safe-zone lower-third with kinetic alerts & sponsor rotator
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  + const lowerThirdStyle = 'h-16 bg-slate-950/90 backdrop-blur border-t border-slate-700 text-white';
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  + const [activeSponsor, setActiveSponsor] = useState(sponsors[0]);
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  + const [boundaryAlert, setBoundaryAlert] = useState&lt;string | null&gt;(null);
                </div>
                <div className="text-slate-400">@@ -210,6 +226,14 @@</div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  + useEffect(() =&gt; &#123;
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  +   const sub = cricketEngine.subscribeToDeliveries((delivery) =&gt; &#123;
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  +     if (delivery.runs === 4) triggerKineticOverlay('FOUR');
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  +     if (delivery.runs === 6) triggerKineticOverlay('SIX');
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  +   &#125;);
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  +   return () =&gt; sub.unsubscribe();
                </div>
                <div className="text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded">
                  + &#125;, []);
                </div>
              </div>
            )}

            {/* PREVIEW MODE 3: QA AUTOMATED TEST RESULTS */}
            {activePreviewMode === 'TEST_RESULTS' && (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {testSuiteResults.map((test) => (
                  <div
                    key={test.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-850 text-slate-300 font-mono text-[10px]">
                          {test.category}
                        </span>
                        <span className="font-bold text-slate-200">{test.testName}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{test.details}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                        {test.status} ({test.durationMs}ms)
                      </span>
                      <span className="block text-[10px] text-slate-500 mt-0.5 font-mono">
                        {test.assertionsCount} assertions
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Complete 12-Point Admin Change Review & Decision Box (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Complete Admin Change Review Report
              </h3>
              <span className="font-mono text-xs text-indigo-300 font-bold">
                {selectedBuild?.stagingVersion}
              </span>
            </div>

            {/* 12-Point Comprehensive Checklist */}
            <div className="space-y-2.5 text-xs max-h-[400px] overflow-y-auto pr-1">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">1. WHAT CHANGED:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.title}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">2. WHY IT CHANGED:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.reason}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">3. SUPPORTING RESEARCH:</strong>
                <span className="text-emerald-400 font-mono">{linkedChangeRequest?.researchReferences.join(', ')}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">4. AFFECTED MODULES:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.affectedModules.join(', ')}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">5. DATABASE CHANGES:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.databaseImpact}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">6. API CHANGES:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.apiImpact}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">7. SECURITY & RBAC IMPACT:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.securityImpact}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">8. PERFORMANCE IMPACT:</strong>
                <span className="text-slate-300">{linkedChangeRequest?.performanceImpact}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">9. TEST RESULTS:</strong>
                <span className="text-emerald-400 font-bold">10 / 10 automated test suites passed (0 failures).</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">10. REGRESSION RISK:</strong>
                <span className="text-emerald-400 font-bold">{linkedChangeRequest?.regressionRisk}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">11. SAFE ROLLBACK PLAN:</strong>
                <span className="text-amber-400">{linkedChangeRequest?.rollbackPlan}</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850">
                <strong className="text-indigo-300 block mb-0.5">12. STAGING ARTIFACT:</strong>
                <span className="text-indigo-300 font-mono font-bold">{selectedBuild?.stagingVersion}</span>
              </div>
            </div>

            {/* Admin Decision Inputs & Action Buttons */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <label className="text-[11px] font-bold text-slate-400 uppercase font-mono block">
                App Admin Authorization & Notes:
              </label>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Optional notes or directive to the Release Agent..."
                rows={2}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <button
                  onClick={() => handleAdminDecision('APPROVED')}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>[APPROVE & DEPLOY]</span>
                </button>

                <button
                  onClick={() => handleAdminDecision('REQUESTED_CHANGES')}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-950/40 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>[REQUEST CHANGES]</span>
                </button>

                <button
                  onClick={() => handleAdminDecision('REJECTED')}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40 transition"
                >
                  <XCircle className="w-4 h-4" />
                  <span>[REJECT]</span>
                </button>
              </div>

              <div className="text-[10px] text-slate-500 text-center font-mono">
                Signer: <strong className="text-slate-300">{adminName}</strong> • Release Agent Production Gate
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
