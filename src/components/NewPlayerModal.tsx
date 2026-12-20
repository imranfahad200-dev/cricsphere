import React, { useState } from 'react';
import { Player, PlayerGroup, PrimaryRole, BattingStyle, BowlingStyle, UserAccount } from '../types';
import { db } from '../services/db';
import { isAppAdmin } from '../utils/rbac';
import { formatLocationPayload } from '../utils/locationUtils';
import { X, UserPlus, Shield, ChevronDown, ChevronUp } from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';
import { PlayerLocationField, PlayerLocationValue } from './common/PlayerLocationField';

interface NewPlayerModalProps {
  onClose: () => void;
  onPlayerCreated?: (player: Player) => void;
  user?: UserAccount | null;
}

export const NewPlayerModal: React.FC<NewPlayerModalProps> = ({ onClose, onPlayerCreated, user }) => {
  const authorized = isAppAdmin(user || null);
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
  const [age, setAge] = useState(18);
  const [dob, setDob] = useState('2007-04-15');
  const [group, setGroup] = useState<PlayerGroup>('Development');
  const [secondaryRole, setSecondaryRole] = useState<string>('');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>('Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>('Right-arm fast-medium');
  const [heightCm, setHeightCm] = useState(178);
  const [weightKg, setWeightKg] = useState(68);
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [coachNotes, setCoachNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorized) return;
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

    const newP = db.addPlayer({
      name: name.trim(),
      age: Number(age),
      dob,
      gender: 'Male',
      group,
      primaryRole,
      secondaryRole: secondaryRole.trim(),
      battingStyle,
      bowlingStyle,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      fitnessLevel: 'Good',
      phone: phone.trim(),
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim() || phone.trim(),
      address: locPayload.address,
      homeLocationLabel: locPayload.homeLocationLabel,
      homeLocationMapUrl: locPayload.homeLocationMapUrl,
      homeLat: locPayload.homeLat,
      homeLng: locPayload.homeLng,
      emergencyContact: guardianPhone.trim() || phone.trim(),
      joiningDate: new Date().toISOString().split('T')[0],
      photoUrl: photoUrl.trim(),
      overallRating: 75,
      battingRating: 75,
      bowlingRating: 70,
      fieldingRating: 75,
      fitnessRating: 75,
      mentalRating: 74,
      matchRating: 75,
      attendanceRating: 95,
      strengths: [],
      weaknesses: [],
      coachNotes: coachNotes.trim(),
    });

    if (onPlayerCreated) onPlayerCreated(newP);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-lg shadow-2xl p-4 sm:p-5 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Quick Enroll Player</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {!authorized ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">App Admin Access Required</h4>
              <p className="text-xs text-slate-400">
                Player registration is restricted to App Administrators only.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-semibold hover:bg-slate-700 transition"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 space-y-3.5 my-3 flex-1">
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
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zaid Khan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-300 font-bold mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">Primary Role</label>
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

            {/* Optional Player Photo Uploader */}
            <UniversalImageUploader
              value={photoUrl}
              onChange={setPhotoUrl}
              onRemove={() => setPhotoUrl('')}
              label="Player Photograph (Optional)"
              placeholderText="Tap to upload photo (optional)"
              shape="circle"
              size="sm"
              helperText="Optional. App Admin can upload or update the photo later on the player profile."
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
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Age</label>
                      <input
                        type="number"
                        min="8"
                        max="50"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Group</label>
                      <select
                        value={group}
                        onChange={(e) => setGroup(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                      >
                        <option value="Elite">Elite</option>
                        <option value="Performance">Performance</option>
                        <option value="Development">Development</option>
                        <option value="Beginners">Beginners</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 font-semibold mb-1">Batting Style</label>
                      <select
                        value={battingStyle}
                        onChange={(e) => setBattingStyle(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                      >
                        <option value="Right-hand bat">Right-hand bat</option>
                        <option value="Left-hand bat">Left-hand bat</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Bowling Style</label>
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
                      <option value="None">None</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Guardian name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="tel"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="Guardian phone"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      placeholder="Height (cm)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                    <input
                      type="number"
                      value={weightKg}
                      onChange={(e) => setWeightKg(Number(e.target.value))}
                      placeholder="Weight (kg)"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={secondaryRole}
                    onChange={(e) => setSecondaryRole(e.target.value)}
                    placeholder="Secondary role"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  />
                  <textarea
                    rows={2}
                    value={coachNotes}
                    onChange={(e) => setCoachNotes(e.target.value)}
                    placeholder="Coach notes..."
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
                Enroll Player
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
