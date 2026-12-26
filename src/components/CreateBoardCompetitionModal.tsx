import React, { useState } from 'react';
import {
  BallType,
  BoardCompetition,
  CricketBoard,
  MatchFormat,
  UserAccount,
} from '../types';
import { boardService } from '../services/boardService';
import { AlertCircle, Shield, Trophy, X } from 'lucide-react';

interface CreateBoardCompetitionModalProps {
  board: CricketBoard;
  user: UserAccount;
  isOpen: boolean;
  onClose: () => void;
  onCompetitionCreated: (comp: BoardCompetition) => void;
}

const inputCls =
  'w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-sm text-[var(--cs-text)] placeholder:text-[var(--cs-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)] transition';

const labelCls = 'block text-xs font-bold text-[var(--cs-text-secondary)] mb-1.5';

export const CreateBoardCompetitionModal: React.FC<CreateBoardCompetitionModalProps> = ({
  board,
  user,
  isOpen,
  onClose,
  onCompetitionCreated,
}) => {
  const [name, setName] = useState('');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [totalOvers, setTotalOvers] = useState(20);
  const [ballType, setBallType] = useState<BallType>('Leather White');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [venueCity, setVenueCity] = useState(board.city || '');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const canCreate = boardService.getUserBoardPermissions(board.id, user).canCreateTournaments;

  const handleFormatChange = (newFormat: MatchFormat) => {
    setFormat(newFormat);
    if (newFormat === 'T20') {
      setTotalOvers(20);
    } else if (newFormat === 'T10') {
      setTotalOvers(10);
    } else if (newFormat === 'ODI') {
      setTotalOvers(50);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!canCreate) {
      setError('Your board role does not have permission to create tournaments.');
      return;
    }

    if (!name.trim()) {
      setError('Tournament name is required.');
      return;
    }

    const oversNum = Math.max(1, Number(totalOvers) || 20);
    const defaultMaxPerBowler =
      format === 'ODI' ? 10 : format === 'T10' ? 2 : Math.max(1, Math.ceil(oversNum / 5));
    const currentYear = new Date().getFullYear();
    const eligibleTeamIds = boardService.getEligibleTeamsForBoard(board.id).map((t) => t.id);
    const resolvedStart = startDate || new Date().toISOString().split('T')[0];
    const resolvedEnd = new Date(new Date(resolvedStart).getTime() + 30 * 86400000)
      .toISOString()
      .split('T')[0];

    try {
      const created = boardService.createCompetition(
        board.id,
        {
          name: name.trim(),
          season: `${currentYear}-${currentYear + 1}`,
          type: 'Tournament',
          format,
          ballType,
          totalOvers: oversNum,
          maxOversPerBowler: defaultMaxPerBowler,
          venueCity: venueCity.trim() || board.city || '',
          participatingTeamIds: eligibleTeamIds,
          startDate: resolvedStart,
          endDate: resolvedEnd,
          pointsForWin: 2,
          pointsForTie: 1,
          pointsForNoResult: 1,
          description: '',
        },
        user
      );

      setName('');
      onCompetitionCreated(created);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create tournament.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] rounded-3xl w-full max-w-md overflow-hidden shadow-2xl my-auto text-[var(--cs-text)]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--cs-border)] bg-[var(--cs-surface-2)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[var(--cs-accent)]/15 border border-[var(--cs-accent)]/35 flex items-center justify-center text-[var(--cs-accent)] shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[var(--cs-text)]">New Tournament</h2>
              <p className="text-xs text-[var(--cs-text-muted)] truncate">{board.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] rounded-xl hover:bg-[var(--cs-surface-inset)] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-rose-500/12 border border-rose-500/40 flex items-center gap-2 text-rose-600 dark:text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!canCreate ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-500 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <p className="text-xs text-[var(--cs-text-secondary)]">
              Only App Admin or authorized Board Officials can create tournaments.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-[var(--cs-surface-2)] border border-[var(--cs-border-strong)] text-[var(--cs-text)] text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className={labelCls}>Tournament Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Floodlight Cup 2026"
                className={inputCls}
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Format</label>
                <select
                  value={format}
                  onChange={(e) => handleFormatChange(e.target.value as MatchFormat)}
                  className={inputCls}
                >
                  <option value="T20">T20</option>
                  <option value="T10">T10</option>
                  <option value="ODI">ODI</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Overs</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={totalOvers}
                  onChange={(e) => setTotalOvers(Number(e.target.value))}
                  className={`${inputCls} font-mono tabular-nums`}
                  required
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Ball Type</label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as BallType)}
                className={inputCls}
              >
                <option value="Leather White">Leather White</option>
                <option value="Leather Red">Leather Red</option>
                <option value="Tape Ball">Tape Ball</option>
                <option value="Heavy Tennis">Tennis Ball</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input
                  type="text"
                  value={venueCity}
                  onChange={(e) => setVenueCity(e.target.value)}
                  placeholder="City"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--cs-border)] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-[var(--cs-surface-2)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] hover:text-[var(--cs-text)] text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] text-xs font-extrabold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Create Tournament</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
