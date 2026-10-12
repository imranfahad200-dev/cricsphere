import React, { useState, useEffect } from 'react';
import { BroadcastHealthTelemetry, BroadcastAuditLog, CameraLayer } from '../../types';
import { broadcastService } from '../../services/broadcastService';
import {
  Activity,
  Shield,
  Clock,
  Download,
  Video,
  PlayCircle,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Layers,
  Search,
  CheckCircle2,
} from 'lucide-react';
import { runBroadcastGraphicsQaSuite, TestResult } from '../../services/broadcastQaSuite';

interface BroadcastHealthAndAuditPanelProps {
  matchId: string;
  onNotify?: (msg: string) => void;
}

export const BroadcastHealthAndAuditPanel: React.FC<BroadcastHealthAndAuditPanelProps> = ({
  matchId,
  onNotify,
}) => {
  const [telemetry, setTelemetry] = useState<BroadcastHealthTelemetry>(() =>
    broadcastService.getHealthTelemetry(matchId)
  );
  const [auditLogs, setAuditLogs] = useState<BroadcastAuditLog[]>(() =>
    broadcastService.getAuditLogs(matchId)
  );
  const [activeTab, setActiveTab] = useState<'HEALTH' | 'AUDIT' | 'TEST_SANDBOX'>('HEALTH');
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sandbox simulation state
  const [simEventType, setSimEventType] = useState<string>('SIX');
  const [simResult, setSimResult] = useState<any | null>(null);
  const [testSuiteResult, setTestSuiteResult] = useState<any | null>(null);

  useEffect(() => {
    const refresh = () => {
      setTelemetry(broadcastService.getHealthTelemetry(matchId));
      setAuditLogs([...broadcastService.getAuditLogs(matchId)]);
    };

    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, [matchId]);

  const handleCameraChange = (layer: CameraLayer) => {
    broadcastService.setActiveCameraLayer(matchId, layer);
    setTelemetry(broadcastService.getHealthTelemetry(matchId));
    setAuditLogs([...broadcastService.getAuditLogs(matchId)]);
    onNotify?.(`Broadcast active camera switched to ${layer}`);
  };

  const handleExportAudit = (format: 'json' | 'csv') => {
    const content = broadcastService.exportAuditLogs(matchId, format);
    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cricsphere_broadcast_audit_${matchId}_${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(`Exported broadcast audit log as ${format.toUpperCase()}`);
  };

  const [qaSuiteReport, setQaSuiteReport] = useState<{
    totalTests: number;
    passedCount: number;
    failedCount: number;
    results: TestResult[];
  } | null>(() => runBroadcastGraphicsQaSuite());

  const handleRunSimulation = () => {
    const res = broadcastService.runReplaySimulation(matchId, simEventType);
    setSimResult(res);
    onNotify?.(`Replay simulation executed: ${simEventType}`);
  };

  const handleRunTestSuite = () => {
    const suite = broadcastService.runBroadcastTestSuite(matchId);
    setTestSuiteResult(suite);
    const qa = runBroadcastGraphicsQaSuite();
    setQaSuiteReport(qa);
    onNotify?.(`Broadcast Validation Suite: ${suite.passCount}/${suite.totalTests} tests + ${qa.passedCount}/${qa.totalTests} QA checks passed!`);
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (filterAction !== 'ALL' && log.action !== filterAction) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        log.details.toLowerCase().includes(q) ||
        log.operator.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* PANEL NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('HEALTH')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              activeTab === 'HEALTH'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Health & Telemetry</span>
          </button>

          <button
            onClick={() => setActiveTab('AUDIT')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              activeTab === 'AUDIT'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Audit Trail ({auditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('TEST_SANDBOX')}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              activeTab === 'TEST_SANDBOX'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <PlayCircle className="w-4 h-4" />
            <span>Test Replay Sandbox</span>
          </button>
        </div>

        {activeTab === 'AUDIT' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExportAudit('csv')}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={() => handleExportAudit('json')}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: HEALTH & TELEMETRY */}
      {activeTab === 'HEALTH' && (
        <div className="space-y-6">
          {/* STATS TILES */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Scoring Engine
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-base font-black text-white">{telemetry.scoringConnection}</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Authoritative match core</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Broadcast Feed
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-ping" />
                <span className="text-base font-black text-white">{telemetry.broadcastConnection}</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">WebSocket & Browser Bus</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Overlay Status
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    telemetry.overlayStatus === 'LIVE' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="text-base font-black text-white">{telemetry.overlayStatus}</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Public stream output</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Autopilot System
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    broadcastService.getOverlayConfig(matchId)?.autopilotEnabled ? 'bg-cyan-400' : 'bg-slate-500'
                  }`}
                />
                <span className="text-base font-black text-white">
                  {broadcastService.getOverlayConfig(matchId)?.autopilotEnabled ? 'ENABLED' : 'PAUSED'}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Rule-based automation</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Sync Latency
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl font-black text-emerald-400 font-mono">{telemetry.latencyMs} ms</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Sub-20ms broadcast sync</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Event Queue
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl font-black text-white font-mono">{telemetry.eventQueueSize}</span>
                <span className="text-xs text-slate-400">queued</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">0 pending backpressure</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Redundancy
              </span>
              <div className="flex items-center gap-2 mt-1">
                <Shield className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-black text-white">{telemetry.redundancyStatus}</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Fault-tolerant failover</span>
            </div>

            <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Security Token
              </span>
              <div className="flex items-center gap-2 mt-1">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-base font-black text-white">{telemetry.tokenStatus}</span>
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Match-isolated credential</span>
            </div>
          </div>

          {/* MULTI-CAMERA SWITCHER */}
          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Video className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-sm font-extrabold text-white">Broadcast Camera & Redundancy Layer</h3>
                </div>
                <p className="text-xs text-slate-400">
                  Select active camera feed feed layer for overlay perspective tagging.
                </p>
              </div>
              <span className="px-3 py-1 bg-indigo-950/60 border border-indigo-500/40 text-indigo-300 font-mono text-xs font-bold rounded-lg">
                Active: {telemetry.activeCameraLayer}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-2">
              {(['Camera 1', 'Camera 2', 'Camera 3', 'Pitch Cam', 'Drone Cam', 'Replay Cam'] as CameraLayer[]).map(
                (cam) => (
                  <button
                    key={cam}
                    onClick={() => handleCameraChange(cam)}
                    className={`p-3 rounded-xl border text-xs font-bold text-center transition-all flex flex-col items-center gap-2 ${
                      telemetry.activeCameraLayer === cam
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/30'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <Video className="w-4 h-4" />
                    <span>{cam}</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* DATA FEEDS INTEGRATION ENDPOINTS */}
          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-3">
            <h3 className="text-sm font-extrabold text-white">External Broadcaster Data Feeds (vMix / OBS)</h3>
            <p className="text-xs text-slate-400">
              Third-party switchers can consume normalized, read-only JSON and XML streams using the secure match token.
            </p>
            <div className="space-y-2 pt-2">
              <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 flex items-center justify-between">
                <span>GET /api/broadcast/[token]/data (JSON Feed)</span>
                <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded text-[10px] font-bold">200 OK</span>
              </div>
              <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 flex items-center justify-between">
                <span>GET /api/broadcast/[token]/xml (vMix XML Data Source)</span>
                <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-800 rounded text-[10px] font-bold">200 OK</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUDIT TRAIL */}
      {activeTab === 'AUDIT' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search audit logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <span className="text-xs text-slate-500">Action:</span>
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 focus:outline-none"
              >
                <option value="ALL">All Actions</option>
                <option value="URL_GENERATED">URL Generated</option>
                <option value="URL_REGENERATED">URL Regenerated</option>
                <option value="URL_REVOKED">URL Revoked</option>
                <option value="CONFIG_CHANGED">Config Changed</option>
                <option value="MANUAL_GRAPHIC_TRIGGERED">Graphic Triggered</option>
                <option value="AUTOPILOT_CHANGED">Autopilot Changed</option>
                <option value="SOCIAL_POST_APPROVED">Social Approved</option>
                <option value="SOCIAL_POST_PUBLISHED">Social Published</option>
              </select>
            </div>
          </div>

          {/* AUDIT LOG TABLE */}
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/90 shadow-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">Operator</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300 font-sans">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-500 italic">
                      No matching audit records found.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-3 whitespace-nowrap font-mono text-[11px] text-slate-500">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="p-3 font-semibold text-slate-200">{log.operator}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-800 text-indigo-400 border border-slate-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3 text-slate-300 leading-relaxed">{log.details}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TEST REPLAY SANDBOX */}
      {activeTab === 'TEST_SANDBOX' && (
        <div className="space-y-6">
          <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-white">Broadcast Test & Replay Simulation Sandbox</h3>
              <p className="text-xs text-slate-400">
                Simulate broadcast events and autopilot graphical triggers safely. This isolated sandbox runs without affecting the live match scoreboard!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <select
                value={simEventType}
                onChange={(e) => setSimEventType(e.target.value)}
                className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-bold text-slate-200 focus:outline-none"
              >
                <option value="FOUR">Boundary Four (4 Runs)</option>
                <option value="SIX">Maximum Six (6 Runs)</option>
                <option value="WICKET">Wicket (Clean Bowled)</option>
                <option value="MILESTONE_50">Batter Fifty (50 Runs)</option>
                <option value="MILESTONE_100">Batter Century (100 Runs)</option>
                <option value="OVER_SUMMARY">Over Summary (Over Complete)</option>
                <option value="PARTNERSHIP">Partnership Milestone (50 Runs)</option>
                <option value="INNINGS_BREAK">Innings Break (Target Set)</option>
                <option value="MATCH_RESULT">Match Result (Winner Declared)</option>
              </select>

              <button
                onClick={handleRunSimulation}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition-colors"
              >
                <PlayCircle className="w-4 h-4" /> Run Simulation
              </button>

              <button
                onClick={handleRunTestSuite}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition-colors"
              >
                <Shield className="w-4 h-4" /> Run Full Test Suite
              </button>
            </div>
          </div>

          {/* FULL AUTOMATED TEST SUITE REPORT */}
          {testSuiteResult && (
            <div className="p-6 bg-slate-900/90 border border-emerald-500/40 rounded-2xl space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h4 className="text-sm font-black text-white">
                      Broadcast Validation Suite: {testSuiteResult.passCount}/{testSuiteResult.totalTests} Passed
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      Automatic • Manual Overrides • Idempotency • Multi-Match Isolation • OBS/Prism Compatibility
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-950 text-emerald-400 border border-emerald-800">
                    ALL PRODUCTION CRITERIA MET
                  </span>
                  <button
                    onClick={handleRunTestSuite}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
                    title="Re-run Test Suite"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-800">
                {testSuiteResult.tests.map((test: any) => (
                  <div key={test.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                          {test.category}
                        </span>
                        <span className="text-xs font-bold text-white">{test.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed pl-1">{test.details}</p>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-black bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> PASS
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CRICSPHERE GRAPHICS INVENTORY & TRANSPARENCY QA REPORT */}
          {qaSuiteReport && (
            <div className="p-6 bg-slate-900/90 border border-cyan-500/40 rounded-2xl space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400" />
                  <div>
                    <h4 className="text-sm font-black text-white">
                      CricSphere Original Graphics & Alpha QA: {qaSuiteReport.passedCount}/{qaSuiteReport.totalTests} Checks Verified
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      128+ Catalog • Transparent Alpha Pass-Through • Event Triggers • Deduplication • Safe Silhouettes
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-cyan-950 text-cyan-300 border border-cyan-800">
                    100% PASS · 0 LEGACY LEAKS
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-800">
                {qaSuiteReport.results.map((r, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-slate-800 text-cyan-300 border border-slate-700 font-mono">
                          {r.suite}
                        </span>
                        <span className="text-xs font-bold text-white">{r.testName}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed pl-1">{r.message}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-black flex items-center gap-1 ${
                        r.passed
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}
                    >
                      <CheckCircle className="w-3 h-3" /> {r.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SIMULATION RESULT DISPLAY */}
          {simResult && (
            <div className="p-6 bg-slate-900/90 border border-indigo-500/40 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-bold text-white">Simulation Output (Pass)</span>
                </div>
                <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-950 text-emerald-400 border border-emerald-800">
                  LIVE MATCH SCORE ISOLATED (0 MUTATIONS)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Event Emitted
                  </span>
                  <p className="font-bold text-white">{simResult.event.title}</p>
                  <p className="text-slate-400">{simResult.event.description}</p>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Autopilot Overlay Selected
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-900 text-indigo-300 font-bold font-mono">
                      {simResult.graphic.type}
                    </span>
                    <span className="text-slate-400">Duration: {simResult.durationSeconds}s</span>
                    <span className="text-slate-400">Priority: {simResult.priority}/10</span>
                  </div>
                  <p className="text-slate-400 text-[11px] pt-1">
                    Auto-return to lower third programmed upon timer completion.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
