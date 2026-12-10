import React, { useState } from 'react';
import { Player, PlayerGroup, PrimaryRole, BattingStyle, BowlingStyle, UserAccount } from '../types';
import { db } from '../services/db';
import { isAppAdmin } from '../utils/rbac';
import { X, UserPlus, Shield } from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface NewPlayerModalProps {
  onClose: () => void;
  onPlayerCreated?: (player: Player) => void;
  user?: UserAccount | null;
}

export const NewPlayerModal: React.FC<NewPlayerModalProps> = ({ onClose, onPlayerCreated, user }) => {
  const authorized = user === undefined ? true : isAppAdmin(user);
  const [name, setName] = useState('');
  const [age, setAge] = useState(17);
  const [dob, setDob] = useState('2007-04-15');
  const [group, setGroup] = useState<PlayerGroup>('Under-19');
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>('Top-order Batter');
  const [secondaryRole, setSecondaryRole] = useState<string>('Right-arm Medium');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>('Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>('Right-arm fast-medium');
  const [heightCm, setHeightCm] = useState(178);
  const [weightKg, setWeightKg] = useState(68);
  const [phone, setPhone] = useState('+92 300 1234567');
  const [guardianName, setGuardianName] = useState('Tariq Ahmed');
  const [guardianPhone, setGuardianPhone] = useState('+92 301 7654321');
  const [strengths, setStrengths] = useState('Clean front-foot swing of the bat, solid temperament');
  const [weaknesses, setWeaknesses] = useState('Short-ball handling against 135kph+ pace');
  const [coachNotes, setCoachNotes] = useState('Has high athletic potential. Focus on back-foot balance.');
  const [photoUrl, setPhotoUrl] = useState(
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&auto=format&fit=crop&q=80'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorized) return;
    if (!name.trim()) return;

    const newP = db.addPlayer({
      name,
      age: Number(age),
      dob,
      gender: 'Male',
      group,
      primaryRole,
      secondaryRole,
      battingStyle,
      bowlingStyle,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      fitnessLevel: 'Very Good',
      phone,
      guardianName,
      guardianPhone,
      address: 'Cricket Academy Colony, Block B',
      emergencyContact: guardianPhone,
      joiningDate: new Date().toISOString().split('T')[0],
      photoUrl,
      overallRating: 75,
      battingRating: 75,
      bowlingRating: 70,
      fieldingRating: 76,
      fitnessRating: 78,
      mentalRating: 74,
      matchRating: 75,
      attendanceRating: 95,
      strengths: strengths.split(',').map((s) => s.trim()).filter(Boolean),
      weaknesses: weaknesses.split(',').map((w) => w.trim()).filter(Boolean),
      coachNotes,
    });

    if (onPlayerCreated) onPlayerCreated(newP);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Enroll New Academy Player</h3>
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
              <p className="text-xs text-slate-400" dir="rtl">
                کھلاڑیوں کے اندراج کا اختیار صرف ایپ ایڈمن کے پاس ہے۔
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
          {/* Player Photo Uploader */}
          <UniversalImageUploader
            value={photoUrl}
            onChange={setPhotoUrl}
            label="Player Photograph"
            placeholderText="Tap to upload Photo"
            shape="circle"
            size="sm"
            helperText="Auto-cropped circle profile avatar."
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Player Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zaid Khan"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Age & Date of Birth</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="8"
                  max="40"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-16 px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="flex-1 px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Age Group Squad</label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Under-13">Under-13</option>
                <option value="Under-16">Under-16</option>
                <option value="Under-19">Under-19</option>
                <option value="Senior">Senior</option>
                <option value="Elite High Performance">Elite High Performance</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Primary Role</label>
              <select
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Top-Order Batter">Top-Order Batter</option>
                <option value="Middle-Order Batter">Middle-Order Batter</option>
                <option value="Wicketkeeper-Batter">Wicketkeeper-Batter</option>
                <option value="Batting All-Rounder">Batting All-Rounder</option>
                <option value="Bowling All-Rounder">Bowling All-Rounder</option>
                <option value="Fast Bowler">Fast Bowler</option>
                <option value="Fast-Medium Bowler">Fast-Medium Bowler</option>
                <option value="Spin Bowler">Spin Bowler</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Batting Style</label>
              <select
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Right-hand bat">Right-hand bat</option>
                <option value="Left-hand bat">Left-hand bat</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Bowling Style</label>
              <select
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Right-arm fast">Right-arm fast</option>
                <option value="Right-arm fast-medium">Right-arm fast-medium</option>
                <option value="Left-arm fast">Left-arm fast</option>
                <option value="Left-arm fast-medium">Left-arm fast-medium</option>
                <option value="Right-arm off-break">Right-arm off-break</option>
                <option value="Right-arm leg-break">Right-arm leg-break</option>
                <option value="Slow left-arm orthodox">Slow left-arm orthodox</option>
                <option value="Left-arm wrist spin">Left-arm wrist spin</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Height (cm) & Weight (kg)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  placeholder="Height cm"
                  className="w-1/2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  placeholder="Weight kg"
                  className="w-1/2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Player Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Guardian Name</label>
              <input
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Guardian Phone (Emergency)</label>
              <input
                type="text"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Strengths (comma separated)</label>
            <input
              type="text"
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Weaknesses (comma separated)</label>
            <input
              type="text"
              value={weaknesses}
              onChange={(e) => setWeaknesses(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-bold mb-1">Coach Notes</label>
            <textarea
              rows={2}
              value={coachNotes}
              onChange={(e) => setCoachNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
            />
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
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-950"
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
