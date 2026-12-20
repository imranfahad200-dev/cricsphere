import React, { useState } from 'react';
import { Player, PlayerGroup, PrimaryRole, BattingStyle, BowlingStyle, UserRole } from '../types';
import {
  Search,
  UserPlus,
  Filter,
  ChevronRight,
  Shield,
  Activity,
  Phone,
  Flame,
  X,
  Sparkles,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';
import { Back3DButton } from './common/Back3DButton';
import { PlayerAvatar } from './common/PlayerAvatar';
import { PlayerLocationField, PlayerLocationValue } from './common/PlayerLocationField';
import { formatLocationPayload, getPlayerLocationLabel, getPlayerMapUrl } from '../utils/locationUtils';

interface PlayerListViewProps {
  players: Player[];
  currentRole: UserRole;
  canManagePlayers?: boolean;
  onSelectPlayer: (playerId: string) => void;
  onAddPlayer: (playerData: any) => void;
  onBack?: () => void;
}

export const PlayerListView: React.FC<PlayerListViewProps> = ({
  players,
  currentRole: _currentRole,
  canManagePlayers = false,
  onSelectPlayer,
  onAddPlayer,
  onBack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Filter logic
  const filteredPlayers = players.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (canManagePlayers && Boolean(p.phone) && p.phone.includes(searchQuery));

    const matchesGroup = selectedGroup === 'All' || p.group === selectedGroup;

    let matchesRole = true;
    if (selectedRoleFilter !== 'All') {
      if (selectedRoleFilter === 'Batter') matchesRole = p.primaryRole.includes('Batter');
      else if (selectedRoleFilter === 'Fast Bowler') matchesRole = p.primaryRole === 'Fast Bowler' || p.bowlingStyle.includes('fast');
      else if (selectedRoleFilter === 'Spin Bowler') matchesRole = p.primaryRole === 'Spin Bowler' || p.bowlingStyle.includes('spin');
      else if (selectedRoleFilter === 'All-rounder') matchesRole = p.primaryRole.includes('All-rounder');
      else if (selectedRoleFilter === 'Wicketkeeper') matchesRole = p.primaryRole.includes('Wicketkeeper');
    }

    return matchesSearch && matchesGroup && matchesRole;
  });

  // Calculate groups count
  const groups = ['All', 'Elite', 'Performance', 'Development', 'Beginners'];

  return (
    <div className="space-y-4 pb-4 px-3 pt-3 max-w-5xl mx-auto">
      {/* Header bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#09142B] via-[#0F1F40] to-[#0A2530] border border-emerald-400/30 shadow-[0_18px_46px_rgba(2,6,23,0.6)] flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          {onBack && <Back3DButton onClick={onBack} label="Back" />}
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-white flex flex-wrap items-center gap-2">
              <span>Academy Players</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 font-bold border border-emerald-400/35 tabular-nums">
                {players.length} Total
              </span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {canManagePlayers
                ? 'Manage development squads, ratings and technical profiles'
                : 'Read-only directory · Controlled by App Admin'}
            </p>
          </div>
        </div>

        {canManagePlayers ? (
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[40px] flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20 transition active:scale-95 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span className="hidden xs:inline">Add Player</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#050A17]/90 border border-white/12 text-[11px] font-bold text-slate-200 shrink-0">
            <Shield className="w-3.5 h-3.5 text-emerald-300" />
            <span>Read-Only</span>
          </span>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="cs-panel p-3.5 rounded-2xl border border-white/12 space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
          <input
            type="text"
            placeholder="Search by name, ID or contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#050A17] border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-400 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Group chips */}
        <div className="cs-tab-rail p-1 rounded-xl flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
          {groups.map((grp) => (
            <button
              key={grp}
              onClick={() => setSelectedGroup(grp)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-extrabold text-xs transition ${
                selectedGroup === grp
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'text-slate-100/90 hover:text-white hover:bg-white/10'
              }`}
            >
              {grp}
              {grp !== 'All' && (
                <span className="ml-1.5 opacity-80 text-[10px] tabular-nums">
                  ({players.filter((p) => p.group === grp).length})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Role sub-filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-[11px]">
          {['All', 'Batter', 'Fast Bowler', 'Spin Bowler', 'All-rounder', 'Wicketkeeper'].map((role) => (
            <button
              key={role}
              onClick={() => setSelectedRoleFilter(role)}
              className={`px-2.5 py-1 rounded-lg whitespace-nowrap font-bold transition ${
                selectedRoleFilter === role
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-400/45'
                  : 'bg-[#050A17]/80 text-slate-300 border border-white/10 hover:text-white'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Players List Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="cs-panel text-center py-12 border border-dashed border-white/15 rounded-2xl p-6">
          <p className="text-sm font-semibold text-slate-200">No players match the criteria.</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting the search or group filter.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedGroup('All');
              setSelectedRoleFilter('All');
            }}
            className="mt-3 text-xs text-emerald-300 font-bold hover:underline"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredPlayers.map((player) => {
            const getRatingColor = (score: number) => {
              if (score >= 90) return 'text-amber-300 bg-amber-400/15 border-amber-400/35';
              if (score >= 80) return 'text-emerald-300 bg-emerald-400/15 border-emerald-400/35';
              if (score >= 70) return 'text-cyan-300 bg-cyan-400/15 border-cyan-400/35';
              return 'text-slate-200 bg-white/10 border-white/15';
            };

            return (
              <div
                key={player.id}
                onClick={() => onSelectPlayer(player.id)}
                className="cs-panel p-3.5 rounded-2xl border border-white/12 hover:border-emerald-400/50 transition cursor-pointer shadow-lg flex items-center justify-between gap-3 group active:scale-[0.99]"
              >
                {/* Photo & Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <PlayerAvatar
                      src={player.photoUrl}
                      name={player.name}
                      className="w-13 h-13 rounded-2xl border border-white/15 group-hover:border-emerald-400 transition shadow"
                      textClassName="text-sm"
                    />
                    <div className="absolute -bottom-1 -right-1 px-1 py-0.2 rounded bg-[#050A17] text-[9px] font-bold text-slate-200 border border-white/15 tabular-nums">
                      {player.age}y
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-white truncate group-hover:text-emerald-300 transition">
                        {player.name}
                      </h3>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-400/15 text-emerald-300 font-bold border border-emerald-400/30">
                        {player.group}
                      </span>
                    </div>

                    <p className="text-xs text-slate-200 font-medium truncate mt-0.5">
                      {player.primaryRole}
                    </p>

                    <div className="flex items-center gap-2 text-[10px] text-slate-300 mt-1 truncate">
                      <span>{player.battingStyle}</span>
                      <span>•</span>
                      <span className="truncate">{player.bowlingStyle}</span>
                    </div>

                    {(() => {
                      const locLabel = getPlayerLocationLabel(player);
                      const mapUrl = getPlayerMapUrl(player);
                      if (!mapUrl) return null;
                      return (
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-cyan-300 hover:text-cyan-200 max-w-full"
                        >
                          <MapPin className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                          <span className="truncate">{locLabel || 'Google Maps Pin'}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      );
                    })()}
                  </div>
                </div>

                {/* Score & Arrow */}
                <div className="flex items-center gap-3 text-right shrink-0">
                  <div>
                    <div className={`px-2.5 py-1 rounded-xl border text-sm font-black tabular-nums ${getRatingColor(player.overallRating)}`}>
                      {player.overallRating}
                    </div>
                    <div className="text-[9px] text-slate-300 mt-0.5">Rating / 100</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-300 transition transform group-hover:translate-x-0.5" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Player Full Modal (App Admin Only) */}
      {canManagePlayers && isAddModalOpen && (
        <AddPlayerModal
          onClose={() => setIsAddModalOpen(false)}
          onSave={(data) => {
            onAddPlayer(data);
            setIsAddModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

// Simplified modal for adding a new player with mandatory home location pin
const AddPlayerModal: React.FC<{
  onClose: () => void;
  onSave: (data: any) => void;
}> = ({ onClose, onSave }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>('Top-order Batter');
  const [location, setLocation] = useState<PlayerLocationValue>({
    homeLocationLabel: '',
    homeLocationMapUrl: '',
  });
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Collapsed optional details
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [dob, setDob] = useState('2008-01-01');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>('Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>('Right-arm fast-medium');
  const [group, setGroup] = useState<PlayerGroup>('Development');
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(68);
  const [fitnessLevel, setFitnessLevel] = useState<'Elite' | 'Very Good' | 'Good' | 'Average' | 'Needs Work'>('Good');
  const [coachNotes, setCoachNotes] = useState('');

  const calculateAge = (dateStr: string) => {
    if (!dateStr) return 16;
    const birthDate = new Date(dateStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return Math.max(8, age);
  };

  const calculatedAge = calculateAge(dob);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Player Full Name is required.');
      return;
    }

    const locPayload = formatLocationPayload({
      label: location.homeLocationLabel,
      mapUrl: location.homeLocationMapUrl,
      lat: location.homeLat,
      lng: location.homeLng,
    });

    if (!locPayload.homeLocationLabel && !locPayload.homeLocationMapUrl) {
      setError('Please enter the player home location or paste a WhatsApp / Google Maps link (or tap Use Current Location).');
      return;
    }

    setError(null);

    onSave({
      name: name.trim(),
      guardianName: guardianName.trim(),
      dob,
      age: calculatedAge,
      gender,
      phone: phone.trim(),
      guardianPhone: guardianPhone.trim() || phone.trim(),
      address: locPayload.address,
      homeLocationLabel: locPayload.homeLocationLabel,
      homeLocationMapUrl: locPayload.homeLocationMapUrl,
      homeLat: locPayload.homeLat,
      homeLng: locPayload.homeLng,
      emergencyContact: guardianPhone.trim() || phone.trim(),
      battingStyle,
      bowlingStyle,
      primaryRole,
      secondaryRole: '',
      group,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      fitnessLevel,
      medicalNotes: '',
      coachNotes: coachNotes.trim(),
      photoUrl: photoUrl.trim(),
      joiningDate: new Date().toISOString().split('T')[0],
      overallRating: group === 'Elite' ? 88 : group === 'Performance' ? 80 : group === 'Development' ? 72 : 65,
      battingRating: 70,
      bowlingRating: 70,
      fieldingRating: 70,
      fitnessRating: 70,
      mentalRating: 70,
      matchRating: 70,
      attendanceRating: 100,
      strengths: [],
      weaknesses: [],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-lg shadow-2xl p-4 sm:p-5 my-8 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-white">Quick Register Player</h3>
            <p className="text-xs text-slate-400">Minimal player details with home location pin</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 text-xs flex-1">
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-bold mb-1">Player Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Daniyal Khan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Mobile Number</label>
              <input
                type="tel"
                placeholder="+92 300 1234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Playing Role</label>
              <select
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Top-order Batter">Top-order Batter</option>
                <option value="Middle-order Batter">Middle-order Batter</option>
                <option value="Wicketkeeper Batter">Wicketkeeper Batter</option>
                <option value="All-rounder (Batting)">All-rounder (Batting)</option>
                <option value="All-rounder (Bowling)">All-rounder (Bowling)</option>
                <option value="Fast Bowler">Fast Bowler</option>
                <option value="Spin Bowler">Spin Bowler</option>
              </select>
            </div>
          </div>

          {/* Mandatory Home Location & Google Maps Pin */}
          <PlayerLocationField
            value={location}
            onChange={setLocation}
            required
          />

          {/* Optional Photo Upload */}
          <UniversalImageUploader
            value={photoUrl}
            onChange={setPhotoUrl}
            onRemove={() => setPhotoUrl('')}
            label="Player Photo (Optional)"
            placeholderText="Tap to upload photo (optional)"
            shape="circle"
            size="sm"
            helperText="Optional. App Admin can add or update the photo later on the player profile."
          />

          {/* Collapsed Optional Details */}
          <div className="border-t border-slate-800 pt-2">
            <button
              type="button"
              onClick={() => setShowMoreDetails((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-800/70 border border-slate-800 text-xs font-bold text-slate-300 transition"
            >
              <span>More Details (Optional)</span>
              {showMoreDetails ? (
                <ChevronUp className="w-4 h-4 text-emerald-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showMoreDetails && (
              <div className="mt-3 space-y-2.5 p-3 rounded-2xl bg-slate-950/60 border border-slate-800">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Guardian name"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  />
                  <input
                    type="tel"
                    placeholder="Guardian phone"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">DOB (Age: {calculatedAge})</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  >
                    <option value="Elite">Elite Squad</option>
                    <option value="Performance">Performance Squad</option>
                    <option value="Development">Development Squad</option>
                    <option value="Beginners">Beginners Foundation</option>
                  </select>
                  <select
                    value={battingStyle}
                    onChange={(e) => setBattingStyle(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  >
                    <option value="Right-hand bat">Right-hand bat</option>
                    <option value="Left-hand bat">Left-hand bat</option>
                  </select>
                </div>
                <select
                  value={bowlingStyle}
                  onChange={(e) => setBowlingStyle(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                >
                  <option value="Right-arm fast">Right-arm fast</option>
                  <option value="Right-arm fast-medium">Right-arm fast-medium</option>
                  <option value="Right-arm medium">Right-arm medium</option>
                  <option value="Right-arm off-spin">Right-arm off-spin</option>
                  <option value="Right-arm leg-spin">Right-arm leg-spin</option>
                  <option value="Left-arm fast">Left-arm fast</option>
                  <option value="Left-arm fast-medium">Left-arm fast-medium</option>
                  <option value="Left-arm medium">Left-arm medium</option>
                  <option value="Left-arm orthodox spin">Left-arm orthodox spin</option>
                  <option value="Left-arm unorthodox (chinaman)">Left-arm unorthodox (chinaman)</option>
                  <option value="None">None (Pure batter/keeper)</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    placeholder="cm"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  />
                  <input
                    type="number"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    placeholder="kg"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  />
                  <select
                    value={fitnessLevel}
                    onChange={(e) => setFitnessLevel(e.target.value as any)}
                    className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  >
                    <option value="Elite">Elite</option>
                    <option value="Very Good">Very Good</option>
                    <option value="Good">Good</option>
                    <option value="Average">Average</option>
                    <option value="Needs Work">Needs Work</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Coach notes..."
                  value={coachNotes}
                  onChange={(e) => setCoachNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                />
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black transition shadow-lg shadow-emerald-950"
            >
              Register Player
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
