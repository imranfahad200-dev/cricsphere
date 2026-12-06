import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { UserAccount } from '../../types';
import { AdminSetupStatus, authService } from '../../services/authService';
import { isAppAdmin } from '../../utils/rbac';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  onSuccess: (user: UserAccount) => void;
}

type ModalTab = 'activate' | 'signin' | 'promote';

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSuccess,
}) => {
  const userIsAdmin = isAppAdmin(currentUser);
  const [activeTab, setActiveTab] = useState<ModalTab>(userIsAdmin ? 'promote' : 'activate');
  const [setupStatus, setSetupStatus] = useState<AdminSetupStatus | null>(null);

  // Activate / Claim Admin form
  const [claimPhone, setClaimPhone] = useState(currentUser?.localMobile || currentUser?.phone || '');
  const [claimName, setClaimName] = useState(currentUser?.name || '');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimSetupCode, setClaimSetupCode] = useState('');
  const [showClaimPwd, setShowClaimPwd] = useState(false);

  // Switch to Existing Admin form
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [tempMfaToken, setTempMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');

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
    setMfaRequired(false);
    setTempMfaToken('');
    setMfaCode('');
    setClaimPhone(currentUser?.localMobile || currentUser?.phone || '');
    setClaimName(currentUser?.name || '');
    setActiveTab(isAppAdmin(currentUser) ? 'promote' : 'activate');

    authService
      .fetchAdminSetupStatus()
      .then((status) => {
        setSetupStatus(status);
        if (!isAppAdmin(currentUser) && status.claimed && !status.setupCodeRequired) {
          // Setup already claimed elsewhere, default cleanly so user can either see info or switch
          setActiveTab('signin');
        }
      })
      .catch(() => {});
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!claimPhone.trim()) {
      setError('Enter the mobile number for this App Admin account.');
      return;
    }
    if (claimPassword.length < 8) {
      setError('Choose a password of at least 8 characters to protect App Admin controls.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.claimAdminSetup({
        phone: claimPhone.trim(),
        name: claimName.trim() || undefined,
        password: claimPassword,
        setupCode: claimSetupCode.trim() || undefined,
      });
      setClaimPassword('');
      setClaimSetupCode('');
      onSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not activate App Admin privileges.');
    } finally {
      setLoading(false);
    }
  };

  const handleExistingAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!loginIdentifier.trim() || !loginPassword) {
      setError('Enter your admin mobile number or email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({
        identifier: loginIdentifier.trim(),
        password: loginPassword,
      });
      if (res.mfaRequired && res.tempToken) {
        setMfaRequired(true);
        setTempMfaToken(res.tempToken);
      } else if (res.user) {
        setLoginPassword('');
        onSuccess(res.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!mfaCode.trim()) {
      setError('Enter your 6-digit authenticator or backup code.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.verifyMfaChallenge(tempMfaToken, mfaCode.trim(), mfaCode.trim().length === 6);
      onSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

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

  const setupLockedForNonAdmin = Boolean(
    !userIsAdmin && setupStatus && setupStatus.claimed && !setupStatus.setupCodeRequired
  );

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
                {userIsAdmin ? 'Add Another App Admin' : 'App Admin Access & Setup'}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5" dir="rtl">
                {userIsAdmin
                  ? 'کسی بھی موبائل نمبر کو فوراً ایپ ایڈمن کے اختیارات دیں'
                  : 'ایپ ایڈمن کے تمام فنکشنز کھولنے کے لیے اپنا ایڈمن اکاؤنٹ ایکٹیویٹ کریں'}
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

        {/* Navigation Tabs for Standard Users */}
        {!userIsAdmin && (
          <div className="px-5 sm:px-6 pt-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#04091A] border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('activate');
                  setError(null);
                }}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  activeTab === 'activate'
                    ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Create / Make Me Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signin');
                  setError(null);
                }}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  activeTab === 'signin'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Switch to Existing Admin
              </button>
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

          {/* TAB 1: ACTIVATE / CLAIM APP ADMIN */}
          {activeTab === 'activate' && !userIsAdmin && (
            <form onSubmit={handleActivateSubmit} className="space-y-4">
              {setupStatus?.canClaimOpenSetup && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold text-white">One-Step Admin Setup Available</div>
                    <p className="text-emerald-200/90 leading-relaxed" dir="rtl">
                      ابھی ایپ کا ایڈمن سیٹ اپ خالی ہے۔ صرف اپنا موبائل نمبر اور پاسورڈ رکھ کر فوراً تمام ایڈمن فنکشنز ان لاک کریں۔
                    </p>
                  </div>
                </div>
              )}

              {setupLockedForNonAdmin && (
                <div className="p-3.5 rounded-2xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 space-y-1.5">
                  <div className="font-bold text-amber-300">First-Run Admin Already Claimed</div>
                  <p className="leading-relaxed">
                    Sign in on the <strong>Switch to Existing Admin</strong> tab, or ask an existing App Admin to grant your mobile number access inside Security RBAC.
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="modal-claim-phone" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Mobile Number · موبائل نمبر
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="modal-claim-phone"
                    type="tel"
                    value={claimPhone}
                    onChange={(e) => setClaimPhone(e.target.value)}
                    placeholder="0300 1234567"
                    disabled={setupLockedForNonAdmin}
                    className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="modal-claim-name" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Display Name (Optional)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="modal-claim-name"
                    type="text"
                    value={claimName}
                    onChange={(e) => setClaimName(e.target.value)}
                    placeholder="e.g., Club Owner / Imran"
                    disabled={setupLockedForNonAdmin}
                    className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="modal-claim-pwd" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Set Admin Password (Min 8 characters) · ایڈمن پاسورڈ
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="modal-claim-pwd"
                    type={showClaimPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    disabled={setupLockedForNonAdmin}
                    className="w-full min-h-[46px] pl-10 pr-11 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowClaimPwd((v) => !v)}
                    aria-label={showClaimPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white"
                  >
                    {showClaimPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {setupStatus?.setupCodeRequired && (
                <div>
                  <label htmlFor="modal-claim-code" className="block text-xs font-semibold text-amber-300 mb-1.5">
                    Server Admin Setup Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="modal-claim-code"
                      type="password"
                      value={claimSetupCode}
                      onChange={(e) => setClaimSetupCode(e.target.value)}
                      placeholder="Enter APP_ADMIN_SETUP_CODE"
                      className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-[#04091A] border border-amber-500/40 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || setupLockedForNonAdmin}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-emerald-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition shadow-lg"
              >
                {loading ? 'Activating App Admin...' : 'Activate App Admin & Unlock Functions'}
              </button>
            </form>
          )}

          {/* TAB 2: SIGN IN TO EXISTING ADMIN ACCOUNT */}
          {activeTab === 'signin' && !userIsAdmin && !mfaRequired && (
            <form onSubmit={handleExistingAdminLogin} className="space-y-4">
              <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-xs text-slate-200 leading-relaxed" dir="rtl">
                اگر آپ کے پاس پہلے سے موجود ایپ ایڈمن اکاؤنٹ ہے تو اس کا موبائل نمبر یا ای میل اور پاسورڈ درج کریں۔
              </div>

              <div>
                <label htmlFor="modal-admin-id" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Mobile Number or Email
                </label>
                <input
                  id="modal-admin-id"
                  type="text"
                  autoComplete="username"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="0300 0000000 or email@domain.com"
                  className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="modal-admin-pwd" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    id="modal-admin-pwd"
                    type={showLoginPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full min-h-[46px] pl-4 pr-11 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white"
                  >
                    {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition shadow-lg"
              >
                {loading ? 'Signing In...' : 'Sign In & Unlock Admin Functions'}
              </button>
            </form>
          )}

          {/* MFA Challenge inside Switch Tab */}
          {activeTab === 'signin' && !userIsAdmin && mfaRequired && (
            <form onSubmit={handleMfaVerify} className="space-y-4">
              <div className="text-xs text-slate-300">
                Enter your 6-digit authenticator code (or backup code) to complete Admin switch.
              </div>
              <input
                type="text"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="123456"
                className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#04091A] border border-slate-700 text-sm font-mono tracking-widest text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
              >
                {loading ? 'Verifying...' : 'Verify & Unlock'}
              </button>
            </form>
          )}

          {/* TAB 3: ALREADY ADMIN -> GRANT ADMIN ROLE TO ANY MOBILE NUMBER */}
          {userIsAdmin && (
            <form onSubmit={handlePromoteMobileSubmit} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 leading-relaxed">
                You are already an <strong>App Administrator</strong>. Enter any mobile number below to promote an existing member or create a new App Admin account in one step.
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
          )}
        </div>
      </div>
    </div>
  );
};
