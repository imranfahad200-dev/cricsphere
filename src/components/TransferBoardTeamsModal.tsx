import React, { useMemo, useState, useEffect } from 'react';
import { CricketBoard, TournamentTeam, UserAccount } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import {
  X,
  Scissors,
  ArrowRight,
  Shield,
  CheckSquare,
  Square,
  Search,
  AlertTriangle,
  CheckCircle2,
  Building,
  Users,
} from 'lucide-react';

interface TransferBoardTeamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBoard: CricketBoard;
  user: UserAccount | null;
  onTransferComplete: (result: {
    movedCount: number;
    playersMoved: number;
    sourceBoard: CricketBoard;
    targetBoard: CricketBoard;
  }) => void;
}

export const TransferBoardTeamsModal: React.FC<TransferBoardTeamsModalProps> = ({
  isOpen,
  onClose,
  currentBoard,
  user,
  onTransferComplete,
}) => {
  const allBoards = useMemo(() => boardService.getAllBoards(), [isOpen]);
  const otherBoards = useMemo(
    () => allBoards.filter((b) => b.id !== currentBoard.id),
    [allBoards, currentBoard.id]
  );

  const currentBoardTeamsCount = boardService.getTeamsByBoardId(currentBoard.id).length;

  // Smart default direction:
  // If current board has 0 teams (e.g. newly created United Cricket Board) & another board has clubs -> pull clubs INTO current board.
  // Otherwise -> cut & move clubs OUT of current board to target board (preferring United Cricket Board).
  const initialMode: 'send_out' | 'pull_in' =
    currentBoardTeamsCount === 0 &&
    otherBoards.some((b) => boardService.getTeamsByBoardId(b.id).length > 0)
      ? 'pull_in'
      : 'send_out';

  const preferredUnitedBoard = useMemo(() => {
    return otherBoards.find(
      (b) =>
        b.email?.trim().toLowerCase() === 'unitedcricketboard@gmail.com' ||
        b.name.toLowerCase().includes('united cricket')
    );
  }, [otherBoards]);

  const boardWithMostTeams = useMemo(() => {
    return [...otherBoards].sort(
      (a, b) =>
        boardService.getTeamsByBoardId(b.id).length - boardService.getTeamsByBoardId(a.id).length
    )[0];
  }, [otherBoards]);

  const [mode, setMode] = useState<'send_out' | 'pull_in'>(initialMode);
  const [counterpartBoardId, setCounterpartBoardId] = useState<string>(() => {
    if (initialMode === 'pull_in') {
      return boardWithMostTeams?.id || otherBoards[0]?.id || '';
    }
    return preferredUnitedBoard?.id || otherBoards[0]?.id || '';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeamIds, setSelectedTeamIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sourceBoardId = mode === 'send_out' ? currentBoard.id : counterpartBoardId;
  const targetBoardId = mode === 'send_out' ? counterpartBoardId : currentBoard.id;

  const sourceBoard = allBoards.find((b) => b.id === sourceBoardId);
  const targetBoard = allBoards.find((b) => b.id === targetBoardId);

  const sourceTeams: TournamentTeam[] = useMemo(() => {
    if (!sourceBoardId) return [];
    return boardService.getTeamsByBoardId(sourceBoardId);
  }, [sourceBoardId, isOpen]);

  // Pre-select all teams when modal opens or mode/source changes
  useEffect(() => {
    if (!isOpen) return;
    setSelectedTeamIds(new Set(sourceTeams.map((t) => t.id)));
    setError(null);
  }, [isOpen, sourceBoardId, sourceTeams]);

  // Adjust counterpart default when toggling mode manually
  const handleModeSwitch = (nextMode: 'send_out' | 'pull_in') => {
    setMode(nextMode);
    if (nextMode === 'pull_in') {
      setCounterpartBoardId(boardWithMostTeams?.id || otherBoards[0]?.id || '');
    } else {
      setCounterpartBoardId(preferredUnitedBoard?.id || otherBoards[0]?.id || '');
    }
    setError(null);
  };

  if (!isOpen) return null;

  const isAdmin = isAppAdmin(user);

  const visibleTeams = sourceTeams.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      (t.shortName && t.shortName.toLowerCase().includes(q)) ||
      (t.registrationNumber && t.registrationNumber.toLowerCase().includes(q)) ||
      (t.location && t.location.toLowerCase().includes(q))
    );
  });

  const toggleTeam = (teamId: string) => {
    setSelectedTeamIds((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) next.delete(teamId);
      else next.add(teamId);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedTeamIds((prev) => {
      const next = new Set(prev);
      visibleTeams.forEach((t) => next.add(t.id));
      return next;
    });
  };

  const clearAllVisible = () => {
    setSelectedTeamIds((prev) => {
      const next = new Set(prev);
      visibleTeams.forEach((t) => next.delete(t.id));
      return next;
    });
  };

  const handleConfirmMove = () => {
    if (!isAdmin || !user) {
      setError('Strict App Admin authorization required.');
      return;
    }
    if (!sourceBoardId || !targetBoardId) {
      setError('Please select both Source and Target Cricket Boards.');
      return;
    }
    if (selectedTeamIds.size === 0) {
      setError('Select at least one club/team to cut and move.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = boardService.moveTeamsToBoard(
        {
          teamIds: Array.from(selectedTeamIds),
          sourceBoardId,
          targetBoardId,
        },
        user
      );
      onTransferComplete({
        movedCount: result.movedTeams.length,
        playersMoved: result.playersMoved,
        sourceBoard: result.sourceBoard,
        targetBoard: result.targetBoard,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to move selected clubs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Cut & Move Registered Clubs</h3>
              <p className="text-xs text-emerald-400">
                Move clubs + uploaded logos between Cricket Boards (Zero Duplicates)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAdmin ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-white">
              App Admin Access Required
            </p>
            <p className="text-xs text-slate-400">
              Only App Administrators are authorized to transfer clubs between boards.
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-sm font-bold text-slate-200 bg-slate-800 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        ) : otherBoards.length === 0 ? (
          <div className="p-6 text-center space-y-4">
            <Building className="w-10 h-10 text-slate-500 mx-auto" />
            <h4 className="text-base font-bold text-white">No Other Cricket Board Found</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              At least two Cricket Boards are required to cut & move clubs between boards.
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-sm font-bold text-slate-200 bg-slate-800 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Direction Selector */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800">
              <button
                type="button"
                onClick={() => handleModeSwitch('send_out')}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all ${
                  mode === 'send_out'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Move Out → Target Board
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('pull_in')}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all ${
                  mode === 'pull_in'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Cut & Pull Here ← Source Board
              </button>
            </div>

            {/* Source -> Target Summary & Board Picker */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Source Board (Cut From)
                  </label>
                  {mode === 'send_out' ? (
                    <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white truncate">
                      {currentBoard.name} ({currentBoardTeamsCount} clubs)
                    </div>
                  ) : (
                    <select
                      value={counterpartBoardId}
                      onChange={(e) => setCounterpartBoardId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                    >
                      {otherBoards.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({boardService.getTeamsByBoardId(b.id).length} clubs)
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="sm:col-span-1 flex justify-center">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Target Board (Paste Into)
                  </label>
                  {mode === 'pull_in' ? (
                    <div className="px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs font-bold text-emerald-300 truncate">
                      {currentBoard.name} ({currentBoardTeamsCount} clubs)
                    </div>
                  ) : (
                    <select
                      value={counterpartBoardId}
                      onChange={(e) => setCounterpartBoardId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                    >
                      {otherBoards.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                          {b.email ? ` (${b.email})` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <span>
                  <strong>Cut & Paste Mode:</strong> Selected clubs, their uploaded logos, and linked player records will be <strong>moved</strong> out of <strong>{sourceBoard?.name}</strong> and placed into <strong>{targetBoard?.name}</strong> with zero duplicate copies left behind.
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}

            {/* Club Selection List */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search club name or reg ID..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAllVisible}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-emerald-300 font-bold"
                  >
                    Select All ({visibleTeams.length})
                  </button>
                  <button
                    type="button"
                    onClick={clearAllVisible}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {sourceTeams.length === 0 ? (
                <div className="p-6 text-center bg-slate-950/60 border border-slate-800 rounded-2xl">
                  <Users className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-300">
                    No clubs registered in {sourceBoard?.name || 'selected source board'}.
                  </p>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {visibleTeams.map((team) => {
                    const checked = selectedTeamIds.has(team.id);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => toggleTeam(team.id)}
                        className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-all ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <img
                            src={
                              team.logo ||
                              'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80'
                            }
                            alt={team.name}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{team.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {team.registrationNumber || 'REG'} • {team.location || sourceBoard?.city}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded shrink-0 ${
                            team.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {team.status || 'ACTIVE'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400 font-semibold">
                <strong className="text-emerald-400">{selectedTeamIds.size}</strong> of{' '}
                {sourceTeams.length} clubs selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || selectedTeamIds.size === 0 || !sourceBoardId || !targetBoardId}
                  onClick={handleConfirmMove}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-black text-xs flex items-center gap-1.5 shadow"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Moving Clubs...'
                      : `Cut & Move ${selectedTeamIds.size} Club${selectedTeamIds.size === 1 ? '' : 's'}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
