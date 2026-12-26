import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
  X,
} from 'lucide-react';
import { UserAccount } from '../../types';
import { authService } from '../../services/authService';
import { SegmentedOtpInput } from './SegmentedOtpInput';
import { CricSphereLogo } from '../CricSphereLogo';

export type AuthPortalMode = 'login' | 'signup' | 'recovery';
type EntryView = 'signup' | 'mobile_login' | 'password' | 'recovery';
type AuthContactMethod = 'mobile' | 'gmail';

interface AuthPortalProps {
  initialMode?: 'login' | 'signup';
  isGate?: boolean;
  coScorerInviteMatchId?: string;
  onClose?: () => void;
  onSuccess: (user: UserAccount) => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  initialMode = 'signup',
  isGate = true,
  coScorerInviteMatchId,
  onClose,
  onSuccess,
}) => {
  const rememberedContact = authService.getLastKnownContact();
  const [entryView, setEntryView] = useState<EntryView>(() => {
    if (initialMode === 'login' || rememberedContact) {
      return 'mobile_login';
    }
    return 'signup';
  });

  useEffect(() => {
    if (initialMode === 'login') {
      setEntryView('mobile_login');
    } else if (initialMode === 'signup' && !rememberedContact) {
      setEntryView('signup');
    }
  }, [initialMode]);

  // Simple Mobile or Gmail state
  const [contactMethod, setContactMethod] = useState<AuthContactMethod>(
    () => rememberedContact?.method || 'mobile'
  );
  const [quickName, setQuickName] = useState('');
  const [phone, setPhone] = useState(() =>
    rememberedContact?.method === 'mobile' ? rememberedContact.value : ''
  );
  const [gmail, setGmail] = useState(() =>
    rememberedContact?.method === 'gmail' ? rememberedContact.value : ''
  );
  const [rememberDevice, setRememberDevice] = useState(true);

  // App Admin / Password Sign In state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [tempMfaToken, setTempMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [isBackupCodeMode, setIsBackupCodeMode] = useState(false);

  // Optional password recovery state
  const [recoveryStep, setRecoveryStep] = useState<1 | 2 | 3>(1);
  const [otpCode, setOtpCode] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [knownAdminDevice, setKnownAdminDevice] = useState<boolean>(() => authService.isKnownAdminDevice());

  const resetFeedback = () => {
    setError(null);
    setInfoMessage(null);
  };

  const switchView = (
    next: EntryView,
    options?: { prefillIdentifier?: string; info?: string; contactMethod?: AuthContactMethod }
  ) => {
    setEntryView(next);
    resetFeedback();
    setMfaRequired(false);
    setTempMfaToken('');
    setMfaCode('');
    setOtpCode('');
    setPassword('');
    if (options?.contactMethod) {
      setContactMethod(options.contactMethod);
    }
    if (options?.prefillIdentifier !== undefined) {
      setIdentifier(options.prefillIdentifier);
    }
    if (options?.info) {
      setInfoMessage(options.info);
    }
    if (next === 'recovery') {
      setRecoveryStep(1);
      setVerificationToken('');
    }
  };

  const isAdminEmailInput = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    return clean === 'imranfahad200@gmail.com' || clean === 'admin@cricsphere.com';
  };

  const isAdminMobileInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    return digits === '03026527624' || digits === '923026527624' || digits === '3026527624';
  };

  const openAdminPasswordView = (prefillId: string) => {
    authService.markKnownAdminDevice();
    setKnownAdminDevice(true);
    switchView('password', {
      prefillIdentifier: prefillId,
      info: 'Enter your App Admin password to sign in.',
    });
  };

  // ---------------- 1-STEP SIGN UP (NAME + MOBILE OR GMAIL) ----------------
  const handleQuickNameSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    const trimmedName = quickName.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    if (contactMethod === 'gmail' || (!phone.trim() && gmail.trim())) {
      const cleanedGmail = gmail.trim().toLowerCase();
      if (!cleanedGmail) {
        setError('Gmail address is required.');
        return;
      }
      if (isAdminEmailInput(cleanedGmail)) {
        switchView('password', {
          prefillIdentifier: cleanedGmail,
          info: 'Enter your App Admin password to sign in.',
        });
        return;
      }
      setLoading(true);
      try {
        const res = await authService.quickGmailSignup(trimmedName, cleanedGmail, rememberDevice);
        onSuccess(res.user);
      } catch (err: any) {
        if (err.requiresPassword || err.code === 'PASSWORD_LOGIN_REQUIRED') {
          switchView('password', {
            prefillIdentifier: cleanedGmail,
            info: 'Enter your App Admin password to sign in.',
          });
        } else {
          setError(err.message || 'Could not create your account.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanedPhone = phone.trim();
    if (!cleanedPhone) {
      setError('Mobile number is required.');
      return;
    }

    if (isAdminMobileInput(cleanedPhone)) {
      openAdminPasswordView(cleanedPhone);
      return;
    }

    if (cleanedPhone.includes('@')) {
      if (isAdminEmailInput(cleanedPhone)) {
        openAdminPasswordView(cleanedPhone.toLowerCase());
        return;
      }
      setLoading(true);
      try {
        const res = await authService.quickGmailSignup(trimmedName, cleanedPhone, rememberDevice);
        onSuccess(res.user);
      } catch (err: any) {
        if (err.requiresPassword || err.code === 'PASSWORD_LOGIN_REQUIRED') {
          openAdminPasswordView(cleanedPhone);
        } else {
          setError(err.message || 'Could not create your account.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const res = await authService.quickNameSignup(trimmedName, cleanedPhone, rememberDevice);
      onSuccess(res.user);
    } catch (err: any) {
      if (err.requiresPassword || err.code === 'PASSWORD_LOGIN_REQUIRED') {
        openAdminPasswordView(cleanedPhone);
      } else {
        setError(err.message || 'Could not create your account.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------------- 1-STEP SIGN IN (MOBILE OR GMAIL) ----------------
  const handleMobileLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    if (contactMethod === 'gmail' || phone.trim().includes('@')) {
      const cleanedGmail = (contactMethod === 'gmail' ? gmail : phone).trim().toLowerCase();
      if (!cleanedGmail) {
        setError('Please enter your Gmail address.');
        return;
      }
      if (isAdminEmailInput(cleanedGmail)) {
        switchView('password', {
          prefillIdentifier: cleanedGmail,
          info: 'Enter your App Admin password to sign in.',
        });
        return;
      }
      setLoading(true);
      try {
        const res = await authService.loginByGmail(cleanedGmail, rememberDevice);
        onSuccess(res.user);
      } catch (err: any) {
        if (err.requiresPassword || err.code === 'PASSWORD_LOGIN_REQUIRED') {
          switchView('password', {
            prefillIdentifier: cleanedGmail,
            info: 'Enter your App Admin password to sign in.',
          });
        } else if (err.needsSignup || err.code === 'ACCOUNT_NOT_FOUND') {
          setGmail(cleanedGmail);
          switchView('signup', {
            contactMethod: 'gmail',
            info: 'No account found on this Gmail yet — enter your Name below to create it.',
          });
        } else {
          setError(err.message || 'Could not sign in with this Gmail address.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanedPhone = phone.trim();
    if (!cleanedPhone) {
      setError('Please enter your mobile number.');
      return;
    }

    if (isAdminMobileInput(cleanedPhone)) {
      openAdminPasswordView(cleanedPhone);
      return;
    }

    setLoading(true);
    try {
      const res = await authService.loginByMobile(cleanedPhone, rememberDevice);
      onSuccess(res.user);
    } catch (err: any) {
      if (err.requiresPassword || err.code === 'PASSWORD_LOGIN_REQUIRED') {
        openAdminPasswordView(cleanedPhone);
      } else if (err.needsSignup || err.code === 'ACCOUNT_NOT_FOUND') {
        switchView('signup', {
          contactMethod: 'mobile',
          info: 'No account found on this mobile number yet — enter your Name below to create it.',
        });
      } else {
        setError(err.message || 'Could not sign in with this mobile number.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------------- APP ADMIN / PASSWORD SIGN IN ----------------
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!identifier.trim() || !password) {
      setError('Enter your mobile number or email, and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({ identifier: identifier.trim(), password });
      if (res.mfaRequired && res.tempToken) {
        setMfaRequired(true);
        setTempMfaToken(res.tempToken);
        setInfoMessage('Enter your 6-digit authenticator code.');
      } else if (res.user) {
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!mfaCode.trim()) {
      setError(isBackupCodeMode ? 'Enter your backup recovery code.' : 'Enter your 6-digit code.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.verifyMfaChallenge(tempMfaToken, mfaCode.trim(), !isBackupCodeMode);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  // ---------------- OPTIONAL PASSWORD RECOVERY ----------------
  const handleSendRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!phone.trim()) {
      setError('Enter your mobile number.');
      return;
    }
    setLoading(true);
    try {
      await authService.sendOtp(phone.trim(), 'recovery');
      setRecoveryStep(2);
      setInfoMessage(`Recovery code sent to ${authService.normalizePhoneDisplay(phone)}.`);
    } catch (err: any) {
      setError(err.message || 'Unable to send recovery SMS.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (otpCode.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.verifyOtp({ phone: phone.trim(), otp: otpCode, reason: 'recovery' });
      if (!res.verificationToken) throw new Error('Verification confirmation missing.');
      setVerificationToken(res.verificationToken);
      setRecoveryStep(3);
      setInfoMessage('Verified. Enter your new password.');
    } catch (err: any) {
      setError(err.message || 'Invalid recovery code.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (recoveryNewPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.recoverPassword({
        phone: phone.trim(),
        verificationToken,
        newPassword: recoveryNewPassword,
      });
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const cardTitle =
    entryView === 'signup'
      ? 'Create Account'
      : entryView === 'mobile_login'
      ? 'Sign In'
      : entryView === 'recovery'
      ? 'Reset Password'
      : mfaRequired
      ? 'Verification Code'
      : 'App Admin Sign In';

  const cardSubtitle =
    entryView === 'signup'
      ? 'Enter your name once with your mobile number or Gmail.'
      : entryView === 'mobile_login'
      ? 'Enter your registered mobile number or Gmail — no name needed.'
      : entryView === 'recovery'
      ? 'Restore password access with your mobile number.'
      : 'Sign in with your admin mobile or email and password.';

  const portalContent = (
    <div className="w-full max-w-md mx-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-xl space-y-6">
      {/* Simple Clean Brand + Heading */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <CricSphereLogo variant="icon" size={28} />
            <span className="font-display text-lg font-bold tracking-tight text-white">CricSphere</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">{cardTitle}</h1>
            <p className="text-sm text-slate-400 mt-1">{cardSubtitle}</p>
          </div>
        </div>

        {!isGate && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Simple Mode Switcher: Sign In | New Account */}
      {(entryView === 'signup' || entryView === 'mobile_login') && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => switchView('mobile_login')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              entryView === 'mobile_login'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchView('signup')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              entryView === 'signup'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            New Account
          </button>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs sm:text-sm text-rose-100 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {infoMessage && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-xs sm:text-sm text-emerald-100 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      {coScorerInviteMatchId && (
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200">
          Sign in below to join live match scoring.
        </div>
      )}

      {/* ==================== 1-STEP CREATE ACCOUNT ==================== */}
      {entryView === 'signup' && (
        <form onSubmit={handleQuickNameSignupSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                resetFeedback();
                setContactMethod('mobile');
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                contactMethod === 'mobile'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetFeedback();
                setContactMethod('gmail');
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                contactMethod === 'gmail'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>Gmail</span>
            </button>
          </div>

          <div>
            <label htmlFor="auth-quick-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-quick-name"
                type="text"
                required
                autoComplete="name"
                autoFocus
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="e.g., Ali Hassan"
                className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
              />
            </div>
          </div>

          {contactMethod === 'mobile' ? (
            <div>
              <label htmlFor="auth-quick-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-quick-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition tabular-nums"
                />
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="auth-quick-gmail" className="block text-xs font-medium text-slate-300 mb-1.5">
                Gmail Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-quick-gmail"
                  type="email"
                  required
                  autoComplete="email"
                  value={gmail}
                  onChange={(e) => setGmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
                />
              </div>
            </div>
          )}

          <label
            htmlFor="auth-remember-device"
            className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none"
          >
            <input
              id="auth-remember-device"
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="w-4 h-4 rounded border-slate-600 bg-slate-950 text-emerald-500 focus:ring-emerald-400 shrink-0"
            />
            <span>Keep me signed in on this device</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition whitespace-nowrap"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => switchView('mobile_login')}
              className="text-slate-300 hover:text-white transition py-1"
            >
              Already registered? Sign In
            </button>
            {knownAdminDevice && (
              <button
                type="button"
                onClick={() =>
                  openAdminPasswordView(phone.trim() || '0302 6527624')
                }
                className="text-slate-400 hover:text-amber-300 transition py-1 whitespace-nowrap"
              >
                App Admin
              </button>
            )}
          </div>
        </form>
      )}

      {/* ==================== 1-STEP SIGN IN ==================== */}
      {entryView === 'mobile_login' && (
        <form onSubmit={handleMobileLoginSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                resetFeedback();
                setContactMethod('mobile');
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                contactMethod === 'mobile'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetFeedback();
                setContactMethod('gmail');
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                contactMethod === 'gmail'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>Gmail</span>
            </button>
          </div>

          {contactMethod === 'mobile' ? (
            <div>
              <label htmlFor="auth-returning-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-returning-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  autoFocus
                  value={phone}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPhone(val);
                    if (isAdminMobileInput(val)) {
                      openAdminPasswordView(val.trim());
                    }
                  }}
                  placeholder="0300 1234567"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition tabular-nums"
                />
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="auth-returning-gmail" className="block text-xs font-medium text-slate-300 mb-1.5">
                Gmail Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-returning-gmail"
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  value={gmail}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGmail(val);
                    if (isAdminEmailInput(val)) {
                      openAdminPasswordView(val.trim().toLowerCase());
                    }
                  }}
                  placeholder="name@gmail.com"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
                />
              </div>
            </div>
          )}

          <label
            htmlFor="auth-remember-device-login"
            className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none"
          >
            <input
              id="auth-remember-device-login"
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="w-4 h-4 rounded border-slate-600 bg-slate-950 text-emerald-500 focus:ring-emerald-400 shrink-0"
            />
            <span>Keep me signed in on this device</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition whitespace-nowrap"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => switchView('signup')}
              className="text-slate-300 hover:text-white transition py-1"
            >
              Create New Account
            </button>
            {knownAdminDevice && (
              <button
                type="button"
                onClick={() =>
                  openAdminPasswordView(phone.trim() || '0302 6527624')
                }
                className="text-slate-400 hover:text-amber-300 transition py-1 whitespace-nowrap"
              >
                App Admin
              </button>
            )}
          </div>
        </form>
      )}

      {/* ==================== APP ADMIN / PASSWORD SIGN IN ==================== */}
      {entryView === 'password' && !mfaRequired && (
        <form onSubmit={handlePasswordLogin} className="space-y-4">
          <div>
            <label htmlFor="auth-login-identifier" className="block text-xs font-medium text-slate-300 mb-1.5">
              Mobile Number or Email
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Mobile number or email"
                className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="auth-login-password" className="text-xs font-medium text-slate-300">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  const normId = identifier.trim().toLowerCase().replace(/\s+/g, '');
                  const isAppAdminId =
                    normId.includes('3026527624') ||
                    normId === 'imranfahad200@gmail.com' ||
                    normId === 'admin@cricsphere.com' ||
                    normId.includes('3000000200') ||
                    normId.includes('3007654321');
                  if (isAppAdminId) {
                    setError(null);
                    setInfoMessage('Sign in with your configured App Admin password.');
                  } else {
                    switchView('recovery');
                  }
                }}
                className="text-xs text-slate-400 hover:text-white transition"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full min-h-[46px] pl-10 pr-12 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition whitespace-nowrap"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => switchView('signup')}
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to User Sign Up</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== MFA CHALLENGE ==================== */}
      {entryView === 'password' && mfaRequired && (
        <form onSubmit={handleMfaSubmit} className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-sm font-semibold text-white">Verification Code</span>
            <button
              type="button"
              onClick={() => {
                setMfaRequired(false);
                setTempMfaToken('');
                setMfaCode('');
                resetFeedback();
              }}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          </div>

          <div>
            <label htmlFor="auth-mfa-code" className="block text-xs font-medium text-slate-300 mb-1.5">
              {isBackupCodeMode ? 'Backup Recovery Code' : '6-Digit Code'}
            </label>
            <input
              id="auth-mfa-code"
              type="text"
              autoComplete="one-time-code"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder={isBackupCodeMode ? 'Enter backup code' : '123456'}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono tracking-widest text-white focus:outline-none focus:border-emerald-400"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setIsBackupCodeMode((prev) => !prev);
              setMfaCode('');
            }}
            className="text-xs text-slate-300 hover:text-white"
          >
            {isBackupCodeMode ? 'Use 6-digit code' : 'Use backup code'}
          </button>

          <button
            type="submit"
            disabled={loading || !mfaCode.trim()}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition"
          >
            {loading ? 'Verifying...' : 'Verify & Sign In'}
          </button>
        </form>
      )}

      {/* ==================== RECOVERY VIEW ==================== */}
      {entryView === 'recovery' && (
        <div className="space-y-4">
          {recoveryStep === 1 && (
            <form onSubmit={handleSendRecoveryOtp} className="space-y-4">
              <div>
                <label htmlFor="recovery-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Mobile Number
                </label>
                <input
                  id="recovery-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition whitespace-nowrap"
              >
                {loading ? 'Sending...' : 'Send Code'}
              </button>
            </form>
          )}

          {recoveryStep === 2 && (
            <form onSubmit={handleVerifyRecoveryOtp} className="space-y-4">
              <div className="text-xs text-slate-300">
                Enter the 6-digit code sent to <strong className="text-white">{authService.normalizePhoneDisplay(phone)}</strong>
              </div>
              <SegmentedOtpInput value={otpCode} onChange={setOtpCode} disabled={loading} hasError={!!error} />
              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition"
              >
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>
          )}

          {recoveryStep === 3 && (
            <form onSubmit={handleCompleteRecovery} className="space-y-3.5">
              <div>
                <label htmlFor="recovery-new-password" className="block text-xs font-medium text-slate-300 mb-1">
                  New Password (Min 8 characters)
                </label>
                <div className="relative">
                  <input
                    id="recovery-new-password"
                    type={showRecoveryPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={recoveryNewPassword}
                    onChange={(e) => setRecoveryNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full min-h-[46px] pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRecoveryPassword((prev) => !prev)}
                    aria-label={showRecoveryPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {showRecoveryPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="recovery-confirm-password" className="block text-xs font-medium text-slate-300 mb-1">
                  Confirm Password
                </label>
                <input
                  id="recovery-confirm-password"
                  type={showRecoveryPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={recoveryConfirmPassword}
                  onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition"
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => switchView('signup')}
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isGate) {
    return (
      <div className="min-h-screen min-h-[100dvh] bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-8">
        <div className="w-full">{portalContent}</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto">
      {portalContent}
    </div>
  );
};
