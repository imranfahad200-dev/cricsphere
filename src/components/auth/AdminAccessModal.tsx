import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Phone,
  Server,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { UserAccount } from '../../types';
import { AdminBackendLinkStatus, authService } from '../../services/authService';
import { isAppAdmin } from '../../utils/rbac';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  onSuccess?: (user: UserAccount) => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const userIsAdmin = isAppAdmin(currentUser);
  const [backendStatus, setBackendStatus] = useState<AdminBackendLinkStatus | null>(null);

  // Existing Admin promotes another mobile number
  const [promotePhone, setPromotePhone] = useState('');
  const [promoteName, setPromoteName] = useState('');
  const [promotePassword, setPromotePassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSuccessMsg(null);
    if (!isAppAdmin(currentUser)) {
      onClose();
      return;
    }
    authService
      .fetchAdminBackendLink()
      .then((status) => setBackendStatus(status))
      .catch(() => {});
  }, [isOpen, currentUser]);

  // Never render open admin setup/claim modal for non-admin users
  if (!isOpen || !userIsAdmin) return null;

  const handlePromoteMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!promotePhone.trim()) {
      setError('Enter the mobile number you want to grant App Admin access.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.promoteMobileToAdmin({
        phone: promotePhone.trim(),
        name: promoteName.trim() || undefined,
        password: promotePassword || undefined,
      });
      setSuccessMsg(res.message || 'Mobile number granted App Admin access.');
      setPromotePhone('');
      setPromoteName('');
      setPromotePassword('');
    } catch (err: any) {
      setError(err.message || 'Could not promote mobile number.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04091A]/85 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl border border-amber-500/35 bg-[#071128] shadow-2xl overflow-hidden my-4">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-cyan-500/10 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                Add Another App Admin
              </h2>
              <p className="text-xs text-slate-300 mt-0.5" dir="rtl">
                کسی بھی موبائل نمبر کو فوراً ایپ ایڈمن کے اختیارات دیں
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin access dialog"
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Connected App Admin Mobile & Server Backend Link Bar */}
        {backendStatus && (
          <div className="px-5 sm:px-6 pt-4">
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Server className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  {backendStatus.connectedToServer ? 'Server Connected' : 'Offline'} · Direct Admin Access
                </span>
              </span>
              <span className="font-mono text-cyan-300 inline-flex items-center gap-1">
                <Link2 className="w-3 h-3" />
                {backendStatus.backendLink}
              </span>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/45 text-xs text-rose-100 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-500/45 text-xs text-emerald-100 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handlePromoteMobileSubmit} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 space-y-1.5 leading-relaxed">
              <div>
                Enter any regular user&apos;s mobile number below to appoint them as an <strong>App Administrator</strong>.
              </div>
              <div className="text-[11px] text-amber-200/95" dir="rtl">
                بعد میں بننے والے ایڈمنز کو صرف آپ کے بعد کا درجہ ملے گا — وہ آپ کو یا کسی بھی پہلے سے موجود سینئر ایڈمن کو تبدیل، معطل یا ڈیلیٹ نہیں کر سکیں گے۔
              </div>
            </div>

            <div>
              <label htmlFor="promote-mobile-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Mobile Number to Promote · موبائل نمبر
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="promote-mobile-input"
                  type="tel"
                  value={promotePhone}
                  onChange={(e) => setPromotePhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="promote-name-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Name (Optional)
              </label>
              <input
                id="promote-name-input"
                type="text"
                value={promoteName}
                onChange={(e) => setPromoteName(e.target.value)}
                placeholder="e.g., Co-Admin"
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label htmlFor="promote-pwd-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Admin Password (Min 8 chars for new/passwordless mobile)
              </label>
              <input
                id="promote-pwd-input"
                type="password"
                value={promotePassword}
                onChange={(e) => setPromotePassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition flex items-center justify-center gap-2 shadow-lg"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Granting Admin...' : 'Grant App Admin Role'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
