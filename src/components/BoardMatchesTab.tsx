import React, { useEffect, useMemo, useState } from 'react';
import { BoardCompetition, BoardPool, CricketBoard, CricketMatch } from '../types';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Layers,
  Lock,
  MapPin,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { authService } from '../services/authService';
import { boardService } from '../services/boardService';
import {
  canDeleteMatch,
  canManageMatch,
  cricketEngine,
  isMatchCompleted,
} from '../services/cricketEngine';
import { EditMatchModal } from './matches/EditMatchModal';
import { ShareMatchModal } from './ShareMatchModal';

interface BoardMatchesTabProps {
  matches: CricketMatch[];
  board: CricketBoard;
  competitions: BoardCompetition[];
  pools?: BoardPool[];
  isAuthorizedAdmin?: boolean;
  canManageMatches?: boolean;
  canScoreMatches?: boolean;
  onOpenScoring?: (matchId: string) => void;
  onOpenScorecard?: (match: CricketMatch) => void;
  onScheduleMatch: () => void;
  onScheduleMatchForPool?: (competitionId?: string, poolId?: string) => void;
}

/**
 * Parses a match's date + time into a comparable timestamp (ms).
 * Matches without a valid date sort after dated matches.
 */
function getMatchDateTimeSortKey(m: CricketMatch): number {
  const rawDate = String(m.scheduledDate || m.date || '').trim();
  const rawTime = String(m.scheduledTime || m.time || '').trim();
  if (!rawDate) return Number.MAX_SAFE_INTEGER;

  let year = 9999;
  let month = 12;
  let day = 31;
  const iso = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) return Number.MAX_SAFE_INTEGER;
    year = parsed.getFullYear();
    month = parsed.getMonth() + 1;
    day = parsed.getDate();
  }

  let hours = 23;
  let minutes = 59;
  if (rawTime) {
    const t12 = rawTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    const t24 = rawTime.match(/(\d{1,2}):(\d{2})/);
    if (t12) {
      hours = Number(t12[1]) % 12;
      if (t12[3].toUpperCase() === 'PM') hours += 12;
      minutes = Number(t12[2]);
    } else if (t24) {
      hours = Math.min(23, Math.max(0, Number(t24[1])));
      minutes = Math.min(59, Math.max(0, Number(t24[2])));
    }
  }

  return new Date(year, month - 1, day, hours, minutes, 0, 0).getTime();
}

export const BoardMatchesTab: React.FC<BoardMatchesTabProps> = ({
  matches,
  board,
  competitions,
  pools: propPools,
  isAuthorizedAdmin = false,
  canManageMatches = false,
  canScoreMatches,
  onOpenScoring,
  onOpenScorecard,
  onScheduleMatch,
  onScheduleMatchForPool,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'FIXTURE' | 'COMPLETED'>('ALL');
  const [compFilter, setCompFilter] = useState<string>('ALL');
  const [poolFilter, setPoolFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'ORDER' | 'DATETIME'>('ORDER');
  const [editingMatch, setEditingMatch] = useState<CricketMatch | null>(null);
  const [sharingMatch, setSharingMatch] = useState<CricketMatch | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentUser = authService.getUser();
  const canScheduleOrScore = isAuthorizedAdmin || canManageMatches;
  const allowScoring = isAuthorizedAdmin || (canScoreMatches ?? canManageMatches);
  const canRemoveMatch = isAuthorizedAdmin && canDeleteMatch(currentUser);

  const allPools = useMemo(() => {
    const source = propPools || boardService.getPoolsByBoardId(board.id, false);
    return source.filter((p) => p.status === 'ACTIVE');
  }, [propPools, board.id, matches.length]);

  const availablePoolsForFilter = useMemo(() => {
    if (compFilter === 'ALL') return allPools;
    return allPools.filter((p) => p.competitionId === compFilter);
  }, [allPools, compFilter]);

  const poolLookup = useMemo(() => {
    const map = new Map<string, BoardPool>();
    allPools.forEach((p) => map.set(p.id, p));
    return map;
  }, [allPools]);

  const resolveMatchPool = (m: CricketMatch): BoardPool | null => {
    if (m.poolId && poolLookup.has(m.poolId)) {
      return poolLookup.get(m.poolId)!;
    }
    if (m.competitionId) {
      const compPools = allPools.filter((p) => p.competitionId === m.competitionId);
      const inferred = compPools.find(
        (p) =>
          p.teamIds.includes(m.teamA.teamId) &&
          p.teamIds.includes(m.teamB.teamId)
      );
      if (inferred) return inferred;
    }
    return null;
  };

  const showFeedback = (text: string, ms = 3000) => {
    setFeedback(text);
    window.setTimeout(() => setFeedback(null), ms);
  };

  // Enforce single round-robin fixtures across existing pools for authorized Admin/Officials
  useEffect(() => {
    if (!canScheduleOrScore || !currentUser || allPools.length === 0) return;
    let totalCreated = 0;
    allPools.forEach((pool) => {
      if ((pool.teamIds || []).length >= 2) {
        try {
          const { created } = boardService.syncPoolRoundRobinFixtures(pool.id, currentUser);
          totalCreated += created.length;
        } catch {
          // Ignore unauthorized or incomplete pool state silently
        }
      }
    });
    if (totalCreated > 0) {
      showFeedback(
        `${totalCreated} pool ${totalCreated === 1 ? 'match' : 'matches'} auto-generated (1 match per team pair).`
      );
    }

    let totalKnockoutCreated = 0;
    competitions.forEach((comp) => {
      try {
        const { createdMatches } = boardService.progressKnockoutBracket(comp.id, currentUser);
        totalKnockoutCreated += createdMatches.length;
      } catch {
        // Ignore if rules are not approved yet
      }
    });
    if (totalKnockoutCreated > 0) {
      showFeedback(
        `${totalKnockoutCreated} next-round knockout ${totalKnockoutCreated === 1 ? 'match' : 'matches'} auto-generated.`
      );
    }
  }, [allPools.length, competitions.length, matches.filter((m) => m.status === 'Completed').length, canScheduleOrScore, currentUser?.id]);

  // Unified sorting: respects manual saved order or chronological date & time
  const compareByDateTime = (a: CricketMatch, b: CricketMatch) => {
    const dtA = getMatchDateTimeSortKey(a);
    const dtB = getMatchDateTimeSortKey(b);
    if (dtA !== dtB) return dtA - dtB;
    const ordA = a.matchOrder ?? a.matchNumber ?? Number.MAX_SAFE_INTEGER;
    const ordB = b.matchOrder ?? b.matchNumber ?? Number.MAX_SAFE_INTEGER;
    if (ordA !== ordB) return ordA - ordB;
    return String(a.id).localeCompare(String(b.id));
  };

  const compareBySavedOrder = (a: CricketMatch, b: CricketMatch) => {
    const ordA = a.matchOrder ?? a.matchNumber;
    const ordB = b.matchOrder ?? b.matchNumber;
    if (ordA !== undefined && ordB !== undefined && ordA !== ordB) {
      return ordA - ordB;
    }
    if (ordA !== undefined && ordB === undefined) return -1;
    if (ordA === undefined && ordB !== undefined) return 1;
    return compareByDateTime(a, b);
  };

  const sortMatchesList = (list: CricketMatch[], mode: 'ORDER' | 'DATETIME' = sortMode) =>
    [...list].sort(mode === 'DATETIME' ? compareByDateTime : compareBySavedOrder);

  // Full board match list in active sort order (used as the authoritative order when reordering)
  const orderedMatches = useMemo(() => sortMatchesList(matches, sortMode), [matches, sortMode]);

  const filteredMatches = useMemo(() => {
    return orderedMatches.filter((m) => {
      if (statusFilter === 'LIVE' && m.status !== 'Live' && m.status !== 'Innings Break') return false;
      if (statusFilter === 'FIXTURE' && m.status !== 'Fixture') return false;
      if (statusFilter === 'COMPLETED' && m.status !== 'Completed') return false;

      if (compFilter !== 'ALL' && m.competitionId !== compFilter) return false;

      if (poolFilter !== 'ALL') {
        const resolved = resolveMatchPool(m);
        if (poolFilter === 'UNASSIGNED') {
          if (resolved || m.poolId) return false;
        } else if (m.poolId !== poolFilter && resolved?.id !== poolFilter) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchText = `${m.teamA.teamName} ${m.teamB.teamName} ${m.venue || ''} ${m.competitionName || ''} ${m.poolName || ''}`.toLowerCase();
        if (!matchText.includes(q)) return false;
      }

      return true;
    });
  }, [orderedMatches, statusFilter, compFilter, poolFilter, searchQuery]);

  // Check if any pool is missing single round-robin fixtures
  const missingFixturesPools = useMemo(() => {
    return availablePoolsForFilter.filter((pool) => {
      const expected = boardService.getExpectedPoolMatchCount((pool.teamIds || []).length);
      if (expected <= 0) return false;
      const actual = cricketEngine.getPoolMatches(pool.competitionId, pool.id, pool.teamIds).length;
      return actual < expected;
    });
  }, [availablePoolsForFilter, matches.length]);

  // Can easily reorder whenever user is Admin/Official and viewing full unfiltered or pool/comp list
  const canReorderList = Boolean(
    canScheduleOrScore &&
      !searchQuery.trim() &&
      filteredMatches.length > 1
  );

  // Move match up/down or jump directly to target 1-based position within the visible single list
  const handleMoveToPosition = (matchId: string, newIndexZeroBased: number) => {
    if (!canScheduleOrScore || !currentUser) return;
    const currentIndex = filteredMatches.findIndex((m) => m.id === matchId);
    if (currentIndex === -1) return;
    const boundedTarget = Math.max(0, Math.min(filteredMatches.length - 1, newIndexZeroBased));
    if (boundedTarget === currentIndex) return;

    // Build updated full sequence preserving matches outside current filter
    const visibleIds = filteredMatches.map((m) => m.id);
    const [movedId] = visibleIds.splice(currentIndex, 1);
    visibleIds.splice(boundedTarget, 0, movedId);

    const visibleSet = new Set(visibleIds);
    let cursor = 0;
    const nextFullIds = orderedMatches.map((m) =>
      visibleSet.has(m.id) ? visibleIds[cursor++] : m.id
    );

    try {
      setSortMode('ORDER');
      cricketEngine.reorderPoolMatches(nextFullIds, currentUser);
      showFeedback(`Match moved to #${boundedTarget + 1}.`, 2200);
    } catch (err: any) {
      showFeedback(err?.message || 'Unable to reorder matches.');
    }
  };

  // Sort the entire match list chronologically by Date & Time and persist the order to the server
  const handleSortByDateTime = (silent = false) => {
    setSortMode('DATETIME');
    if (!canScheduleOrScore || !currentUser) {
      if (!silent) showFeedback('Sorted by date and time.', 2200);
      return;
    }
    const sortedIds = sortMatchesList(matches, 'DATETIME').map((m) => m.id);
    if (sortedIds.length > 0) {
      try {
        cricketEngine.reorderPoolMatches(sortedIds, currentUser);
        if (!silent) showFeedback('List sorted by date and time and saved.', 2600);
      } catch {
        if (!silent) showFeedback('Sorted by date and time.', 2200);
      }
    }
  };

  const handleSyncAllMissing = () => {
    if (!canScheduleOrScore || !currentUser) return;
    let totalCreated = 0;
    missingFixturesPools.forEach((pool) => {
      try {
        const { created } = boardService.syncPoolRoundRobinFixtures(pool.id, currentUser);
        totalCreated += created.length;
      } catch {
        // Skip safely
      }
    });
    showFeedback(
      totalCreated > 0
        ? `Generated ${totalCreated} missing pool ${totalCreated === 1 ? 'match' : 'matches'}.`
        : 'All pool matches are already complete.'
    );
  };

  const handleDelete = (match: CricketMatch) => {
    try {
      cricketEngine.deleteMatch(match.id, currentUser);
      setConfirmDeleteId(null);
      showFeedback('Match deleted successfully.');
    } catch (err: any) {
      setConfirmDeleteId(null);
      showFeedback(err?.message || 'Unable to delete match.', 3500);
    }
  };

  const liveMatchesCount = matches.filter((m) => m.status === 'Live' || m.status === 'Innings Break').length;
  const fixtureCount = matches.filter((m) => m.status === 'Fixture').length;
  const completedCount = matches.filter((m) => m.status === 'Completed').length;

  const statusTabCls = (active: boolean) =>
    active
      ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] font-extrabold shadow-sm'
      : 'bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)] hover:text-[var(--cs-text)] hover:border-[var(--cs-border-strong)] font-bold';

  const filterSelectCls =
    'w-full px-3 py-2 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-xs font-semibold text-[var(--cs-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]';

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Control Bar */}
      <div className="bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs transition cursor-pointer ${statusTabCls(
                statusFilter === 'ALL'
              )}`}
            >
              All ({matches.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('LIVE')}
              className={`px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 transition cursor-pointer ${
                statusFilter === 'LIVE'
                  ? 'bg-rose-600 text-white font-extrabold shadow-sm'
                  : 'bg-[var(--cs-surface-2)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)] hover:text-[var(--cs-text)] font-bold'
              }`}
            >
              <Radio className="w-3 h-3" />
              <span>Live ({liveMatchesCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('FIXTURE')}
              className={`px-3 py-1.5 rounded-xl text-xs transition cursor-pointer ${statusTabCls(
                statusFilter === 'FIXTURE'
              )}`}
            >
              Scheduled ({fixtureCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-3 py-1.5 rounded-xl text-xs transition cursor-pointer ${statusTabCls(
                statusFilter === 'COMPLETED'
              )}`}
            >
              Done ({completedCount})
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {matches.length > 1 && (
              <button
                type="button"
                onClick={() => handleSortByDateTime(false)}
                className="px-3 py-1.5 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                title="Sort all matches by Date & Time"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                <span>Sort by Date & Time</span>
              </button>
            )}

            {canScheduleOrScore && missingFixturesPools.length > 0 && (
              <button
                type="button"
                onClick={handleSyncAllMissing}
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sync Pool Matches</span>
              </button>
            )}

            {canScheduleOrScore && (
              <button
                type="button"
                onClick={() => {
                  if (onScheduleMatchForPool && compFilter !== 'ALL') {
                    onScheduleMatchForPool(
                      compFilter,
                      poolFilter !== 'ALL' && poolFilter !== 'UNASSIGNED' ? poolFilter : undefined
                    );
                  } else {
                    onScheduleMatch();
                  }
                }}
                className="px-3.5 py-1.5 bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Match</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Search + Tournament + Pool Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--cs-border)]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cs-text-muted)]" />
            <input
              type="text"
              placeholder="Search team or venue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-xs text-[var(--cs-text)] placeholder:text-[var(--cs-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)]"
            />
          </div>

          <select
            value={compFilter}
            onChange={(e) => {
              setCompFilter(e.target.value);
              setPoolFilter('ALL');
            }}
            className={filterSelectCls}
          >
            <option value="ALL">All Tournaments</option>
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={poolFilter}
            onChange={(e) => setPoolFilter(e.target.value)}
            className={filterSelectCls}
          >
            <option value="ALL">All Pools</option>
            {availablePoolsForFilter.map((p) => (
              <option key={p.id} value={p.id}>
                {p.poolName}
              </option>
            ))}
            <option value="UNASSIGNED">Other / Knockout</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-2.5 rounded-xl bg-[var(--cs-surface)] border border-[var(--cs-accent)]/40 text-xs font-bold text-[var(--cs-accent)]">
          {feedback}
        </div>
      )}

      {/* Single Unified Match Schedule List */}
      {filteredMatches.length === 0 ? (
        <div className="p-10 text-center bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-3xl space-y-3">
          <Calendar className="w-10 h-10 text-[var(--cs-text-muted)] mx-auto" />
          <h3 className="text-base font-extrabold text-[var(--cs-text)]">No Matches Found</h3>
          <p className="text-xs text-[var(--cs-text-secondary)] max-w-sm mx-auto">
            {matches.length === 0
              ? 'Add teams to a pool to auto-generate matches, or add a match manually.'
              : 'No matches match your current filter.'}
          </p>
        </div>
      ) : (
        <div className="bg-[var(--cs-surface)] border border-[var(--cs-border)] rounded-2xl overflow-hidden divide-y divide-[var(--cs-border)] shadow-sm">
          {filteredMatches.map((m, idx) => {
            const isLive = m.status === 'Live' || m.status === 'Innings Break';
            const isCompleted = m.status === 'Completed';
            const isFixture = m.status === 'Fixture';
            const resolvedPool = resolveMatchPool(m);
            const poolLabel = m.poolName || resolvedPool?.poolName;
            const lockedForCaller = isMatchCompleted(m) && !isAuthorizedAdmin;
            const canScoreOrEdit =
              !lockedForCaller &&
              (allowScoring || canManageMatch(m, currentUser, allowScoring));

            const inn1 = m.innings1;
            const inn2 = m.innings2;
            const teamAInn =
              inn1.battingTeamId === m.teamA.teamId
                ? inn1
                : inn2 && inn2.battingTeamId === m.teamA.teamId
                ? inn2
                : null;
            const teamBInn =
              inn1.battingTeamId === m.teamB.teamId
                ? inn1
                : inn2 && inn2.battingTeamId === m.teamB.teamId
                ? inn2
                : null;

            return (
              <div
                key={m.id}
                className={`p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3 transition ${
                  isLive
                    ? 'bg-rose-500/[0.06]'
                    : 'hover:bg-[var(--cs-surface-2)]/65'
                }`}
              >
                {/* Order Controls (Easy # Selector + Up/Down for Admin & Officials) */}
                <div className="flex items-center justify-between lg:justify-start gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    {canReorderList ? (
                      <select
                        value={idx}
                        onChange={(e) => handleMoveToPosition(m.id, Number(e.target.value))}
                        aria-label={`Change order of match ${idx + 1}`}
                        className="h-9 px-2 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-xs font-black font-mono tabular-nums text-[var(--cs-text)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)] cursor-pointer"
                      >
                        {filteredMatches.map((_, pos) => (
                          <option key={pos} value={pos}>
                            #{pos + 1}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="h-9 min-w-[42px] px-2 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] inline-flex items-center justify-center text-xs font-black font-mono tabular-nums text-[var(--cs-text-secondary)]">
                        #{idx + 1}
                      </span>
                    )}

                    {canReorderList && (
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveToPosition(m.id, idx - 1)}
                          title="Move Up"
                          aria-label="Move Match Up"
                          className="w-8 h-9 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filteredMatches.length - 1}
                          onClick={() => handleMoveToPosition(m.id, idx + 1)}
                          title="Move Down"
                          aria-label="Move Match Down"
                          className="w-8 h-9 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mobile status badge */}
                  <span
                    className={`lg:hidden px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
                      isLive
                        ? 'bg-rose-500 text-white'
                        : isCompleted
                        ? 'bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/35'
                        : 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/35'
                    }`}
                  >
                    {isLive && <Radio className="w-2.5 h-2.5" />}
                    {m.status}
                  </span>
                </div>

                {/* Match Teams, Scores, Pool & Tournament */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`hidden lg:inline-flex px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider items-center gap-1 ${
                        isLive
                          ? 'bg-rose-500 text-white'
                          : isCompleted
                          ? 'bg-[var(--cs-accent)]/15 text-[var(--cs-accent)] border border-[var(--cs-accent)]/35'
                          : 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/35'
                      }`}
                    >
                      {isLive && <Radio className="w-2.5 h-2.5" />}
                      {m.status}
                    </span>

                    {poolLabel ? (
                      <span className="text-[11px] font-extrabold text-[var(--cs-accent)] inline-flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        {poolLabel}
                      </span>
                    ) : (
                      m.stage && m.stage !== 'Pool Stage' && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          {m.stage}
                        </span>
                      )
                    )}

                    <span className="text-[11px] font-medium text-[var(--cs-text-muted)] truncate">
                      {m.competitionName || m.tournamentName || board.name} · {m.totalOvers} ov
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-extrabold text-[var(--cs-text)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{m.teamA.teamName}</span>
                      {teamAInn && (
                        <span className="font-mono tabular-nums text-xs font-black text-[var(--cs-accent)]">
                          {teamAInn.totalRuns}/{teamAInn.wickets}
                        </span>
                      )}
                    </span>
                    <span className="text-xs font-bold text-[var(--cs-text-muted)]">vs</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span>{m.teamB.teamName}</span>
                      {teamBInn && (
                        <span className="font-mono tabular-nums text-xs font-black text-[var(--cs-accent)]">
                          {teamBInn.totalRuns}/{teamBInn.wickets}
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Date / Time / Venue / Result Line */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    {isCompleted && m.result ? (
                      <span className="font-bold text-[var(--cs-accent)] inline-flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{m.result.summaryText}</span>
                      </span>
                    ) : canScoreOrEdit ? (
                      <button
                        type="button"
                        onClick={() => setEditingMatch(m)}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] font-mono tabular-nums font-semibold transition cursor-pointer"
                        title="Click to set date & time"
                      >
                        <Clock className="w-3 h-3 text-[var(--cs-accent)] shrink-0" />
                        <span>
                          {m.scheduledDate || m.date || 'Set Date'} ·{' '}
                          {m.scheduledTime || m.time || 'Set Time'}
                        </span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[var(--cs-text-secondary)] font-mono tabular-nums font-medium">
                        <Clock className="w-3 h-3 text-[var(--cs-text-muted)] shrink-0" />
                        <span>
                          {m.scheduledDate || m.date || 'Date TBD'} ·{' '}
                          {m.scheduledTime || m.time || 'TBD'}
                        </span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 text-[var(--cs-text-muted)] truncate">
                      <MapPin className="w-3 h-3 text-[var(--cs-accent)] shrink-0" />
                      <span>{m.venue || 'Ground TBD'}</span>
                    </span>
                  </div>
                </div>

                {/* Compact Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {canScoreOrEdit && onOpenScoring && (
                    <button
                      type="button"
                      onClick={() => onOpenScoring(m.id)}
                      className="px-3 py-2 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isFixture ? 'Score' : 'Live'}</span>
                    </button>
                  )}

                  {canScoreOrEdit && (
                    <button
                      type="button"
                      onClick={() => setEditingMatch(m)}
                      className="px-2.5 py-2 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] font-bold text-xs inline-flex items-center gap-1 transition cursor-pointer"
                      title="Set Date & Time"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                      <span className="hidden sm:inline">Date & Time</span>
                    </button>
                  )}

                  {canScoreOrEdit && (
                    <button
                      type="button"
                      onClick={() => setSharingMatch(m)}
                      className="p-2 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-gold)] transition cursor-pointer"
                      title="Share Scoring Link"
                      aria-label="Share Scoring Link"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {onOpenScorecard && (
                    <button
                      type="button"
                      onClick={() => onOpenScorecard(m)}
                      className="p-2 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] transition cursor-pointer"
                      title="Scorecard"
                      aria-label="Scorecard"
                    >
                      <FileText className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                    </button>
                  )}

                  {lockedForCaller && (
                    <span className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[10px] font-bold text-[var(--cs-text-muted)]">
                      <Lock className="w-3 h-3 text-[var(--cs-accent)]" />
                      <span>Locked</span>
                    </span>
                  )}

                  {canRemoveMatch && confirmDeleteId === m.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        className="px-2.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[11px] transition cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-2 rounded-xl bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text)] font-bold text-[11px] transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    canRemoveMatch && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(m.id)}
                        className="p-2 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/35 text-rose-500 transition cursor-pointer"
                        title="Delete Match"
                        aria-label="Delete Match"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <EditMatchModal
        match={editingMatch}
        user={currentUser}
        mode="schedule"
        onClose={() => setEditingMatch(null)}
        onSaved={() => {
          // Automatically re-sort the single list by date & time after updating schedule
          const latestMatches = cricketEngine.getMatchesByBoardId(board.id);
          if (currentUser && canScheduleOrScore && latestMatches.length > 1) {
            const sortedIds = [...latestMatches].sort(compareByDateTime).map((m) => m.id);
            try {
              setSortMode('ORDER');
              cricketEngine.reorderPoolMatches(sortedIds, currentUser);
            } catch {
              // Ignore if user lacks reorder rights
            }
          }
          showFeedback('Date & time saved. List updated in date/time order.');
        }}
      />

      {sharingMatch && (
        <ShareMatchModal
          match={sharingMatch}
          isOpen={Boolean(sharingMatch)}
          initialTab="co_scorer"
          isBoardOfficial={canManageMatches}
          onClose={() => setSharingMatch(null)}
        />
      )}
    </div>
  );
};
