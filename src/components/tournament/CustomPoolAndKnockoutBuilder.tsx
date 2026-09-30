import React, { useState, useMemo } from 'react';
import {
  Tournament,
  TournamentPool,
  TournamentFormulaId,
  KnockoutStageName,
  CrossPoolPairing,
  CricketMatch,
  TournamentTeam,
  UserAccount,
} from '../../types';
import { tournamentFormulaService } from '../../services/tournamentFormulaService';
import { cricketEngine } from '../../services/cricketEngine';
import { authService } from '../../services/authService';
import {
  Layers,
  GitBranch,
  Trophy,
  History,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowUpDown,
  ArrowRight,
  Edit3,
  RefreshCw,
  Shield,
  Clock,
  Sparkles,
  Info,
  ChevronDown,
  X,
} from 'lucide-react';

interface CustomPoolAndKnockoutBuilderProps {
  tournament: Tournament;
  onUpdate: (updatedTournament: Tournament) => void;
}

export const CustomPoolAndKnockoutBuilder: React.FC<CustomPoolAndKnockoutBuilderProps> = ({
  tournament,
  onUpdate,
}) => {
  const user = authService.getUser();
  const allMatches = cricketEngine.getMatchesByTournament(tournament.id);
  const allTournamentTeams = cricketEngine.getTeamsByTournament(tournament.id);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'pools' | 'qualification' | 'bracket' | 'audit'>('pools');

  // Working State
  const [selectedFormula, setSelectedFormula] = useState<TournamentFormulaId>(
    tournament.formulaId || 'FORMULA_2_QF'
  );
  const [pools, setPools] = useState<TournamentPool[]>(() => {
    if (tournament.pools && tournament.pools.length > 0) {
      return JSON.parse(JSON.stringify(tournament.pools));
    }
    return tournamentFormulaService.generateDefaultPools(
      allTournamentTeams.map((t) => t.id),
      selectedFormula
    );
  });

  const [pairings, setPairings] = useState<CrossPoolPairing[]>(() => {
    if (tournament.crossPoolPairings && tournament.crossPoolPairings.length > 0) {
      return JSON.parse(JSON.stringify(tournament.crossPoolPairings));
    }
    return tournamentFormulaService.generateDefaultCrossPoolPairings(pools, selectedFormula);
  });

  // Modal / Action states
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isGeneratingFixtures, setIsGeneratingFixtures] = useState(false);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [progressionNotes, setProgressionNotes] = useState<string[]>([]);

  // Override Modal
  const [overrideModalPairing, setOverrideModalPairing] = useState<CrossPoolPairing | null>(null);
  const [overrideTeamAId, setOverrideTeamAId] = useState<string>('');
  const [overrideTeamBId, setOverrideTeamBId] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState('');

  // Admin Unlock Modal
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');

  // New Pool Name Input
  const [newPoolName, setNewPoolName] = useState('');
  const [editingPoolId, setEditingPoolId] = useState<string | null>(null);
  const [editingPoolName, setEditingPoolName] = useState('');

  // Check lock status
  const lockStatus = useMemo(() => {
    return tournamentFormulaService.checkLockStatus(tournament, allMatches, user);
  }, [tournament, allMatches, user]);

  // Validation
  const poolValidation = useMemo(() => {
    const allTeamIds = allTournamentTeams.map((t) => t.id);
    return tournamentFormulaService.validatePoolStructure(pools, allTeamIds);
  }, [pools, allTournamentTeams]);

  const qualificationValidation = useMemo(() => {
    return tournamentFormulaService.validateQualificationRules(pools, selectedFormula);
  }, [pools, selectedFormula]);

  const formulaDefinitions = tournamentFormulaService.getAllFormulas();
  const currentFormulaDef = tournamentFormulaService.getFormula(selectedFormula);

  // Available teams not in any pool
  const assignedTeamIds = useMemo(() => {
    const ids = new Set<string>();
    pools.forEach((p) => p.teamIds.forEach((id) => ids.add(id)));
    return ids;
  }, [pools]);

  const unassignedTeams = useMemo(() => {
    return allTournamentTeams.filter((t) => !assignedTeamIds.has(t.id));
  }, [allTournamentTeams, assignedTeamIds]);

  // Handle pool updates
  const handleAddPool = () => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    const nextIndex = pools.length;
    const nameCandidate = newPoolName.trim() || `Pool ${String.fromCharCode(65 + nextIndex)}`;
    const newPool: TournamentPool = {
      id: `pool_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: nameCandidate,
      teamIds: [],
    };
    setPools([...pools, newPool]);
    setNewPoolName('');
  };

  const handleDeletePool = (poolId: string) => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    if (pools.length <= 2) {
      setStatusMessage({ type: 'error', text: 'A tournament requires a minimum of 2 pools.' });
      return;
    }
    setPools(pools.filter((p) => p.id !== poolId));
  };

  const handleRenamePool = (poolId: string, newName: string) => {
    if (!newName.trim()) return;
    setPools(
      pools.map((p) => (p.id === poolId ? { ...p, name: newName.trim() } : p))
    );
    setEditingPoolId(null);
  };

  const handleAddTeamToPool = (poolId: string, teamId: string) => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    setPools(
      pools.map((p) => {
        if (p.id === poolId) {
          if (!p.teamIds.includes(teamId)) {
            return { ...p, teamIds: [...p.teamIds, teamId] };
          }
        }
        return p;
      })
    );
  };

  const handleRemoveTeamFromPool = (poolId: string, teamId: string) => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    setPools(
      pools.map((p) => {
        if (p.id === poolId) {
          return { ...p, teamIds: p.teamIds.filter((id) => id !== teamId) };
        }
        return p;
      })
    );
  };

  const handleAutoDistributeTeams = () => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    const allIds = allTournamentTeams.map((t) => t.id);
    if (pools.length < 2) return;
    const newPools = pools.map((p) => ({ ...p, teamIds: [] as string[] }));
    allIds.forEach((teamId, index) => {
      const targetPoolIndex = index % newPools.length;
      newPools[targetPoolIndex].teamIds.push(teamId);
    });
    setPools(newPools);
  };

  // Handle formula change
  const handleFormulaChange = (newFormulaId: TournamentFormulaId) => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    setSelectedFormula(newFormulaId);
    const newPairings = tournamentFormulaService.generateDefaultCrossPoolPairings(pools, newFormulaId);
    setPairings(newPairings);
  };

  // Handle qualification slots change
  const handlePoolAdvanceCountChange = (poolId: string, count: number) => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    const sanitizedCount = Math.max(1, Math.min(10, count));
    // update pool custom qualification rule or default
    const updatedPools = pools.map((p) => {
      if (p.id === poolId) {
        return {
          ...p,
          qualificationRule: {
            poolId: p.id,
            qualifyingSpots: sanitizedCount,
          },
        };
      }
      return p;
    });
    setPools(updatedPools);
  };

  // Reset Pairings to default formula
  const handleResetPairings = () => {
    if (lockStatus.isLocked && !lockStatus.canAdminOverride) return;
    const defaultPairings = tournamentFormulaService.generateDefaultCrossPoolPairings(pools, selectedFormula);
    setPairings(defaultPairings);
    setStatusMessage({ type: 'success', text: `Cross-pool pairings regenerated for ${currentFormulaDef.name}.` });
  };

  // Save structure
  const handleSaveStructure = () => {
    if (!poolValidation.isValid) {
      setStatusMessage({ type: 'error', text: poolValidation.errors.join('. ') });
      return;
    }
    if (!qualificationValidation.isValid) {
      setStatusMessage({ type: 'error', text: qualificationValidation.errors.join('. ') });
      return;
    }
    if (!user) {
      setStatusMessage({ type: 'error', text: 'You must be logged in to save tournament structure.' });
      return;
    }

    try {
      const updated = cricketEngine.updateTournamentFormulaAndPools({
        tournamentId: tournament.id,
        formulaId: selectedFormula,
        pools,
        crossPoolPairings: pairings,
        user,
        reason: `Tournament official updated pool structure & ${currentFormulaDef.name} configuration.`,
      });
      onUpdate(updated);
      setStatusMessage({ type: 'success', text: 'Tournament formula and pool builder saved successfully!' });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to save tournament structure.' });
    }
  };

  // Generate Fixtures
  const handleGeneratePoolFixtures = () => {
    try {
      setIsGeneratingFixtures(true);
      const fixtures = cricketEngine.generatePoolFixtures(tournament.id, pools);
      setStatusMessage({
        type: 'success',
        text: `Successfully generated ${fixtures.length} pool matches across ${pools.length} pools.`,
      });
      const updated = cricketEngine.getTournament(tournament.id);
      if (updated) onUpdate(updated);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to generate pool fixtures.' });
    } finally {
      setIsGeneratingFixtures(false);
    }
  };

  const handleGenerateKnockouts = () => {
    try {
      setIsGeneratingFixtures(true);
      const fixtures = cricketEngine.generateKnockoutBracketFromPools(tournament.id);
      setStatusMessage({
        type: 'success',
        text: `Generated knockout bracket with ${fixtures.length} matches under ${currentFormulaDef.name}.`,
      });
      const updated = cricketEngine.getTournament(tournament.id);
      if (updated) onUpdate(updated);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to generate knockout bracket.' });
    } finally {
      setIsGeneratingFixtures(false);
    }
  };

  // Run Progression Recalculation
  const handleRecalculateProgression = () => {
    setIsAdvancing(true);
    try {
      const res = cricketEngine.advanceTournamentProgression(tournament.id);
      setProgressionNotes(res.progressionNotes);
      if (res.updatedMatchesCount > 0) {
        setStatusMessage({
          type: 'success',
          text: `Progression updated: ${res.updatedMatchesCount} match slots advanced!`,
        });
      } else {
        setStatusMessage({
          type: 'success',
          text: 'Progression is up to date based on current standings and results.',
        });
      }
      const updated = cricketEngine.getTournament(tournament.id);
      if (updated) onUpdate(updated);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Progression recalculation failed.' });
    } finally {
      setIsAdvancing(false);
    }
  };

  // Save manual override
  const handleSaveOverride = () => {
    if (!overrideModalPairing || !user) return;
    if (!overrideReason.trim()) {
      setStatusMessage({ type: 'error', text: 'A mandatory justification reason is required for manual override.' });
      return;
    }

    try {
      cricketEngine.manualOverrideKnockoutPairing({
        tournamentId: tournament.id,
        pairingId: overrideModalPairing.id,
        newTeamAId: overrideTeamAId || undefined,
        newTeamBId: overrideTeamBId || undefined,
        reason: overrideReason.trim(),
        user,
      });

      setStatusMessage({
        type: 'success',
        text: `Manual override applied for ${overrideModalPairing.matchTitle} with official audit logging.`,
      });
      setOverrideModalPairing(null);
      setOverrideReason('');
      setOverrideTeamAId('');
      setOverrideTeamBId('');
      const updated = cricketEngine.getTournament(tournament.id);
      if (updated) onUpdate(updated);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Manual override failed.' });
    }
  };

  // Save admin unlock
  const handleSaveAdminUnlock = () => {
    if (!user) return;
    if (!unlockReason.trim()) {
      setStatusMessage({ type: 'error', text: 'A mandatory administrative reason is required to unlock formula.' });
      return;
    }

    try {
      cricketEngine.unlockTournamentFormula({
        tournamentId: tournament.id,
        reason: unlockReason.trim(),
        user,
      });

      setShowUnlockModal(false);
      setUnlockReason('');
      setStatusMessage({
        type: 'success',
        text: 'Tournament competition structure has been unlocked for official adjustments.',
      });
      const updated = cricketEngine.getTournament(tournament.id);
      if (updated) onUpdate(updated);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Unlock failed.' });
    }
  };

  // Build bracket grouped by stages
  const bracketMatches = useMemo(() => {
    const pairingsList = tournament.crossPoolPairings || pairings;
    const stages: Record<KnockoutStageName, CrossPoolPairing[]> = {
      'Pre-Quarter Final': [],
      'Quarter Final': [],
      'Semi Final': [],
      'Final': [],
    };

    pairingsList.forEach((p) => {
      if (stages[p.stage]) {
        stages[p.stage].push(p);
      }
    });

    return stages;
  }, [tournament.crossPoolPairings, pairings]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
      {/* Header Banner */}
      <div className="p-5 md:p-6 border-b border-slate-800 bg-slate-900/90 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <span className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <GitBranch className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Competition Formula & Custom Pool Engine
            </h2>
            {lockStatus.isLocked ? (
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-300"
                title={lockStatus.lockReason}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Locked (Matches Live)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Configurable Structure</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Current Formula: <span className="text-white font-semibold">{currentFormulaDef.name}</span> •{' '}
            {pools.length} Pools • {allTournamentTeams.length} Registered Teams
          </p>
        </div>

        <div className="flex items-center gap-2">
          {lockStatus.isLocked && lockStatus.canAdminOverride && (
            <button
              onClick={() => setShowUnlockModal(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Admin Unlock</span>
            </button>
          )}

          <button
            onClick={handleRecalculateProgression}
            disabled={isAdvancing}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
            title="Update pool qualifiers and knockout bracket progression based on match results"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isAdvancing ? 'animate-spin' : ''}`} />
            <span>Recalculate Progression</span>
          </button>

          {(!lockStatus.isLocked || lockStatus.canAdminOverride) && (
            <button
              onClick={handleSaveStructure}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 flex items-center gap-1.5 transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Structure</span>
            </button>
          )}
        </div>
      </div>

      {/* Lock Notification Banner */}
      {lockStatus.isLocked && (
        <div className="px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{lockStatus.lockReason}</span>
          </div>
          {lockStatus.canAdminOverride && (
            <span className="text-[11px] text-amber-300/80 font-medium">
              Administrator authority verified: You may unlock with an audited reason.
            </span>
          )}
        </div>
      )}

      {/* Status Toast Message */}
      {statusMessage && (
        <div
          className={`px-6 py-2.5 flex items-center justify-between text-xs border-b ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-900/40 px-6 gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('pools')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'pools'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>1. Custom Pool Builder</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">
            {pools.length} Pools
          </span>
        </button>

        <button
          onClick={() => setActiveTab('qualification')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'qualification'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>2. Qualification & Cross-Pool Formula</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">
            {currentFormulaDef.name.split(' ')[0]}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('bracket')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'bracket'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>3. Interactive Knockout Bracket</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">
            {pairings.length} Matches
          </span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'audit'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>4. Official Audit Log</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">
            {tournament.auditLogs?.length || 0}
          </span>
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="p-6">
        {/* ======================= TAB 1: POOL BUILDER ======================= */}
        {activeTab === 'pools' && (
          <div className="space-y-6">
            {/* Validation Banner */}
            {!poolValidation.isValid ? (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-rose-200 mb-1">Pool Configuration Incomplete</h4>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {poolValidation.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>
                    All {allTournamentTeams.length} teams correctly assigned across {pools.length} pools.
                  </span>
                </div>
                <button
                  onClick={handleGeneratePoolFixtures}
                  disabled={isGeneratingFixtures}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs transition"
                >
                  Generate Pool Fixtures
                </button>
              </div>
            )}

            {/* Quick Actions & Pool Builder Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-800/40 border border-slate-700/60 rounded-2xl">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Pool Name (e.g. Pool E)..."
                  value={newPoolName}
                  onChange={(e) => setNewPoolName(e.target.value)}
                  disabled={lockStatus.isLocked && !lockStatus.canAdminOverride}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleAddPool}
                  disabled={lockStatus.isLocked && !lockStatus.canAdminOverride}
                  className="px-3.5 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Add Pool</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleAutoDistributeTeams}
                  disabled={lockStatus.isLocked && !lockStatus.canAdminOverride}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Auto-Distribute Teams</span>
                </button>
              </div>
            </div>

            {/* Unassigned Teams Drawer */}
            {unassignedTeams.length > 0 && (
              <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Unassigned Teams ({unassignedTeams.length})
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Click a pool to assign each team
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {unassignedTeams.map((team) => (
                    <div
                      key={team.id}
                      className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-2"
                    >
                      <span>{team.name}</span>
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAddTeamToPool(e.target.value, team.id);
                            e.target.value = '';
                          }
                        }}
                        defaultValue=""
                        className="bg-slate-900 text-emerald-400 text-[11px] rounded px-1.5 py-0.5 border border-slate-700 focus:outline-none"
                      >
                        <option value="" disabled>
                          + Assign to...
                        </option>
                        {pools.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pools Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pools.map((pool, poolIdx) => {
                const poolTeams = allTournamentTeams.filter((t) => pool.teamIds.includes(t.id));
                const poolLetter = String.fromCharCode(65 + poolIdx);
                const qualifyingSpots = pool.qualificationRule?.qualifyingSpots || 2;

                return (
                  <div
                    key={pool.id}
                    className="p-4 bg-slate-800/40 border border-slate-700/80 rounded-2xl flex flex-col justify-between space-y-4"
                  >
                    <div>
                      {/* Pool Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-700/60 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-black text-xs flex items-center justify-center">
                            {poolLetter}
                          </span>
                          {editingPoolId === pool.id ? (
                            <input
                              type="text"
                              value={editingPoolName}
                              onChange={(e) => setEditingPoolName(e.target.value)}
                              onBlur={() => handleRenamePool(pool.id, editingPoolName)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleRenamePool(pool.id, editingPoolName);
                              }}
                              autoFocus
                              className="px-2 py-0.5 bg-slate-900 border border-emerald-500 rounded text-xs text-white"
                            />
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-white">{pool.name}</span>
                              {(!lockStatus.isLocked || lockStatus.canAdminOverride) && (
                                <button
                                  onClick={() => {
                                    setEditingPoolId(pool.id);
                                    setEditingPoolName(pool.name);
                                  }}
                                  className="text-slate-500 hover:text-slate-300"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 border border-slate-700 text-slate-300">
                            {poolTeams.length} Teams
                          </span>
                          {pools.length > 2 && (!lockStatus.isLocked || lockStatus.canAdminOverride) && (
                            <button
                              onClick={() => handleDeletePool(pool.id)}
                              className="text-slate-500 hover:text-rose-400 p-1"
                              title="Delete pool"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Pool Teams List */}
                      <div className="space-y-1.5 min-h-[100px]">
                        {poolTeams.length === 0 ? (
                          <div className="p-4 rounded-xl border border-dashed border-slate-700/60 text-center text-xs text-slate-500">
                            No teams assigned to this pool.
                          </div>
                        ) : (
                          poolTeams.map((team, tIdx) => (
                            <div
                              key={team.id}
                              className="px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/40 flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-500 font-mono">
                                  #{tIdx + 1}
                                </span>
                                <span className="font-medium text-slate-200">{team.name}</span>
                              </div>
                              {(!lockStatus.isLocked || lockStatus.canAdminOverride) && (
                                <button
                                  onClick={() => handleRemoveTeamFromPool(pool.id, team.id)}
                                  className="text-slate-500 hover:text-rose-400"
                                  title="Remove from pool"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Footer: Qualification Spots Per Pool */}
                    <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs">
                      <span className="text-slate-400 text-[11px]">Advancing to Knockouts:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-emerald-400">Top</span>
                        <input
                          type="number"
                          min={1}
                          max={poolTeams.length || 4}
                          value={qualifyingSpots}
                          onChange={(e) =>
                            handlePoolAdvanceCountChange(pool.id, parseInt(e.target.value) || 2)
                          }
                          disabled={lockStatus.isLocked && !lockStatus.canAdminOverride}
                          className="w-12 px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================= TAB 2: QUALIFICATION & CROSS-POOL FORMULA ======================= */}
        {activeTab === 'qualification' && (
          <div className="space-y-6">
            {/* Formula Selector Cards */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                Select Competition Formula (Required)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {formulaDefinitions.map((f) => {
                  const isSelected = selectedFormula === f.id;
                  return (
                    <div
                      key={f.id}
                      onClick={() => {
                        if (!lockStatus.isLocked || lockStatus.canAdminOverride) {
                          handleFormulaChange(f.id);
                        }
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500/60 shadow-lg shadow-emerald-950/40'
                          : 'bg-slate-800/40 border-slate-700/70 hover:border-slate-600'
                      } ${lockStatus.isLocked && !lockStatus.canAdminOverride ? 'cursor-not-allowed opacity-75' : ''}`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-xs font-black px-2 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {f.id === 'FORMULA_1_PRE_QF'
                              ? 'Formula 1'
                              : f.id === 'FORMULA_2_QF'
                              ? 'Formula 2'
                              : 'Formula 3'}
                          </span>
                          <span className="text-[11px] text-slate-400 font-semibold">
                            {f.totalKnockoutTeams} Knockout Teams
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mb-1.5">{f.name}</h3>
                        <p className="text-xs text-slate-400 mb-3">{f.description}</p>
                      </div>

                      {/* Visual Stages Flow */}
                      <div className="pt-3 border-t border-slate-700/50 flex flex-wrap items-center gap-1.5">
                        {f.stages.map((stage, sIdx) => (
                          <React.Fragment key={sIdx}>
                            <span className="px-2 py-0.5 rounded bg-slate-900 text-[10px] font-semibold text-slate-300">
                              {stage}
                            </span>
                            {sIdx < f.stages.length - 1 && (
                              <ArrowRight className="w-2.5 h-2.5 text-slate-500" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Qualification Validation Banner */}
            {!qualificationValidation.isValid ? (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-200 mb-1">Qualification Configuration Warning</h4>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {qualificationValidation.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-slate-400">
                    Adjust the "Advancing to Knockouts" spots in each pool card in Tab 1 so that the sum of
                    qualified teams equals exactly {currentFormulaDef.totalKnockoutTeams}.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>
                    Valid configuration: Exactly {currentFormulaDef.totalKnockoutTeams} qualified teams
                    configured for {currentFormulaDef.name}.
                  </span>
                </div>
                <button
                  onClick={handleResetPairings}
                  disabled={lockStatus.isLocked && !lockStatus.canAdminOverride}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                >
                  <RefreshCw className="w-3 h-3 text-emerald-400" />
                  <span>Reset Default Pairings</span>
                </button>
              </div>
            )}

            {/* Cross-Pool Pairings Matrix */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-emerald-400" />
                  <span>Configured Knockout Cross-Match Formula ({pairings.length} Matches)</span>
                </h3>
                <span className="text-xs text-slate-400">
                  Customizable Slot A vs Slot B pairings with winner progression paths
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {pairings.map((pairing, pIdx) => {
                  const isOverridden = pairing.manualOverride?.isOverridden;

                  return (
                    <div
                      key={pairing.id}
                      className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 ${
                        isOverridden
                          ? 'bg-amber-500/5 border-amber-500/40'
                          : 'bg-slate-800/40 border-slate-700/60'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-700/40">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                            {pairing.stage} #{pairing.matchNumber}
                          </span>
                          <span className="text-xs font-bold text-white">{pairing.matchTitle}</span>
                        </div>
                        {isOverridden && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            Manually Overridden
                          </span>
                        )}
                      </div>

                      {/* Slot A vs Slot B */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-700/60">
                          <span className="text-[10px] text-slate-500 font-bold block mb-1">
                            SLOT A
                          </span>
                          <div className="font-bold text-slate-200">
                            {pairing.slotA.teamName || pairing.slotA.code || 'Position TBD'}
                          </div>
                          <span className="text-[10px] text-emerald-400/80 font-mono">
                            Code: {pairing.slotA.code || 'Rank'}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-700/60">
                          <span className="text-[10px] text-slate-500 font-bold block mb-1">
                            SLOT B
                          </span>
                          <div className="font-bold text-slate-200">
                            {pairing.slotB.teamName || pairing.slotB.code || 'Position TBD'}
                          </div>
                          <span className="text-[10px] text-emerald-400/80 font-mono">
                            Code: {pairing.slotB.code || 'Rank'}
                          </span>
                        </div>
                      </div>

                      {/* Winner Advances To */}
                      <div className="pt-2 border-t border-slate-700/40 flex items-center justify-between text-xs text-slate-400">
                        <span className="text-[11px]">Progression:</span>
                        {pairing.winnerAdvancesTo ? (
                          <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                            <span>Winner advances to</span>
                            <span className="font-bold text-white">
                              {pairing.winnerAdvancesTo.stage} #{pairing.winnerAdvancesTo.matchNumber} (
                              {pairing.winnerAdvancesTo.slot.toUpperCase()})
                            </span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-amber-400">
                            ★ Tournament Champion
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ======================= TAB 3: INTERACTIVE KNOCKOUT BRACKET ======================= */}
        {activeTab === 'bracket' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-emerald-400" />
                  <span>Knockout Championship Bracket</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Live bracket visualizer updating automatically as pool matches and knockouts conclude
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleGenerateKnockouts}
                  disabled={isGeneratingFixtures}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Generate Knockout Matches</span>
                </button>
              </div>
            </div>

            {/* Progression Notes if any */}
            {progressionNotes.length > 0 && (
              <div className="p-3.5 bg-slate-800/60 border border-slate-700 rounded-2xl text-xs text-slate-300">
                <span className="font-bold text-emerald-400 block mb-1">Recent Progression Updates:</span>
                <ul className="list-disc pl-4 space-y-0.5">
                  {progressionNotes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bracket Columns Tree */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto pb-4">
              {(['Pre-Quarter Final', 'Quarter Final', 'Semi Final', 'Final'] as KnockoutStageName[]).map(
                (stageName) => {
                  const stagePairings = bracketMatches[stageName] || [];
                  if (stagePairings.length === 0) return null;

                  return (
                    <div key={stageName} className="space-y-3 min-w-[240px]">
                      <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                          {stageName}
                        </h4>
                        <span className="text-[10px] text-slate-400">
                          {stagePairings.length} Match{stagePairings.length > 1 ? 'es' : ''}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {stagePairings.map((p) => {
                          const match = p.matchId ? cricketEngine.getMatch(p.matchId) : null;
                          const isLive = match?.status === 'Live' || match?.status === 'Innings Break';
                          const isCompleted = match?.status === 'Completed';
                          const winnerId = match?.result?.winnerTeamId;

                          const isTeamAWinner = winnerId && match?.teamA.teamId === winnerId;
                          const isTeamBWinner = winnerId && match?.teamB.teamId === winnerId;

                          return (
                            <div
                              key={p.id}
                              className={`p-3 rounded-2xl border transition ${
                                isLive
                                  ? 'bg-rose-500/10 border-rose-500/50 shadow-lg'
                                  : isCompleted
                                  ? 'bg-slate-800/60 border-slate-700'
                                  : 'bg-slate-900/60 border-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-700/40 text-[10px]">
                                <span className="font-bold text-slate-400">{p.matchTitle}</span>
                                {match && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded font-bold ${
                                      isLive
                                        ? 'bg-rose-500 text-white animate-pulse'
                                        : isCompleted
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : 'bg-slate-800 text-slate-400'
                                    }`}
                                  >
                                    {match.status}
                                  </span>
                                )}
                              </div>

                              {/* Team A Row */}
                              <div
                                className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs mb-1 ${
                                  isTeamAWinner
                                    ? 'bg-emerald-500/20 font-bold text-emerald-200'
                                    : 'bg-slate-800/40 text-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    [{p.slotA.code || 'A'}]
                                  </span>
                                  <span className="truncate">{p.slotA.teamName || 'TBD'}</span>
                                </div>
                                {isTeamAWinner && (
                                  <span className="text-[10px] text-emerald-400">✓ WIN</span>
                                )}
                              </div>

                              {/* Team B Row */}
                              <div
                                className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs ${
                                  isTeamBWinner
                                    ? 'bg-emerald-500/20 font-bold text-emerald-200'
                                    : 'bg-slate-800/40 text-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    [{p.slotB.code || 'B'}]
                                  </span>
                                  <span className="truncate">{p.slotB.teamName || 'TBD'}</span>
                                </div>
                                {isTeamBWinner && (
                                  <span className="text-[10px] text-emerald-400">✓ WIN</span>
                                )}
                              </div>

                              {/* Manual Override Action for Officials */}
                              {(!match || match.status === 'Fixture') && (
                                <div className="pt-2 mt-2 border-t border-slate-700/40 flex justify-end">
                                  <button
                                    onClick={() => {
                                      setOverrideModalPairing(p);
                                      setOverrideTeamAId(p.slotA.teamId || '');
                                      setOverrideTeamBId(p.slotB.teamId || '');
                                      setOverrideReason('');
                                    }}
                                    className="text-[10px] text-amber-400/90 hover:text-amber-300 font-semibold flex items-center gap-1"
                                  >
                                    <Shield className="w-3 h-3" />
                                    <span>Manual Override</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* ======================= TAB 4: AUDIT LOG ======================= */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-400" />
                <span>Tournament Structural Audit & Integrity Log</span>
              </h3>
              <span className="text-xs text-slate-400">
                Tamper-evident record of all manual overrides and structural edits
              </span>
            </div>

            {(!tournament.auditLogs || tournament.auditLogs.length === 0) ? (
              <div className="p-8 text-center bg-slate-800/30 rounded-2xl border border-slate-800">
                <Shield className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-400">
                  No structural overrides or administrative alterations logged yet.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {tournament.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-700/60 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.action === 'MANUAL_OVERRIDE_PAIRING'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : log.action === 'FORMULA_LOCKED_OVERRIDE'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {log.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-slate-300 font-semibold">{log.performedByUserName}</span>
                        <span className="text-slate-500">({log.performedByUserRole})</span>
                      </div>
                      <p className="text-slate-200 mb-1">
                        <span className="text-slate-400 font-medium">Justification: </span>
                        {log.reason}
                      </p>
                      {log.details && (
                        <div className="text-[11px] text-slate-400 font-mono">
                          {JSON.stringify(log.details)}
                        </div>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manual Override Modal */}
      {overrideModalPairing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  Manual Override: {overrideModalPairing.matchTitle}
                </h3>
              </div>
              <button
                onClick={() => setOverrideModalPairing(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
              Warning: Manual participant override is restricted to authorized Board Officials. All changes
              are stamped into the tamper-evident tournament audit log with your credentials.
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Team A Participant</label>
                <select
                  value={overrideTeamAId}
                  onChange={(e) => setOverrideTeamAId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Keep Current / Standings Assigned --</option>
                  {allTournamentTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Team B Participant</label>
                <select
                  value={overrideTeamBId}
                  onChange={(e) => setOverrideTeamBId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Keep Current / Standings Assigned --</option>
                  {allTournamentTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Mandatory Justification / Reason <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="State official justification for adjusting match participants (e.g. Disciplinary ruling, tie-break appeal, schedule conflict)..."
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setOverrideModalPairing(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveOverride}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-amber-900/30"
              >
                Apply Override with Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Unlock Modal */}
      {showUnlockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Unlock className="w-5 h-5 text-rose-400" />
                <h3 className="text-base font-bold text-white">
                  App Administrator Structure Unlock
                </h3>
              </div>
              <button
                onClick={() => setShowUnlockModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-200">
              Matches have already commenced for this tournament. Unlocking competition formula and pool
              structure should only be done for extraordinary administrative reasons.
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">
                Administrative Justification <span className="text-rose-400">*</span>
              </label>
              <textarea
                rows={3}
                value={unlockReason}
                onChange={(e) => setUnlockReason(e.target.value)}
                placeholder="Reason for unlocking competition structure in live tournament..."
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setShowUnlockModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveAdminUnlock}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-900/30"
              >
                Confirm Unlock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
