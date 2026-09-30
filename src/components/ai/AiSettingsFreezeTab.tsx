import React, { useState, useEffect } from 'react';
import {
  AiPermissionMode,
  FreezeControlState,
  AdminAiSettings,
  AiReasoningMode,
  AiResearchDepth,
  AiCapabilityRecord,
} from '../../types/aiAgentTypes';
import { aiCommandCenterService } from '../../services/aiCommandCenterService';
import {
  ShieldAlert,
  ShieldCheck,
  AlertOctagon,
  PauseCircle,
  PlayCircle,
  Lock,
  Unlock,
  Radio,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Info,
  Server,
  Key,
  Zap,
  Brain,
  Search,
  Sparkles,
  Layers,
  Terminal,
  Cpu,
  BadgeCheck,
} from 'lucide-react';

interface AiSettingsFreezeTabProps {
  adminName?: string;
  onStateChanged?: () => void;
}

export const AiSettingsFreezeTab: React.FC<AiSettingsFreezeTabProps> = ({
  adminName = 'Super Admin',
  onStateChanged,
}) => {
  const [controlState, setControlState] = useState<FreezeControlState>(() =>
    aiCommandCenterService.getFreezeState()
  );
  const [permissionMode, setPermissionMode] = useState<AiPermissionMode>(() =>
    aiCommandCenterService.getPermissionMode()
  );
  const [adminSettings, setAdminSettings] = useState<AdminAiSettings>(() =>
    aiCommandCenterService.getAdminAiSettings()
  );
  const [capabilities, setCapabilities] = useState<AiCapabilityRecord[]>(() =>
    aiCommandCenterService.getCapabilityRegistry()
  );
  const [isFreezeModalOpen, setIsFreezeModalOpen] = useState(false);
  const [freezeReason, setFreezeReason] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  const refreshState = () => {
    setControlState(aiCommandCenterService.getFreezeState());
    setPermissionMode(aiCommandCenterService.getPermissionMode());
    setAdminSettings(aiCommandCenterService.getAdminAiSettings());
    setCapabilities(aiCommandCenterService.getCapabilityRegistry());
    if (onStateChanged) onStateChanged();
  };

  const handleUpdateAdminSettings = (patch: Partial<AdminAiSettings>) => {
    try {
      const updated = aiCommandCenterService.updateAdminAiSettings(patch, adminName);
      setAdminSettings(updated);
      setNotification('Admin AI Settings saved and synced to backend orchestrator.');
      refreshState();
    } catch (e: any) {
      alert(e.message || 'Cannot update settings while frozen.');
    }
  };

  const handleFreezeAll = () => {
    aiCommandCenterService.freezeAll(freezeReason || 'Emergency Admin Freeze', adminName);
    setIsFreezeModalOpen(false);
    setFreezeReason('');
    setNotification('CRITICAL: AI Master Kill Switch ENGAGED. All AI operations are completely frozen.');
    refreshState();
  };

  const handleResumeAll = () => {
    aiCommandCenterService.resumeAll(adminName);
    setNotification('AI operations resumed. All subsystems are now active in current permission mode.');
    refreshState();
  };

  const handleTogglePartial = (key: keyof Omit<FreezeControlState, 'isFrozen' | 'frozenAt' | 'frozenBy' | 'frozenReason'>) => {
    const newVal = !controlState[key];
    aiCommandCenterService.toggleFreezeControl(key, newVal, adminName);
    setNotification(`Updated control: ${key} set to ${newVal ? 'PAUSED' : 'ACTIVE'}`);
    refreshState();
  };

  const handleModeChange = (mode: AiPermissionMode) => {
    try {
      aiCommandCenterService.setPermissionMode(mode, adminName);
      setNotification(`AI Permission Mode switched to ${mode}.`);
      refreshState();
    } catch (e: any) {
      alert(e.message || 'Cannot change mode while frozen.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner: AI Master Kill Switch */}
      <div
        className={`rounded-3xl border p-5 shadow-2xl space-y-4 transition ${
          controlState.isFrozen
            ? 'bg-red-950/70 border-red-800'
            : 'bg-slate-900/90 border-slate-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-2xl flex items-center justify-center ${
                controlState.isFrozen
                  ? 'bg-red-900 border border-red-600 text-red-100 animate-pulse'
                  : 'bg-emerald-950 border border-emerald-800 text-emerald-400'
              }`}
            >
              <AlertOctagon className="w-7 h-7" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded border ${
                    controlState.isFrozen
                      ? 'bg-red-900 text-red-200 border-red-700 animate-ping'
                      : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                  }`}
                >
                  {controlState.isFrozen ? 'SYSTEM FROZEN' : 'AI OPERATIONAL'}
                </span>
                <span className="text-[10px] font-bold text-amber-400 font-mono">
                  LEVEL 3 ADMIN GOVERNANCE
                </span>
              </div>
              <h2 className="text-base font-black text-slate-100 tracking-tight mt-0.5">
                AI Master Freeze &amp; Operational Controls
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {controlState.isFrozen ? (
              <button
                onClick={handleResumeAll}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/60 transition"
              >
                <PlayCircle className="w-4 h-4" />
                <span>RESUME ALL AI OPERATIONS</span>
              </button>
            ) : (
              <button
                onClick={() => setIsFreezeModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-red-950/60 transition"
              >
                <AlertOctagon className="w-4 h-4" />
                <span>FREEZE AI (EMERGENCY KILL SWITCH)</span>
              </button>
            )}
          </div>
        </div>

        {controlState.isFrozen && (
          <div className="p-3.5 rounded-2xl bg-red-900/60 border border-red-700 text-red-200 text-xs flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
            <div>
              <strong>AI is completely frozen by {controlState.frozenBy}:</strong>{' '}
              <span>{controlState.frozenReason || 'Admin Emergency Lock'}</span>
              <p className="text-[11px] text-red-300 mt-0.5">
                All research, learning cycles, feature staging, and automated upgrades are strictly halted.
              </p>
            </div>
          </div>
        )}

        {notification && (
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-emerald-300 text-xs flex items-center gap-2 shadow">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
        )}
      </div>

      {/* Granular Pause Controls */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
            Granular Subsystem Pause Controls
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Pause Research */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">Research Engine</strong>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    controlState.pauseResearch ? 'bg-red-950 text-red-400' : 'bg-emerald-950 text-emerald-400'
                  }`}
                >
                  {controlState.pauseResearch ? 'PAUSED' : 'ACTIVE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Halts automated web searches and documentation analysis.
              </p>
            </div>
            <button
              onClick={() => handleTogglePartial('pauseResearch')}
              className={`w-full py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition ${
                controlState.pauseResearch
                  ? 'bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800'
                  : 'bg-red-950 text-red-300 hover:bg-red-900 border border-red-800'
              }`}
            >
              {controlState.pauseResearch ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
              <span>{controlState.pauseResearch ? 'Resume Research' : 'Pause Research'}</span>
            </button>
          </div>

          {/* Pause Self-Learning */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">Self-Learning</strong>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    controlState.pauseSelfLearning ? 'bg-red-950 text-red-400' : 'bg-emerald-950 text-emerald-400'
                  }`}
                >
                  {controlState.pauseSelfLearning ? 'PAUSED' : 'ACTIVE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Prevents knowledge updates and synthesis cycles.
              </p>
            </div>
            <button
              onClick={() => handleTogglePartial('pauseSelfLearning')}
              className={`w-full py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition ${
                controlState.pauseSelfLearning
                  ? 'bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800'
                  : 'bg-red-950 text-red-300 hover:bg-red-900 border border-red-800'
              }`}
            >
              {controlState.pauseSelfLearning ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
              <span>{controlState.pauseSelfLearning ? 'Resume Learning' : 'Pause Learning'}</span>
            </button>
          </div>

          {/* Pause Upgrades */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">System Upgrades</strong>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    controlState.pauseUpgrades ? 'bg-red-950 text-red-400' : 'bg-emerald-950 text-emerald-400'
                  }`}
                >
                  {controlState.pauseUpgrades ? 'PAUSED' : 'ACTIVE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Locks all automated code generation and architectural refactoring.
              </p>
            </div>
            <button
              onClick={() => handleTogglePartial('pauseUpgrades')}
              className={`w-full py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition ${
                controlState.pauseUpgrades
                  ? 'bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800'
                  : 'bg-red-950 text-red-300 hover:bg-red-900 border border-red-800'
              }`}
            >
              {controlState.pauseUpgrades ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
              <span>{controlState.pauseUpgrades ? 'Resume Upgrades' : 'Pause Upgrades'}</span>
            </button>
          </div>

          {/* Pause Deployment */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">Production Deploy</strong>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    controlState.pauseDeployment ? 'bg-red-950 text-red-400' : 'bg-emerald-950 text-emerald-400'
                  }`}
                >
                  {controlState.pauseDeployment ? 'PAUSED' : 'ACTIVE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Prohibits any changes from reaching live production boards.
              </p>
            </div>
            <button
              onClick={() => handleTogglePartial('pauseDeployment')}
              className={`w-full py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition ${
                controlState.pauseDeployment
                  ? 'bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800'
                  : 'bg-red-950 text-red-300 hover:bg-red-900 border border-red-800'
              }`}
            >
              {controlState.pauseDeployment ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
              <span>{controlState.pauseDeployment ? 'Resume Deploy' : 'Pause Deploy'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Permission Mode Selector */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Radio className="w-4 h-4 text-purple-400" />
          <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
            AI Operating Permission Modes (Part 1 Foundation)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {[
            {
              id: 'MODE_A_ASSIST' as AiPermissionMode,
              name: 'MODE A — ASSIST ONLY (Default)',
              badge: 'Safest Mode',
              desc: 'Answers questions, monitors health, diagnoses scoring bugs, prepares social media copy. AI takes zero autonomous actions without click confirmation.',
            },
            {
              id: 'MODE_B_RESEARCH' as AiPermissionMode,
              name: 'MODE B — RESEARCH & ANALYZE',
              badge: 'Exploration Active',
              desc: 'Can search public cricket sports technology, analyze competitor platforms, and extract findings into the Permanent Research Library.',
            },
            {
              id: 'MODE_C_LEARNING' as AiPermissionMode,
              name: 'MODE C — SELF-LEARNING (Admin Authorized)',
              badge: 'Knowledge Evolution',
              desc: 'Can update its internal knowledge profile, heuristic patterns, and recommendations based strictly on approved research records.',
            },
            {
              id: 'MODE_D_UPGRADE' as AiPermissionMode,
              name: 'MODE D — UPGRADE & STAGING',
              badge: 'Technical Changes',
              desc: 'Can generate code modifications, staging builds, and automated test suites. Production deployment remains gated by explicit Admin signature.',
            },
          ].map((mode) => {
            const isCurrent = permissionMode === mode.id;

            return (
              <div
                key={mode.id}
                onClick={() => handleModeChange(mode.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition space-y-2 ${
                  isCurrent
                    ? 'bg-purple-950/40 border-purple-500 shadow-lg'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full border-2 ${isCurrent ? 'bg-purple-400 border-purple-200' : 'border-slate-700'}`} />
                    <strong className="text-slate-100 text-xs">{mode.name}</strong>
                  </div>
                  <span className="text-[10px] font-bold text-purple-300 px-2 py-0.5 rounded bg-purple-950 border border-purple-800">
                    {mode.badge}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed pl-5">{mode.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Admin AI Settings & Maximum Intelligence Dashboard */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <span>Admin AI Settings &amp; Maximum Intelligence</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-bold lowercase">
                  live server sync
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Configure reasoning engine depth, search grounding providers, and production deployment safety gates.
              </p>
            </div>
          </div>

          {/* Maximum Intelligence Master Toggle */}
          <div className="flex items-center gap-3 bg-slate-950 px-3.5 py-2 rounded-2xl border border-slate-800">
            <div className="text-right">
              <span className="text-[10px] font-mono text-slate-400 block font-bold uppercase">System-Wide Mode</span>
              <strong className={`text-xs font-black ${adminSettings.maximumIntelligence ? 'text-amber-400' : 'text-slate-400'}`}>
                {adminSettings.maximumIntelligence ? 'MAXIMUM INTELLIGENCE ON' : 'STANDARD ASSIST'}
              </strong>
            </div>
            <button
              onClick={() => handleUpdateAdminSettings({ maximumIntelligence: !adminSettings.maximumIntelligence })}
              className={`px-3 py-1.5 rounded-xl font-black text-xs transition flex items-center gap-1.5 shadow ${
                adminSettings.maximumIntelligence
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{adminSettings.maximumIntelligence ? 'ENABLED' : 'DISABLED'}</span>
            </button>
          </div>
        </div>

        {/* Reasoning Mode & Research Depth Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Reasoning Mode Selector */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200">AI Reasoning Mode</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300">
                {adminSettings.reasoningMode}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Allocates cognitive cycles, multi-perspective steps, and self-verification checks.
            </p>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {(['FAST', 'BALANCED', 'DEEP', 'MAXIMUM'] as AiReasoningMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => handleUpdateAdminSettings({ reasoningMode: mode })}
                  className={`py-2 rounded-xl text-[11px] font-bold transition flex flex-col items-center justify-center gap-0.5 border ${
                    adminSettings.reasoningMode === mode
                      ? 'bg-cyan-600 text-white border-cyan-400 shadow'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span>{mode}</span>
                  <span className="text-[8px] opacity-70">
                    {mode === 'FAST' ? '1 pass' : mode === 'BALANCED' ? '2 pass' : mode === 'DEEP' ? '4 pass' : 'Max Thought'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Research Depth Selector */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">Web Research Depth</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-300">
                {adminSettings.researchDepth}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Controls number of web sources fetched, reading depth, and feature comparison complexity.
            </p>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {(['FAST', 'BALANCED', 'DEEP', 'MAXIMUM'] as AiResearchDepth[]).map((depth) => (
                <button
                  key={depth}
                  onClick={() => handleUpdateAdminSettings({ researchDepth: depth })}
                  className={`py-2 rounded-xl text-[11px] font-bold transition flex flex-col items-center justify-center gap-0.5 border ${
                    adminSettings.researchDepth === depth
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span>{depth}</span>
                  <span className="text-[8px] opacity-70">
                    {depth === 'FAST' ? '1 source' : depth === 'BALANCED' ? '3 sources' : depth === 'DEEP' ? '6 sources' : '10 sources'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Feature Switches & Safeguards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Web Research Toggle */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">Live Web Research</strong>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${adminSettings.webResearchEnabled ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'}`}>
                  {adminSettings.webResearchEnabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Allows Google Search grounding queries for sports tech benchmarks.
              </p>
            </div>
            <button
              onClick={() => handleUpdateAdminSettings({ webResearchEnabled: !adminSettings.webResearchEnabled })}
              className={`w-full py-1.5 rounded-xl font-bold text-xs transition border ${
                adminSettings.webResearchEnabled
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-800 hover:bg-emerald-900'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {adminSettings.webResearchEnabled ? 'Disable Web Research' : 'Enable Web Research'}
            </button>
          </div>

          {/* Self-Learning Toggle */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">AI Self-Learning</strong>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${adminSettings.selfLearningEnabled ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'}`}>
                  {adminSettings.selfLearningEnabled ? 'ACTIVE' : 'PAUSED'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Synthesizes approved research records into the AI Knowledge Base.
              </p>
            </div>
            <button
              onClick={() => handleUpdateAdminSettings({ selfLearningEnabled: !adminSettings.selfLearningEnabled })}
              className={`w-full py-1.5 rounded-xl font-bold text-xs transition border ${
                adminSettings.selfLearningEnabled
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-800 hover:bg-emerald-900'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {adminSettings.selfLearningEnabled ? 'Pause Learning' : 'Enable Learning'}
            </button>
          </div>

          {/* Production Approval Gate */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">Production Safety Gate</strong>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-950 text-purple-300">
                  LEVEL 2 GATE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Strict rule: Code or schema deployments strictly require App Admin click.
              </p>
            </div>
            <div className="w-full py-1.5 rounded-xl font-mono text-[11px] text-purple-300 bg-purple-950/40 border border-purple-800/80 text-center font-bold">
              ENFORCED (IMMUTABLE)
            </div>
          </div>

          {/* MCC Laws Compliance */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <strong className="text-slate-200">MCC Laws Strictness</strong>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300">
                  {adminSettings.mccLawsEnforcement}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Enforces exact Law 21 (No Ball) runs: NB+6 = 7 TOTAL RUNS.
              </p>
            </div>
            <div className="w-full py-1.5 rounded-xl font-mono text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-800/80 text-center font-bold">
              LAW 21 &amp; 22 ACTIVE
            </div>
          </div>
        </div>
      </div>

      {/* AI Capability Registry */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">
              AI Capability Registry &amp; Governance Matrix
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {capabilities.length} Verified Capabilities
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {capabilities.map((cap) => (
            <div key={cap.id} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                    <span>{cap.name}</span>
                    {cap.adminApproved && (
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500">{cap.version}</span>
                </div>
                <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                  {cap.category}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{cap.description}</p>
              <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>Tools: {cap.toolsSupported.slice(0, 2).join(', ')}</span>
                <span className="text-emerald-400 font-bold">APPROVED</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Emergency Freeze Confirmation Modal */}
      {isFreezeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl border border-red-800/80 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertOctagon className="w-8 h-8" />
              <div>
                <h3 className="text-base font-black text-slate-100">
                  ENGAGE EMERGENCY AI FREEZE?
                </h3>
                <span className="text-xs text-red-300">Level 3 Master Kill Switch</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This will instantly halt all AI agent execution, research queries, learning cycles, and scheduled automation across the entire CricSphere infrastructure.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Reason for Freeze</label>
              <input
                type="text"
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder="e.g. Unusual live scoring telemetry discrepancy..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setIsFreezeModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
              >
                Cancel
              </button>
              <button
                onClick={handleFreezeAll}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs flex items-center gap-2 shadow-lg transition"
              >
                <AlertOctagon className="w-4 h-4" />
                <span>CONFIRM FREEZE</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
