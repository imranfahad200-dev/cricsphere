import React, { useState } from 'react';
import { CricketMatch, MatchFormat, BallType } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import {
  X,
  Play,
  Calendar,
  Clock,
  MapPin,
  Shield,
  Layers,
  Sparkles,
  Trophy,
} from 'lucide-react';

interface CreateMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMatchCreated: (match: CricketMatch) => void;
  tournamentId?: string;
  tournamentName?: string;
  leagueId?: string;
  leagueName?: string;
}

export const CreateMatchModal: React.FC<CreateMatchModalProps> = ({
  isOpen,
  onClose,
  onMatchCreated,
  tournamentId,
  tournamentName,
  leagueId,
  leagueName,
}) => {
  const user = authService.getUser();

  const registeredTeams = cricketEngine.getTeams();
  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [teamAName, setTeamAName] = useState('');
  const [teamAShort, setTeamAShort] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [teamBShort, setTeamBShort] = useState('');

  const handleSelectTeamA = (id: string) => {
    if (!id || id === 'custom') {
      setTeamAId('');
      return;
    }
    const t = registeredTeams.find((item) => item.id === id);
    if (t) {
      setTeamAId(t.id);
      setTeamAName(t.name);
      setTeamAShort(t.shortName);
    }
  };

  const handleSelectTeamB = (id: string) => {
    if (!id || id === 'custom') {
      setTeamBId('');
      return;
    }
    const t = registeredTeams.find((item) => item.id === id);
    if (t) {
      setTeamBId(t.id);
      setTeamBName(t.name);
      setTeamBShort(t.shortName);
    }
  };

  const [matchTitle, setMatchTitle] = useState('');
  const [venue, setVenue] = useState('National Cricket Stadium');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('14:30 PKT');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [totalOvers, setTotalOvers] = useState<number>(20);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState<number>(4);
  const [ballType, setBallType] = useState<BallType>('Leather White');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFormatChange = (fmt: MatchFormat) => {
    setFormat(fmt);
    if (fmt === 'T20') {
      setTotalOvers(20);
      setMaxOversPerBowler(4);
    } else if (fmt === 'ODI') {
      setTotalOvers(50);
      setMaxOversPerBowler(10);
    } else if (fmt === 'Test') {
      setTotalOvers(90);
      setMaxOversPerBowler(30);
    } else {
      setTotalOvers(10);
      setMaxOversPerBowler(2);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamAName.trim() || !teamBName.trim()) {
      setError('Please provide names for both Team A and Team B');
      return;
    }
    if (totalOvers <= 0 || maxOversPerBowler <= 0) {
      setError('Overs must be positive integers');
      return;
    }

    try {
      const generatedTitle = matchTitle.trim() || `${teamAName.trim()} vs ${teamBName.trim()}`;
      const newMatch = cricketEngine.createSingleMatch({
        matchTitle: generatedTitle,
        venue: venue.trim() || 'Club Ground',
        date,
        time,
        format: (format === 'One Day (50 ov)' ? 'ODI' : format) as any,
        totalOvers,
        maxOversPerBowler,
        ballType,
        teamAName: teamAName.trim(),
        teamBName: teamBName.trim(),
        teamAId: teamAId || undefined,
        teamBId: teamBId || undefined,
        teamAShort: teamAShort.trim() || teamAName.trim().substring(0, 4).toUpperCase(),
        teamBShort: teamBShort.trim() || teamBName.trim().substring(0, 4).toUpperCase(),
        tournamentId,
        tournamentName,
        leagueId,
        leagueName,
      });

      onMatchCreated(newMatch);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create match');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-emerald-900/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Play className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                {tournamentName ? `Add Match to ${tournamentName}` : 'Create Single Cricket Match'}
              </h3>
              <p className="text-xs text-slate-400">
                Configure teams, overs, ball type and commence live ball-by-ball scoring
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* Quick presets for teams */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-800/60 border border-slate-700/80 rounded-xl">
              <label className="block text-xs font-bold text-emerald-400 mb-1">
                Team A (Batting / Home) <span className="text-red-400">*</span>
              </label>
              {registeredTeams.length > 0 && (
                <select
                  value={teamAId}
                  onChange={(e) => handleSelectTeamA(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 mb-2 focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- Choose Existing Team or Type --</option>
                  {registeredTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortName}) [{t.squadPlayerIds?.length || 0} ply]
                    </option>
                  ))}
                  <option value="custom">+ Type Custom Team</option>
                </select>
              )}
              <input
                type="text"
                required
                value={teamAName}
                onChange={(e) => {
                  setTeamAName(e.target.value);
                  setTeamAId('');
                }}
                placeholder="e.g. Lahore Qalandars"
                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition mb-2"
              />
              <input
                type="text"
                value={teamAShort}
                onChange={(e) => setTeamAShort(e.target.value)}
                placeholder="Short code (e.g. LQE)"
                maxLength={5}
                className="w-full px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-[11px] text-slate-300 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
            </div>

            <div className="p-3 bg-slate-800/60 border border-slate-700/80 rounded-xl">
              <label className="block text-xs font-bold text-amber-400 mb-1">
                Team B (Bowling / Away) <span className="text-red-400">*</span>
              </label>
              {registeredTeams.length > 0 && (
                <select
                  value={teamBId}
                  onChange={(e) => handleSelectTeamB(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 mb-2 focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- Choose Existing Team or Type --</option>
                  {registeredTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortName}) [{t.squadPlayerIds?.length || 0} ply]
                    </option>
                  ))}
                  <option value="custom">+ Type Custom Team</option>
                </select>
              )}
              <input
                type="text"
                required
                value={teamBName}
                onChange={(e) => {
                  setTeamBName(e.target.value);
                  setTeamBId('');
                }}
                placeholder="e.g. Rawalpindi XI"
                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition mb-2"
              />
              <input
                type="text"
                value={teamBShort}
                onChange={(e) => setTeamBShort(e.target.value)}
                placeholder="Short code (e.g. RWP)"
                maxLength={5}
                className="w-full px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-[11px] text-slate-300 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Match Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Match Title / Custom Label (Optional)
            </label>
            <input
              type="text"
              value={matchTitle}
              onChange={(e) => setMatchTitle(e.target.value)}
              placeholder="e.g. Friendly Club Cup or Final"
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Format & Overs */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => handleFormatChange(e.target.value as MatchFormat)}
                className="w-full px-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                <option value="T20">T20 (20 Overs)</option>
                <option value="ODI">ODI (50 Overs)</option>
                <option value="Test">Test (Multi-Day)</option>
                <option value="Custom">Custom Overs</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Total Overs
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={totalOvers}
                onChange={(e) => setTotalOvers(parseInt(e.target.value) || 1)}
                className="w-full px-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Max / Bowler
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={maxOversPerBowler}
                onChange={(e) => setMaxOversPerBowler(parseInt(e.target.value) || 1)}
                className="w-full px-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Ball Type & Venue */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Ball Type
              </label>
              <select
                value={ballType}
                onChange={(e) => setBallType(e.target.value as BallType)}
                className="w-full px-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                <option value="Leather White">Leather White</option>
                <option value="Leather Red">Leather Red</option>
                <option value="Tape Ball">Tape Ball</option>
                <option value="Tennis">Tennis Ball</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Venue
              </label>
              <div className="relative">
                <MapPin className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Rawalpindi Ground"
                  className="w-full pl-8 pr-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Time
              </label>
              <div className="relative">
                <Clock className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="text"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  placeholder="14:30 PKT"
                  className="w-full pl-8 pr-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Create Match & Launch Scoring Engine</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
