import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { UserAccount } from '../../types';
import { AdminSetupStatus, authService } from '../../services/authService';
import { SegmentedOtpInput } from './SegmentedOtpInput';
import heroStadiumImg from '../../assets/images/crickslab_hero_stadium_1796539309678.jpg';
import scoringArtworkImg from '../../assets/images/crickslab_scoring_artwork_1796539310111.jpg';
import appLogoImg from '../../assets/images/crickslab_style_app_logo_1796546344961.jpg';
import { CricSphereLogo } from '../CricSphereLogo';

export type AuthPortalMode = 'login' | 'signup' | 'recovery';
type EntryView = 'mobile' | 'password' | 'recovery' | 'admin_setup';

interface AuthPortalProps {
  initialMode?: 'login' | 'signup';
  isGate?: boolean;
  coScorerInviteMatchId?: string;
  onClose?: () => void;
  onSuccess: (user: UserAccount) => void;
}

function previewLocalMobileKey(rawPhone: string): string {
  const cleaned = rawPhone.trim().replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('03') && cleaned.length >= 11) {
    return cleaned.slice(0, 11);
  }
  if (cleaned.startsWith('+923') && cleaned.length >= 13) {
    return `0${cleaned.slice(3, 13)}`;
  }
  if (cleaned.startsWith('923') && cleaned.length >= 12) {
    return `0${cleaned.slice(2, 12)}`;
  }
  return cleaned.replace(/^\+/, '');
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  isGate = true,
  coScorerInviteMatchId,
  onClose,
  onSuccess,
}) => {
  const [entryView, setEntryView] = useState<EntryView>('mobile');

  // Effortless 1-step mobile state
  const [phone, setPhone] = useState('');
  const [optionalName, setOptionalName] = useState('');
  const [showOptionalName, setShowOptionalName] = useState(false);

  // Secondary password & MFA state (for protected/email/credentialed accounts)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [tempMfaToken, setTempMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [isBackupCodeMode, setIsBackupCodeMode] = useState(false);

  // Password recovery via SMS OTP (optional if SMS gateway configured)
  const [recoveryStep, setRecoveryStep] = useState<1 | 2 | 3>(1);
  const [otpCode, setOtpCode] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);

  // Easy App Admin Setup / Access state
  const [adminSubTab, setAdminSubTab] = useState<'claim' | 'login'>('claim');
  const [adminSetupStatus, setAdminSetupStatus] = useState<AdminSetupStatus | null>(null);
  const [adminPhone, setAdminPhone] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminSetupCode, setAdminSetupCode] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Visual asset fallback guards
  const [heroImgError, setHeroImgError] = useState(false);
  const [scoringImgError, setScoringImgError] = useState(false);
  const [emblemImgError, setEmblemImgError] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const localKeyPreview = useMemo(() => previewLocalMobileKey(phone), [phone]);
  const backendLinkPreview = localKeyPreview ? `/api/users/mobile/${localKeyPreview}` : '/api/users/mobile/03XXXXXXXXX';

  const resetFeedback = () => {
    setError(null);
    setInfoMessage(null);
  };

  const switchView = (next: EntryView) => {
    setEntryView(next);
    resetFeedback();
    setMfaRequired(false);
    setTempMfaToken('');
    setMfaCode('');
    setOtpCode('');
    if (next === 'recovery') {
      setRecoveryStep(1);
      setVerificationToken('');
    }
    if (next === 'admin_setup') {
      authService
        .fetchAdminSetupStatus()
        .then((status) => {
          setAdminSetupStatus(status);
          if (status.claimed && !status.setupCodeRequired) {
            setAdminSubTab('login');
          } else {
            setAdminSubTab('claim');
          }
        })
        .catch(() => {});
    }
  };

  // ---------------- EFFORTLESS 1-STEP MOBILE ENTRY ----------------
  const handleQuickMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    const cleaned = phone.trim();
    if (!cleaned) {
      setError('Enter your mobile number to sign in or create an account.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.quickMobileAuth(cleaned, optionalName);
      onSuccess(res.user);
    } catch (err: any) {
      if (err.requiresPassword || err.code === 'PASSWORD_LOGIN_REQUIRED') {
        setIdentifier(cleaned);
        setEntryView('password');
        setInfoMessage('This protected account uses a password. Please enter your password below to continue.');
      } else {
        setError(err.message || 'Could not sign in with that mobile number.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------------- PASSWORD & MFA SIGN IN ----------------
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!identifier.trim() || !password) {
      setError('Enter your mobile number or email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({ identifier: identifier.trim(), password });
      if (res.mfaRequired && res.tempToken) {
        setMfaRequired(true);
        setTempMfaToken(res.tempToken);
        setInfoMessage('Password verified. Enter your 6-digit authenticator code to complete sign in.');
      } else if (res.user) {
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!mfaCode.trim()) {
      setError(isBackupCodeMode ? 'Enter your backup recovery code.' : 'Enter your 6-digit authenticator code.');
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

  // ---------------- PASSWORD RECOVERY (OPTIONAL SMS GATEWAY) ----------------
  const handleSendRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!phone.trim()) {
      setError('Enter the mobile number linked to your account.');
      return;
    }
    setLoading(true);
    try {
      await authService.sendOtp(phone.trim(), 'recovery');
      setRecoveryStep(2);
      setInfoMessage(`Recovery SMS code sent to ${authService.normalizePhoneDisplay(phone)}.`);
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
      setError('Enter the 6-digit recovery code.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.verifyOtp({ phone: phone.trim(), otp: otpCode, reason: 'recovery' });
      if (!res.verificationToken) throw new Error('Verification confirmation missing.');
      setVerificationToken(res.verificationToken);
      setRecoveryStep(3);
      setInfoMessage('Verified! Set your new password below.');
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
      setError('New password must be at least 8 characters long.');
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
      setError(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  // ---------------- EASY APP ADMIN SETUP ----------------
  const handleAdminClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!adminPhone.trim()) {
      setError('Enter a mobile number for your App Admin account.');
      return;
    }
    if (adminPassword.length < 8) {
      setError('Choose a password of at least 8 characters to protect App Admin controls.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.claimAdminSetup({
        phone: adminPhone.trim(),
        name: adminName.trim() || undefined,
        password: adminPassword,
        setupCode: adminSetupCode.trim() || undefined,
      });
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Could not activate App Admin account.');
    } finally {
      setLoading(false);
    }
  };

  const portalContent = (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-cyan-500/25 bg-[#071128]/95 shadow-2xl overflow-hidden backdrop-blur-xl">
      {/* ==================== COLORFUL CRICKSLAB VISUAL SHOWCASE ==================== */}
      <div className="lg:col-span-6 relative min-h-[250px] sm:min-h-[300px] lg:min-h-[600px] flex flex-col justify-between overflow-hidden bg-[#04091A]">
        {/* Stadium Night Key Visual */}
        {!heroImgError ? (
          <img
            src={heroStadiumImg}
            alt="Colorful night cricket stadium under floodlights"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : null}

        {/* Energetic Crickslab Floodlight Color Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 15% 20%, rgba(6, 182, 212, 0.32), transparent 45%), radial-gradient(circle at 85% 25%, rgba(245, 158, 11, 0.25), transparent 40%), linear-gradient(180deg, rgba(4, 9, 26, 0.45) 0%, rgba(4, 9, 26, 0.35) 38%, rgba(4, 9, 26, 0.94) 92%)',
          }}
        />

        {/* Top Brand Header inside Visual Canvas */}
        <div className="relative z-10 flex items-center justify-between gap-3 p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl p-0.5 bg-gradient-to-br from-emerald-400 via-lime-400 to-cyan-400 shadow-lg shrink-0">
              <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#031418] flex items-center justify-center">
                {!emblemImgError ? (
                  <img
                    src={appLogoImg}
                    alt="CricSphere App Logo"
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <CricSphereLogo variant="icon" size={38} />
                )}
              </div>
            </div>
            <div>
              <span className="font-display text-xl font-black tracking-tight text-white">
                Cric
                <span className="bg-gradient-to-r from-emerald-400 via-lime-300 to-cyan-300 bg-clip-text text-transparent">
                  Sphere
                </span>
              </span>
              <p className="text-[11px] font-medium text-emerald-200/90">Live Scoring · Leagues · Broadcast</p>
            </div>
          </div>

          {!isGate && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl bg-slate-950/70 hover:bg-slate-900 text-white border border-white/15 flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Bottom Rich Visual Story Card + LED Stumps Artwork Inset */}
        <div className="relative z-10 p-5 sm:p-7 space-y-5">
          {/* Colorful Secondary Matchday Visual Strip */}
          <div className="hidden sm:flex items-center gap-4 p-3 rounded-2xl bg-[#04091A]/75 border border-white/15 backdrop-blur-md">
            <div className="w-24 h-18 rounded-xl overflow-hidden shrink-0 border border-emerald-400/35 bg-slate-900">
              {!scoringImgError ? (
                <img
                  src={scoringArtworkImg}
                  alt="LED cricket stumps and ball in motion"
                  referrerPolicy="no-referrer"
                  onError={() => setScoringImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-600 to-cyan-600">
                  <Zap className="w-6 h-6 text-white" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Next-Gen Cricket Matchday Experience</span>
              </div>
              <p className="text-xs text-slate-200/90 mt-1 leading-relaxed">
                Vibrant ball-by-ball live scoring, tournament tables, and studio-grade broadcast overlays ready the moment you step in.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Step Onto the Pitch in One Tap
            </h2>
            <p className="text-sm sm:text-base font-medium text-emerald-300 leading-relaxed" dir="rtl">
              اپنا موبائل نمبر درج کریں — فوراً نیا اکاؤنٹ بن جائے گا یا پرانا اکاؤنٹ بغیر کسی پاسورڈ کے کُھل جائے گا۔
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1 text-center text-[11px] font-semibold">
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 py-2.5 px-2 text-emerald-200">
              Live Scoring
            </div>
            <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/30 py-2.5 px-2 text-cyan-200">
              Tournaments
            </div>
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 py-2.5 px-2 text-amber-200">
              Broadcast TV
            </div>
          </div>
        </div>
      </div>

      {/* ==================== EFFORTLESS AUTH PANEL ==================== */}
      <div className="lg:col-span-6 p-6 sm:p-9 lg:p-10 flex flex-col justify-center bg-gradient-to-b from-[#0A1633] to-[#071128]">
        <div className="flex items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {entryView === 'mobile'
                ? 'Quick Mobile Access'
                : entryView === 'admin_setup'
                ? 'App Admin Access & Setup'
                : entryView === 'recovery'
                ? 'Reset Account Password'
                : mfaRequired
                ? 'Two-Factor Verification'
                : 'Sign In with Password'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {entryView === 'mobile'
                ? 'New account or returning login — one mobile number does both.'
                : entryView === 'admin_setup'
                ? 'Create an App Admin by mobile number or sign in to unlock all admin controls.'
                : entryView === 'recovery'
                ? 'Restore password access with your linked mobile number.'
                : 'For protected or password-enabled member accounts.'}
            </p>
          </div>

          {!isGate && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="hidden lg:inline-flex min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/45 text-xs sm:text-sm text-rose-100 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-400/40 text-xs sm:text-sm text-emerald-100 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{infoMessage}</span>
          </div>
        )}

        {coScorerInviteMatchId && (
          <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-cyan-500/15 border border-emerald-400/40 text-xs text-emerald-100 space-y-1">
            <div className="font-black text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Second Scorer Link Ready · سیکنڈ سکورر لنک فعال ہے</span>
            </div>
            <p className="text-slate-200 leading-relaxed" dir="rtl">
              اپنا موبائل نمبر درج کریں — سائن ان ہوتے ہی یہ میچ پہلے سکورر کی لاسٹ ان پٹ سے لائیو سکورنگ موڈ میں کھل جائے گا۔
            </p>
          </div>
        )}

        {/* ==================== VIEW 1: 1-STEP PASSWORDLESS MOBILE AUTH ==================== */}
        {entryView === 'mobile' && (
          <form onSubmit={handleQuickMobileSubmit} className="space-y-5">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/12 via-cyan-500/10 to-amber-500/10 border border-emerald-400/25">
              <p className="text-sm font-semibold text-emerald-200 leading-relaxed" dir="rtl">
                صرف اپنا موبائل نمبر ڈالیں — اگر اکاؤنٹ نیا ہے تو فوراً بن جائے گا، اور پہلے سے موجود ہے تو بغیر پاسورڈ سیدھا لاگ اِن ہو جائے گا۔
              </p>
            </div>

            <div>
              <label htmlFor="auth-quick-phone" className="block text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
                Mobile Number · موبائل نمبر
              </label>
              <div className="relative">
                <Phone className="w-5 h-5 text-emerald-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-quick-phone"
                  type="tel"
                  autoComplete="tel"
                  autoFocus
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full min-h-[54px] pl-12 pr-4 py-3 rounded-2xl bg-[#04091A] border-2 border-slate-700/80 text-base font-semibold tracking-wide text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition tabular-nums"
                />
              </div>
            </div>

            {localKeyPreview && (
              <div className="px-4 py-3 rounded-xl bg-[#04091A]/90 border border-cyan-500/30 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300 flex items-center gap-1.5 shrink-0">
                  <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Linked Profile Route</span>
                </span>
                <span className="font-mono font-semibold text-cyan-300 truncate">{backendLinkPreview}</span>
              </div>
            )}

            {/* Collapsible Optional Name — Zero Friction by Default */}
            <div>
              <button
                type="button"
                onClick={() => setShowOptionalName((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-cyan-300 py-1 transition"
              >
                {showOptionalName ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>Add player or team name (Optional) · نام شامل کریں (اختیاری)</span>
              </button>

              {showOptionalName && (
                <div className="mt-2.5 relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-quick-name"
                    type="text"
                    autoComplete="name"
                    value={optionalName}
                    onChange={(e) => setOptionalName(e.target.value)}
                    placeholder="e.g., Ali Hassan"
                    className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[54px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-400 active:scale-[0.99] disabled:opacity-50 text-slate-950 font-extrabold text-sm sm:text-base transition flex items-center justify-center gap-2.5 shadow-xl whitespace-nowrap"
            >
              <span>
                {loading ? 'Opening Your Account...' : 'Continue with Mobile Number · داخل ہوں'}
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>No password required for players &amp; members</span>
                <button
                  type="button"
                  onClick={() => switchView('password')}
                  className="font-semibold text-cyan-300 hover:text-cyan-200 transition py-1 whitespace-nowrap"
                >
                  Use password login →
                </button>
              </div>

              <button
                type="button"
                onClick={() => switchView('admin_setup')}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/35 text-amber-200 text-xs font-bold transition flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Admin Access &amp; Setup · ایپ ایڈمن بنائیں یا کھولیں</span>
                </span>
                <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
              </button>
            </div>
          </form>
        )}

        {/* ==================== VIEW 2: SECONDARY PASSWORD SIGN IN ==================== */}
        {entryView === 'password' && !mfaRequired && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label htmlFor="auth-login-identifier" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Mobile Number or Email
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="0300 1234567 or you@example.com"
                  className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-login-password" className="text-xs font-semibold text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchView('recovery')}
                  className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 transition"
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
              className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>{loading ? 'Signing in...' : 'Sign In with Password'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => switchView('mobile')}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to instant mobile number entry</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== MFA CHALLENGE ==================== */}
        {entryView === 'password' && mfaRequired && (
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-sm font-semibold text-white">Authenticator Check</span>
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
                {isBackupCodeMode ? 'Backup Recovery Code' : '6-Digit Authenticator Code'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-mfa-code"
                  type="text"
                  autoComplete="one-time-code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder={isBackupCodeMode ? 'Enter backup code' : '123456'}
                  className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm font-mono tracking-widest text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsBackupCodeMode((prev) => !prev);
                setMfaCode('');
              }}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
            >
              {isBackupCodeMode ? 'Use 6-digit authenticator app instead' : 'Use a backup recovery code instead'}
            </button>

            <button
              type="submit"
              disabled={loading || !mfaCode.trim()}
              className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition"
            >
              {loading ? 'Verifying...' : 'Complete Sign In'}
            </button>
          </form>
        )}

        {/* ==================== RECOVERY VIEW ==================== */}
        {entryView === 'recovery' && (
          <div className="space-y-4">
            {recoveryStep === 1 && (
              <form onSubmit={handleSendRecoveryOtp} className="space-y-4">
                <div>
                  <label htmlFor="recovery-phone" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Registered Mobile Number
                  </label>
                  <input
                    id="recovery-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition whitespace-nowrap"
                >
                  {loading ? 'Sending SMS...' : 'Send Recovery SMS Code'}
                </button>
              </form>
            )}

            {recoveryStep === 2 && (
              <form onSubmit={handleVerifyRecoveryOtp} className="space-y-4">
                <div className="text-xs text-slate-300">
                  Enter the 6-digit SMS code sent to{' '}
                  <strong className="text-white">{authService.normalizePhoneDisplay(phone)}</strong>
                </div>
                <SegmentedOtpInput value={otpCode} onChange={setOtpCode} disabled={loading} hasError={!!error} />
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition"
                >
                  {loading ? 'Verifying...' : 'Verify Recovery Code'}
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
                      className="w-full min-h-[48px] pl-3.5 pr-10 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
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
                    Confirm New Password
                  </label>
                  <input
                    id="recovery-confirm-password"
                    type={showRecoveryPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={recoveryConfirmPassword}
                    onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-bold transition"
                >
                  {loading ? 'Updating Password...' : 'Reset Password & Sign In'}
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => switchView('mobile')}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to instant mobile entry</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== VIEW 4: ADMIN ACCESS & SETUP ==================== */}
        {entryView === 'admin_setup' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#04091A] border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAdminSubTab('claim');
                  resetFeedback();
                }}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  adminSubTab === 'claim'
                    ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Create App Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminSubTab('login');
                  resetFeedback();
                }}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  adminSubTab === 'login'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Existing Admin Login
              </button>
            </div>

            {adminSubTab === 'claim' ? (
              <form onSubmit={handleAdminClaimSubmit} className="space-y-4">
                {adminSetupStatus?.canClaimOpenSetup && (
                  <div className="p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-400/30 text-xs text-emerald-200 leading-relaxed" dir="rtl">
                    اپنا موبائل نمبر اور کم از کم 8 حروف کا پاسورڈ ڈالیں — فوراً ایپ ایڈمن اکاؤنٹ بن جائے گا اور تمام ایڈمن فنکشنز کُھل جائیں گے۔
                  </div>
                )}

                {adminSetupStatus?.claimed && !adminSetupStatus?.setupCodeRequired && (
                  <div className="p-3.5 rounded-2xl bg-amber-950/50 border border-amber-500/40 text-xs text-amber-200 leading-relaxed">
                    First-run App Admin has already been claimed. Use <strong>Existing Admin Login</strong> or ask an active App Admin to promote your mobile number.
                  </div>
                )}

                <div>
                  <label htmlFor="auth-admin-phone" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Mobile Number · موبائل نمبر
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-admin-phone"
                      type="tel"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-admin-name" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Admin Name (Optional)
                  </label>
                  <input
                    id="auth-admin-name"
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g., Imran Admin"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label htmlFor="auth-admin-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Admin Password (Min 8 characters)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-admin-password"
                      type={showAdminPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword((v) => !v)}
                      aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white"
                    >
                      {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {adminSetupStatus?.setupCodeRequired && (
                  <div>
                    <label htmlFor="auth-admin-code" className="block text-xs font-semibold text-amber-300 mb-1.5">
                      Server Admin Setup Code
                    </label>
                    <input
                      id="auth-admin-code"
                      type="password"
                      value={adminSetupCode}
                      onChange={(e) => setAdminSetupCode(e.target.value)}
                      placeholder="Enter setup code"
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#04091A] border border-amber-500/40 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || Boolean(adminSetupStatus?.claimed && !adminSetupStatus?.setupCodeRequired)}
                  className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-emerald-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 text-sm font-extrabold transition shadow-lg"
                >
                  {loading ? 'Creating App Admin...' : 'Create App Admin & Enter'}
                </button>
              </form>
            ) : !mfaRequired ? (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label htmlFor="auth-admin-login-id" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Admin Mobile Number or Email
                  </label>
                  <input
                    id="auth-admin-login-id"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="0300 1234567 or email@example.com"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label htmlFor="auth-admin-login-pwd" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-admin-login-pwd"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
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
                  className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-extrabold transition"
                >
                  {loading ? 'Signing In...' : 'Sign In as App Admin'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleMfaSubmit} className="space-y-4">
                <input
                  type="text"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="Enter 6-digit MFA code"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#04091A] border border-slate-700 text-sm font-mono text-white"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-emerald-500 text-slate-950 text-sm font-bold"
                >
                  {loading ? 'Verifying...' : 'Complete Admin Sign In'}
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => switchView('mobile')}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to instant mobile entry</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (isGate) {
    return (
      <div
        className="min-h-screen min-h-[100dvh] bg-[#04091A] text-slate-100 flex items-center justify-center px-4 py-6 sm:py-10 relative overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 15%, rgba(16, 185, 129, 0.2), transparent 38%), radial-gradient(circle at 88% 18%, rgba(6, 182, 212, 0.22), transparent 40%), radial-gradient(circle at 50% 92%, rgba(245, 158, 11, 0.14), transparent 45%)',
        }}
      >
        <div className="relative z-10 w-full">{portalContent}</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04091A]/85 backdrop-blur-md overflow-y-auto">
      {portalContent}
    </div>
  );
};
