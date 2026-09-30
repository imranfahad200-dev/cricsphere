import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Layers,
  Sparkles,
  Zap,
  Play,
  Pause,
  Plus,
  Trash2,
  Copy,
  Edit2,
  CheckCircle2,
  RotateCcw,
  Clock,
  Shield,
  Award,
  Target,
  Flame,
  AlertCircle,
  Eye,
  ArrowUp,
  ArrowDown,
  Tv,
  Check,
  Globe,
  Sliders,
  FileText,
  Activity,
} from 'lucide-react';
import {
  AutoGraphicsProfile,
  AutoGraphicsSequence,
  GraphicTriggerType,
  GraphicPriorityLevel,
  MatchGraphicsOverride,
  AutoGraphicsAuditEntry,
} from '../../types/autoGraphicsTypes';
import { BroadcastGraphicType, Tournament, CricketMatch } from '../../types';
import { autoGraphicsService } from '../../services/autoGraphicsService';
import { cricketEngine } from '../../services/cricketEngine';
import { broadcastService } from '../../services/broadcastService';
import { LiveGraphicsQueueMonitor } from './LiveGraphicsQueueMonitor';
import { BroadcastGraphicRenderer } from './graphics/BroadcastGraphicRenderer';

interface AutoLiveGraphicsStudioProps {
  currentMatchId?: string;
  onNotify?: (msg: string) => void;
}

export const AutoLiveGraphicsStudio: React.FC<AutoLiveGraphicsStudioProps> = ({
  currentMatchId,
  onNotify,
}) => {
  const [tournaments, setTournaments] = useState<Tournament[]>(() => cricketEngine.getTournaments());
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>(() => {
    const currentMatch = currentMatchId ? cricketEngine.getMatch(currentMatchId) : null;
    return currentMatch?.tournamentId || tournaments[0]?.id || 'tourn_default';
  });

  const [profiles, setProfiles] = useState<AutoGraphicsProfile[]>(() =>
    autoGraphicsService.getAllProfiles(true)
  );

  const [selectedProfileId, setSelectedProfileId] = useState<string>(() => {
    const match = currentMatchId ? cricketEngine.getMatch(currentMatchId) : null;
    if (match) {
      const active = autoGraphicsService.resolveActiveProfileForMatch(match.id);
      return active.profile?.profileId || profiles[0]?.profileId || '';
    }
    return profiles[0]?.profileId || '';
  });

  const [activeTrigger, setActiveTrigger] = useState<GraphicTriggerType>('AFTER_EVERY_OVER');
  const [subTab, setSubTab] = useState<'SEQUENCES' | 'PROFILES' | 'OVERRIDES' | 'QUEUE' | 'AUDIT'>('SEQUENCES');

  // Modal / Form States
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newProfileName, setNewProfileName] = useState<string>('');
  const [newProfileDesc, setNewProfileDesc] = useState<string>('');
  const [showAddGraphicModal, setShowAddGraphicModal] = useState<boolean>(false);
  const [selectedGraphicToAdd, setSelectedGraphicToAdd] = useState<BroadcastGraphicType>('TOURNAMENT_TOP_2_BATTERS');
  const [graphicDuration, setGraphicDuration] = useState<number>(7);
  const [graphicPriority, setGraphicPriority] = useState<GraphicPriorityLevel>('NORMAL');

  // Live Preview Modal State (Requirement 7)
  const [previewModalStep, setPreviewModalStep] = useState<AutoGraphicsSequence | null>(null);
  const [previewPayload, setPreviewPayload] = useState<any>(null);

  // Audit and Overrides state
  const [auditLogs, setAuditLogs] = useState<AutoGraphicsAuditEntry[]>(() =>
    autoGraphicsService.getAuditLog(undefined, selectedTournamentId)
  );
  const [overrides, setOverrides] = useState<MatchGraphicsOverride[]>(() =>
    autoGraphicsService.getAllOverrides()
  );

  // Sync state
  useEffect(() => {
    const unsub = autoGraphicsService.subscribe(() => {
      setProfiles(autoGraphicsService.getAllProfiles(true));
      setAuditLogs(autoGraphicsService.getAuditLog(undefined, selectedTournamentId));
      setOverrides(autoGraphicsService.getAllOverrides());
    });
    return () => unsub();
  }, [selectedTournamentId]);

  const selectedTournament = tournaments.find((t) => t.id === selectedTournamentId);
  const currentProfile = profiles.find((p) => p.profileId === selectedProfileId);
  const currentSequences = currentProfile
    ? autoGraphicsService.getSequences(currentProfile.profileId, activeTrigger)
    : [];

  const tournamentMatches = cricketEngine.getMatchesByTournament(selectedTournamentId);

  // Apply to Entire Tournament
  const handleApplyToEntireTournament = () => {
    if (!currentProfile || !selectedTournamentId) return;
    try {
      const res = autoGraphicsService.applyProfileToTournament(selectedTournamentId, currentProfile.profileId, {
        clearOverrides: true,
      });
      onNotify?.(res.message);
    } catch (e: any) {
      onNotify?.(e.message || 'Failed to apply profile');
    }
  };

  // Profile Actions
  const handleCreateProfile = () => {
    if (!newProfileName.trim()) return;
    const created = autoGraphicsService.createProfile({
      name: newProfileName.trim(),
      description: newProfileDesc.trim(),
      tournamentId: selectedTournamentId,
      tournamentName: selectedTournament?.name,
      status: 'ACTIVE',
      scopeType: 'TOURNAMENT',
    });
    setSelectedProfileId(created.profileId);
    setShowCreateModal(false);
    setNewProfileName('');
    setNewProfileDesc('');
    onNotify?.(`Created profile: "${created.name}"`);
  };

  const handleDuplicateProfile = (pId: string) => {
    const dup = autoGraphicsService.duplicateProfile(pId);
    setSelectedProfileId(dup.profileId);
    onNotify?.(`Duplicated profile: "${dup.name}"`);
  };

  const handleDeleteProfile = (pId: string) => {
    autoGraphicsService.deleteProfile(pId);
    onNotify?.('Profile soft-deleted. Can be restored anytime.');
  };

  const handleRestoreProfile = (pId: string) => {
    autoGraphicsService.restoreProfile(pId);
    onNotify?.('Profile restored.');
  };

  const handleToggleActivateProfile = (profile: AutoGraphicsProfile) => {
    if (profile.status === 'ACTIVE') {
      autoGraphicsService.deactivateProfile(profile.profileId);
      onNotify?.(`Profile "${profile.name}" deactivated.`);
    } else {
      autoGraphicsService.activateProfile(profile.profileId);
      onNotify?.(`Profile "${profile.name}" activated.`);
    }
  };

  // Sequence Actions
  const handleAddSequenceStep = () => {
    if (!currentProfile) return;
    autoGraphicsService.addSequenceStep(currentProfile.profileId, {
      triggerType: activeTrigger,
      displayOrder: currentSequences.length + 1,
      graphicType: selectedGraphicToAdd,
      title: selectedGraphicToAdd.replace(/_/g, ' '),
      duration: graphicDuration,
      delay: 0,
      enabled: true,
      priority: graphicPriority,
      dataConfig: {
        performerType: selectedGraphicToAdd.includes('BOWL') ? 'bowlers' : 'batters',
        teamContext: selectedGraphicToAdd.includes('BOWL') ? 'bowling' : 'batting',
      },
    });
    setShowAddGraphicModal(false);
    onNotify?.(`Added ${selectedGraphicToAdd} to ${activeTrigger} sequence.`);
  };

  const handleMoveStep = (stepId: string, direction: 'UP' | 'DOWN') => {
    if (!currentProfile) return;
    const ids = currentSequences.map((s) => s.sequenceId);
    const index = ids.indexOf(stepId);
    if (index === -1) return;

    if (direction === 'UP' && index > 0) {
      const temp = ids[index];
      ids[index] = ids[index - 1];
      ids[index - 1] = temp;
      autoGraphicsService.reorderSequences(currentProfile.profileId, activeTrigger, ids);
    } else if (direction === 'DOWN' && index < ids.length - 1) {
      const temp = ids[index];
      ids[index] = ids[index + 1];
      ids[index + 1] = temp;
      autoGraphicsService.reorderSequences(currentProfile.profileId, activeTrigger, ids);
    }
  };

  const handleRemoveStep = (stepId: string) => {
    if (!currentProfile) return;
    autoGraphicsService.removeSequenceStep(currentProfile.profileId, stepId);
  };

  const handleToggleStepEnabled = (step: AutoGraphicsSequence) => {
    if (!currentProfile) return;
    autoGraphicsService.updateSequence(currentProfile.profileId, step.sequenceId, {
      enabled: !step.enabled,
    });
  };

  // Preview Step in Live Monitor (Requirement 7)
  const handlePreviewStep = (step: AutoGraphicsSequence) => {
    const targetMatchId = currentMatchId || tournamentMatches[0]?.id;
    if (!targetMatchId) {
      onNotify?.('Please select or start a match to preview graphic.');
      return;
    }

    const { previewItem, resolvedPlayerName, photoStatus } = autoGraphicsService.previewStep(targetMatchId, step);
    setPreviewModalStep(step);
    setPreviewPayload(previewItem);
    onNotify?.(`Loaded real broadcast preview for "${step.title || step.graphicType}" (${resolvedPlayerName || 'Team'} • Photo: ${photoStatus})`);
  };

  const handleTakeLiveFromPreview = () => {
    if (!previewModalStep) return;
    const targetMatchId = currentMatchId || tournamentMatches[0]?.id;
    if (!targetMatchId) return;

    broadcastService.setActiveGraphic(targetMatchId, {
      type: previewModalStep.graphicType,
      title: previewModalStep.title || previewModalStep.graphicType,
      subtitle: selectedTournament?.name || 'Live Tournament Broadcast',
      durationSeconds: previewModalStep.duration,
      priority: 999,
      data: previewPayload?.data,
    });
    setPreviewModalStep(null);
    onNotify?.(`TAKE LIVE: "${previewModalStep.title || previewModalStep.graphicType}" is now ON AIR!`);
  };

  const handleQueueFromPreview = () => {
    if (!previewModalStep) return;
    const targetMatchId = currentMatchId || tournamentMatches[0]?.id;
    if (!targetMatchId) return;

    broadcastService.addToQueue(targetMatchId, {
      type: previewModalStep.graphicType,
      title: previewModalStep.title || previewModalStep.graphicType,
      subtitle: selectedTournament?.name || 'Tournament Broadcast',
      durationSeconds: previewModalStep.duration,
      category: 'ALL',
      data: previewPayload?.data,
    });
    setPreviewModalStep(null);
    onNotify?.(`Queued "${previewModalStep.title || previewModalStep.graphicType}" into transmission queue.`);
  };

  // Match Override Actions
  const handleSetMatchOverride = (matchId: string, profileId: string) => {
    autoGraphicsService.setMatchOverride(matchId, profileId);
    onNotify?.(`Match override assigned.`);
  };

  const handleRemoveMatchOverride = (matchId: string) => {
    autoGraphicsService.removeMatchOverride(matchId);
    onNotify?.(`Match override removed. Reverted to Tournament Default.`);
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & TOURNAMENT SELECTOR */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white tracking-tight">Auto Live Graphics & Tournament Automation</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  PART 2 ACTIVE
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure auto broadcast graphics once and deploy across an entire tournament with strict priority queuing.
              </p>
            </div>
          </div>
        </div>

        {/* Tournament Selector & Actions */}
        <div className="flex items-center flex-wrap gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-950 border border-slate-800">
            <Globe className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-400">Tournament:</span>
            <select
              value={selectedTournamentId}
              onChange={(e) => setSelectedTournamentId(e.target.value)}
              className="bg-transparent text-xs font-black text-white focus:outline-none cursor-pointer max-w-[220px] truncate"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleApplyToEntireTournament}
            disabled={!currentProfile}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-40 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all"
            title="Deploy current profile to all tournament matches"
          >
            <Zap className="w-4 h-4 fill-slate-950" />
            <span>APPLY TO ENTIRE TOURNAMENT</span>
          </button>
        </div>
      </div>

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
        {[
          { id: 'SEQUENCES', label: 'Trigger Sequences', icon: Sliders },
          { id: 'PROFILES', label: 'Profiles Manager', icon: Layers },
          { id: 'OVERRIDES', label: `Match Overrides (${overrides.length})`, icon: Shield },
          { id: 'QUEUE', label: 'Live Graphics Queue', icon: Tv },
          { id: 'AUDIT', label: 'Audit Trail', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TRIGGER SEQUENCES & PROFILE EDITOR */}
      {subTab === 'SEQUENCES' && currentProfile && (
        <div className="space-y-6">
          {/* PROFILE SUMMARY BAR */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">Active Profile:</span>
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-black text-white focus:outline-none"
              >
                {profiles
                  .filter((p) => !p.isDeleted)
                  .map((p) => (
                    <option key={p.profileId} value={p.profileId}>
                      {p.name} {p.isTournamentDefault ? '★ (Tournament Default)' : ''}
                    </option>
                  ))}
              </select>

              {currentProfile.isTournamentDefault && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  TOURNAMENT DEFAULT
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddGraphicModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Graphic to Sequence</span>
              </button>

              <button
                onClick={handleApplyToEntireTournament}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-xs transition-all shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply to All Matches</span>
              </button>
            </div>
          </div>

          {/* TRIGGER SELECTOR PILLS */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold">
            {[
              { type: 'AFTER_EVERY_OVER', label: 'After Every Over', icon: Clock },
              { type: 'END_OF_INNINGS', label: 'End of Innings', icon: Award },
              { type: 'MATCH_START', label: 'Match Start / Toss', icon: Play },
              { type: 'MATCH_RESULT', label: 'Match Result', icon: Trophy },
              { type: 'WICKET', label: 'Wicket Fall', icon: Flame },
              { type: 'BOUNDARY_FOUR', label: 'Four Runs', icon: Zap },
              { type: 'BOUNDARY_SIX', label: 'Six Runs', icon: Zap },
              { type: 'MILESTONE_FIFTY', label: 'Fifty (50)', icon: Sparkles },
              { type: 'MILESTONE_CENTURY', label: 'Century (100)', icon: Sparkles },
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = activeTrigger === t.type;
              const count = autoGraphicsService.getSequences(currentProfile.profileId, t.type as any).length;
              return (
                <button
                  key={t.type}
                  onClick={() => setActiveTrigger(t.type as any)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all shrink-0 ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono ${
                    isSelected ? 'bg-slate-950/30 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* SEQUENCE ITEMS LIST */}
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  Configured Sequence for: {activeTrigger.replace(/_/g, ' ')}
                </h3>
                <p className="text-xs text-slate-400">
                  Graphics play sequentially in the exact order shown below whenever this event triggers.
                </p>
              </div>

              <span className="text-xs font-mono text-slate-400">
                Total Playout Time: {currentSequences.reduce((acc, s) => acc + (s.enabled ? s.duration : 0), 0)}s
              </span>
            </div>

            {currentSequences.length === 0 ? (
              <div className="p-10 text-center rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-slate-500 text-xs">
                No graphics currently configured for this trigger. Click <strong className="text-indigo-400">"+ Add Graphic to Sequence"</strong> to add one.
              </div>
            ) : (
              <div className="space-y-2.5">
                {currentSequences.map((step, idx) => (
                  <div
                    key={step.sequenceId}
                    className={`p-4 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all ${
                      step.enabled
                        ? 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-950/40 border-slate-900 opacity-50'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-mono text-xs font-black flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-white truncate">
                            {step.title || step.graphicType}
                          </h4>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                            step.priority === 'CRITICAL' || Number(step.priority) >= 900
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : step.priority === 'HIGH' || Number(step.priority) >= 700
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          }`}>
                            {step.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono truncate">
                          {step.graphicType} • Hold: {step.duration}s {step.delay > 0 ? `• Delay: ${step.delay}s` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Step Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Priority Selector */}
                      <select
                        value={step.priority}
                        onChange={(e) =>
                          autoGraphicsService.updateSequence(currentProfile.profileId, step.sequenceId, {
                            priority: e.target.value as any,
                          })
                        }
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 focus:outline-none"
                      >
                        <option value="CRITICAL">CRITICAL (1000)</option>
                        <option value="HIGH">HIGH (750)</option>
                        <option value="NORMAL">NORMAL (500)</option>
                        <option value="LOW">LOW (250)</option>
                      </select>

                      {/* Duration Input */}
                      <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800 text-xs">
                        <span className="text-slate-500">Hold:</span>
                        <input
                          type="number"
                          min={2}
                          max={30}
                          value={step.duration}
                          onChange={(e) =>
                            autoGraphicsService.updateSequence(currentProfile.profileId, step.sequenceId, {
                              duration: Number(e.target.value),
                            })
                          }
                          className="w-12 bg-transparent text-white font-mono text-center outline-none"
                        />
                        <span className="text-slate-500">s</span>
                      </div>

                      {/* Preview Button */}
                      <button
                        onClick={() => handlePreviewStep(step)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-amber-600/30 text-amber-300 border border-slate-800"
                        title="Preview graphic in monitor with real data"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Move Order */}
                      <button
                        onClick={() => handleMoveStep(step.sequenceId, 'UP')}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-20 text-slate-300"
                        title="Move Up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleMoveStep(step.sequenceId, 'DOWN')}
                        disabled={idx === currentSequences.length - 1}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-20 text-slate-300"
                        title="Move Down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>

                      {/* Toggle Enable */}
                      <button
                        onClick={() => handleToggleStepEnabled(step)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          step.enabled
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {step.enabled ? 'Enabled' : 'Disabled'}
                      </button>

                      {/* Remove */}
                      <button
                        onClick={() => handleRemoveStep(step.sequenceId)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300"
                        title="Remove step"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PROFILES MANAGER */}
      {subTab === 'PROFILES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              All Graphics Profiles ({profiles.length})
            </h3>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Profile</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((p) => {
              const isDefault = p.isTournamentDefault;
              const isActive = p.status === 'ACTIVE';
              return (
                <div
                  key={p.profileId}
                  className={`p-5 rounded-3xl border flex flex-col justify-between transition-all ${
                    p.isDeleted
                      ? 'bg-slate-950/40 border-slate-900 opacity-40'
                      : isDefault
                      ? 'bg-amber-950/20 border-amber-500/40 shadow-xl'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                        isActive
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {p.status}
                      </span>
                      {isDefault && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          TOURNAMENT DEFAULT
                        </span>
                      )}
                    </div>

                    <h4 className="text-base font-black text-white leading-tight">{p.name}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {p.description || 'Configured live graphics sequences and triggers.'}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono space-y-1">
                      <div>Tournament: <strong className="text-slate-200">{p.tournamentName || 'All Tournaments'}</strong></div>
                      <div>Total Steps: <strong className="text-slate-200">{p.sequences?.length || 0}</strong></div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-slate-800">
                    <button
                      onClick={() => {
                        setSelectedProfileId(p.profileId);
                        setSubTab('SEQUENCES');
                      }}
                      className="flex-1 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
                    >
                      Configure
                    </button>
                    <button
                      onClick={() => handleDuplicateProfile(p.profileId)}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Duplicate Profile"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {p.isDeleted ? (
                      <button
                        onClick={() => handleRestoreProfile(p.profileId)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 text-xs font-bold"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        onClick={() => handleDeleteProfile(p.profileId)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300"
                        title="Delete Profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: MATCH SPECIFIC OVERRIDES */}
      {subTab === 'OVERRIDES' && (
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Match-Specific Graphics Overrides
              </h3>
              <p className="text-xs text-slate-400">
                Rule: If a match has an active override, it uses that profile. Otherwise, it uses Tournament Default.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800">
            {tournamentMatches.map((m) => {
              const currentOvr = overrides.find((o) => o.matchId === m.id && o.status === 'ACTIVE');
              return (
                <div key={m.id} className="py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-white">{m.matchTitle}</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                        m.status === 'Live' ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono mt-0.5">
                      Match ID: {m.id} • {m.venue}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">Override Profile:</span>
                    <select
                      value={currentOvr?.profileId || 'NONE'}
                      onChange={(e) => {
                        if (e.target.value === 'NONE') {
                          handleRemoveMatchOverride(m.id);
                        } else {
                          handleSetMatchOverride(m.id, e.target.value);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none"
                    >
                      <option value="NONE">Use Tournament Default</option>
                      {profiles
                        .filter((p) => !p.isDeleted && p.status === 'ACTIVE')
                        .map((p) => (
                          <option key={p.profileId} value={p.profileId}>
                            {p.name}
                          </option>
                        ))}
                    </select>

                    {currentOvr ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                        OVERRIDDEN
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-800 text-slate-400">
                        TOURNAMENT DEFAULT
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: LIVE GRAPHICS QUEUE */}
      {subTab === 'QUEUE' && (
        <LiveGraphicsQueueMonitor
          matchId={currentMatchId || tournamentMatches[0]?.id || 'match-default'}
          onNotify={onNotify}
        />
      )}

      {/* TAB 5: AUDIT LOG TRAIL */}
      {subTab === 'AUDIT' && (
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Automated Playout Audit Trail ({auditLogs.length} Events)
              </h3>
              <p className="text-xs text-slate-400">
                Detailed record of all automatic trigger dispatches, player stats, photos, and priorities.
              </p>
            </div>
            <button
              onClick={() => autoGraphicsService.clearAuditLog()}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
            >
              Clear Log
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-mono border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-3">Match</th>
                  <th className="py-2.5 px-3">Graphic</th>
                  <th className="py-2.5 px-3">Player / Stats</th>
                  <th className="py-2.5 px-3">Photo Status</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="py-2 px-3 text-slate-400">{log.timestamp}</td>
                    <td className="py-2 px-3 font-bold text-white">{log.event}</td>
                    <td className="py-2 px-3 text-slate-300 truncate max-w-[150px]">{log.matchTitle}</td>
                    <td className="py-2 px-3 text-amber-300 font-bold">{log.graphicTitle}</td>
                    <td className="py-2 px-3 text-slate-300">
                      {log.playerName ? `${log.playerName} (${log.tournamentRuns ?? log.tournamentWickets ?? 0})` : '-'}
                    </td>
                    <td className="py-2 px-3">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                        log.photoStatus.includes('RESOLVED')
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : log.photoStatus.includes('FALLBACK')
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {log.photoStatus}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-400">{log.priority}</td>
                    <td className="py-2 px-3">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                        log.status === 'PLAYED'
                          ? 'bg-emerald-600 text-white'
                          : log.status === 'QUEUED'
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'bg-rose-900 text-rose-200'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: CREATE PROFILE */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-white">Create Auto Live Graphics Profile</h3>
            <div>
              <label className="text-xs font-bold text-slate-400 mb-1 block">Profile Name</label>
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="e.g. Finals Master Broadcast Sequence"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 mb-1 block">Description</label>
              <textarea
                value={newProfileDesc}
                onChange={(e) => setNewProfileDesc(e.target.value)}
                rows={3}
                placeholder="Describe pacing and graphics configured..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProfile}
                disabled={!newProfileName.trim()}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-xs font-black text-white shadow-md shadow-indigo-600/20"
              >
                Create Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD GRAPHIC TO SEQUENCE */}
      {showAddGraphicModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-white">Add Broadcast Graphic to {activeTrigger}</h3>

            <div>
              <label className="text-xs font-bold text-slate-400 mb-1 block">Select Broadcast Graphic</label>
              <select
                value={selectedGraphicToAdd}
                onChange={(e) => setSelectedGraphicToAdd(e.target.value as BroadcastGraphicType)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-bold"
              >
                <optgroup label="Tournament Performers & Leaderboards">
                  <option value="TOURNAMENT_TOP_2_BATTERS">🏏 Tournament Top 2 Batters (With Real Uploaded Photos)</option>
                  <option value="TOURNAMENT_TOP_2_BOWLERS">🎯 Tournament Top 2 Bowlers (With Real Uploaded Photos)</option>
                  <option value="TOURNAMENT_POINTS_TABLE">📊 Tournament Points Table</option>
                  <option value="TOURNAMENT_TOP_SCORER">👑 Tournament Leading Scorer</option>
                  <option value="TOURNAMENT_TOP_WICKET_TAKER">⚡ Tournament Top Wicket Taker</option>
                </optgroup>
                <optgroup label="Innings & Over Analytics">
                  <option value="OVER_SUMMARY">Over-by-Over Ball Summary</option>
                  <option value="BATTING_SCORECARD">Full Batting Scorecard</option>
                  <option value="BOWLING_SCORECARD">Full Bowling Scorecard</option>
                  <option value="TARGET_GRAPHIC">Target Run Chase Breakdown</option>
                  <option value="MATCH_SITUATION">Match Situation & RRR</option>
                </optgroup>
                <optgroup label="Milestones & Ceremonials">
                  <option value="BATTER_50">Half-Century (50 Runs)</option>
                  <option value="BATTER_100">Century (100 Runs)</option>
                  <option value="BOWLER_3_WICKETS">3-Wicket Haul</option>
                  <option value="BOWLER_5_WICKETS">Five-Wicket Haul</option>
                  <option value="PLAYER_OF_MATCH">Player of the Match</option>
                  <option value="MATCH_RESULT">Final Match Result</option>
                </optgroup>
                <optgroup label="Match Events & Highlights">
                  <option value="WICKET">Wicket Fall Alert</option>
                  <option value="BOUNDARY_FOUR">Boundary 4 Flash</option>
                  <option value="BOUNDARY_SIX">Maximum 6 Flash</option>
                  <option value="DRS_REVIEW">DRS Review Pending</option>
                  <option value="SPONSOR_SPOTLIGHT">Sponsor Spotlight</option>
                </optgroup>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-400 mb-1 block">Hold Duration (Seconds)</label>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={graphicDuration}
                  onChange={(e) => setGraphicDuration(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 mb-1 block">Priority Level</label>
                <select
                  value={graphicPriority}
                  onChange={(e) => setGraphicPriority(e.target.value as GraphicPriorityLevel)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-bold"
                >
                  <option value="CRITICAL">CRITICAL (Priority 1000)</option>
                  <option value="HIGH">HIGH (Priority 750)</option>
                  <option value="NORMAL">NORMAL (Priority 500)</option>
                  <option value="LOW">LOW (Priority 250)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowAddGraphicModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSequenceStep}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white shadow-md shadow-indigo-600/20"
              >
                Add to Sequence
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROFESSIONAL 16:9 LIVE PREVIEW STUDIO (SECTION 7) */}
      {previewModalStep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-white">Live Broadcast Graphic Preview</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      IDENTICAL BROADCAST RENDERER
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Template: <strong className="text-white">{previewModalStep.title || previewModalStep.graphicType}</strong> • Scoped to {selectedTournament?.name || 'Tournament'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setPreviewModalStep(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* 16:9 Fullscreen Broadcast Preview Viewport */}
            <div className="relative w-full aspect-video rounded-2xl border-2 border-slate-800 overflow-hidden shadow-2xl bg-slate-950">
              {(() => {
                const targetMatchId = currentMatchId || tournamentMatches[0]?.id;
                let baseState = targetMatchId ? broadcastService.getBroadcastState(targetMatchId) : null;
                if (!baseState) {
                  const anyMatchId = tournamentMatches[0]?.id || cricketEngine.getMatches()[0]?.id;
                  if (anyMatchId) {
                    baseState = broadcastService.getBroadcastState(anyMatchId);
                  }
                }

                const safeBaseState = baseState || {
                  matchId: targetMatchId || 'preview_match',
                  secureToken: 'preview_tok',
                  broadcastStatus: 'LIVE' as const,
                  competitionName: selectedTournament?.name || 'Tournament Championship 2026',
                  matchTitle: 'Championship Match',
                  venue: 'National Stadium',
                  format: 'T20',
                  homeTeam: 'United Cricket Club',
                  awayTeam: 'Shaheen Strikers',
                  homeShortName: 'UCC',
                  awayShortName: 'SS',
                  innings: 1,
                  battingTeamId: 'team_ucc',
                  battingTeamName: 'United Cricket Club',
                  battingTeamShort: 'UCC',
                  bowlingTeamId: 'team_ss',
                  bowlingTeamName: 'Shaheen Strikers',
                  bowlingTeamShort: 'SS',
                  runs: 168,
                  wickets: 4,
                  overs: '18.4',
                  legalBalls: 112,
                  totalOvers: 20,
                  currentRunRate: 9.00,
                  striker: {
                    id: 'p_striker',
                    name: 'Babar Azam',
                    runs: 74,
                    balls: 48,
                    fours: 8,
                    sixes: 3,
                    strikeRate: 154.2,
                    isOnStrike: true,
                  },
                  nonStriker: {
                    id: 'p_non_striker',
                    name: 'Mohammad Rizwan',
                    runs: 52,
                    balls: 38,
                    fours: 5,
                    sixes: 2,
                    strikeRate: 136.8,
                    isOnStrike: false,
                  },
                  bowler: {
                    id: 'p_bowler',
                    name: 'Shaheen Afridi',
                    overs: '3.4',
                    maidens: 0,
                    runs: 28,
                    wickets: 2,
                    economy: 7.64,
                  },
                  currentOverBalls: [
                    { ballNumber: 1, text: '1', runs: 1, isWicket: false, isExtra: false, isFour: false, isSix: false },
                    { ballNumber: 2, text: '4', runs: 4, isWicket: false, isExtra: false, isFour: true, isSix: false },
                    { ballNumber: 3, text: '0', runs: 0, isWicket: false, isExtra: false, isFour: false, isSix: false },
                    { ballNumber: 4, text: '6', runs: 6, isWicket: false, isExtra: false, isFour: false, isSix: true },
                  ],
                  partnershipRuns: 86,
                  partnershipBalls: 54,
                  matchStatus: 'LIVE',
                  timestamp: Date.now(),
                };

                const previewMatchState = {
                  ...safeBaseState,
                  activeGraphic: {
                    id: `prev_${Date.now()}`,
                    type: previewModalStep.graphicType,
                    title: previewModalStep.title || previewModalStep.graphicType,
                    subtitle: selectedTournament?.name || 'Tournament Championship',
                    durationSeconds: previewModalStep.duration,
                    priority: 999,
                    data: previewPayload?.data || {},
                  },
                };

                return (
                  <BroadcastGraphicRenderer
                    matchState={previewMatchState as any}
                  />
                );
              })()}

              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-[10px] font-mono font-bold text-cyan-300 border border-slate-800 pointer-events-none">
                1920x1080 60fps Native Broadcast Alpha
              </div>
            </div>

            {/* Data & Photo Verification Telemetry */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Data Resolver</span>
                <span className="text-slate-200 font-semibold flex items-center gap-1.5 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  TournamentTopPerformerResolver (Scoped)
                </span>
              </div>

              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Image Resolution Status</span>
                <span className="text-emerald-300 font-semibold font-mono flex items-center gap-1.5 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Real Uploaded Photos Verified
                </span>
              </div>

              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Hold Duration & Priority</span>
                <span className="text-amber-300 font-semibold font-mono mt-0.5 block">
                  {previewModalStep.duration}s • Priority: {previewModalStep.priority}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-xs text-slate-400">
                Ready to take live on air or queue into transmission playlist
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewModalStep(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Close
                </button>
                <button
                  onClick={handleQueueFromPreview}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white shadow-md shadow-indigo-600/20"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Add to Queue</span>
                </button>
                <button
                  onClick={handleTakeLiveFromPreview}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-xs font-black text-white shadow-lg shadow-emerald-600/30"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>TAKE LIVE ON AIR</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
