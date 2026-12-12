import React, { useState } from 'react';
import { TournamentTeam, CricketBoard, UserAccount, TeamRegistrationStatus } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { X, Users, Shield, MapPin, Phone, Calendar, CheckCircle2, AlertTriangle } from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface RegisterBoardTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  board: CricketBoard;
  user: UserAccount | null;
  onTeamRegistered: (team: TournamentTeam) => void;
  initialData?: TournamentTeam;
}

export const RegisterBoardTeamModal: React.FC<RegisterBoardTeamModalProps> = ({
  isOpen,
  onClose,
  board,
  user,
  onTeamRegistered,
  initialData,
}) => {
  const [name, setName] = useState(initialData?.name || '');
  const [shortName, setShortName] = useState(initialData?.shortName || '');
  const [logo, setLogo] = useState(
    initialData?.logo ||
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80'
  );
  const [registrationNumber, setRegistrationNumber] = useState(
    initialData?.registrationNumber || `TM-REG-${Math.floor(100 + Math.random() * 900)}`
  );
  const [managerName, setManagerName] = useState(initialData?.managerName || '');
  const [coachName, setCoachName] = useState(initialData?.coachName || '');
  const [contactNumber, setContactNumber] = useState(initialData?.contactNumber || user?.phone || '+92 300 0000000');
  const [location, setLocation] = useState(initialData?.location || `${board.city}, ${board.region}`);
  const [registrationDate, setRegistrationDate] = useState(
    initialData?.registrationDate || new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<TeamRegistrationStatus>(
    (initialData?.status as TeamRegistrationStatus) || 'ACTIVE'
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Team Name is required.');
      return;
    }
    if (!managerName.trim()) {
      setError('Team Manager name is required.');
      return;
    }
    if (!contactNumber.trim()) {
      setError('Contact Number is required.');
      return;
    }

    if (!isAppAdmin(user)) {
      setError('Strict App Admin authorization required to register or update board teams.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (initialData) {
        const updated = boardService.updateTeam(
          initialData.id,
          {
            name: name.trim(),
            shortName: shortName.trim() || name.trim().substring(0, 4).toUpperCase(),
            logo: logo.trim(),
            registrationNumber: registrationNumber.trim(),
            managerName: managerName.trim(),
            coachName: coachName.trim() || 'Head Coach',
            contactNumber: contactNumber.trim(),
            location: location.trim(),
            registrationDate,
            status,
          },
          user
        );
        onTeamRegistered(updated);
      } else {
        const registered = boardService.registerTeamToBoard(
          board.id,
          {
            name: name.trim(),
            shortName: shortName.trim() || name.trim().substring(0, 4).toUpperCase(),
            logo: logo.trim(),
            registrationNumber: registrationNumber.trim(),
            managerName: managerName.trim(),
            coachName: coachName.trim() || 'Head Coach',
            contactNumber: contactNumber.trim(),
            location: location.trim(),
            registrationDate,
            status,
          },
          user
        );
        onTeamRegistered(registered);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to register team');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">
                {initialData ? 'Update Registered Team' : 'Register Team to Board'}
              </h3>
              <p className="text-xs text-emerald-400">Affiliating with: {board.name}</p>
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
                Only App Administrators can register teams to a Cricket Board.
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Team Name & Short Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Team Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!shortName) setShortName(e.target.value.substring(0, 4).toUpperCase());
                }}
                placeholder="e.g. Rawalpindi Kings CC"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Short Name / Code
              </label>
              <input
                type="text"
                value={shortName}
                maxLength={5}
                onChange={(e) => setShortName(e.target.value.toUpperCase())}
                placeholder="RWPK"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 uppercase font-mono"
              />
            </div>
          </div>

          {/* Registration ID & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Registration ID <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. TM-REG-101"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Registration Date <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Team Logo Upload */}
          <UniversalImageUploader
            value={logo}
            onChange={setLogo}
            label="Team Crest / Official Emblem"
            placeholderText="Tap to upload Team Crest"
            shape="square"
            size="sm"
            helperText="Auto-cropped square crest for squad cards & scorecards."
          />

          {/* Manager & Coach */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Team Manager <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="e.g. Tariq Mehmood"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Head Coach
              </label>
              <input
                type="text"
                value={coachName}
                onChange={(e) => setCoachName(e.target.value)}
                placeholder="e.g. Shoaib Sports Academy"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Contact Number & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Contact Number <span className="text-rose-400">*</span>
              </label>
              <input
                type="tel"
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder="+92 312 9988776"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Home Ground / Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Satellite Town, Rawalpindi"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Registration Status (ACTIVE vs DEACTIVE) */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">Registration Status</span>
                <span className="text-[11px] text-slate-400">
                  {status === 'ACTIVE'
                    ? 'Eligible to enter sanctioned tournaments, leagues, and daylight matches.'
                    : 'Deactivated teams cannot participate in competitions.'}
                </span>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStatus('ACTIVE')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                    status === 'ACTIVE'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  ACTIVE
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('DEACTIVE')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                    status === 'DEACTIVE'
                      ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  DEACTIVE
                </button>
              </div>
            </div>
            {status === 'DEACTIVE' && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>Notice: Deactivated teams cannot participate in matches until reactivated.</span>
              </div>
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
              {initialData ? 'Update Team' : 'Register Team'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
