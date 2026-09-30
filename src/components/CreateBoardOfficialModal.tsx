import React, { useState } from 'react';
import { BoardOfficial, BoardOfficialRole, CricketBoard, UserAccount } from '../types';
import { UniversalImageUploader } from './common/UniversalImageUploader';
import { X, Shield, Award, UserCheck, Calendar, Briefcase, FileText, CheckCircle2 } from 'lucide-react';

interface CreateBoardOfficialModalProps {
  board: CricketBoard;
  user: UserAccount;
  official?: BoardOfficial;
  isOpen: boolean;
  onClose: () => void;
  onSave: (officialData: Partial<BoardOfficial> & { fullName: string; boardId: string; officialRole: string }) => void;
}

const STANDARD_OFFICIAL_ROLES: BoardOfficialRole[] = [
  'President',
  'Chairman',
  'Vice President',
  'General Secretary',
  'Joint Secretary',
  'Finance Secretary',
  'Treasurer',
  'Chairman Selection Panel',
  'Chairman Scheduling Panel',
  'Chairman Umpires Panel',
  'Chairman Disciplinary Panel',
  'Chairman Tournament Committee',
  'Chairman Cricket Committee',
  'Chief Executive',
  'Competition Director',
  'Head of Cricket',
  'Chief Scorer',
  'Head of Officials',
  'Media Officer',
  'Broadcast Officer',
  'Committee Member',
  'Ceremony Official',
  'Award Presenter',
  'Other / Custom',
];

export const CreateBoardOfficialModal: React.FC<CreateBoardOfficialModalProps> = ({
  board,
  user,
  official,
  isOpen,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(official);

  const [fullName, setFullName] = useState(official?.fullName || '');
  const [photo, setPhoto] = useState(official?.photo || '');
  const [designation, setDesignation] = useState(official?.designation || '');
  const [roleSelect, setRoleSelect] = useState<string>(() => {
    if (!official) return 'President';
    return STANDARD_OFFICIAL_ROLES.includes(official.officialRole) ? official.officialRole : 'Other / Custom';
  });
  const [customRole, setCustomRole] = useState(() => {
    if (!official) return '';
    return STANDARD_OFFICIAL_ROLES.includes(official.officialRole) ? '' : official.officialRole;
  });
  const [employeeId, setEmployeeId] = useState(official?.employeeId || '');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>(official?.status || 'ACTIVE');
  const [startDate, setStartDate] = useState(official?.startDate || new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(official?.endDate || '');
  const [displayOrder, setDisplayOrder] = useState<number>(official?.displayOrder ?? 1);
  const [bio, setBio] = useState(official?.bio || '');
  const [broadcastPublic, setBroadcastPublic] = useState<boolean>(official?.broadcastPublic ?? true);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Official full name is required.');
      return;
    }

    const effectiveRole = roleSelect === 'Other / Custom' ? customRole.trim() : roleSelect;
    if (!effectiveRole) {
      setError('Official role or custom designation is required.');
      return;
    }

    const effectiveDesignation = designation.trim() || effectiveRole;

    onSave({
      officialId: official?.officialId,
      boardId: board.id,
      fullName: fullName.trim(),
      photo: photo.trim() || undefined,
      designation: effectiveDesignation,
      officialRole: effectiveRole,
      employeeId: employeeId.trim() || undefined,
      status,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      displayOrder: Number(displayOrder) || 1,
      bio: bio.trim() || undefined,
      broadcastPublic,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-8">
        {/* MODAL HEADER */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white tracking-tight">
                {isEditing ? 'Edit Board Official' : 'Register New Board Official'}
              </h3>
              <p className="text-xs text-slate-400">
                {board.name} · Official Broadcast Identity & Governance
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL FORM */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* PHOTO UPLOAD (UNIVERSAL IMAGE UPLOADER) */}
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center gap-5">
            <UniversalImageUploader
              value={photo}
              onChange={(dataUrl) => setPhoto(dataUrl)}
              onRemove={() => setPhoto('')}
              shape="circle"
              size="md"
              label="Official Portrait / Photograph"
              placeholderText="Tap to upload photo"
              helperText="Automatic crop & compression for HD broadcast"
            />
            <div className="space-y-1 text-center sm:text-left">
              <div className="text-xs font-bold text-slate-300">Broadcast Photo Guidelines</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Clear headshot or formal portrait against clean background. This photo will automatically appear in television scorebugs, dignitary introductions, and presentation ceremonies.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* FULL NAME */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
                Full Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Muhammad Imran Fahad"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-all font-medium"
                required
              />
            </div>

            {/* OFFICIAL ROLE SELECT */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                Official Role / Category <span className="text-rose-400">*</span>
              </label>
              <select
                value={roleSelect}
                onChange={(e) => setRoleSelect(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-all"
              >
                {STANDARD_OFFICIAL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* DESIGNATION / TITLE */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                Exact Designation / Title
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g., President & Executive Chairman"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>

            {/* CUSTOM ROLE (IF SELECTED) */}
            {roleSelect === 'Other / Custom' && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  Specify Custom Role
                </label>
                <input
                  type="text"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="e.g., High Performance Director"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-amber-500/50 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400 transition-all"
                  required
                />
              </div>
            )}

            {/* EMPLOYEE / REGISTRATION ID */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Official / Employee ID
              </label>
              <input
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="e.g., RICA-EXEC-001"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm font-mono focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>

            {/* DISPLAY ORDER */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Display Order Priority
              </label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 1)}
                min={1}
                max={99}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm font-mono focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>

            {/* START DATE */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Tenure Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>

            {/* STATUS */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Governance Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-all"
              >
                <option value="ACTIVE">ACTIVE (In Office)</option>
                <option value="INACTIVE">INACTIVE (Past / Concluded)</option>
              </select>
            </div>
          </div>

          {/* BIO / CREDENTIALS */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Official Bio & Credentials
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Summary of responsibilities, administrative history, and achievements..."
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-all resize-none"
            />
          </div>

          {/* BROADCAST PUBLIC TOGGLE */}
          <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/30 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                Enable for Live Broadcast Graphics
              </div>
              <p className="text-[11px] text-slate-400">
                Allows broadcast producers to display this official in lower-thirds, executive graphics, and award presentations.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={broadcastPublic}
                onChange={(e) => setBroadcastPublic(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* SUBMIT BUTTONS */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-lg shadow-indigo-600/30 transition-all"
            >
              {isEditing ? 'Save Changes' : 'Register Official'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
