import React, { useEffect, useState } from 'react';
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
  allTeams?: TournamentTeam[];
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
  allTeams,
  board,
  user,
  onPlayerRegistered,
  initialData,
}) => {
  const canUploadPhoto = isAppAdmin(user);
  const canManagePlayers = boardService.getUserBoardPermissions(board.id, user).canManagePlayers;
  const availableTeams = allTeams && allTeams.length > 0 ? allTeams : [team];

  const [selectedTeamId, setSelectedTeamId] = useState(initialData?.teamId || team.id);
  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>(initialData?.primaryRole || 'Top-order Batter');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>(initialData?.battingStyle || 'Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>(initialData?.bowlingStyle || 'Right-arm medium');
  const [isWicketkeeper, setIsWicketkeeper] = useState(!!initialData?.isWicketkeeper);
  const [status, setStatus] = useState<PlayerRegistrationStatus>(
    (initialData?.status as PlayerRegistrationStatus) || 'ACTIVE'
  );
  const [location, setLocation] = useState<PlayerLocationValue>({
    homeLocationLabel:
      initialData?.homeLocationLabel ||
      (initialData?.address && initialData.address !== 'Protected' ? initialData.address : ''),
    homeLocationMapUrl: initialData?.homeLocationMapUrl || '',
    homeLat: initialData?.homeLat,
    homeLng: initialData?.homeLng,
  });
  const [photoUrl, setPhotoUrl] = useState(initialData?.photoUrl || '');

  // Collapsible additional registry record fields
  const [showMoreDetails, setShowMoreDetails] = useState(Boolean(initialData?.fatherName || initialData?.cnic));
  const [fatherName, setFatherName] = useState(initialData?.fatherName || initialData?.guardianName || '');
  const [dob, setDob] = useState(initialData?.dob || '2004-06-15');
  const [cnic, setCnic] = useState(initialData?.cnic || '');
  const [registrationNumber, setRegistrationNumber] = useState(
    initialData?.registrationNumber || `PLY-${Math.floor(1000 + Math.random() * 9000)}`
  );

  const [showRawCnic, setShowRawCnic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setSelectedTeamId(initialData?.teamId || team.id);
  }, [initialData?.teamId, team.id]);

  if (!isOpen) return null;

  const activeTeam = availableTeams.find((t) => t.id === selectedTeamId) || team;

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
      setError(
        'Please enter the player home location address or paste a WhatsApp / Google Maps link (or tap Use Current Location).'
      );
      return;
    }

    if (!canManagePlayers || !user) {
      setError('Your board role does not have permission to register or modify board players.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload: Partial<Player> = {
        name: name.trim(),
        phone: phone.trim(),
        teamId: selectedTeamId,
        primaryRole,
        address: locPayload.address,
        homeLocationLabel: locPayload.homeLocationLabel,
        homeLocationMapUrl: locPayload.homeLocationMapUrl,
        homeLat: locPayload.homeLat,
        homeLng: locPayload.homeLng,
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

      // Photo field is strictly controlled by App Admin only
      if (canUploadPhoto) {
        payload.photoUrl = photoUrl.trim();
      }

      if (initialData) {
        const updated = boardService.updatePlayer(initialData.id, payload, user);
        onPlayerRegistered(updated);
      } else {
        const registered = boardService.registerPlayerToTeam(selectedTeamId, board.id, payload, user);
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
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                {initialData ? 'Edit Player Record' : 'Register New Player'}
              </h3>
              <p className="text-xs text-slate-400 truncate">
                {board.name} · {activeTeam.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form (App Admin & Authorized Officials) */}
        {!canManagePlayers ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">Authorized Role Required</h4>
              <p className="text-xs text-slate-400">
                Only App Administrators or authorized officials can register or edit board players.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg text-sm font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs font-medium"
              >
                {error}
              </div>
            )}

            {/* Section 1: Player Identity */}
            <section className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-300 border-b border-slate-800 pb-1.5">
                01. Player Identity
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Hamza Khan"
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Club / Team
                  </label>
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {availableTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Section 2: Playing Profile */}
            <section className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-300 border-b border-slate-800 pb-1.5">
                02. Playing Profile &amp; Eligibility
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Playing Role
                  </label>
                  <select
                    value={primaryRole}
                    onChange={(e) => setPrimaryRole(e.target.value as PrimaryRole)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Registration Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PlayerRegistrationStatus)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm font-medium text-emerald-300 focus:outline-none focus:border-emerald-500"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Batting Style
                  </label>
                  <select
                    value={battingStyle}
                    onChange={(e) => setBattingStyle(e.target.value as BattingStyle)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {BATTING_STYLES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Bowling Style
                  </label>
                  <select
                    value={bowlingStyle}
                    onChange={(e) => setBowlingStyle(e.target.value as BowlingStyle)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    {BOWLING_STYLES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={isWicketkeeper}
                  onChange={(e) => setIsWicketkeeper(e.target.checked)}
                  className="w-4 h-4 text-emerald-500 rounded border-slate-600 bg-slate-950"
                />
                <span>Also plays as Wicketkeeper</span>
              </label>
            </section>

            {/* Section 3: Home Location */}
            <section className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-300 border-b border-slate-800 pb-1.5">
                03. Home Location
              </h4>
              <PlayerLocationField
                value={location}
                onChange={setLocation}
                required
                defaultCity={activeTeam.location || board.city}
              />
            </section>

            {/* Admin-Only Photograph Section — Completely hidden from Officials and non-admins */}
            {canUploadPhoto && (
              <section className="space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-300 border-b border-slate-800 pb-1.5">
                  04. Player Photograph (Admin Only)
                </h4>
                <UniversalImageUploader
                  value={photoUrl}
                  onChange={setPhotoUrl}
                  onRemove={() => setPhotoUrl('')}
                  label="Upload or Update Player Photo"
                  placeholderText="Add photo for player profile & broadcasts"
                  shape="circle"
                  size="sm"
                  helperText="Visible only to App Administrators."
                />
              </section>
            )}

            {/* Collapsible Additional Record Details */}
            <section className="border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowMoreDetails((prev) => !prev)}
                className="w-full flex items-center justify-between py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
              >
                <span>Additional Record Details (Optional)</span>
                {showMoreDetails ? (
                  <ChevronUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {showMoreDetails && (
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Father&apos;s Name
                    </label>
                    <input
                      type="text"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      placeholder="Optional"
                      className="w-full min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500 tabular-nums"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-amber-300">CNIC / B-Form</label>
                      <button
                        type="button"
                        onClick={() => setShowRawCnic(!showRawCnic)}
                        className="text-[11px] text-slate-400 hover:text-amber-300 flex items-center gap-1"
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
                      className="w-full min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-amber-200 font-mono placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Registration ID
                    </label>
                    <input
                      type="text"
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                      className="w-full min-h-[38px] px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500 tabular-nums"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[40px] px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 flex items-center gap-2 transition whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{initialData ? 'Save Changes' : 'Register Player'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
