import React, { useState } from 'react';
import {
  Player,
  TournamentTeam,
  CricketBoard,
  UserAccount,
  PlayerRegistrationStatus,
  BattingStyle,
  BowlingStyle,
  PrimaryRole,
} from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { formatLocationPayload } from '../utils/locationUtils';
import { X, UserPlus, Shield, Eye, EyeOff, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';
import { PlayerLocationField, PlayerLocationValue } from './common/PlayerLocationField';

interface RegisterBoardPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: TournamentTeam;
  board: CricketBoard;
  user: UserAccount | null;
  onPlayerRegistered: (player: Player) => void;
  initialData?: Player;
}

const ROLES: PrimaryRole[] = [
  'Top-order Batter',
  'Middle-order Batter',
  'Wicketkeeper Batter',
  'All-rounder (Batting)',
  'All-rounder (Bowling)',
  'Fast Bowler',
  'Spin Bowler',
];

const BATTING_STYLES: BattingStyle[] = ['Right-hand bat', 'Left-hand bat'];

const BOWLING_STYLES: BowlingStyle[] = [
  'Right-arm fast',
  'Right-arm fast-medium',
  'Right-arm medium',
  'Right-arm off-spin',
  'Right-arm leg-spin',
  'Left-arm fast',
  'Left-arm fast-medium',
  'Left-arm medium',
  'Left-arm orthodox spin',
  'Left-arm unorthodox (chinaman)',
  'None',
];

const STATUS_OPTIONS: PlayerRegistrationStatus[] = [
  'ACTIVE',
  'DEACTIVE',
  'SUSPENDED',
  'TRANSFERRED',
  'RETIRED',
];

export const RegisterBoardPlayerModal: React.FC<RegisterBoardPlayerModalProps> = ({
  isOpen,
  onClose,
  team,
  board,
  user,
  onPlayerRegistered,
  initialData,
}) => {
  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>(initialData?.primaryRole || 'Top-order Batter');
  const [location, setLocation] = useState<PlayerLocationValue>({
    homeLocationLabel: initialData?.homeLocationLabel || (initialData?.address && initialData.address !== 'Protected' ? initialData.address : ''),
    homeLocationMapUrl: initialData?.homeLocationMapUrl || '',
    homeLat: initialData?.homeLat,
    homeLng: initialData?.homeLng,
  });
  const [photoUrl, setPhotoUrl] = useState(initialData?.photoUrl || '');

  // Collapsed optional details
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [fatherName, setFatherName] = useState(initialData?.fatherName || initialData?.guardianName || '');
  const [dob, setDob] = useState(initialData?.dob || '2004-06-15');
  const [cnic, setCnic] = useState(initialData?.cnic || '');
  const [registrationNumber, setRegistrationNumber] = useState(
    initialData?.registrationNumber || `PLY-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [battingStyle, setBattingStyle] = useState<BattingStyle>(initialData?.battingStyle || 'Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>(initialData?.bowlingStyle || 'Right-arm medium');
  const [isWicketkeeper, setIsWicketkeeper] = useState(!!initialData?.isWicketkeeper);
  const [status, setStatus] = useState<PlayerRegistrationStatus>(
    (initialData?.status as PlayerRegistrationStatus) || 'ACTIVE'
  );

  const [showRawCnic, setShowRawCnic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Player Full Name is required.');
      return;
    }
    if (!phone.trim()) {
      setError('Mobile Number is required.');
      return;
    }

    const locPayload = formatLocationPayload({
      label: location.homeLocationLabel,
      mapUrl: location.homeLocationMapUrl,
      lat: location.homeLat,
      lng: location.homeLng,
    });

    if (!locPayload.homeLocationLabel && !locPayload.homeLocationMapUrl) {
      setError('Please enter the player home location address or paste a WhatsApp / Google Maps link (or tap Use Current Location).');
      return;
    }

    if (!boardService.getUserBoardPermissions(board.id, user).canManagePlayers) {
      setError('Your board role does not have permission to register or modify board players.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        primaryRole,
        address: locPayload.address,
        homeLocationLabel: locPayload.homeLocationLabel,
        homeLocationMapUrl: locPayload.homeLocationMapUrl,
        homeLat: locPayload.homeLat,
        homeLng: locPayload.homeLng,
        photoUrl: photoUrl.trim(),
        fatherName: fatherName.trim(),
        guardianName: fatherName.trim(),
        dob,
        cnic: cnic.trim(),
        registrationNumber: registrationNumber.trim(),
        battingStyle,
        bowlingStyle,
        isWicketkeeper,
        status,
      };

      if (initialData) {
        const updated = boardService.updatePlayer(initialData.id, payload, user);
        onPlayerRegistered(updated);
      } else {
        const registered = boardService.registerPlayerToTeam(team.id, board.id, payload, user);
        onPlayerRegistered(registered);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to register player');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                {initialData ? 'Edit Player' : 'Quick Register Player'}
              </h3>
              <p className="text-[11px] text-emerald-400">
                Club: <span className="text-white font-bold">{team.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form (App Admin & Authorized Officials) */}
        {!boardService.getUserBoardPermissions(board.id, user).canManagePlayers ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">Authorized Role Required</h4>
              <p className="text-xs text-slate-400">
                Only App Administrators or authorized officials (e.g. General Secretary, Selection Panel) can register or edit board players.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-sm font-bold text-slate-200 bg-slate-800 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}

            {/* Essential 1: Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Player Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hamza Khan"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Essential 2 & 3: Mobile Number & Playing Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Mobile Number <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Playing Role
                </label>
                <select
                  value={primaryRole}
                  onChange={(e) => setPrimaryRole(e.target.value as PrimaryRole)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Essential 4: Home Location & Google Maps Pin (Mandatory) */}
            <PlayerLocationField
              value={location}
              onChange={setLocation}
              required
              defaultCity={team.location || board.city}
            />

            {/* Optional Photo Upload */}
            <UniversalImageUploader
              value={photoUrl}
              onChange={setPhotoUrl}
              onRemove={() => setPhotoUrl('')}
              label="Player Photo (Optional)"
              placeholderText="Add photo now or later on profile"
              shape="circle"
              size="sm"
              helperText="Optional. App Admin can upload or update it anytime on the player profile."
            />

            {/* Collapsed Optional Details Toggle */}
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
                <div className="mt-3 space-y-3 p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Father's Name
                      </label>
                      <input
                        type="text"
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value)}
                        placeholder="Optional"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-amber-300">CNIC / B-Form</label>
                        <button
                          type="button"
                          onClick={() => setShowRawCnic(!showRawCnic)}
                          className="text-[10px] text-slate-400 hover:text-amber-300 flex items-center gap-1"
                        >
                          {showRawCnic ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          <span>{showRawCnic ? 'Mask' : 'Reveal'}</span>
                        </button>
                      </div>
                      <input
                        type={showRawCnic ? 'text' : 'password'}
                        value={cnic}
                        onChange={(e) => setCnic(e.target.value)}
                        placeholder="Optional"
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-amber-200 font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Registration ID
                      </label>
                      <input
                        type="text"
                        value={registrationNumber}
                        onChange={(e) => setRegistrationNumber(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Batting Style</label>
                      <select
                        value={battingStyle}
                        onChange={(e) => setBattingStyle(e.target.value as BattingStyle)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-white focus:outline-none"
                      >
                        {BATTING_STYLES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Bowling Style</label>
                      <select
                        value={bowlingStyle}
                        onChange={(e) => setBowlingStyle(e.target.value as BowlingStyle)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-750 rounded-xl text-xs text-white focus:outline-none"
                      >
                        {BOWLING_STYLES.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-center">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isWicketkeeper}
                        onChange={(e) => setIsWicketkeeper(e.target.checked)}
                        className="w-4 h-4 text-emerald-500 rounded border-slate-700 bg-slate-900"
                      />
                      <span>Wicketkeeper</span>
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as PlayerRegistrationStatus)}
                      className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-emerald-400 focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl text-sm font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 flex items-center gap-2 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                {initialData ? 'Save Changes' : 'Register Player'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
