import React, { useState } from 'react';
import { TournamentTeam } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import {
  X,
  Users,
  Shield,
  UserCheck,
  Plus,
  Trash2,
} from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface RegisterTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTeamRegistered: (team: TournamentTeam) => void;
  tournamentId?: string;
  leagueId?: string;
}

export const RegisterTeamModal: React.FC<RegisterTeamModalProps> = ({
  isOpen,
  onClose,
  onTeamRegistered,
  tournamentId,
  leagueId,
}) => {
  const user = authService.getUser();

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [logo, setLogo] = useState('');
  const [clubName, setClubName] = useState('');
  const [managerName, setManagerName] = useState(user?.name || '');
  const [coachName, setCoachName] = useState('');
  const [playerNames, setPlayerNames] = useState<string[]>([
    'Player 1 (C)',
    'Player 2 (WK)',
    'Player 3',
    'Player 4',
    'Player 5',
    'Player 6',
    'Player 7',
    'Player 8',
    'Player 9',
    'Player 10',
    'Player 11',
  ]);
  const [newPlayer, setNewPlayer] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddPlayer = () => {
    if (newPlayer.trim()) {
      setPlayerNames([...playerNames, newPlayer.trim()]);
      setNewPlayer('');
    }
  };

  const handleRemovePlayer = (idx: number) => {
    setPlayerNames(playerNames.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a team name');
      return;
    }
    if (playerNames.length < 5) {
      setError('Please provide at least 5 players in the squad');
      return;
    }

    try {
      const team = cricketEngine.registerTeam({
        name: name.trim(),
        shortName: shortName.trim() || name.trim().substring(0, 4).toUpperCase(),
        logo: logo.trim() || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80',
        clubName: clubName.trim() || `${name.trim()} Club`,
        managerName: managerName.trim() || 'Club Manager',
        coachName: coachName.trim() || 'Academy Coach',
        tournamentId,
        leagueId,
      });

      onTeamRegistered(team);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to register team');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-emerald-900/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Register Cricket Team
              </h3>
              <p className="text-xs text-slate-400">
                Configure club identity, squad roster, captain and coaching staff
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

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Team Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Islamabad Tigers XI"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Short Code
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="ITXI"
                maxLength={5}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white uppercase focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Team Logo Uploader */}
          <UniversalImageUploader
            value={logo}
            onChange={setLogo}
            label="Team Crest / Official Logo"
            placeholderText="Tap to upload Logo"
            shape="square"
            size="sm"
            helperText="Auto-cropped squad logo."
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Club / Organization
              </label>
              <input
                type="text"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                placeholder="Capital Cricket Club"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Team Manager
              </label>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="Manager Name"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Squad roster */}
          <div className="p-3.5 bg-slate-800/50 border border-slate-700 rounded-xl">
            <label className="block text-xs font-bold text-slate-200 mb-2 flex items-center justify-between">
              <span>Squad Roster ({playerNames.length} Players)</span>
              <span className="text-[10px] text-slate-400 font-normal">Playing XI + Reserves</span>
            </label>

            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={newPlayer}
                onChange={(e) => setNewPlayer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPlayer();
                  }
                }}
                placeholder="Add player name..."
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
              <button
                type="button"
                onClick={handleAddPlayer}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
              {playerNames.map((p, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/70 text-xs text-slate-200"
                >
                  <span className="truncate">
                    <span className="text-slate-500 mr-1.5 text-[10px]">{idx + 1}.</span>
                    {p}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePlayer(idx)}
                    className="text-slate-500 hover:text-red-400 shrink-0 ml-1"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white text-xs font-bold shadow-lg shadow-blue-900/30 transition flex items-center justify-center gap-2"
          >
            <Users className="w-4 h-4" />
            <span>Register Team & Save Squad</span>
          </button>
        </form>
      </div>
    </div>
  );
};
