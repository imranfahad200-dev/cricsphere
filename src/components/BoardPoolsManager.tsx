import React, { useState, useEffect, useMemo } from 'react';
import {
  CricketBoard,
  TournamentTeam,
  BoardCompetition,
  BoardPool,
  UserAccount,
} from '../types';
import { boardService } from '../services/boardService';
import { cricketEngine } from '../services/cricketEngine';
import { BoardKnockoutRulesPanel } from './BoardKnockoutRulesPanel';
import { PoolTeamMiniStatsFlipper } from './PoolTeamMiniStatsFlipper';
import {
  Layers,
  Plus,
  Trash2,
  Edit2,
  Users,
  Shield,
  Search,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  X,
  Trophy,
  ArrowRight,
  Info,
  ChevronDown,
  Activity,
  ArrowUpDown,
  Lock,
} from 'lucide-react';

interface BoardPoolsManagerProps {
  boardId: string;
  board: CricketBoard;
  competitions: BoardCompetition[];
  teams: TournamentTeam[];
  user: UserAccount | null;
  isAuthorizedAdmin: boolean;
  initialCompetitionId?: string;
  embeddedInTournament?: boolean;
  onSelectTeam?: (teamId: string) => void;
  onScheduleMatch?: (competitionId: string, poolId?: string) => void;
}

export const BoardPoolsManager: React.FC<BoardPoolsManagerProps> = ({
  boardId,
  board,
  competitions,
  teams,
  user,
  isAuthorizedAdmin,
  initialCompetitionId,
  embeddedInTournament = false,
  onSelectTeam,
  onScheduleMatch,
}) => {
  // 1. Current Competition Selection
  const [selectedCompId, setSelectedCompId] = useState<string>(() => {
    if (initialCompetitionId && competitions.some((c) => c.id === initialCompetitionId)) {
      return initialCompetitionId;
    }
    return competitions[0]?.id || '';
  });

  // If parent selects a different tournament or current selection is invalid, sync it
  useEffect(() => {
    if (initialCompetitionId && competitions.some((c) => c.id === initialCompetitionId)) {
      setSelectedCompId(initialCompetitionId);
      return;
    }
    if (!competitions.some((c) => c.id === selectedCompId) && competitions.length > 0) {
      setSelectedCompId(competitions[0].id);
    }
  }, [competitions, selectedCompId, initialCompetitionId]);

  const currentCompetition = useMemo(() => {
    return competitions.find((c) => c.id === selectedCompId);
  }, [competitions, selectedCompId]);

  // View mode: Active Pools vs Trash (Deleted)
  const [viewTab, setViewTab] = useState<'active' | 'trash'>('active');

  // Pools state
  const [activePools, setActivePools] = useState<BoardPool[]>([]);
  const [deletedPools, setDeletedPools] = useState<BoardPool[]>([]);
  const [standingsTick, setStandingsTick] = useState(0);

  // Modals & Notifications
  const [isAddPoolOpen, setIsAddPoolOpen] = useState(false);
  const [editingPool, setEditingPool] = useState<BoardPool | null>(null);
  const [targetPoolForAddTeam, setTargetPoolForAddTeam] = useState<BoardPool | null>(null);
  const [confirmDeletePool, setConfirmDeletePool] = useState<BoardPool | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Form states for Add / Edit Pool
  const [poolNameInput, setPoolNameInput] = useState('');
  const [poolDisplayOrderInput, setPoolDisplayOrderInput] = useState<number>(1);
  const [poolQualifiersInput, setPoolQualifiersInput] = useState<number>(2);

  // Search filter for Add Team Modal
  const [searchTeamQuery, setSearchTeamQuery] = useState('');

  // Show / Hide Standings toggle
  const [showStandingsPreview, setShowStandingsPreview] = useState(false);

  // Load and refresh pools
  const refreshPools = () => {
    if (!selectedCompId) {
      setActivePools([]);
      setDeletedPools([]);
      return;
    }
    const all = boardService.getPoolsByCompetitionId(selectedCompId, true);
    setActivePools(all.filter((p) => p.status === 'ACTIVE'));
    setDeletedPools(all.filter((p) => p.status === 'DELETED'));
    setStandingsTick((v) => v + 1);
  };

  useEffect(() => {
    refreshPools();
    const unsub = boardService.subscribe(() => {
      refreshPools();
    });
    const unsubMatches = cricketEngine.subscribe(() => {
      refreshPools();
    });
    return () => {
      unsub();
      unsubMatches();
    };
  }, [selectedCompId, boardId]);

  // Apply single round-robin rule across existing pools when an authorized Admin/Official opens them
  useEffect(() => {
    if (!isAuthorizedAdmin || !user || !selectedCompId) return;
    const pools = boardService.getPoolsByCompetitionId(selectedCompId, false);
    let totalCreated = 0;
    pools.forEach((pool) => {
      if ((pool.teamIds || []).length >= 2) {
        try {
          const { created } = boardService.syncPoolRoundRobinFixtures(pool.id, user);
          totalCreated += created.length;
        } catch {
          // Ignore unauthorized or incomplete pool state silently
        }
      }
    });
    if (totalCreated > 0) {
      refreshPools();
      setNotification({
        type: 'success',
        text: `${totalCreated} missing pool ${totalCreated === 1 ? 'match' : 'matches'} auto-generated (1 match per team pair).`,
      });
    }
    try {
      const { createdMatches } = boardService.progressKnockoutBracket(selectedCompId, user);
      if (createdMatches.length > 0) {
        setNotification({
          type: 'success',
          text: `${createdMatches.length} next-round knockout ${createdMatches.length === 1 ? 'match' : 'matches'} auto-generated in Schedule.`,
        });
      }
    } catch {
      // Ignore if rules are not approved yet or user lacks authority
    }
  }, [selectedCompId, isAuthorizedAdmin, user?.id]);

  // Available teams for targetPool in current competition
  const availableTeamsForAdd = useMemo(() => {
    if (!selectedCompId || !targetPoolForAddTeam) return [];
    return boardService.getAvailableTeamsForCompetitionPool(
      boardId,
      selectedCompId,
      targetPoolForAddTeam.id
    );
  }, [boardId, selectedCompId, targetPoolForAddTeam, activePools]);

  const filteredAvailableTeams = useMemo(() => {
    if (!searchTeamQuery.trim()) return availableTeamsForAdd;
    const q = searchTeamQuery.toLowerCase().trim();
    return availableTeamsForAdd.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.shortName && t.shortName.toLowerCase().includes(q)) ||
        (t.clubName && t.clubName.toLowerCase().includes(q)) ||
        (t.location && t.location.toLowerCase().includes(q))
    );
  }, [availableTeamsForAdd, searchTeamQuery]);

  // Open Create Pool
  const handleOpenAddPool = () => {
    if (!isAuthorizedAdmin) {
      setNotification({
        type: 'error',
        text: 'Access Denied: Only App Admins or Board Officials can create pools.',
      });
      return;
    }
    const nextOrder = activePools.length + 1;
    const defaultLetter = String.fromCharCode(65 + activePools.length);
    setPoolNameInput(`Pool ${defaultLetter}`);
    setPoolDisplayOrderInput(nextOrder);
    setPoolQualifiersInput(2);
    setIsAddPoolOpen(true);
  };

  // Submit Create Pool
  const handleCreatePoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      boardService.createPool(
        boardId,
        selectedCompId,
        poolNameInput,
        poolDisplayOrderInput,
        user,
        poolQualifiersInput
      );
      setIsAddPoolOpen(false);
      setNotification({
        type: 'success',
        text: `Pool "${poolNameInput.trim()}" created successfully.`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to create pool.' });
    }
  };

  // Open Edit Pool
  const handleOpenEditPool = (pool: BoardPool) => {
    if (!isAuthorizedAdmin) return;
    setEditingPool(pool);
    setPoolNameInput(pool.poolName);
    setPoolDisplayOrderInput(pool.displayOrder);
    setPoolQualifiersInput(pool.qualifiersCount || 2);
  };

  // Submit Edit Pool
  const handleEditPoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingPool) return;
    try {
      boardService.updatePool(
        editingPool.id,
        {
          poolName: poolNameInput,
          displayOrder: poolDisplayOrderInput,
          qualifiersCount: poolQualifiersInput,
        },
        user
      );
      setEditingPool(null);
      setNotification({
        type: 'success',
        text: `Pool updated to "${poolNameInput.trim()}".`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to update pool.' });
    }
  };

  // Add Team to Pool (auto-generates single round-robin fixtures in Schedule)
  const handleAddTeam = (teamId: string) => {
    if (!user || !targetPoolForAddTeam) return;
    const target = targetPoolForAddTeam;
    try {
      const { createdMatches } = boardService.addTeamToPoolWithFixtures(target.id, teamId, user);
      const team = boardService.getTeamById(teamId);
      const createdNote =
        createdMatches.length > 0
          ? ` ${createdMatches.length} pool ${createdMatches.length === 1 ? 'match' : 'matches'} auto-scheduled.`
          : ' (1 match per pair rule active).';
      setNotification({
        type: 'success',
        text: `Added "${team?.name || 'Team'}" to ${target.poolName}.${createdNote}`,
      });
      refreshPools();
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to add team.' });
    }
  };

  // Manually trigger single round-robin sync for a pool
  const handleSyncPoolFixtures = (pool: BoardPool) => {
    if (!user) return;
    try {
      const { created } = boardService.syncPoolRoundRobinFixtures(pool.id, user);
      refreshPools();
      setNotification({
        type: 'info',
        text:
          created.length > 0
            ? `Generated ${created.length} missing ${created.length === 1 ? 'match' : 'matches'} for ${pool.poolName} in Schedule.`
            : `${pool.poolName} already has all unique round-robin matches (1 per team pair).`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to sync pool fixtures.' });
    }
  };

  // Remove Team from Pool
  const handleRemoveTeam = (poolId: string, teamId: string, teamName: string) => {
    if (!isAuthorizedAdmin) return;
    if (!user) return;
    try {
      boardService.removeTeamFromPool(poolId, teamId, user);
      setNotification({
        type: 'info',
        text: `Removed "${teamName}" from pool. Team is now available for other pools.`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to remove team.' });
    }
  };

  // Soft Delete Pool
  const handleDeletePool = (pool: BoardPool) => {
    if (!user) return;
    try {
      boardService.deletePool(pool.id, user);
      setConfirmDeletePool(null);
      setNotification({
        type: 'info',
        text: `Pool "${pool.poolName}" moved to Trash. It can be restored at any time.`,
      });
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to delete pool.' });
    }
  };

  // Restore Pool from Trash
  const handleRestorePool = (pool: BoardPool) => {
    if (!user) return;
    try {
      const result = boardService.restorePool(pool.id, user);
      let msg = `Restored "${result.pool.poolName}" with active team allocations.`;
      if (result.conflictingTeamNames.length > 0) {
        msg += ` Note: ${result.conflictingTeamNames.join(', ')} were already reassigned and excluded from this pool.`;
      }
      setNotification({ type: 'success', text: msg });
    } catch (err: any) {
      setNotification({ type: 'error', text: err.message || 'Failed to restore pool.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between gap-3 text-xs font-bold border animate-in slide-in-from-top duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
              : notification.type === 'error'
              ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
              : 'bg-sky-950/80 text-sky-300 border-sky-500/40'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
            {notification.type === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            {notification.type === 'info' && <Info className="w-4 h-4 flex-shrink-0" />}
            <span>{notification.text}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header Panel & Tournament Pool Controls */}
      <div className="bg-[var(--cs-surface)] border border-[var(--cs-border)] p-5 rounded-3xl space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/35 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                {embeddedInTournament ? 'Tournament Pools' : 'Board Pools'}
              </span>
              <span className="text-xs text-[var(--cs-text-muted)]">
                · Board: <span className="text-[var(--cs-text)] font-bold">{board.name}</span>
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[var(--cs-text)] tracking-tight">
              {embeddedInTournament && currentCompetition
                ? `${currentCompetition.name} — Pools & Teams`
                : 'Tournament Pools & Teams'}
            </h2>
            <p className="text-xs text-[var(--cs-text-secondary)] mt-1 max-w-2xl">
              Create or delete pools and add registered teams from{' '}
              <span className="text-[var(--cs-accent)] font-bold">{board.name}</span>. Each pool keeps its own matches and points table separate.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => setShowStandingsPreview(!showStandingsPreview)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
                showStandingsPreview
                  ? 'bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border-[var(--cs-accent)]/40'
                  : 'bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] border-[var(--cs-border-strong)] hover:text-[var(--cs-text)]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{showStandingsPreview ? 'Hide Standings' : 'Pool Standings & NRR'}</span>
            </button>

            {isAuthorizedAdmin && (
              <button
                onClick={handleOpenAddPool}
                disabled={!selectedCompId}
                className="px-4 py-2 bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] disabled:opacity-50 text-[var(--cs-accent-ink)] font-black text-xs rounded-xl shadow-sm flex items-center gap-2 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Pool</span>
              </button>
            )}
          </div>
        </div>

        {/* Tournament Selector (Hidden when already inside a selected tournament) */}
        {!embeddedInTournament && competitions.length === 0 ? (
          <div className="p-4 bg-[var(--cs-surface-inset)] rounded-2xl border border-[var(--cs-border)] text-xs text-[var(--cs-text-secondary)]">
            No tournaments created for this board yet. Create a tournament first to add pools and teams.
          </div>
        ) : (
          <div className="pt-3 border-t border-[var(--cs-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {!embeddedInTournament ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[var(--cs-text-secondary)] uppercase tracking-wider">
                  Select Tournament:
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                  {competitions.map((comp) => {
                    const isSelected = comp.id === selectedCompId;
                    const poolCount = boardService.getPoolsByCompetitionId(comp.id, false).length;
                    return (
                      <button
                        key={comp.id}
                        onClick={() => setSelectedCompId(comp.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] font-black shadow-sm'
                            : 'bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)] hover:text-[var(--cs-text)]'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>{comp.name}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black ${
                            isSelected ? 'bg-black/15 text-[var(--cs-accent-ink)]' : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-muted)]'
                          }`}
                        >
                          {poolCount} {poolCount === 1 ? 'Pool' : 'Pools'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-xs font-bold text-[var(--cs-text-secondary)]">
                Manage pools and registered teams for this tournament
              </div>
            )}

            {/* Active vs Trash Tab Toggle */}
            <div className="flex items-center gap-1.5 bg-[var(--cs-surface-inset)] p-1 rounded-xl border border-[var(--cs-border)] self-start sm:self-auto shrink-0">
              <button
                onClick={() => setViewTab('active')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewTab === 'active'
                    ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] font-black'
                    : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                }`}
              >
                <span>Active Pools</span>
                <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[10px] font-mono tabular-nums">
                  {activePools.length}
                </span>
              </button>
              <button
                onClick={() => setViewTab('trash')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewTab === 'trash'
                    ? 'bg-rose-600 text-white font-black'
                    : 'text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)]'
                }`}
              >
                <Trash2 className="w-3 h-3" />
                <span>Trash</span>
                {deletedPools.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-black/20 text-[10px] font-mono font-bold tabular-nums">
                    {deletedPools.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Selected Competition Summary */}
      {currentCompetition && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-xs text-[var(--cs-text-secondary)]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[var(--cs-text)] font-extrabold">{currentCompetition.name}</span>
            <span>·</span>
            <span className="px-2 py-0.5 rounded bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/30 text-[10px] font-black uppercase">
              {currentCompetition.type}
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--cs-surface-inset)] text-[var(--cs-text)] text-[10px] font-mono font-bold">
              {currentCompetition.format} ({currentCompetition.totalOvers} ov)
            </span>
            <span className="text-[var(--cs-text-muted)]">
              Season: {currentCompetition.season} · Ball: {currentCompetition.ballType}
            </span>
          </div>

          <div className="text-[11px] text-[var(--cs-text-secondary)]">
            Assigned Teams:{' '}
            <span className="text-[var(--cs-accent)] font-bold font-mono tabular-nums">
              {activePools.reduce((acc, p) => acc + p.teamIds.length, 0)}
            </span>{' '}
            / {teams.filter((t) => t.status === 'ACTIVE').length} Active Board Teams
          </div>
        </div>
      )}

      {/* VIEW TAB 1: ACTIVE POOLS */}
      {viewTab === 'active' && (
        <div className="space-y-6">
          {activePools.length === 0 ? (
            <div className="p-12 text-center bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl space-y-3">
              <Layers className="w-12 h-12 text-[var(--cs-text-muted)] mx-auto" />
              <h3 className="text-base font-extrabold text-[var(--cs-text)]">No Active Pools Configured</h3>
              <p className="text-xs text-[var(--cs-text-secondary)] max-w-md mx-auto">
                No pools have been created for this tournament yet. Click "Add Pool" to
                create Pool A, Pool B, etc., and add registered teams from {board.name}.
              </p>
              {isAuthorizedAdmin && (
                <button
                  onClick={handleOpenAddPool}
                  className="mt-2 px-4 py-2 bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-black rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First Pool</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {activePools.map((pool) => {
                const poolTeams = pool.teamIds
                  .map((tId) => boardService.getTeamById(tId))
                  .filter((t): t is TournamentTeam => !!t);

                // Compute live standings strictly from this pool's completed matches
                const poolStandings =
                  standingsTick >= 0 && selectedCompId
                    ? boardService.getPoolStandings(boardId, selectedCompId, pool.id)
                    : [];
                const statsByTeamId = new Map(
                  poolStandings.map((row, sIdx) => [
                    row.teamId,
                    { ...row, position: sIdx + 1 },
                  ])
                );

                return (
                  <div
                    key={pool.id}
                    className="bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl p-5 flex flex-col justify-between space-y-4 shadow-sm hover:border-[var(--cs-border-strong)] transition"
                  >
                    {/* Pool Card Header */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between pb-3 border-b border-[var(--cs-border)]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[var(--cs-accent)]/15 border border-[var(--cs-accent)]/35 flex items-center justify-center text-[var(--cs-accent)] font-black text-sm">
                            {pool.poolName.slice(-1) || 'P'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-black text-[var(--cs-text)]">{pool.poolName}</h3>
                              <span className="px-2 py-0.5 rounded bg-[var(--cs-surface-inset)] text-[10px] font-mono text-[var(--cs-text-muted)]">
                                Order: {pool.displayOrder}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--cs-text-muted)]">
                              Top {pool.qualifiersCount || 2} qualify for knockout stage
                            </p>
                          </div>
                        </div>

                        {/* Top Action Buttons */}
                        <div className="flex items-center gap-1">
                          <span className="px-2.5 py-1 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-xs font-bold text-[var(--cs-text)]">
                            {pool.teamIds.length} {pool.teamIds.length === 1 ? 'Team' : 'Teams'}
                          </span>

                          {isAuthorizedAdmin && (
                            <>
                              <button
                                onClick={() => handleOpenEditPool(pool)}
                                title="Edit Pool Details"
                                className="p-2 rounded-xl text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)] transition cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setConfirmDeletePool(pool)}
                                title="Soft Delete Pool (Trash)"
                                className="p-2 rounded-xl text-[var(--cs-text-muted)] hover:text-rose-500 hover:bg-rose-500/12 transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Team List inside Pool Card */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[var(--cs-text-muted)] uppercase tracking-wider px-1">
                          <span>Allocated Teams</span>
                          <span>Club / Status</span>
                        </div>

                        {poolTeams.length === 0 ? (
                          <div className="p-6 text-center bg-[var(--cs-surface-inset)] rounded-2xl border border-dashed border-[var(--cs-border-strong)] text-xs text-[var(--cs-text-muted)]">
                            No teams assigned to this pool yet. Click Add Team below.
                          </div>
                        ) : (
                          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                            {poolTeams.map((team, idx) => {
                              const teamStats = statsByTeamId.get(team.id);
                              const hasPlayed = Boolean(teamStats && teamStats.played > 0);

                              return (
                                <div
                                  key={team.id}
                                  className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] hover:border-[var(--cs-border-strong)] transition"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span className="text-[11px] font-mono tabular-nums text-[var(--cs-text-muted)] w-4 shrink-0">
                                      {idx + 1}.
                                    </span>
                                    {team.logo ? (
                                      <img
                                        src={team.logo}
                                        alt={team.name}
                                        className="w-8 h-8 rounded-lg object-cover border border-[var(--cs-border)] shrink-0"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 rounded-lg bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] font-black text-xs flex items-center justify-center border border-[var(--cs-accent)]/30 shrink-0">
                                        {team.shortName?.slice(0, 2) || team.name.slice(0, 2)}
                                      </div>
                                    )}

                                    <div className="min-w-0">
                                      {hasPlayed && teamStats && (
                                        <PoolTeamMiniStatsFlipper
                                          stats={{
                                            position: teamStats.position,
                                            qualifiersCount: pool.qualifiersCount || 2,
                                            played: teamStats.played,
                                            won: teamStats.won,
                                            lost: teamStats.lost,
                                            tied: teamStats.tied,
                                            noResult: teamStats.noResult,
                                            points: teamStats.points,
                                            netRunRate: teamStats.netRunRate,
                                          }}
                                          staggerIndex={idx}
                                        />
                                      )}
                                      <button
                                        onClick={() => onSelectTeam && onSelectTeam(team.id)}
                                        className="text-xs font-extrabold text-[var(--cs-text)] hover:text-[var(--cs-accent)] transition text-left block truncate max-w-full cursor-pointer"
                                      >
                                        {team.name}
                                      </button>
                                      <div className="flex items-center gap-1.5 text-[10px] text-[var(--cs-text-muted)]">
                                        <span className="font-mono text-[var(--cs-text-secondary)] font-bold">
                                          {team.shortName || 'TM'}
                                        </span>
                                        {team.location && <span>· {team.location}</span>}
                                      </div>
                                    </div>
                                  </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-[var(--cs-text-muted)] max-w-[110px] truncate hidden sm:inline">
                                    {team.clubName || 'Club'}
                                  </span>

                                  {isAuthorizedAdmin && (
                                    <button
                                      onClick={() =>
                                        handleRemoveTeam(pool.id, team.id, team.name)
                                      }
                                      title="Remove team from pool"
                                      className="p-1.5 rounded-lg text-[var(--cs-text-muted)] hover:text-rose-500 hover:bg-rose-500/12 transition cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Schedule Pool Match & Add Team */}
                    {(() => {
                      const poolMatchCount = cricketEngine.getPoolMatches(
                        selectedCompId,
                        pool.id,
                        pool.teamIds
                      ).length;
                      const expectedCount = boardService.getExpectedPoolMatchCount(
                        (pool.teamIds || []).length
                      );
                      const hasMissing =
                        expectedCount > 0 && poolMatchCount < expectedCount;

                      return (
                        <div className="pt-3 border-t border-[var(--cs-border)] flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[11px] font-mono tabular-nums text-[var(--cs-text-muted)]">
                            {expectedCount > 0
                              ? `${poolMatchCount}/${expectedCount} Matches · 1 per pair`
                              : `${poolMatchCount} Pool Matches`}
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            {isAuthorizedAdmin && hasMissing && (
                              <button
                                type="button"
                                onClick={() => handleSyncPoolFixtures(pool)}
                                className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-500/35 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Sync Fixtures</span>
                              </button>
                            )}

                            {onScheduleMatch && selectedCompId && !hasMissing && expectedCount === 0 && (
                              <button
                                type="button"
                                onClick={() => onScheduleMatch(selectedCompId, pool.id)}
                                className="px-3 py-1.5 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-extrabold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Schedule Match</span>
                              </button>
                            )}

                            {onScheduleMatch && selectedCompId && expectedCount > 0 && (
                              <button
                                type="button"
                                onClick={() => onScheduleMatch(selectedCompId, pool.id)}
                                className="px-3 py-1.5 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] text-[var(--cs-text)] border border-[var(--cs-border-strong)] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <ArrowRight className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                                <span>Open Schedule</span>
                              </button>
                            )}

                            {isAuthorizedAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTargetPoolForAddTeam(pool);
                                  setSearchTeamQuery('');
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] text-[var(--cs-accent)] font-bold text-xs flex items-center gap-1.5 border border-[var(--cs-accent)]/35 transition cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Team</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}

          {/* KNOCKOUT STAGE RULES & AUTO-PROGRESSION */}
          {selectedCompId && activePools.length >= 2 && (
            <BoardKnockoutRulesPanel
              competitionId={selectedCompId}
              user={user}
              canEditRules={isAuthorizedAdmin}
              onOpenSchedule={
                onScheduleMatch ? () => onScheduleMatch(selectedCompId) : undefined
              }
            />
          )}

          {/* STANDINGS & NRR PREVIEW (intra-pool tables) */}
          {showStandingsPreview && activePools.length > 0 && selectedCompId && (
            <div className="p-6 bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl space-y-5 shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--cs-border)]">
                <div>
                  <h3 className="text-base font-extrabold text-[var(--cs-text)] flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[var(--cs-accent)]" />
                    <span>Live Pool Standings & Net Run Rate</span>
                  </h3>
                  <p className="text-xs text-[var(--cs-text-secondary)]">
                    Official standings calculated strictly from each pool's own matches
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {activePools.map((pool) => {
                  const poolStandings = boardService.getPoolStandings(boardId, selectedCompId, pool.id);
                  const qualifyingSpots = pool.qualifiersCount || 2;

                  return (
                    <div
                      key={pool.id}
                      className="p-4 rounded-2xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] space-y-3 text-[var(--cs-text)]"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[var(--cs-border)]">
                        <div>
                          <h4 className="text-sm font-extrabold text-[var(--cs-text)]">{pool.poolName}</h4>
                          <p className="text-[11px] text-[var(--cs-text-muted)]">
                            Top {qualifyingSpots} qualify for knockouts
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[var(--cs-surface-inset)] text-[10px] font-bold text-[var(--cs-text-secondary)]">
                          {poolStandings.length} Teams
                        </span>
                      </div>

                      {poolStandings.length === 0 ? (
                        <p className="text-xs text-[var(--cs-text-muted)] py-3 text-center">
                          No match results recorded yet for teams in this pool.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs text-[var(--cs-text)]">
                            <thead>
                              <tr className="border-b border-[var(--cs-border)] text-[10px] font-bold uppercase tracking-wider text-[var(--cs-text-muted)] bg-[var(--cs-surface-inset)]">
                                <th className="py-2 px-2.5">#</th>
                                <th className="py-2 px-2.5">Team</th>
                                <th className="py-2 px-1.5 text-center">P</th>
                                <th className="py-2 px-1.5 text-center">W</th>
                                <th className="py-2 px-1.5 text-center">L</th>
                                <th className="py-2 px-2 text-center font-bold text-[var(--cs-accent)]">Pts</th>
                                <th className="py-2 px-2 text-right">NRR</th>
                                <th className="py-2 px-1.5 text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--cs-border)]">
                              {poolStandings.map((row, idx) => {
                                const isQualified = idx < qualifyingSpots;
                                return (
                                  <tr
                                    key={row.teamId}
                                    className={`hover:bg-[var(--cs-surface-inset)] transition ${
                                      isQualified ? 'bg-[var(--cs-accent)]/6' : ''
                                    }`}
                                  >
                                    <td className="py-2 px-2.5 font-mono tabular-nums font-bold text-[var(--cs-text-muted)]">{idx + 1}</td>
                                    <td className="py-2 px-2.5 font-bold whitespace-nowrap">
                                      <span>{row.shortName || row.teamName}</span>
                                    </td>
                                    <td className="py-2 px-1.5 text-center font-mono tabular-nums text-[var(--cs-text-secondary)]">{row.played}</td>
                                    <td className="py-2 px-1.5 text-center font-mono tabular-nums font-bold text-[var(--cs-accent)]">
                                      {row.won}
                                    </td>
                                    <td className="py-2 px-1.5 text-center font-mono tabular-nums text-rose-500">{row.lost}</td>
                                    <td className="py-2 px-2 text-center font-mono tabular-nums font-black text-[var(--cs-accent)] bg-[var(--cs-accent)]/8">
                                      {row.points}
                                    </td>
                                    <td className="py-2 px-2 text-right font-mono tabular-nums font-bold text-[var(--cs-text)]">
                                      {row.netRunRate > 0 ? `+${row.netRunRate}` : row.netRunRate}
                                    </td>
                                    <td className="py-2 px-1.5 text-center">
                                      {isQualified ? (
                                        <span className="px-1.5 py-0.5 rounded bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/35 text-[10px] font-black">
                                          Q
                                        </span>
                                      ) : (
                                        <span className="text-[var(--cs-text-muted)] text-[10px]">—</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW TAB 2: TRASH / DELETED POOLS (SOFT DELETE RECOVERY) */}
      {viewTab === 'trash' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--cs-surface)] border border-[var(--cs-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--cs-text-secondary)]">
              <RotateCcw className="w-4 h-4 text-[var(--cs-accent)] shrink-0" />
              <span>
                <strong className="text-[var(--cs-text)]">Soft Delete Recovery:</strong> Deleted pools are preserved in the trash with
                their historical configuration. Restoring a pool safely re-links its valid team
                allocations without corrupting historical match or score data.
              </span>
            </div>
          </div>

          {deletedPools.length === 0 ? (
            <div className="p-12 text-center bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl space-y-2">
              <Trash2 className="w-10 h-10 text-[var(--cs-text-muted)] mx-auto" />
              <h4 className="text-sm font-extrabold text-[var(--cs-text)]">Trash is Empty</h4>
              <p className="text-xs text-[var(--cs-text-secondary)]">
                There are currently no deleted pools for this tournament.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {deletedPools.map((pool) => {
                const teamNames = pool.teamIds
                  .map((id) => boardService.getTeamById(id)?.name || id)
                  .join(', ');

                return (
                  <div
                    key={pool.id}
                    className="p-5 rounded-2xl bg-[var(--cs-surface)] border border-[var(--cs-border)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-[var(--cs-text)] line-through">
                            {pool.poolName}
                          </h4>
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 border border-rose-500/35 text-[10px] font-black uppercase">
                            DELETED
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--cs-text-muted)]">
                          Deleted on: {pool.deletedAt ? new Date(pool.deletedAt).toLocaleString() : 'N/A'}
                        </p>
                      </div>

                      {isAuthorizedAdmin && (
                        <button
                          onClick={() => handleRestorePool(pool)}
                          className="px-3.5 py-1.5 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-black text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore Pool</span>
                        </button>
                      )}
                    </div>

                    <div className="text-xs text-[var(--cs-text-secondary)] bg-[var(--cs-surface-inset)] p-2.5 rounded-xl border border-[var(--cs-border)]">
                      <span className="font-bold text-[var(--cs-text)] block mb-1">
                        Previous Team Allocations ({pool.teamIds.length}):
                      </span>
                      <p className="text-[11px] text-[var(--cs-text-muted)] truncate">
                        {teamNames || 'No teams were allocated'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD TEAM TO POOL (SEARCHABLE & BOARD-FILTERED) */}
      {targetPoolForAddTeam && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl w-full max-w-xl p-6 space-y-5 shadow-2xl text-[var(--cs-text)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--cs-border)]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] text-[10px] font-black uppercase">
                    Board Team Selector
                  </span>
                  <span className="text-xs text-[var(--cs-text-muted)] font-mono">
                    {board.name}
                  </span>
                </div>
                <h3 className="text-lg font-black text-[var(--cs-text)] mt-1">
                  Add Team to {targetPoolForAddTeam.poolName}
                </h3>
              </div>
              <button
                onClick={() => setTargetPoolForAddTeam(null)}
                className="p-1.5 rounded-xl text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Strict Rules Notice */}
            <div className="p-3 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] space-y-1 text-xs text-[var(--cs-text-secondary)]">
              <div className="flex items-center gap-1.5 font-bold text-[var(--cs-accent)]">
                <Shield className="w-3.5 h-3.5" />
                <span>Eligibility & Allocation Enforcement</span>
              </div>
              <ul className="text-[11px] text-[var(--cs-text-secondary)] list-disc list-inside space-y-0.5">
                <li>
                  Showing <strong>ONLY</strong> teams registered under{' '}
                  <span className="text-[var(--cs-text)] font-bold">{board.name}</span>.
                </li>
                <li>
                  Teams already assigned to any other pool in this tournament are{' '}
                  <strong>strictly excluded</strong>.
                </li>
              </ul>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-[var(--cs-text-muted)]" />
              <input
                type="text"
                value={searchTeamQuery}
                onChange={(e) => setSearchTeamQuery(e.target.value)}
                placeholder="Search eligible board teams by name, short code, or club..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] text-xs placeholder:text-[var(--cs-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
              />
            </div>

            {/* Available Teams List */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredAvailableTeams.length === 0 ? (
                <div className="p-8 text-center bg-[var(--cs-surface-inset)] rounded-2xl border border-[var(--cs-border)] space-y-2">
                  <Users className="w-8 h-8 text-[var(--cs-text-muted)] mx-auto" />
                  <p className="text-xs font-bold text-[var(--cs-text)]">No Eligible Teams Available</p>
                  <p className="text-[11px] text-[var(--cs-text-secondary)] max-w-xs mx-auto">
                    {searchTeamQuery
                      ? 'No teams match your search criteria.'
                      : `All active teams registered under ${board.name} are already assigned to other pools, or no active registered teams exist.`}
                  </p>
                </div>
              ) : (
                filteredAvailableTeams.map((team) => (
                  <div
                    key={team.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] hover:border-[var(--cs-border-strong)] transition"
                  >
                    <div className="flex items-center gap-3">
                      {team.logo ? (
                        <img
                          src={team.logo}
                          alt={team.name}
                          className="w-8 h-8 rounded-xl object-cover border border-[var(--cs-border)]"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-xl bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] font-black text-xs flex items-center justify-center border border-[var(--cs-accent)]/30">
                          {team.shortName?.slice(0, 2) || team.name.slice(0, 2)}
                        </div>
                      )}

                      <div>
                        <span className="text-xs font-extrabold text-[var(--cs-text)] block">{team.name}</span>
                        <span className="text-[10px] text-[var(--cs-text-muted)]">
                          {team.shortName} · {team.clubName || team.location || 'Board Team'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAddTeam(team.id)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-black text-xs flex items-center gap-1 shadow-sm transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Pool</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-[var(--cs-border)] flex justify-end">
              <button
                onClick={() => setTargetPoolForAddTeam(null)}
                className="px-4 py-2 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD POOL MODAL */}
      {isAddPoolOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePoolSubmit}
            className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-[var(--cs-text)]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--cs-border)]">
              <h3 className="text-lg font-black text-[var(--cs-text)] flex items-center gap-2">
                <Plus className="w-5 h-5 text-[var(--cs-accent)]" />
                <span>Add New Pool</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddPoolOpen(false)}
                className="p-1.5 rounded-xl text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--cs-text-secondary)] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Pool / Group Name *
                </label>
                <input
                  type="text"
                  required
                  value={poolNameInput}
                  onChange={(e) => setPoolNameInput(e.target.value)}
                  placeholder="e.g. Pool A, Group 1, Red Zone"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-bold focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--cs-text-secondary)] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={poolDisplayOrderInput}
                    onChange={(e) => setPoolDisplayOrderInput(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--cs-text-secondary)] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Qualifying Spots
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={poolQualifiersInput}
                    onChange={(e) => setPoolQualifiersInput(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[11px] text-[var(--cs-text-secondary)] space-y-1">
                <span className="text-[var(--cs-text)] font-bold block">Tournament Target:</span>
                <span className="text-[var(--cs-accent)] font-bold">
                  {currentCompetition?.name || 'Selected Tournament'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--cs-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddPoolOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-black text-xs shadow-sm cursor-pointer"
              >
                Create Pool
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: EDIT POOL MODAL */}
      {editingPool && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleEditPoolSubmit}
            className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-[var(--cs-text)]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--cs-border)]">
              <h3 className="text-lg font-black text-[var(--cs-text)] flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-[var(--cs-accent)]" />
                <span>Edit {editingPool.poolName}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingPool(null)}
                className="p-1.5 rounded-xl text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--cs-text-secondary)] font-bold mb-1 uppercase tracking-wider text-[10px]">
                  Pool Name *
                </label>
                <input
                  type="text"
                  required
                  value={poolNameInput}
                  onChange={(e) => setPoolNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-bold focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--cs-text-secondary)] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={poolDisplayOrderInput}
                    onChange={(e) => setPoolDisplayOrderInput(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--cs-text-secondary)] font-bold mb-1 uppercase tracking-wider text-[10px]">
                    Qualifiers Count
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={poolQualifiersInput}
                    onChange={(e) => setPoolQualifiersInput(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--cs-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPool(null)}
                className="px-4 py-2 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-black text-xs shadow-sm cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: CONFIRM SOFT DELETE POOL */}
      {confirmDeletePool && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-[var(--cs-text)]">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/12 border border-rose-500/30 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-[var(--cs-text)]">Move Pool to Trash?</h3>
                <p className="text-xs text-[var(--cs-text-secondary)]">Safe Soft Delete</p>
              </div>
            </div>

            <p className="text-xs text-[var(--cs-text-secondary)]">
              Are you sure you want to delete{' '}
              <strong className="text-[var(--cs-text)]">"{confirmDeletePool.poolName}"</strong>? This pool and its
              allocated teams will be moved to the Trash. You can restore it at any time.
            </p>

            <div className="p-3 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[11px] text-[var(--cs-text-secondary)]">
              <span className="font-bold text-[var(--cs-text)]">Historical Protection:</span> No match
              records or tournament points will be destroyed.
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeletePool(null)}
                className="px-4 py-2 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeletePool(confirmDeletePool)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-sm cursor-pointer"
              >
                Move to Trash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
