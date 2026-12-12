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
import { X, UserPlus, Shield, AlertTriangle, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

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
  const [fatherName, setFatherName] = useState(initialData?.fatherName || initialData?.guardianName || '');
  const [dob, setDob] = useState(initialData?.dob || '2004-06-15');
  const [cnic, setCnic] = useState(initialData?.cnic || '');
  const [photoUrl, setPhotoUrl] = useState(initialData?.photoUrl || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [address, setAddress] = useState(initialData?.address || `${board.city}, Pakistan`);
  const [registrationNumber, setRegistrationNumber] = useState(
    initialData?.registrationNumber || `PLY-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>(initialData?.primaryRole || 'Top-order Batter');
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
      setError('Full Name is required.');
      return;
    }
    if (!fatherName.trim()) {
      setError("Father's Name is required.");
      return;
    }
    if (!dob.trim()) {
      setError('Date of Birth is required.');
      return;
    }
    if (!cnic.trim()) {
      setError('CNIC / B-Form number is required.');
      return;
    }
    if (!phone.trim()) {
      setError('Mobile number is required.');
      return;
    }
    if (!photoUrl || !photoUrl.trim()) {
      setError('Player Profile Photograph is mandatory. Upload or capture an official headshot to proceed.');
      return;
    }

    if (!isAppAdmin(user)) {
      setError('Strict App Admin authorization required to register or modify board players.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (initialData) {
        const updated = boardService.updatePlayer(
          initialData.id,
          {
            name: name.trim(),
            fatherName: fatherName.trim(),
            guardianName: fatherName.trim(),
            dob,
            cnic: cnic.trim(),
            photoUrl: photoUrl.trim(),
            phone: phone.trim(),
            address: address.trim(),
            registrationNumber: registrationNumber.trim(),
            primaryRole,
            battingStyle,
            bowlingStyle,
            isWicketkeeper,
            status,
          },
          user
        );
        onPlayerRegistered(updated);
      } else {
        const registered = boardService.registerPlayerToTeam(
          team.id,
          board.id,
          {
            name: name.trim(),
            fatherName: fatherName.trim(),
            guardianName: fatherName.trim(),
            dob,
            cnic: cnic.trim(),
            photoUrl: photoUrl.trim(),
            phone: phone.trim(),
            address: address.trim(),
            registrationNumber: registrationNumber.trim(),
            primaryRole,
            battingStyle,
            bowlingStyle,
            isWicketkeeper,
            status,
          },
          user
        );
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
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">
                {initialData ? 'Edit Player Registration' : 'Register Official Player'}
              </h3>
              <p className="text-xs text-emerald-400">
                Affiliated Team: <span className="text-white font-bold">{team.name}</span> ({board.name})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form (App Admin Only) */}
        {!isAppAdmin(user) ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">App Admin Access Required</h4>
              <p className="text-xs text-slate-400">
                Only App Administrators can register or edit official board players.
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Full Name & Father Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Full Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hamza Khan"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-emerald-400/90 block mt-1">
                ✓ Multiple players with the same name are permitted in squads and clubs (distinguished by unique system ID and club badge).
              </span>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Father's Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="e.g. Niaz Ahmad Khan"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Date of Birth & Registration ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Date of Birth <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Player Registration ID <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="PLY-1029"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* CNIC / B-Form with Masking & Privacy Shield */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-amber-500/20 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider">
                CNIC / B-Form Number (Strictly Protected) <span className="text-rose-400">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowRawCnic(!showRawCnic)}
                className="text-xs text-slate-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
              >
                {showRawCnic ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Mask Input</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Reveal</span>
                  </>
                )}
              </button>
            </div>
            <div className="relative">
              <input
                type={showRawCnic ? 'text' : 'password'}
                required
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                placeholder="e.g. 37405-1234567-1"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-amber-200 font-mono focus:outline-none focus:border-amber-400 tracking-wider"
              />
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-0.5">
              <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Privacy rule: CNIC is automatically masked in public views and only accessible to Board/Team administrators.</span>
            </p>
          </div>

          {/* Photograph Upload (Mandatory for registration & broadcast graphics) */}
          <UniversalImageUploader
            value={photoUrl}
            onChange={setPhotoUrl}
            label="Player Photograph / Official Headshot *"
            placeholderText="Upload Mandatory Headshot"
            shape="circle"
            size="sm"
            helperText="Official player profile photo. Linked by playerId directly to CricSphere Broadcast Graphics."
          />

          {/* Mobile Number & Address */}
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
                Residential Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House #, Street, City"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Playing Role, Batting Style, Bowling Style */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Playing Role <span className="text-rose-400">*</span>
              </label>
              <select
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value as PrimaryRole)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Batting Style <span className="text-rose-400">*</span>
              </label>
              <select
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value as BattingStyle)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {BATTING_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Bowling Style
              </label>
              <select
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value as BowlingStyle)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-750 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {BOWLING_STYLES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Wicketkeeper Checkbox & Player Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <input
                type="checkbox"
                id="wk-checkbox"
                checked={isWicketkeeper}
                onChange={(e) => setIsWicketkeeper(e.target.checked)}
                className="w-4 h-4 text-emerald-500 rounded border-slate-700 bg-slate-900 focus:ring-emerald-500"
              />
              <label htmlFor="wk-checkbox" className="text-xs text-slate-200 cursor-pointer font-medium">
                Designated Wicketkeeper
              </label>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">Player Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PlayerRegistrationStatus)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-emerald-400 focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Eligibility Note */}
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              status === 'ACTIVE'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {status === 'ACTIVE' ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Eligible: This player can be selected for Playing XI in matches.</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>
                  Ineligible: Status is <strong>{status}</strong>. Only ACTIVE players can be fielded in Playing XI.
                </span>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="pt-2 flex justify-end gap-3">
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
              {initialData ? 'Update Registration' : 'Complete Registration'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
