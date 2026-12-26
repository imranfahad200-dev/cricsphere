import React, { useEffect, useMemo, useState } from 'react';
import {
  BoardCompetition,
  BoardPool,
  CricketBoard,
  UserAccount,
} from '../types';
import { boardService } from '../services/boardService';
import { cricketEngine } from '../services/cricketEngine';
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Play,
  Shield,
  Swords,
  X,
} from 'lucide-react';

interface CreateBoardMatchModalProps {
  board: CricketBoard;
  user?: UserAccount | null;
  initialCompetitionId?: string;
  defaultCompetitionId?: string;
  initialPoolId?: string;
  defaultPoolId?: string;
  competitions?: BoardCompetition[];
  isOpen: boolean;
  onClose: () => void;
  onMatchCreated: (matchId: string) => void;
  onRequestCreateCompetition?: () => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-sm text-[var(--cs-text)] placeholder:text-[var(--cs-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)] transition';

const labelCls = 'block text-xs font-bold text-[var(--cs-text-secondary)] mb-1.5';

export const CreateBoardMatchModal: React.FC<CreateBoardMatchModalProps> = ({
  board,
  initialCompetitionId,
  defaultCompetitionId,
  initialPoolId,
  defaultPoolId,
  isOpen,
  onClose,
  onMatchCreated,
  onRequestCreateCompetition,
}) => {
  const resolvedInitialCompId = initialCompetitionId || defaultCompetitionId || '';
  const resolvedInitialPoolId = initialPoolId || defaultPoolId || '';

  const [competitions, setCompetitions] = useState<BoardCompetition[]>(() =>
    boardService.getCompetitionsByBoardId(board.id)
  );
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>(
    () => resolvedInitialCompId || competitions[0]?.id || ''
  );
  const [selectedPoolId, setSelectedPoolId] = useState<string>(resolvedInitialPoolId);

  const [teamAId, setTeamAId] = useState<string>('');
  const [teamBId, setTeamBId] = useState<string>('');
  const [venue, setVenue] = useState<string>(
    board.city ? `${board.city} Cricket Stadium` : 'National Cricket Ground'
  );
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('14:30 PKT');
  const [format, setFormat] = useState<'T20' | 'ODI' | 'Test' | 'Custom'>('T20');
  const [totalOvers, setTotalOvers] = useState<number>(20);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState<number>(4);
  const [ballType, setBallType] = useState<
    'Leather White' | 'Leather Red' | 'Tape Ball' | 'Tennis' | 'Pink Leather'
  >('Leather White');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Sync competitions and pre-selected competition / pool when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const list = boardService.getCompetitionsByBoardId(board.id);
    setCompetitions(list);
    setError(null);

    const nextCompId =
      (resolvedInitialCompId && list.some((c) => c.id === resolvedInitialCompId)
        ? resolvedInitialCompId
        : list[0]?.id) || '';
    setSelectedCompetitionId(nextCompId);

    if (nextCompId) {
      const compPools = boardService.getPoolsByCompetitionId(nextCompId, false);
      if (resolvedInitialPoolId && compPools.some((p) => p.id === resolvedInitialPoolId)) {
        setSelectedPoolId(resolvedInitialPoolId);
      } else {
        setSelectedPoolId(compPools[0]?.id || '');
      }
    } else {
      setSelectedPoolId('');
    }
  }, [board.id, isOpen, resolvedInitialCompId, resolvedInitialPoolId]);

  // Active pools for the selected tournament
  const competitionPools = useMemo<BoardPool[]>(() => {
    if (!selectedCompetitionId) return [];
    return boardService.getPoolsByCompetitionId(selectedCompetitionId, false);
  }, [selectedCompetitionId, isOpen]);

  // Keep selectedPoolId valid when competition changes
  useEffect(() => {
    if (competitionPools.length === 0) {
      if (selectedPoolId) setSelectedPoolId('');
      return;
    }
    if (!competitionPools.some((p) => p.id === selectedPoolId)) {
      setSelectedPoolId(competitionPools[0].id);
    }
  }, [competitionPools, selectedPoolId]);

  const selectedPool = useMemo(
    () => competitionPools.find((p) => p.id === selectedPoolId) || null,
    [competitionPools, selectedPoolId]
  );

  // Teams under this board
  const allBoardTeams = boardService.getTeamsByBoardId(board.id);
  const allEligibleBoardTeams = boardService.getEligibleTeamsForBoard(board.id);
  const ineligibleTeams = boardService.getIneligibleTeamsForBoard(board.id);

  // Scope eligible teams to the selected pool when a pool is active
  const eligibleTeams = useMemo(() => {
    if (selectedPool) {
      const poolTeamSet = new Set(selectedPool.teamIds || []);
      return allEligibleBoardTeams.filter((t) => poolTeamSet.has(t.id));
    }
    return allEligibleBoardTeams;
  }, [selectedPool, allEligibleBoardTeams]);

  // Reset/assign default teams whenever pool or eligible list changes
  useEffect(() => {
    if (!isOpen) return;
    const validIds = new Set(eligibleTeams.map((t) => t.id));
    const keepA = teamAId && validIds.has(teamAId);
    const keepB = teamBId && validIds.has(teamBId) && teamBId !== teamAId;

    if (keepA && keepB) return;

    const nextA = keepA ? teamAId : eligibleTeams[0]?.id || '';
    const nextB =
      keepB && teamBId !== nextA
        ? teamBId
        : eligibleTeams.find((t) => t.id !== nextA)?.id || '';

    setTeamAId(nextA);
    setTeamBId(nextB);
  }, [eligibleTeams, isOpen, selectedPoolId]);

  // When competition changes, sync defaults
  useEffect(() => {
    const comp = competitions.find((c) => c.id === selectedCompetitionId);
    if (comp) {
      if (comp.format === 'T20' || comp.format === 'ODI' || comp.format === 'Test') {
        setFormat(comp.format);
      }
      setTotalOvers(comp.totalOvers || 20);
      setMaxOversPerBowler(comp.maxOversPerBowler || 4);
      if (comp.ballType) {
        setBallType(comp.ballType as any);
      }
      if (comp.venueCity) {
        setVenue(`${comp.venueCity} Cricket Complex`);
      }
    }
  }, [selectedCompetitionId, competitions]);

  // Check whether the selected pair of teams already has a match in the selected pool
  const duplicatePoolMatch = useMemo(() => {
    if (!selectedPool || !selectedCompetitionId || !teamAId || !teamBId || teamAId === teamBId) {
      return undefined;
    }
    return cricketEngine.hasPoolPairMatch(selectedCompetitionId, selectedPool.id, teamAId, teamBId, {
      poolTeamIds: selectedPool.teamIds,
    });
  }, [selectedPool, selectedCompetitionId, teamAId, teamBId, isOpen]);

  const scheduledOpponentsForTeamA = useMemo(() => {
    const map = new Set<string>();
    if (!selectedPool || !selectedCompetitionId || !teamAId) return map;
    eligibleTeams.forEach((t) => {
      if (t.id === teamAId) return;
      if (
        cricketEngine.hasPoolPairMatch(selectedCompetitionId, selectedPool.id, teamAId, t.id, {
          poolTeamIds: selectedPool.teamIds,
        })
      ) {
        map.add(t.id);
      }
    });
    return map;
  }, [selectedPool, selectedCompetitionId, teamAId, eligibleTeams, isOpen]);

  if (!isOpen) return null;

  const currentComp = competitions.find((c) => c.id === selectedCompetitionId);

  const handleFormatChange = (newFormat: 'T20' | 'ODI' | 'Test' | 'Custom') => {
    setFormat(newFormat);
    if (newFormat === 'T20') {
      setTotalOvers(20);
      setMaxOversPerBowler(4);
    } else if (newFormat === 'ODI') {
      setTotalOvers(50);
      setMaxOversPerBowler(10);
    } else if (newFormat === 'Test') {
      setTotalOvers(90);
      setMaxOversPerBowler(99);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedCompetitionId && competitions.length > 0) {
      setError('Please select a tournament or create one first.');
      return;
    }

    if (competitionPools.length > 0 && !selectedPool) {
      setError('Please select a pool so this match is saved inside its own pool.');
      return;
    }

    if (selectedPool && eligibleTeams.length < 2) {
      setError(
        `"${selectedPool.poolName}" needs at least 2 active teams before scheduling a match.`
      );
      return;
    }

    if (!teamAId || !teamBId) {
      setError('Please select both competing teams.');
      return;
    }

    if (teamAId === teamBId) {
      setError('Team A and Team B must be two distinct registered teams.');
      return;
    }

    const teamA = allBoardTeams.find((t) => t.id === teamAId);
    const teamB = allBoardTeams.find((t) => t.id === teamBId);

    if (!teamA || !teamB) {
      setError('Selected team not found in Board records.');
      return;
    }

    if (teamA.status !== 'ACTIVE') {
      setError(`Team "${teamA.name}" is DEACTIVE and cannot participate in official matches.`);
      return;
    }

    if (teamB.status !== 'ACTIVE') {
      setError(`Team "${teamB.name}" is DEACTIVE and cannot participate in official matches.`);
      return;
    }

    if (selectedPool && duplicatePoolMatch) {
      setError(
        `"${teamA.shortName || teamA.name}" and "${teamB.shortName || teamB.name}" already have a match in ${selectedPool.poolName}. In each pool, any two teams can play only one match.`
      );
      return;
    }

    const defaultMatchTitle = selectedPool
      ? `${selectedPool.poolName}: ${teamA.shortName} vs ${teamB.shortName}`
      : `${teamA.shortName} vs ${teamB.shortName}`;

    try {
      const existingPoolMatches = selectedPool
        ? cricketEngine.getPoolMatches(
            currentComp?.id || 'general-board-fixture',
            selectedPool.id,
            selectedPool.teamIds
          )
        : [];
      const nextOrder = selectedPool
        ? existingPoolMatches.reduce(
            (max, m) => Math.max(max, Number(m.matchOrder || m.matchNumber || 0)),
            0
          ) + 1
        : undefined;

      const match = cricketEngine.createBoardMatch({
        boardId: board.id,
        boardName: board.name,
        competitionId: currentComp?.id || 'general-board-fixture',
        competitionName: currentComp?.name || `${board.name} Official Match`,
        competitionType: currentComp?.type || 'Tournament',
        poolId: selectedPool?.id,
        poolName: selectedPool?.poolName,
        poolTeamIds: selectedPool?.teamIds,
        stage: selectedPool ? 'Pool Stage' : undefined,
        matchOrder: nextOrder,
        matchNumber: nextOrder,
        season: currentComp?.season || '2026-2027',
        teamAId,
        teamBId,
        venue: venue.trim() || `${board.city} Ground`,
        date,
        time,
        format,
        totalOvers: Number(totalOvers),
        maxOversPerBowler: Number(maxOversPerBowler),
        ballType,
        matchTitle: customTitle.trim() || defaultMatchTitle,
      });

      onMatchCreated(match.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to initialize board match.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto text-[var(--cs-text)]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--cs-border)] bg-[var(--cs-surface-2)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[var(--cs-gold)]/15 border border-[var(--cs-gold)]/35 flex items-center justify-center text-[var(--cs-gold)] shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-[var(--cs-text)] truncate">
                Schedule Board Match
              </h2>
              <p className="text-xs text-[var(--cs-text-muted)] truncate">
                {board.name} · {board.city}, {board.country}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] rounded-xl hover:bg-[var(--cs-surface-inset)] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-5 p-3.5 rounded-2xl bg-rose-500/12 border border-rose-500/40 flex items-start gap-2.5 text-rose-600 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Tournament Selector */}
          <div className="p-3.5 bg-[var(--cs-surface-2)] border border-[var(--cs-border)] rounded-2xl space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[var(--cs-text-secondary)]">
                  Select Tournament *
                </label>
                {onRequestCreateCompetition && (
                  <button
                    type="button"
                    onClick={onRequestCreateCompetition}
                    className="text-xs text-[var(--cs-accent)] hover:underline font-bold cursor-pointer"
                  >
                    + New Tournament
                  </button>
                )}
              </div>

              {competitions.length > 0 ? (
                <select
                  value={selectedCompetitionId}
                  onChange={(e) => setSelectedCompetitionId(e.target.value)}
                  className={inputCls}
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.season} · {c.type} · {c.format})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] rounded-xl text-xs text-[var(--cs-text-secondary)] flex items-center justify-between gap-3">
                  <span>No tournaments yet created for this board.</span>
                  {onRequestCreateCompetition && (
                    <button
                      type="button"
                      onClick={onRequestCreateCompetition}
                      className="px-3 py-1.5 bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] rounded-lg font-bold shrink-0 cursor-pointer"
                    >
                      Create Now
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Pool Selector — separate pool matches */}
            {competitionPools.length > 0 ? (
              <div className="pt-2.5 border-t border-[var(--cs-border)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[var(--cs-text-secondary)] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                    <span>Select Pool *</span>
                  </label>
                  <span className="text-[11px] text-[var(--cs-text-muted)] font-mono tabular-nums">
                    {selectedPool?.teamIds.length || 0} teams in pool
                  </span>
                </div>

                {/* Quick clickable Pool tabs */}
                <div className="flex flex-wrap gap-1.5">
                  {competitionPools.map((pool) => {
                    const active = pool.id === selectedPoolId;
                    return (
                      <button
                        key={pool.id}
                        type="button"
                        onClick={() => setSelectedPoolId(pool.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-[var(--cs-accent)] text-[var(--cs-accent-ink)] border-[var(--cs-accent)] shadow-sm'
                            : 'bg-[var(--cs-surface-inset)] text-[var(--cs-text-secondary)] border-[var(--cs-border)] hover:border-[var(--cs-border-strong)] hover:text-[var(--cs-text)]'
                        }`}
                      >
                        {pool.poolName}{' '}
                        <span className="font-mono tabular-nums opacity-80">
                          ({pool.teamIds.length})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[var(--cs-text-muted)]">
                  Matches and points table results are saved separately for{' '}
                  <strong className="text-[var(--cs-text)]">
                    {selectedPool?.poolName || 'the selected pool'}
                  </strong>
                  . Only teams inside this pool appear below.
                </p>

                {selectedPool && eligibleTeams.length < 2 && (
                  <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      Add at least 2 active teams to {selectedPool.poolName} inside Manage Pools
                      before scheduling this pool's match.
                    </span>
                  </div>
                )}
              </div>
            ) : competitions.length > 0 ? (
              <p className="text-[11px] text-[var(--cs-text-muted)] pt-1">
                Tip: Create pools inside Manage Pools to separate matches and points tables by pool.
              </p>
            ) : null}
          </div>

          {/* Teams Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Team A */}
            <div className="p-3.5 bg-[var(--cs-surface-2)] border border-[var(--cs-border)] rounded-2xl">
              <label className={labelCls}>
                Team A {selectedPool ? `(${selectedPool.poolName})` : '(Home)'} *
              </label>
              <select
                value={teamAId}
                onChange={(e) => setTeamAId(e.target.value)}
                className={inputCls}
                required
              >
                <option value="">-- Choose Active Team A --</option>
                {eligibleTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shortName})
                  </option>
                ))}
                {!selectedPool && ineligibleTeams.length > 0 && (
                  <optgroup label="Deactive (Ineligible)">
                    {ineligibleTeams.map((t) => (
                      <option key={t.id} value={t.id} disabled>
                        {t.name} [DEACTIVE]
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {teamAId && (
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  {allBoardTeams.find((t) => t.id === teamAId)?.status === 'ACTIVE' ? (
                    <span className="flex items-center gap-1 text-[var(--cs-accent)] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Eligible Active Team
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-500 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Deactivated - Ineligible
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Team B */}
            <div className="p-3.5 bg-[var(--cs-surface-2)] border border-[var(--cs-border)] rounded-2xl">
              <label className={labelCls}>
                Team B {selectedPool ? `(${selectedPool.poolName})` : '(Opponent)'} *
              </label>
              <select
                value={teamBId}
                onChange={(e) => setTeamBId(e.target.value)}
                className={inputCls}
                required
              >
                <option value="">-- Choose Active Team B --</option>
                {eligibleTeams
                  .filter((t) => t.id !== teamAId)
                  .map((t) => {
                    const alreadyScheduled = scheduledOpponentsForTeamA.has(t.id);
                    return (
                      <option key={t.id} value={t.id} disabled={alreadyScheduled}>
                        {t.name} ({t.shortName}){alreadyScheduled ? ' — Already Scheduled' : ''}
                      </option>
                    );
                  })}
                {!selectedPool && ineligibleTeams.length > 0 && (
                  <optgroup label="Deactive (Ineligible)">
                    {ineligibleTeams.map((t) => (
                      <option key={t.id} value={t.id} disabled>
                        {t.name} [DEACTIVE]
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {teamBId && duplicatePoolMatch ? (
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  <span className="flex items-center gap-1 text-rose-500 font-semibold">
                    <AlertCircle className="w-3.5 h-3.5" /> Already scheduled in {selectedPool?.poolName} (1 match per pair)
                  </span>
                </div>
              ) : teamBId && (
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  {allBoardTeams.find((t) => t.id === teamBId)?.status === 'ACTIVE' ? (
                    <span className="flex items-center gap-1 text-[var(--cs-accent)] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Eligible Active Team
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-500 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" /> Deactivated - Ineligible
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Match Title & Venue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Match Title (Optional)</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={
                  selectedPool
                    ? `e.g. ${selectedPool.poolName}: Opening Fixture`
                    : 'e.g. Opening Fixture: RWP vs ISB'
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Ground / Venue *</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Rawalpindi Cricket Stadium"
                className={inputCls}
                required
              />
            </div>
          </div>

          {/* Schedule: Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Match Time *</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 14:30 PKT or 19:00 Night"
                className={inputCls}
                required
              />
            </div>
          </div>

          {/* Format, Overs, Bowler Limit, Ball Type */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Format</label>
              <select
                value={format}
                onChange={(e) => handleFormatChange(e.target.value as any)}
                className={inputCls}
              >
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="Test">Test</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Total Overs</label>
              <input
                type="number"
                min="1"
                max="100"
                value={totalOvers}
                onChange={(e) => setTotalOvers(Number(e.target.value))}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Max/Bowler</label>
              <input
                type="number"
                min="1"
                max="20"
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(Number(e.target.value))}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Ball Type</label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as any)}
                className={`${inputCls} text-xs px-2.5`}
              >
                <option value="Leather White">Leather White</option>
                <option value="Leather Red">Leather Red</option>
                <option value="Tape Ball">Tape Ball</option>
                <option value="Tennis">Tennis Ball</option>
                <option value="Pink Leather">Pink Leather</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-[var(--cs-surface-2)] border border-[var(--cs-border)] rounded-2xl text-xs text-[var(--cs-text-secondary)] flex items-start gap-2.5">
            <Shield className="w-4 h-4 flex-shrink-0 mt-0.5 text-[var(--cs-accent)]" />
            <div>
              <span className="font-bold text-[var(--cs-text)]">Single Round-Robin Rule:</span>{' '}
              {selectedPool
                ? `In ${selectedPool.poolName}, each pair of teams plays only one match. Its result and NRR update only ${selectedPool.poolName}'s points table.`
                : 'Creating this fixture connects it directly to the ball-by-ball scoring console and points table.'}
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-[var(--cs-border)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] hover:border-[var(--cs-border-strong)] text-sm font-bold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                !teamAId ||
                !teamBId ||
                teamAId === teamBId ||
                Boolean(duplicatePoolMatch) ||
                (Boolean(selectedPool) && eligibleTeams.length < 2)
              }
              className="px-5 py-2 bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] text-sm font-extrabold rounded-xl transition flex items-center gap-2 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {selectedPool
                  ? `Create ${selectedPool.poolName} Match`
                  : 'Create & Go To Match'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
