import React, { useEffect, useState } from 'react';
import { Calendar, MapPin, Save, X, Lock } from 'lucide-react';
import type { BallType, CricketMatch, MatchFormat, UserAccount } from '../../types';
import { cricketEngine, isAppAdminMatchUser, isMatchCompleted } from '../../services/cricketEngine';

interface EditMatchModalProps {
  match: CricketMatch | null;
  user: UserAccount | null;
  onClose: () => void;
  onSaved?: (updated: CricketMatch) => void;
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

export const EditMatchModal: React.FC<EditMatchModalProps> = ({
  match,
  user,
  onClose,
  onSaved,
}) => {
  const [matchTitle, setMatchTitle] = useState('');
  const [teamAName, setTeamAName] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [totalOvers, setTotalOvers] = useState('20');
  const [maxOversPerBowler, setMaxOversPerBowler] = useState('4');
  const [ballType, setBallType] = useState<BallType>('HARD_BALL');
  const [status, setStatus] = useState<CricketMatch['status']>('Fixture');
  const [statusNote, setStatusNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!match) return;
    setMatchTitle(match.matchTitle || `${match.teamA?.teamName || 'Team A'} vs ${match.teamB?.teamName || 'Team B'}`);
    setTeamAName(match.teamA?.teamName || (match.teamA as any)?.name || '');
    setTeamBName(match.teamB?.teamName || (match.teamB as any)?.name || '');
    setVenue(match.venue || '');
    setCity(match.city || '');
    setDate(toDateInputValue(match.scheduledDate || match.date));
    setTime(match.scheduledTime || match.time || '');
    setFormat(match.format || 'T20');
    setTotalOvers(String(match.totalOvers || 20));
    setMaxOversPerBowler(String(match.maxOversPerBowler || 4));
    setBallType(match.ballType || 'HARD_BALL');
    setStatus(match.status || 'Fixture');
    setStatusNote(match.statusNote || '');
    setError(null);
  }, [match]);

  if (!match) return null;

  const isLockedForUser = isMatchCompleted(match) && !isAppAdminMatchUser(user);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isLockedForUser) {
      setError('This match is completed and locked. Only App Admin can modify a completed match.');
      return;
    }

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

    setSaving(true);
    try {
      const updated = cricketEngine.updateMatchDetails(
        match.id,
        {
          matchTitle: matchTitle.trim() || `${teamAName.trim()} vs ${teamBName.trim()}`,
          teamAName: teamAName.trim(),
          teamBName: teamBName.trim(),
          venue: venue.trim(),
          city: city.trim(),
          date: date || match.date,
          time: time.trim() || match.time,
          scheduledDate: date || match.scheduledDate,
          scheduledTime: time.trim() || match.scheduledTime,
          format,
          totalOvers: oversNum,
          maxOversPerBowler: bowlerMaxNum,
          ballType,
          status,
          statusNote: statusNote.trim(),
        },
        user,
      );
      onSaved?.(updated);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Unable to update match details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Update match details"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#071128] border border-cyan-400/35 shadow-[0_24px_64px_rgba(2,6,23,0.85)]">
        {/* Header */}
        <div className="sticky top-0 z-10 px-5 py-4 bg-[#071128]/95 backdrop-blur border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
              Update Match Details
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Edit teams, venue, schedule, overs, ball type, or match status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close update match modal"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {isLockedForUser && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-semibold leading-snug flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-300" />
              <span>This match is completed and locked. Only App Admin can make changes.</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-semibold leading-snug">
              {error}
            </div>
          )}

          {/* Match Title */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-200">Match Title</label>
            <input
              type="text"
              value={matchTitle}
              onChange={(e) => setMatchTitle(e.target.value)}
              placeholder="e.g. Final: Team A vs Team B"
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Teams */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Team A Name</label>
              <input
                type="text"
                required
                value={teamAName}
                onChange={(e) => setTeamAName(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Team B Name</label>
              <input
                type="text"
                required
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Status & Status Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Match Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CricketMatch['status'])}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              >
                {MATCH_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Status Note</label>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="e.g. Rain delay / Starts at 4 PM"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Format, Overs, Ball Type */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-200">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as MatchFormat)}
                className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              >
                {MATCH_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Overs</label>
              <input
                type="number"
                min={1}
                max={200}
                value={totalOvers}
                onChange={(e) => setTotalOvers(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white tabular-nums focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Max/Bowler</label>
              <input
                type="number"
                min={1}
                max={50}
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white tabular-nums focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="text-[11px] font-bold text-slate-200">Ball Type</label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as BallType)}
                className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              >
                {BALL_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Venue & City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-cyan-400" />
                <span>Venue / Ground</span>
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Stadium or ground name"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Schedule Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-emerald-400" />
                <span>Date</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-200">Start Time</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 04:00 PM"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#04091A] border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || isLockedForUser}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLockedForUser ? <Lock className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isLockedForUser ? 'Admin Locked' : saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
