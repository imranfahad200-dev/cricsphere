import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Lock, MapPin, Save, X } from 'lucide-react';
import type { BallType, CricketMatch, MatchFormat, UserAccount } from '../../types';
import { cricketEngine, isAppAdminMatchUser, isMatchCompleted } from '../../services/cricketEngine';

interface EditMatchModalProps {
  match: CricketMatch | null;
  user: UserAccount | null;
  onClose: () => void;
  onSaved?: (updated: CricketMatch) => void;
  /** 'schedule' (default) shows only Date, Time & Venue for quick, clutter-free scheduling. */
  mode?: 'schedule' | 'full';
}

const MATCH_FORMATS: MatchFormat[] = [
  'T20',
  'T10',
  '15 Overs',
  'ODI',
  'One Day (50 ov)',
  'The Hundred',
  'Test',
  'Custom',
];

const BALL_TYPES: { value: BallType; label: string }[] = [
  { value: 'HARD_BALL', label: 'Hard Ball (Leather)' },
  { value: 'TAPE_BALL', label: 'Tape Ball' },
  { value: 'Leather White', label: 'Leather White' },
  { value: 'Leather Red', label: 'Leather Red' },
  { value: 'Hard Tennis', label: 'Hard Tennis' },
  { value: 'Tennis', label: 'Tennis Ball' },
];

const MATCH_STATUSES: CricketMatch['status'][] = [
  'Fixture',
  'Toss',
  'Live',
  'Innings Break',
  'Completed',
  'Abandoned',
];

function toDateInputValue(raw?: string): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function toTimeInputValue(raw?: string): string {
  if (!raw) return '';
  const str = String(raw).trim();
  const match12 = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (match12) {
    let h = Number(match12[1]) % 12;
    if (match12[3].toUpperCase() === 'PM') h += 12;
    return `${String(h).padStart(2, '0')}:${match12[2]}`;
  }
  const match24 = str.match(/(\d{1,2}):(\d{2})/);
  if (match24) {
    const h = Math.min(23, Math.max(0, Number(match24[1])));
    return `${String(h).padStart(2, '0')}:${match24[2]}`;
  }
  return '';
}

function formatReadableTime(hhmm: string): string {
  const m = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!m) return hhmm.trim();
  let h = Number(m[1]);
  const mins = m[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${mins} ${suffix}`;
}

const inputCls =
  'w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--cs-surface-inset)] border border-[var(--cs-border-strong)] text-sm text-[var(--cs-text)] placeholder:text-[var(--cs-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--cs-accent)] transition';

const labelCls = 'block text-xs font-bold text-[var(--cs-text-secondary)] mb-1.5';

export const EditMatchModal: React.FC<EditMatchModalProps> = ({
  match,
  user,
  onClose,
  onSaved,
  mode = 'schedule',
}) => {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [venue, setVenue] = useState('');
  // Extra fields used only when mode === 'full'
  const [matchTitle, setMatchTitle] = useState('');
  const [teamAName, setTeamAName] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [totalOvers, setTotalOvers] = useState('20');
  const [maxOversPerBowler, setMaxOversPerBowler] = useState('4');
  const [ballType, setBallType] = useState<BallType>('HARD_BALL');
  const [status, setStatus] = useState<CricketMatch['status']>('Fixture');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!match) return;
    setDate(toDateInputValue(match.scheduledDate || match.date));
    setTime(toTimeInputValue(match.scheduledTime || match.time));
    setVenue(match.venue || '');
    setMatchTitle(
      match.matchTitle || `${match.teamA?.teamName || 'Team A'} vs ${match.teamB?.teamName || 'Team B'}`
    );
    setTeamAName(match.teamA?.teamName || (match.teamA as any)?.name || '');
    setTeamBName(match.teamB?.teamName || (match.teamB as any)?.name || '');
    setFormat(match.format || 'T20');
    setTotalOvers(String(match.totalOvers || 20));
    setMaxOversPerBowler(String(match.maxOversPerBowler || 4));
    setBallType(match.ballType || 'HARD_BALL');
    setStatus(match.status || 'Fixture');
    setError(null);
  }, [match]);

  if (!match) return null;

  const isLockedForUser = isMatchCompleted(match) && !isAppAdminMatchUser(user);
  const isScheduleOnly = mode === 'schedule';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isLockedForUser) {
      setError('This match is completed and locked. Only App Admin can modify it.');
      return;
    }

    const formattedTime = time ? formatReadableTime(time) : match.time || '';

    if (!isScheduleOnly) {
      if (!teamAName.trim() || !teamBName.trim()) {
        setError('Both team names are required.');
        return;
      }
      const oversNum = Number(totalOvers);
      const bowlerMaxNum = Number(maxOversPerBowler);
      if (!Number.isFinite(oversNum) || oversNum < 1) {
        setError('Total overs must be at least 1.');
        return;
      }
      if (!Number.isFinite(bowlerMaxNum) || bowlerMaxNum < 1) {
        setError('Max overs per bowler must be at least 1.');
        return;
      }
    }

    setSaving(true);
    try {
      const updates = isScheduleOnly
        ? {
            date: date || match.date,
            time: formattedTime,
            scheduledDate: date || match.scheduledDate,
            scheduledTime: formattedTime,
            venue: venue.trim() || match.venue,
          }
        : {
            matchTitle: matchTitle.trim() || `${teamAName.trim()} vs ${teamBName.trim()}`,
            teamAName: teamAName.trim(),
            teamBName: teamBName.trim(),
            venue: venue.trim(),
            date: date || match.date,
            time: formattedTime,
            scheduledDate: date || match.scheduledDate,
            scheduledTime: formattedTime,
            format,
            totalOvers: Number(totalOvers),
            maxOversPerBowler: Number(maxOversPerBowler),
            ballType,
            status,
          };

      const updated = cricketEngine.updateMatchDetails(match.id, updates, user);
      onSaved?.(updated);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Unable to save match schedule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isScheduleOnly ? 'Set match date and time' : 'Update match details'}
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--cs-surface)] border border-[var(--cs-border-strong)] shadow-2xl text-[var(--cs-text)]">
        {/* Header */}
        <div className="px-5 py-4 bg-[var(--cs-surface-2)] border-b border-[var(--cs-border)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[var(--cs-text)] truncate">
              {isScheduleOnly ? 'Match Date & Time' : 'Update Match'}
            </h3>
            <p className="text-xs font-semibold text-[var(--cs-text-secondary)] truncate mt-0.5">
              {match.teamA?.teamName} vs {match.teamB?.teamName}
              {match.poolName ? ` · ${match.poolName}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-xl bg-[var(--cs-surface-inset)] hover:bg-[var(--cs-surface)] border border-[var(--cs-border)] text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {isLockedForUser && (
            <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>This match is completed and locked. Only App Admin can edit it.</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Essential Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={`${labelCls} flex items-center gap-1.5`}>
                <Calendar className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                <span>Date</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label className={`${labelCls} flex items-center gap-1.5`}>
                <Clock className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
                <span>Time</span>
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          {/* Ground / Venue */}
          <div>
            <label className={`${labelCls} flex items-center gap-1.5`}>
              <MapPin className="w-3.5 h-3.5 text-[var(--cs-accent)]" />
              <span>Ground / Venue</span>
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Ground name"
              className={inputCls}
            />
          </div>

          {/* Optional extended fields strictly for non-schedule mode */}
          {!isScheduleOnly && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--cs-border)]">
                <div>
                  <label className={labelCls}>Team A</label>
                  <input
                    type="text"
                    required
                    value={teamAName}
                    onChange={(e) => setTeamAName(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Team B</label>
                  <input
                    type="text"
                    required
                    value={teamBName}
                    onChange={(e) => setTeamBName(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CricketMatch['status'])}
                    className={inputCls}
                  >
                    {MATCH_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Format</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as MatchFormat)}
                    className={inputCls}
                  >
                    {MATCH_FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Overs</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={totalOvers}
                    onChange={(e) => setTotalOvers(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Max/Bwl</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={maxOversPerBowler}
                    onChange={(e) => setMaxOversPerBowler(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Ball</label>
                  <select
                    value={ballType}
                    onChange={(e) => setBallType(e.target.value as BallType)}
                    className={`${inputCls} text-xs px-2`}
                  >
                    {BALL_TYPES.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--cs-border)]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--cs-surface-2)] hover:bg-[var(--cs-surface-inset)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || isLockedForUser}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-[var(--cs-accent)] hover:bg-[var(--cs-accent-hover)] text-[var(--cs-accent-ink)] font-extrabold text-xs transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm cursor-pointer"
            >
              {isLockedForUser ? <Lock className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isLockedForUser ? 'Locked' : saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
