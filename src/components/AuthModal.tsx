import React, { useState, useEffect } from 'react';
import { UserAccount, UserRole } from '../types';
import { authService, normalizePhone } from '../services/authService';
import {
  X,
  Lock,
  Mail,
  User,
  Building,
  Phone,
  ShieldCheck,
  CheckCircle2,
  LogIn,
  UserPlus,
  AlertCircle,
  Sparkles,
  Smartphone,
  KeyRound,
  ArrowRight,
  RotateCcw,
  Check,
  ShieldAlert,
  ArrowLeft,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: UserAccount) => void;
  initialMode?: 'login' | 'signup' | 'otp' | 'recover' | 'admin';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
}) => {
  const resolveTabFromMode = (mode?: AuthModalProps['initialMode']): 'login' | 'signup' | 'recover' | 'admin' => {
    if (mode === 'recover') return 'recover';
    if (mode === 'signup') return 'signup';
    if (mode === 'admin') return 'admin';
    return 'login';
  };

  const [activeTab, setActiveTab] = useState<'login' | 'signup' | 'recover' | 'admin'>(() =>
    resolveTabFromMode(initialMode)
  );
  const [loginMethod, setLoginMethod] = useState<'phone_password' | 'phone_otp' | 'email_password'>(
    initialMode === 'otp' ? 'phone_otp' : 'phone_password'
  );
  
  // Signup multi-step: 1 = Enter phone, 2 = Verify OTP, 3 = Profile & Password
  const [signupStep, setSignupStep] = useState<1 | 2 | 3>(1);

  // Recovery multi-step: 1 = Enter phone, 2 = Verify OTP & set new password
  const [recoverStep, setRecoverStep] = useState<1 | 2>(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Shared Form Fields
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('coach');
  const [organization, setOrganization] = useState('');
  const [bio, setBio] = useState('');

  // OTP Fields
  const [otpCode, setOtpCode] = useState('');
  const [otpHint, setOtpHint] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [mfaTempToken, setMfaTempToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  // Sync active tab and method whenever modal opens or initialMode changes
  useEffect(() => {
    if (!isOpen) return;
    const nextTab = resolveTabFromMode(initialMode);
    setActiveTab(nextTab);
    if (initialMode === 'otp') {
      setLoginMethod('phone_otp');
    } else if (nextTab === 'admin') {
      setLoginMethod('email_password');
      if (!email) {
        setEmail('imranfahad200@gmail.com');
      }
    }
    setMfaTempToken(null);
    setMfaCode('');
    setError(null);
    setErrorCode(null);
    setSuccessMessage(null);
  }, [isOpen, initialMode]);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  if (!isOpen) return null;

  const resetMessages = () => {
    setError(null);
    setErrorCode(null);
    setSuccessMessage(null);
  };

  const handleQuickTestLogin = async () => {
    setLoading(true);
    resetMessages();
    try {
      const user = await authService.login('coach@cricsphere.com', 'criccoach123');
      setSuccessMessage(`Logged in as CricSphere ${user.name}!`);
      setTimeout(() => {
        if (onSuccess) onSuccess(user);
        onClose();
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    resetMessages();
    try {
      const defaultEmail = email ? email : 'coach.director@cricsphere.com';
      const defaultName = name ? name : 'CricSphere Coach';
      const user = await authService.loginWithGoogle({
        email: defaultEmail,
        name: defaultName,
        role,
      });
      setSuccessMessage(`Signed in via Google as ${user.name}!`);
      setTimeout(() => {
        if (onSuccess) onSuccess(user);
        onClose();
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  // ===================== LOGIN ACTIONS =====================
  const handlePasswordLogin = async (e: React.FormEvent, forceEmailIdentifier = false) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    const useEmail = forceEmailIdentifier || loginMethod === 'email_password';
    const identifier = useEmail ? email : phone;
    if (!identifier.trim()) {
      setError(useEmail ? 'Please enter your email address' : 'Please enter your mobile phone number');
      setLoading(false);
      return;
    }
    if (!password) {
      setError('Please enter your password');
      setLoading(false);
      return;
    }

    try {
      const user = await authService.login(identifier.trim(), password);
      setSuccessMessage(`Welcome back, ${user.name}!`);
      setTimeout(() => {
        if (onSuccess) onSuccess(user);
        onClose();
      }, 500);
    } catch (err: any) {
      if (err.code === 'MFA_REQUIRED' && err.tempToken) {
        setMfaTempToken(err.tempToken);
        setSuccessMessage('Password verified. Enter your 6-digit 2FA / backup code to complete sign in.');
      } else {
        setError(err.message || 'Failed to sign in. Please verify your credentials.');
        setErrorCode(err.code || null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfaLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaTempToken || !mfaCode.trim()) return;
    resetMessages();
    setLoading(true);
    try {
      const user = await authService.verifyMfa(mfaTempToken, mfaCode);
      setMfaTempToken(null);
      setMfaCode('');
      setSuccessMessage(`2FA verified! Signed in as ${user.name}.`);
      setTimeout(() => {
        if (onSuccess) onSuccess(user);
        onClose();
      }, 400);
    } catch (err: any) {
      setError(err.message || 'Invalid MFA verification code.');
      setErrorCode(err.code || null);
    } finally {
      setLoading(false);
    }
  };

  const handleSendLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!phone.trim()) {
      setError('Please enter your mobile phone number');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.sendOtp(phone, 'login');
      setCooldownSeconds(res.cooldownSeconds || 60);
      if (res.otpCode) {
        setOtpHint(res.otpCode);
        setOtpCode(res.otpCode); // Pre-fill for instant test convenience
      }
      setSuccessMessage(`Verification code sent to ${phone}`);
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP.');
      setErrorCode(err.code || null);
      if (err.retryAfterSeconds) {
        setCooldownSeconds(err.retryAfterSeconds);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpCode.trim()) {
      setError('Please enter the 6-digit verification code');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.verifyOtp({
        phone,
        otp: otpCode,
        reason: 'login',
      });
      if (res.user) {
        setSuccessMessage(`Mobile verified! Welcome, ${res.user.name}.`);
        setTimeout(() => {
          if (onSuccess) onSuccess(res.user!);
          onClose();
        }, 500);
      }
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please check the code and try again.');
      setErrorCode(err.code || null);
    } finally {
      setLoading(false);
    }
  };

  // ===================== SIGNUP ACTIONS =====================
  const handleSendSignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!phone.trim()) {
      setError('Please enter your mobile phone number');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.sendOtp(phone, 'signup');
      setCooldownSeconds(res.cooldownSeconds || 60);
      if (res.otpCode) {
        setOtpHint(res.otpCode);
        setOtpCode(res.otpCode);
      }
      setSignupStep(2);
      setSuccessMessage(`One-time verification code sent to ${phone}`);
    } catch (err: any) {
      setError(err.message || 'Failed to dispatch verification code.');
      setErrorCode(err.code || null);
      if (err.retryAfterSeconds) {
        setCooldownSeconds(err.retryAfterSeconds);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpCode.trim()) {
      setError('Please enter the 6-digit verification code');
      return;
    }
    setLoading(true);
    try {
      await authService.verifyOtp({
        phone,
        otp: otpCode,
        reason: 'signup',
      });
      setSignupStep(3);
      setSuccessMessage('Mobile number verified! Please configure your profile.');
    } catch (err: any) {
      setError(err.message || 'Invalid or expired verification code.');
      setErrorCode(err.code || null);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!name.trim()) {
      setError('Please enter your full name');
      return;
    }
    setLoading(true);
    try {
      const user = await authService.signup({
        name,
        phone,
        password: password.trim() ? password : undefined,
        email: email.trim() ? email : undefined,
        role,
        organization: organization.trim() || 'CricSphere Club Member',
        bio: bio.trim() || '',
      });
      setSuccessMessage(`Account created successfully! Welcome, ${user.name}.`);
      setTimeout(() => {
        if (onSuccess) onSuccess(user);
        onClose();
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Failed to create account.');
      setErrorCode(err.code || null);
    } finally {
      setLoading(false);
    }
  };

  // ===================== RECOVERY ACTIONS =====================
  const handleSendRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!phone.trim()) {
      setError('Please enter the mobile number registered to your account');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.sendOtp(phone, 'recovery');
      setCooldownSeconds(res.cooldownSeconds || 60);
      if (res.otpCode) {
        setOtpHint(res.otpCode);
        setOtpCode(res.otpCode);
      }
      setRecoverStep(2);
      setSuccessMessage(`Recovery verification code sent to ${phone}`);
    } catch (err: any) {
      setError(err.message || 'Failed to send recovery code.');
      setErrorCode(err.code || null);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpCode.trim()) {
      setError('Please enter the 6-digit verification code');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError('Please enter a new password with at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.recoverPassword({
        phone,
        otp: otpCode,
        newPassword,
      });
      setSuccessMessage(res.message || 'Password reset successfully! Logged in.');
      setTimeout(() => {
        if (onSuccess) onSuccess(res.user);
        onClose();
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
      setErrorCode(err.code || null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="relative p-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border-b border-emerald-900/40">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-900 text-amber-400 border border-emerald-500/30 shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                {activeTab === 'admin'
                  ? 'App Administrator Sign In'
                  : activeTab === 'login'
                  ? 'Sign In to CricSphere'
                  : activeTab === 'signup'
                  ? 'Create CricSphere Account'
                  : 'Account Recovery'}
              </h3>
              <p className="text-xs text-slate-400">
                {activeTab === 'admin'
                  ? 'Full Platform Authority • Command Center, Ads, Payments, Security & Themes'
                  : 'Authoritative Identity & Tournament Operations Platform'}
              </p>
            </div>
          </div>

          {/* Primary Tab Navigation */}
          <div className="grid grid-cols-4 gap-1 mt-4 p-1 bg-slate-800/80 rounded-xl border border-slate-700/60 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setMfaTempToken(null);
                resetMessages();
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition ${
                activeTab === 'login'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setLoginMethod('email_password');
                if (!email) setEmail('imranfahad200@gmail.com');
                setMfaTempToken(null);
                resetMessages();
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition ${
                activeTab === 'admin'
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-amber-300/80 hover:text-amber-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>App Admin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('signup');
                setSignupStep(1);
                setMfaTempToken(null);
                resetMessages();
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition ${
                activeTab === 'signup'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('recover');
                setRecoverStep(1);
                setMfaTempToken(null);
                resetMessages();
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1 transition ${
                activeTab === 'recover'
                  ? 'bg-amber-600/40 border border-amber-500 text-amber-300 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recovery</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          
          {/* Alerts / Error feedback */}
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-950/70 border border-red-800/70 text-red-200 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>

              {/* CORE IDENTITY RULE: Account already exists banner with one-click actions */}
              {errorCode === 'ACCOUNT_EXISTS' && (
                <div className="mt-2 pt-2 border-t border-red-800/40 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('login');
                      setLoginMethod('phone_password');
                      resetMessages();
                    }}
                    className="py-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition flex items-center gap-1"
                  >
                    <LogIn className="w-3 h-3" />
                    Sign In with this Number
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('recover');
                      setRecoverStep(1);
                      resetMessages();
                    }}
                    className="py-1 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold transition flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Recover Account / Reset Password
                  </button>
                </div>
              )}

              {/* Account locked action */}
              {errorCode === 'ACCOUNT_LOCKED' && (
                <div className="mt-2 pt-2 border-t border-red-800/40">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('recover');
                      setRecoverStep(1);
                      resetMessages();
                    }}
                    className="py-1 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold transition flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Password via Mobile OTP
                  </button>
                </div>
              )}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* ======================= TAB 1: SIGN IN ======================= */}
          {activeTab === 'login' && (
            <div className="space-y-4">
              
              {/* Method Switcher */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800/70 rounded-xl border border-slate-700/60 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('phone_password');
                    resetMessages();
                  }}
                  className={`py-1.5 px-2 rounded-lg transition text-center ${
                    loginMethod === 'phone_password'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Phone + Pass
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('phone_otp');
                    resetMessages();
                  }}
                  className={`py-1.5 px-2 rounded-lg transition text-center ${
                    loginMethod === 'phone_otp'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Phone OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email_password');
                    resetMessages();
                  }}
                  className={`py-1.5 px-2 rounded-lg transition text-center ${
                    loginMethod === 'email_password'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Email + Pass
                </button>
              </div>

              {/* Login Form: Password Flow */}
              {loginMethod !== 'phone_otp' ? (
                <form onSubmit={handlePasswordLogin} className="space-y-3.5">
                  {loginMethod === 'email_password' ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Email Address <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="e.g. coach@cricsphere.com"
                          className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Mobile Phone Number <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 0300 1234567 or +92 300 1234567"
                          className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Pakistani mobile numbers automatically normalize to canonical standard.
                      </p>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-300">
                        Password <span className="text-red-400">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('recover');
                          resetMessages();
                        }}
                        className="text-[11px] text-emerald-400 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                  >
                    {loading ? (
                      <span>Signing In...</span>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        Sign In
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* Login Form: Mobile OTP Flow */
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Registered Mobile Number <span className="text-red-400">*</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Smartphone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 0300 1234567"
                          className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSendLoginOtp}
                        disabled={loading || cooldownSeconds > 0}
                        className="px-3 py-2 bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/50 text-emerald-300 text-xs font-semibold rounded-xl transition disabled:opacity-50 shrink-0"
                      >
                        {cooldownSeconds > 0 ? `Resend (${cooldownSeconds}s)` : 'Send OTP'}
                      </button>
                    </div>
                  </div>

                  {otpHint && (
                    <div className="p-2.5 bg-amber-950/40 border border-amber-500/30 rounded-xl text-[11px] text-amber-300 flex items-center justify-between">
                      <span>One-Time Code (Demo Preview):</span>
                      <strong className="font-mono text-sm tracking-wider text-amber-400">{otpHint}</strong>
                    </div>
                  )}

                  <form onSubmit={handleVerifyLoginOtp} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Enter 6-Digit OTP Code <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="123456"
                          className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-center text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !otpCode}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <span>Verifying...</span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Verify & Sign In
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* Alternate Continues */}
              <div className="mt-4 pt-4 border-t border-slate-800 space-y-2">
                {mfaTempToken && (
                  <form onSubmit={handleVerifyMfaLogin} className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2.5 mb-2">
                    <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4" />
                      <span>Two-Factor Verification Required</span>
                    </div>
                    <input
                      type="text"
                      required
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      placeholder="6-digit TOTP or backup code"
                      className="w-full px-3 py-2 bg-slate-900 border border-amber-500/40 rounded-lg text-xs text-white font-mono text-center tracking-widest focus:outline-none focus:border-amber-400"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => { setMfaTempToken(null); setMfaCode(''); }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading || !mfaCode.trim()}
                        className="flex-1 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition"
                      >
                        {loading ? 'Verifying...' : 'Complete Sign In'}
                      </button>
                    </div>
                  </form>
                )}

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2.5 transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickTestLogin}
                  disabled={loading}
                  className="w-full py-2 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-emerald-500/20 text-amber-400 text-xs font-semibold flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Quick Sign In as CricSphere Head Coach</span>
                </button>
              </div>
            </div>
          )}

          {/* ======================= APP ADMIN BUILT-IN SIGN IN ======================= */}
          {activeTab === 'admin' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-200/90 leading-relaxed">
                <div className="font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Authoritative App Administrator Access</span>
                </div>
                <p>
                  Grants full Super Admin control across AI Command Center, Advertising, Payment Systems, Security &amp; RBAC, Global Themes, Broadcasts, Boards, and Tournaments inside the built app.
                </p>
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                  Select Authorized Administrator Account:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('imranfahad200@gmail.com');
                      resetMessages();
                    }}
                    className={`p-2 rounded-xl border text-left transition ${
                      email.toLowerCase() === 'imranfahad200@gmail.com'
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Project Owner
                    </span>
                    <span className="block text-[11px] font-mono truncate">
                      imranfahad200@gmail.com
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin@cricsphere.com');
                      resetMessages();
                    }}
                    className={`p-2 rounded-xl border text-left transition ${
                      email.toLowerCase() === 'admin@cricsphere.com'
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Master Admin
                    </span>
                    <span className="block text-[11px] font-mono truncate">
                      admin@cricsphere.com
                    </span>
                  </button>
                </div>
              </div>

              {mfaTempToken ? (
                <form onSubmit={handleVerifyMfaLogin} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-amber-300 mb-1">
                      Two-Factor Verification Code <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-amber-400" />
                      <input
                        type="text"
                        required
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        placeholder="6-digit TOTP or backup code"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-amber-500/50 rounded-xl text-center text-sm font-mono tracking-widest text-white focus:outline-none focus:border-amber-400 transition"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setMfaTempToken(null); setMfaCode(''); }}
                      className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !mfaCode.trim()}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 transition"
                    >
                      {loading ? 'Verifying...' : 'Verify & Unlock App Admin'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={(e) => handlePasswordLogin(e, true)} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Administrator Email <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="imranfahad200@gmail.com"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-300">
                        Administrator Password <span className="text-red-400">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('recover');
                          resetMessages();
                        }}
                        className="text-[11px] text-amber-400 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 text-xs font-extrabold shadow-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span>Verifying App Administrator...</span>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Sign In as App Administrator</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ======================= TAB 2: SIGN UP ======================= */}
          {activeTab === 'signup' && (
            <div className="space-y-4">
              {/* Stepper Indicator */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px]">
                <div className={`flex items-center gap-1.5 ${signupStep >= 1 ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${signupStep >= 1 ? 'bg-emerald-600 text-white' : 'bg-slate-800'}`}>1</span>
                  <span>Mobile</span>
                </div>
                <div className="w-6 h-0.5 bg-slate-800" />
                <div className={`flex items-center gap-1.5 ${signupStep >= 2 ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${signupStep >= 2 ? 'bg-emerald-600 text-white' : 'bg-slate-800'}`}>2</span>
                  <span>Verify OTP</span>
                </div>
                <div className="w-6 h-0.5 bg-slate-800" />
                <div className={`flex items-center gap-1.5 ${signupStep === 3 ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${signupStep === 3 ? 'bg-emerald-600 text-white' : 'bg-slate-800'}`}>3</span>
                  <span>Profile</span>
                </div>
              </div>

              {/* Step 1: Mobile Phone */}
              {signupStep === 1 && (
                <form onSubmit={handleSendSignupOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Mobile Phone Number <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 0300 1234567 or +92 300 1234567"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                    <div className="p-2.5 mt-2 rounded-xl bg-slate-800/50 border border-slate-700/50 text-[11px] text-slate-400">
                      <strong>Rule:</strong> One verified mobile number = One CricSphere account. You will receive an instant 6-digit SMS verification code.
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !phone.trim()}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span>Sending Verification Code...</span>
                    ) : (
                      <>
                        <Smartphone className="w-4 h-4" />
                        Send One-Time Password
                        <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Step 2: Verify OTP */}
              {signupStep === 2 && (
                <form onSubmit={handleVerifySignupOtp} className="space-y-3.5">
                  <div className="p-3 bg-slate-800/70 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-400">Verification code sent to:</p>
                      <p className="text-xs font-bold text-emerald-400 font-mono">{phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSignupStep(1)}
                      className="text-[11px] text-slate-400 hover:text-white underline"
                    >
                      Change Number
                    </button>
                  </div>

                  {otpHint && (
                    <div className="p-2.5 bg-amber-950/40 border border-amber-500/30 rounded-xl text-[11px] text-amber-300 flex items-center justify-between">
                      <span>One-Time Code (Demo Preview):</span>
                      <strong className="font-mono text-sm tracking-wider text-amber-400">{otpHint}</strong>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Enter 6-Digit OTP Code <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-center text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSendSignupOtp}
                      disabled={loading || cooldownSeconds > 0}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition disabled:opacity-50 shrink-0"
                    >
                      {cooldownSeconds > 0 ? `Resend (${cooldownSeconds}s)` : 'Resend Code'}
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !otpCode}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <span>Verifying...</span>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          Verify & Continue
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Step 3: Profile & Password */}
              {signupStep === 3 && (
                <form onSubmit={handleCompleteSignup} className="space-y-3.5">
                  <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-[11px] text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Verified Mobile: <strong>{phone}</strong></span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Full Display Name <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Babar Azam"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Primary Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 transition"
                      >
                        <option value="coach">Head Coach / Scorer</option>
                        <option value="player">Player</option>
                        <option value="team_manager">Team Manager</option>
                        <option value="organizer">Tournament Organizer</option>
                        <option value="board_admin">Cricket Board Admin</option>
                        <option value="club_admin">Club Director</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Email (Optional)
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="player@gmail.com"
                          className="w-full pl-8 pr-2 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Club / Academy Organization (Optional)
                    </label>
                    <div className="relative">
                      <Building className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="e.g. CricSphere Cricket Academy"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Account Password (Optional - or log in via OTP)
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Leave blank for passwordless OTP sign in"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !name.trim()}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2 mt-3"
                  >
                    {loading ? (
                      <span>Creating Account...</span>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Complete Registration & Enter
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ======================= TAB 3: ACCOUNT RECOVERY ======================= */}
          {activeTab === 'recover' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl text-xs text-amber-200">
                <p className="font-semibold mb-0.5">Password Recovery & Account Access</p>
                <p className="text-[11px] text-amber-300/80">
                  Reset your password securely using your verified mobile number.
                </p>
              </div>

              {recoverStep === 1 ? (
                <form onSubmit={handleSendRecoveryOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Registered Mobile Number <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 0300 1234567 or +92 300 1234567"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('login');
                        resetMessages();
                      }}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
                    >
                      Back to Sign In
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !phone.trim()}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-bold shadow-lg shadow-amber-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <span>Sending Code...</span>
                      ) : (
                        <>
                          <KeyRound className="w-4 h-4" />
                          Send Recovery Code
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleCompleteRecovery} className="space-y-3.5">
                  <div className="p-2.5 bg-slate-800/80 border border-slate-700 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-slate-400">Mobile: <strong className="text-white">{phone}</strong></span>
                    <button
                      type="button"
                      onClick={() => setRecoverStep(1)}
                      className="text-amber-400 hover:underline text-[11px]"
                    >
                      Change
                    </button>
                  </div>

                  {otpHint && (
                    <div className="p-2.5 bg-amber-950/40 border border-amber-500/30 rounded-xl text-[11px] text-amber-300 flex items-center justify-between">
                      <span>One-Time Code (Demo Preview):</span>
                      <strong className="font-mono text-sm tracking-wider text-amber-400">{otpHint}</strong>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Enter 6-Digit Verification Code <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-center text-sm font-mono tracking-widest text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      New Password <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !otpCode || !newPassword}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span>Resetting Password...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Reset Password & Sign In
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
