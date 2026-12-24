import React, { useState } from 'react';
import { CricketBoard, UserAccount, BoardStatus } from '../types';
import { boardService } from '../services/boardService';
import { isAppAdmin } from '../utils/rbac';
import { X, Shield, Globe, MapPin, Building, Phone, Mail, FileText, CheckCircle2 } from 'lucide-react';
import { UniversalImageUploader } from './common/UniversalImageUploader';

interface CreateBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserAccount | null;
  onBoardCreated: (board: CricketBoard) => void;
  initialData?: CricketBoard;
}

const COUNTRIES = [
  'Pakistan',
  'India',
  'England',
  'Australia',
  'South Africa',
  'New Zealand',
  'Sri Lanka',
  'Bangladesh',
  'Afghanistan',
  'West Indies',
  'United Arab Emirates',
  'United States',
  'Canada',
  'Other',
];

export const CreateBoardModal: React.FC<CreateBoardModalProps> = ({
  isOpen,
  onClose,
  user,
  onBoardCreated,
  initialData,
}) => {
  const [name, setName] = useState(initialData?.name || '');
  const [logo, setLogo] = useState(
    initialData?.logo ||
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80'
  );
  const [country, setCountry] = useState(initialData?.country || 'Pakistan');
  const [region, setRegion] = useState(initialData?.region || 'Punjab');
  const [city, setCity] = useState(initialData?.city || 'Rawalpindi');
  const [registrationNumber, setRegistrationNumber] = useState(
    initialData?.registrationNumber || `CB-REG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [contactPerson, setContactPerson] = useState(initialData?.contactPerson || user?.name || '');
  const [mobile, setMobile] = useState(initialData?.mobile || user?.phone || '+92 300 1234567');
  const [email, setEmail] = useState(initialData?.email || user?.email || '');
  const [address, setAddress] = useState(
    initialData?.address || 'Rawalpindi Cricket Stadium Complex, Double Road'
  );
  const [description, setDescription] = useState(
    initialData?.description ||
      'Official cricket governing board managing clubs, daylight tournaments, and grassroots player pathways.'
  );
  const [status, setStatus] = useState<BoardStatus>(initialData?.status || 'ACTIVE');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Board Name is required.');
      return;
    }
    if (!country.trim()) {
      setError('Country is required.');
      return;
    }
    if (!city.trim()) {
      setError('City/District is required.');
      return;
    }
    if (!contactPerson.trim()) {
      setError('Contact Person is required.');
      return;
    }
    if (!mobile.trim()) {
      setError('Mobile Number is required.');
      return;
    }

    const allowedToSave = initialData
      ? boardService.getUserBoardPermissions(initialData.id, user).canEditBoardProfile
      : isAppAdmin(user);
    if (!allowedToSave) {
      setError(
        initialData
          ? 'Your board role does not have permission to edit this board profile.'
          : 'Strict App Admin authorization is required to create a new Cricket Board.'
      );
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (initialData) {
        const updated = boardService.updateBoard(
          initialData.id,
          {
            name: name.trim(),
            logo: logo.trim(),
            country: country.trim(),
            region: region.trim(),
            city: city.trim(),
            registrationNumber: registrationNumber.trim(),
            contactPerson: contactPerson.trim(),
            mobile: mobile.trim(),
            email: email.trim(),
            address: address.trim(),
            description: description.trim(),
            status,
          },
          user
        );
        onBoardCreated(updated);
      } else {
        const created = boardService.createBoard(
          {
            name: name.trim(),
            logo: logo.trim(),
            country: country.trim(),
            region: region.trim(),
            city: city.trim(),
            registrationNumber: registrationNumber.trim(),
            contactPerson: contactPerson.trim(),
            mobile: mobile.trim(),
            email: email.trim(),
            address: address.trim(),
            description: description.trim(),
            status,
          },
          user
        );
        onBoardCreated(created);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save Cricket Board');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">
                {initialData ? 'Edit Cricket Board' : 'Establish Cricket Board'}
              </h2>
              <p className="text-xs text-emerald-400/90 font-medium">
                Regional Cricket Authority, Associations & Governing Bodies
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form (App Admin, or Executive Officials when editing existing board) */}
        {!(initialData
          ? boardService.getUserBoardPermissions(initialData.id, user).canEditBoardProfile
          : isAppAdmin(user)) ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Authorized Role Required</h3>
              <p className="text-xs text-slate-400">
                {initialData
                  ? 'Only App Administrators, General Secretary, or President can edit this board profile.'
                  : 'Creating a new Cricket Board is restricted to App Administrators only.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-sm font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Board Name & Registration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Board Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rawalpindi District Cricket Association"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Board Registration / ID <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. PCB-REG-2026-RWP"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Country, Region & City */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Country <span className="text-rose-400">*</span>
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                State / Province / Region <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g. Punjab, Sindh, Delhi"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                City / District <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Rawalpindi, Lahore"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Board Logo Upload */}
          <UniversalImageUploader
            value={logo}
            onChange={setLogo}
            label="Board Emblem / Official Crest"
            placeholderText="Tap to upload Board Emblem"
            shape="square"
            size="md"
            helperText="Official board insignia automatically cropped & optimized."
          />

          {/* Contact Person, Mobile, Email */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Contact Person <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="e.g. Director of Operations"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Mobile Number <span className="text-rose-400">*</span>
              </label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. +92 300 1234567"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Official Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ricacricket.org"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Official Address */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Headquarters / Official Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Rawalpindi Cricket Stadium Complex, Double Road, Rawalpindi"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Board Description & Scope
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of the cricket board's jurisdiction and vision..."
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-750 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {/* Board Status */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-white block">Board Administrative Status</span>
              <span className="text-xs text-slate-400">
                ACTIVE boards can sanction teams, tournaments, and manage registrations.
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStatus('ACTIVE')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                  status === 'ACTIVE'
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                ACTIVE
              </button>
              <button
                type="button"
                onClick={() => setStatus('INACTIVE')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                  status === 'INACTIVE'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                INACTIVE
              </button>
            </div>
          </div>

          {/* Ownership Notice */}
          <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/80 text-[11px] text-slate-400 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Administrator Ownership: Stored securely under authenticated user ID{' '}
              <strong className="text-emerald-300 font-mono">{user?.id || 'guest'}</strong>
            </span>
          </div>

          {/* Submit */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl text-sm font-black bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {initialData ? 'Save Changes' : 'Establish Board'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
