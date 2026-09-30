import React, { useState } from 'react';
import { League, MatchFormat, BallType } from '../types';
import { cricketEngine } from '../services/cricketEngine';
import { authService } from '../services/authService';
import {
  X,
  Crown,
  Calendar,
  MapPin,
  Plus,
  Trash2,
  Users,
  Layers,
} from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface CreateLeagueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLeagueCreated: (league: League) => void;
}

export const CreateLeagueModal: React.FC<CreateLeagueModalProps> = ({
  isOpen,
  onClose,
  onLeagueCreated,
}) => {
  const user = authService.getUser();

  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
  const [season, setSeason] = useState(new Date().getFullYear().toString());
  const [edition, setEdition] = useState('Inaugural Edition');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [ballType, setBallType] = useState<BallType>('Leather White');
  const [organizer, setOrganizer] = useState(user?.name || 'League Operations Board');
  const [venueCity, setVenueCity] = useState('Islamabad / Rawalpindi / Lahore');
  const [description, setDescription] = useState('');
  const [divisions, setDivisions] = useState<string[]>(['Division 1 - Super Championship', 'Division 2 - Rising Stars']);
  const [newDivisionName, setNewDivisionName] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddDivision = () => {
    if (newDivisionName.trim()) {
      setDivisions([...divisions, newDivisionName.trim()]);
      setNewDivisionName('');
    }
  };

  const handleRemoveDivision = (idx: number) => {
    setDivisions(divisions.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a league name');
      return;
    }

    try {
      const formattedDivisions = divisions.map((dName, i) => ({
        id: `div-${Date.now()}-${i + 1}`,
        name: dName,
        teamIds: [],
      }));

      const newLeague = cricketEngine.createLeague({
        name: name.trim(),
        season: season.trim(),
        edition: edition.trim(),
        format,
        ballType,
        organizer: organizer.trim(),
        venueCity: venueCity.trim(),
        description: description.trim(),
        divisions: formattedDivisions,
        logo: logo.trim() || undefined,
        banner: banner.trim() || undefined,
      });

      onLeagueCreated(newLeague);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create league');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-emerald-900/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Create Cricket League System
              </h3>
              <p className="text-xs text-slate-400">
                Multi-tier league framework with divisions, promotion/relegation, and seasons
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

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              League Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pakistan National Academy Premier League (PNAPL)"
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* League Emblem & Banner Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UniversalImageUploader
              value={logo}
              onChange={setLogo}
              label="League Insignia / Crest"
              placeholderText="Tap to upload Crest"
              shape="square"
              size="sm"
              helperText="Official tournament/league logo."
            />
            <UniversalImageUploader
              value={banner}
              onChange={setBanner}
              label="League Banner (16:9)"
              placeholderText="Tap to upload Banner"
              shape="banner"
              helperText="Featured banner on league hub."
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Season
              </label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                placeholder="2026"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Edition
              </label>
              <input
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="1st Season"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as MatchFormat)}
                className="w-full px-2.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              >
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="Test">Test / Multi-Day</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Host Cities / Region
              </label>
              <input
                type="text"
                value={venueCity}
                onChange={(e) => setVenueCity(e.target.value)}
                placeholder="Rawalpindi & Islamabad"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Commissioner / Organizer
              </label>
              <input
                type="text"
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="Imran Fahad Coaching Academy"
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Description & Competition Regulations
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Structure description, promotion/relegation criteria, prize pool..."
              className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Divisions */}
          <div className="p-3.5 bg-slate-800/50 border border-slate-700 rounded-xl">
            <label className="block text-xs font-bold text-slate-200 mb-2 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>League Divisions / Tiers ({divisions.length})</span>
            </label>

            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={newDivisionName}
                onChange={(e) => setNewDivisionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDivision();
                  }
                }}
                placeholder="e.g. Division 3 - Youth League"
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
              <button
                type="button"
                onClick={handleAddDivision}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Division
              </button>
            </div>

            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {divisions.map((div, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-200"
                >
                  <span className="font-medium">{div}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDivision(idx)}
                    className="text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white text-xs font-bold shadow-lg shadow-purple-900/30 transition flex items-center justify-center gap-2"
          >
            <Crown className="w-4 h-4" />
            <span>Create League & Initialize Divisions</span>
          </button>
        </form>
      </div>
    </div>
  );
};
