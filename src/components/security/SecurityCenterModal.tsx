import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Smartphone,
  KeyRound,
  Fingerprint,
  RefreshCw,
  LogOut,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Copy,
  Check,
  QrCode,
  Download,
  Trash2,
  X,
  ChevronRight,
  Filter,
  Search,
  Users,
  Tv,
  CreditCard,
  Building,
  Activity,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  UserAccount,
  UserRole,
  AppAdminLevel,
  BroadcastPermissionLevel,
  PaymentPermission,
  SecurityAuditEvent,
  PasskeyRecord,
  AccountStatus,
} from '../../types';
import { securityService, SecurityOverview, MfaSetupData } from '../../services/securityService';
import { authService, normalizePhone } from '../../services/authService';
import { isAppAdmin, getAppAdminLevel, APP_ADMIN_HIERARCHY } from '../../utils/rbac';
import { StepUpAuthModal } from './StepUpAuthModal';

interface SecurityCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  initialTab?: 'overview' | 'factors' | 'sessions' | 'audit' | 'admin';
}

export const SecurityCenterModal: React.FC<SecurityCenterModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  initialTab = 'overview',
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'factors' | 'sessions' | 'audit' | 'admin'>(initialTab);
  const [overview, setOverview] = useState<SecurityOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Active Sessions
  const [sessions, setSessions] = useState<any[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Audit Events
  const [auditEvents, setAuditEvents] = useState<SecurityAuditEvent[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'CRITICAL'>('ALL');
  const [auditSearch, setAuditSearch] = useState('');

  // Passkeys
  const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
  const [newPasskeyName, setNewPasskeyName] = useState('');
  const [addingPasskey, setAddingPasskey] = useState(false);

  // MFA Setup State
  const [mfaSetupData, setMfaSetupData] = useState<MfaSetupData | null>(null);
  const [mfaCodeInput, setMfaCodeInput] = useState('');
  const [mfaBackupCodes, setMfaBackupCodes] = useState<string[]>([]);
  const [mfaCopied, setMfaCopied] = useState(false);
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);
  const [mfaDisablePassword, setMfaDisablePassword] = useState('');
  const [showDisableMfaPrompt, setShowDisableMfaPrompt] = useState(false);

  // Change Mobile State
  const [newPhoneInput, setNewPhoneInput] = useState('');
  const [mobileChangeStep, setMobileChangeStep] = useState<1 | 2>(1);
  const [mobileChangeOtp, setMobileChangeOtp] = useState('');
  const [mobileChangeLoading, setMobileChangeLoading] = useState(false);
  const [mobileChangeError, setMobileChangeError] = useState<string | null>(null);
  const [mobileChangeSuccess, setMobileChangeSuccess] = useState<string | null>(null);
  const [mobilePasswordInput, setMobilePasswordInput] = useState('');

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);

  // Admin Master State
  const [adminUsers, setAdminUsers] = useState<UserAccount[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<UserAccount | null>(null);
  const [editInitialAdminPwd, setEditInitialAdminPwd] = useState('');
  const [editIsAdminChoice, setEditIsAdminChoice] = useState<'true' | 'false'>('false');
  const [promoteTargetUser, setPromoteTargetUser] = useState<UserAccount | null>(null);
  const [promoteInitialPwd, setPromoteInitialPwd] = useState('');
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserAccount | null>(null);
  const [adminActionFeedback, setAdminActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [adminUserSearch, setAdminUserSearch] = useState('');
  const [adminRoleFilter, setAdminRoleFilter] = useState<string>('ALL');

  // Step-Up Modal State
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpAction, setStepUpAction] = useState<{
    title: string;
    description: string;
    callback: (token: string) => void;
  } | null>(null);

  // Step-Up Timer Countdown
  const [stepUpRemaining, setStepUpRemaining] = useState<number>(0);

  const isUserAppAdmin = isAppAdmin(currentUser);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      loadAllSecurityData();
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    let timer: any = null;
    if (stepUpRemaining > 0) {
      timer = setInterval(() => {
        setStepUpRemaining((prev) => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [stepUpRemaining]);

  const loadAllSecurityData = async () => {
    setLoadingOverview(true);
    try {
      const ov = await securityService.getSecurityOverview();
      setOverview(ov);
      if (ov.stepUpRemainingSeconds > 0) {
        setStepUpRemaining(ov.stepUpRemainingSeconds);
      } else if (currentUser?.stepUpActiveUntil) {
        const diffSec = Math.max(0, Math.ceil((new Date(currentUser.stepUpActiveUntil).getTime() - Date.now()) / 1000));
        setStepUpRemaining(diffSec);
      }
    } catch (e) {
      console.warn('Could not load security overview', e);
    } finally {
      setLoadingOverview(false);
    }

    loadSessions();
    loadAuditEvents();
    loadPasskeys();
    if (isUserAppAdmin) {
      loadAdminUsers();
    }
  };

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await authService.getSessions();
      setSessions(res);
    } catch (e) {
      console.warn('Failed to load sessions', e);
    } finally {
      setLoadingSessions(false);
    }
  };

  const loadAuditEvents = async () => {
    setLoadingAudit(true);
    try {
      const events = await securityService.getSecurityEvents(100);
      setAuditEvents(events);
    } catch (e) {
      console.warn('Failed to load audit events', e);
    } finally {
      setLoadingAudit(false);
    }
  };

  const loadPasskeys = async () => {
    try {
      const pkeys = await securityService.getPasskeys();
      setPasskeys(pkeys);
    } catch (e) {
      console.warn('Failed to load passkeys', e);
    }
  };

  const loadAdminUsers = async () => {
    setLoadingAdminUsers(true);
    try {
      const users = await securityService.getAdminUsers();
      setAdminUsers(users);
    } catch (e) {
      console.warn('Failed to load platform users', e);
    } finally {
      setLoadingAdminUsers(false);
    }
  };

  const triggerStepUp = (title: string, description: string, callback: (token: string) => void) => {
    if (stepUpRemaining > 0) {
      // Already elevated
      callback('');
      return;
    }
    setStepUpAction({ title, description, callback });
    setStepUpOpen(true);
  };

  // MFA Flow Handlers
  const handleStartMfaSetup = async () => {
    setMfaLoading(true);
    setMfaError(null);
    try {
      const setup = await securityService.setupMfa();
      setMfaSetupData(setup);
    } catch (err: any) {
      setMfaError(err.message || 'Failed to initialize MFA setup');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleConfirmMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCodeInput.trim() || mfaCodeInput.length !== 6) {
      setMfaError('Please enter a 6-digit verification code.');
      return;
    }
    setMfaLoading(true);
    setMfaError(null);
    try {
      const res = await securityService.enableMfa(mfaCodeInput.trim());
      setMfaBackupCodes(res.backupCodes);
      setMfaSetupData(null);
      setMfaCodeInput('');
      loadAllSecurityData();
    } catch (err: any) {
      setMfaError(err.message || 'Invalid verification code. Please check your clock.');
    } finally {
      setMfaLoading(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaLoading(true);
    setMfaError(null);
    try {
      await securityService.disableMfa(mfaDisablePassword);
      setShowDisableMfaPrompt(false);
      setMfaDisablePassword('');
      loadAllSecurityData();
    } catch (err: any) {
      setMfaError(err.message || 'Failed to disable MFA. Password may be incorrect.');
    } finally {
      setMfaLoading(false);
    }
  };

  // Passkey Handlers
  const handleAddPasskey = async () => {
    const name = newPasskeyName.trim() || 'Biometric Touch/Face ID';
    setAddingPasskey(true);
    try {
      await securityService.registerPasskey(name);
      setNewPasskeyName('');
      loadPasskeys();
      loadAllSecurityData();
    } catch (err: any) {
      alert(err.message || 'Passkey enrollment failed');
    } finally {
      setAddingPasskey(false);
    }
  };

  const handleDeletePasskey = async (id: string) => {
    if (!confirm('Are you sure you want to remove this passkey?')) return;
    try {
      await securityService.deletePasskey(id);
      loadPasskeys();
      loadAllSecurityData();
    } catch (err: any) {
      alert(err.message || 'Failed to remove passkey');
    }
  };

  // Mobile Change Handlers
  const handleRequestMobileChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhoneInput.trim()) {
      setMobileChangeError('Please enter the new mobile phone number.');
      return;
    }
    setMobileChangeLoading(true);
    setMobileChangeError(null);
    setMobileChangeSuccess(null);
    try {
      await securityService.requestChangeMobile(newPhoneInput.trim(), mobilePasswordInput);
      setMobileChangeStep(2);
      setMobileChangeSuccess(`Verification SMS dispatched to ${newPhoneInput}.`);
    } catch (err: any) {
      setMobileChangeError(err.message || 'Failed to request mobile change');
    } finally {
      setMobileChangeLoading(false);
    }
  };

  const handleConfirmMobileChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileChangeOtp.trim()) {
      setMobileChangeError('Please enter the verification code.');
      return;
    }
    setMobileChangeLoading(true);
    setMobileChangeError(null);
    try {
      await securityService.confirmChangeMobile(newPhoneInput.trim(), mobileChangeOtp.trim());
      setMobileChangeSuccess('Mobile number updated successfully!');
      setTimeout(() => {
        setMobileChangeStep(1);
        setNewPhoneInput('');
        setMobileChangeOtp('');
        setMobilePasswordInput('');
        loadAllSecurityData();
      }, 1500);
    } catch (err: any) {
      setMobileChangeError(err.message || 'Invalid or expired verification code');
    } finally {
      setMobileChangeLoading(false);
    }
  };

  // Password Change Handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPwdError('Current password is required.');
      return;
    }
    if (newPassword.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }
    setPwdLoading(true);
    setPwdError(null);
    setPwdSuccess(null);
    try {
      await securityService.changePassword(currentPassword, newPassword);
      setPwdSuccess('Password updated successfully. Other active sessions have been terminated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      loadAllSecurityData();
    } catch (err: any) {
      setPwdError(err.message || 'Failed to update password');
    } finally {
      setPwdLoading(false);
    }
  };

  // Session Handlers
  const handleRevokeSession = async (token: string) => {
    try {
      await authService.revokeSession(token);
      loadSessions();
      loadAllSecurityData();
    } catch (err: any) {
      alert(err.message || 'Failed to revoke session');
    }
  };

  const handleTerminateAllSessions = async () => {
    if (!confirm('This will log you out from all other devices. Continue?')) return;
    try {
      await authService.logoutAll();
      loadSessions();
      loadAllSecurityData();
    } catch (err: any) {
      alert(err.message || 'Failed to terminate sessions');
    }
  };

  // Admin User Permissions, Promotion, Status & Delete Modification
  const handleSaveAdminUserPermissions = async (
    targetUserId: string,
    payload: {
      role?: UserRole;
      isAppAdmin?: boolean;
      appAdminLevel?: AppAdminLevel;
      broadcastPermission?: BroadcastPermissionLevel;
      initialAdminPassword?: string;
    }
  ) => {
    setAdminActionFeedback(null);
    triggerStepUp(
      'Elevated Administrative Action',
      `Modify role, admin tier, or broadcast authority for user ${selectedUserForEdit?.name || targetUserId}.`,
      async (stepUpToken) => {
        try {
          await securityService.updateUserPermissions(targetUserId, payload, stepUpToken);
          setSelectedUserForEdit(null);
          setEditInitialAdminPwd('');
          setAdminActionFeedback({ type: 'success', text: 'User permissions updated successfully.' });
          loadAdminUsers();
          loadAuditEvents();
        } catch (err: any) {
          setAdminActionFeedback({ type: 'error', text: err.message || 'Failed to update user permissions.' });
        }
      }
    );
  };

  const handleQuickPromoteUserToAdmin = async (targetUser: UserAccount) => {
    setAdminActionFeedback(null);
    if (!targetUser.hasPassword && promoteInitialPwd.length < 8) {
      setAdminActionFeedback({
        type: 'error',
        text: 'Please set an admin password of at least 8 characters for this passwordless mobile user.',
      });
      return;
    }
    const pwdToSend = !targetUser.hasPassword || promoteInitialPwd.length >= 8 ? promoteInitialPwd : undefined;
    triggerStepUp(
      'Promote User to App Admin',
      `Grant App Administrator access to ${targetUser.name} (${targetUser.localMobile || targetUser.email}).`,
      async (stepUpToken) => {
        try {
          await securityService.updateUserPermissions(
            targetUser.id,
            {
              role: 'super_admin',
              isAppAdmin: true,
              appAdminLevel: 'SYSTEM_ADMIN',
              broadcastPermission: 'APP_ADMIN',
              ...(pwdToSend ? { initialAdminPassword: pwdToSend } : {}),
            },
            stepUpToken
          );
          setPromoteTargetUser(null);
          setPromoteInitialPwd('');
          setAdminActionFeedback({
            type: 'success',
            text: `${targetUser.name} is now an App Administrator (appointed under your hierarchy).`,
          });
          loadAdminUsers();
          loadAuditEvents();
        } catch (err: any) {
          setAdminActionFeedback({ type: 'error', text: err.message || 'Failed to promote user to App Admin.' });
        }
      }
    );
  };

  const handleUpdateUserStatus = async (targetUserId: string, status: AccountStatus) => {
    setAdminActionFeedback(null);
    triggerStepUp(
      'Change Account Status',
      `Change account status of user ${targetUserId} to ${status}.`,
      async (stepUpToken) => {
        try {
          await securityService.updateUserStatus(targetUserId, status, stepUpToken);
          setAdminActionFeedback({ type: 'success', text: `User status updated to ${status}.` });
          loadAdminUsers();
          loadAuditEvents();
        } catch (err: any) {
          setAdminActionFeedback({ type: 'error', text: err.message || 'Failed to update status.' });
        }
      }
    );
  };

  const handleDeleteAdminUser = async (targetUser: UserAccount) => {
    setAdminActionFeedback(null);
    triggerStepUp(
      'Remove User Account',
      `Permanently remove user ${targetUser.name} (${targetUser.localMobile || targetUser.email}).`,
      async (stepUpToken) => {
        try {
          await securityService.deleteAdminUser(targetUser.id, stepUpToken);
          setConfirmDeleteUser(null);
          setAdminActionFeedback({ type: 'success', text: `Account ${targetUser.name} removed successfully.` });
          loadAdminUsers();
          loadAuditEvents();
        } catch (err: any) {
          setConfirmDeleteUser(null);
          setAdminActionFeedback({ type: 'error', text: err.message || 'Failed to delete user.' });
        }
      }
    );
  };

  if (!isOpen) return null;

  const filteredEvents = auditEvents.filter((evt) => {
    if (auditFilter !== 'ALL' && evt.severity !== auditFilter) return false;
    if (!auditSearch.trim()) return true;
    const q = auditSearch.toLowerCase();
    return (
      evt.eventType.toLowerCase().includes(q) ||
      (evt.details && evt.details.toLowerCase().includes(q)) ||
      (evt.userEmailOrPhone && evt.userEmailOrPhone.toLowerCase().includes(q)) ||
      (evt.ipAddress && evt.ipAddress.includes(q))
    );
  });

  const filteredAdminUsers = adminUsers.filter((u) => {
    if (adminRoleFilter !== 'ALL') {
      if (adminRoleFilter === 'APP_ADMIN' && !u.isAppAdmin && u.role !== 'super_admin') return false;
      if (adminRoleFilter !== 'APP_ADMIN' && u.role !== adminRoleFilter) return false;
    }
    if (!adminUserSearch.trim()) return true;
    const q = adminUserSearch.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.normalizedPhone && u.normalizedPhone.includes(q)) ||
      (u.organization && u.organization.toLowerCase().includes(q))
    );
  });

  const minutesRemaining = Math.floor(stepUpRemaining / 60);
  const secondsRemaining = stepUpRemaining % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-5xl h-[92vh] max-h-[880px] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col animate-in zoom-in-95 duration-150">
        {/* Top Header Banner */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-700 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base sm:text-lg text-white">
                  CricSphere Security Center
                </h2>
                {isUserAppAdmin && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    App Admin Master
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Identity Protection, Multi-Factor Authentication, Sessions &amp; Administrative RBAC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {stepUpRemaining > 0 ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold animate-pulse">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>
                  Elevated Session: {minutesRemaining}:{secondsRemaining.toString().padStart(2, '0')}
                </span>
              </div>
            ) : (
              <button
                onClick={() =>
                  triggerStepUp('Manual Step-Up Elevation', 'Elevate session privileges for 10 minutes.', () => {
                    loadAllSecurityData();
                  })
                }
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition"
                title="Unlock elevated privileges for sensitive actions"
              >
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Elevate Privileges</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-4 border-b border-slate-800 bg-slate-950/60 flex items-center gap-1 overflow-x-auto shrink-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Overview &amp; Posture</span>
          </button>

          <button
            onClick={() => setActiveTab('factors')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'factors'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Identity &amp; MFA Factors</span>
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'sessions'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Active Sessions ({sessions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Security Audit Trail</span>
          </button>

          {isUserAppAdmin && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-3.5 py-2.5 text-xs font-black border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'admin'
                  ? 'border-amber-400 text-amber-400'
                  : 'border-transparent text-amber-400/70 hover:text-amber-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>App Admin Master RBAC</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB 1: OVERVIEW & POSTURE */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Security Health Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Two-Factor Auth</span>
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-xl font-bold text-white flex items-center gap-2">
                    {overview?.mfaEnabled ? (
                      <span className="text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-5 h-5" /> Enabled
                      </span>
                    ) : (
                      <span className="text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-5 h-5" /> Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {overview?.mfaEnabled
                      ? 'Protected by RFC 6238 TOTP Authenticator'
                      : 'Add an extra layer of protection to your account'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Passkeys Enrolled</span>
                    <Fingerprint className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="text-xl font-bold text-white">
                    {overview?.passkeyCount || 0}{' '}
                    <span className="text-xs text-slate-400 font-normal">device(s)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    FIDO2 Touch ID, Face ID or Hardware Security Keys
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Active Sessions</span>
                    <Clock className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-xl font-bold text-white">
                    {overview?.activeSessionCount || sessions.length || 1}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Sliding 30-day session architecture
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Identity Status</span>
                    <Shield className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="text-lg font-bold text-white truncate">
                    {currentUser?.role ? currentUser.role.toUpperCase() : 'USER'}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {currentUser?.normalizedPhone || 'Mobile verified'}
                  </p>
                </div>
              </div>

              {/* Account Identity Information Card */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-400" />
                      Authoritative User Identity
                    </h3>
                    <p className="text-xs text-slate-400">
                      Permanent Internal Random User UUID: <code className="text-emerald-400 font-mono text-[11px]">{currentUser?.id}</code>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300">
                      {currentUser?.organization || 'CricSphere Club'}
                    </span>
                    {currentUser?.isAppAdmin && (
                      <span className="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-xs font-bold text-amber-300">
                        {currentUser?.appAdminLevel || 'SUPER_APP_ADMIN'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Canonical Mobile</span>
                    <span className="font-semibold text-slate-200 font-mono">
                      {currentUser?.normalizedPhone || currentUser?.phone || 'Not verified'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Email Address</span>
                    <span className="font-semibold text-slate-200 truncate block">
                      {currentUser?.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Auth Provider</span>
                    <span className="font-semibold text-slate-200 uppercase">
                      {currentUser?.authProvider || 'password'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Security Recommendations Banner */}
              {!overview?.mfaEnabled && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">Enable Two-Factor Authentication (TOTP)</h4>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Protect your CricSphere account against unauthorized access with Google Authenticator or Microsoft Authenticator.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('factors');
                      handleStartMfaSetup();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow shrink-0"
                  >
                    Setup 2FA Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: IDENTITY & MFA FACTORS */}
          {activeTab === 'factors' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Factor 1: Two-Factor Authentication (TOTP) */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white flex items-center gap-2">
                        Authenticator App (RFC 6238 TOTP)
                        {overview?.mfaEnabled && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                            Active
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Generates rotating 6-digit verification codes every 30 seconds.
                      </p>
                    </div>
                  </div>

                  {overview?.mfaEnabled ? (
                    <button
                      onClick={() => setShowDisableMfaPrompt(true)}
                      className="px-3 py-1.5 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/40 text-xs font-semibold transition"
                    >
                      Disable 2FA
                    </button>
                  ) : (
                    <button
                      onClick={handleStartMfaSetup}
                      disabled={mfaLoading}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow"
                    >
                      Configure Authenticator
                    </button>
                  )}
                </div>

                {/* Disable Prompt */}
                {showDisableMfaPrompt && (
                  <form onSubmit={handleDisableMfa} className="p-4 rounded-xl bg-rose-950/30 border border-rose-800/50 space-y-3">
                    <div className="text-xs font-bold text-rose-200">
                      Confirm Account Password to Disable 2FA
                    </div>
                    {mfaError && <div className="text-xs text-rose-400">{mfaError}</div>}
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        value={mfaDisablePassword}
                        onChange={(e) => setMfaDisablePassword(e.target.value)}
                        placeholder="Current password"
                        className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs flex-1 focus:outline-none focus:border-rose-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDisableMfaPrompt(false)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={mfaLoading}
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                      >
                        Confirm Disable
                      </button>
                    </div>
                  </form>
                )}

                {/* MFA Setup Wizard */}
                {mfaSetupData && (
                  <div className="p-5 rounded-xl bg-slate-900 border border-slate-700 space-y-4 animate-in fade-in duration-200">
                    <div className="text-xs font-bold text-white">
                      Step 1: Scan QR Code or Enter Secret Key
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      <div className="p-3 bg-white rounded-2xl shadow-xl shrink-0">
                        <img
                          src={mfaSetupData.qrSvgDataUri}
                          alt="CricSphere Authenticator QR"
                          className="w-36 h-36"
                        />
                      </div>

                      <div className="space-y-3 flex-1">
                        <p className="text-xs text-slate-300">
                          Open Google Authenticator, Microsoft Authenticator, or Apple Passwords on your phone and scan the QR code.
                        </p>

                        <div className="space-y-1">
                          <label className="text-[10px] uppercase font-bold text-slate-400">Manual Setup Secret Key</label>
                          <div className="flex items-center gap-2">
                            <code className="px-3 py-1.5 rounded-lg bg-slate-950 font-mono text-emerald-400 text-xs tracking-wider border border-slate-800 select-all">
                              {mfaSetupData.secret}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(mfaSetupData.secret);
                                setMfaCopied(true);
                                setTimeout(() => setMfaCopied(false), 2000);
                              }}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                              title="Copy Secret"
                            >
                              {mfaCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handleConfirmMfa} className="pt-3 border-t border-slate-800 space-y-3">
                      <div className="text-xs font-bold text-white">
                        Step 2: Enter 6-Digit Code to Confirm
                      </div>
                      {mfaError && <div className="text-xs text-rose-400">{mfaError}</div>}
                      <div className="flex items-center gap-2 max-w-sm">
                        <input
                          type="text"
                          maxLength={6}
                          value={mfaCodeInput}
                          onChange={(e) => setMfaCodeInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="000000"
                          className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center tracking-widest text-base font-bold focus:outline-none focus:border-emerald-400"
                        />
                        <button
                          type="submit"
                          disabled={mfaLoading || mfaCodeInput.length !== 6}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50"
                        >
                          Verify &amp; Activate
                        </button>
                        <button
                          type="button"
                          onClick={() => setMfaSetupData(null)}
                          className="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Backup Codes Display */}
                {mfaBackupCodes.length > 0 && (
                  <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-emerald-300">
                        Emergency Single-Use Backup Codes (Save Securely)
                      </span>
                      <button
                        onClick={() => {
                          const text = mfaBackupCodes.join('\n');
                          navigator.clipboard.writeText(text);
                          alert('Backup codes copied to clipboard.');
                        }}
                        className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy All</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      If you ever lose access to your authenticator device, each code can be used once to access your account.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {mfaBackupCodes.map((code, idx) => (
                        <div
                          key={idx}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs text-center text-slate-200 font-bold select-all"
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Factor 2: WebAuthn / Biometric Passkeys */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
                      <Fingerprint className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">Biometric Passkeys &amp; Security Keys</h3>
                      <p className="text-xs text-slate-400">
                        Sign in instantly with Touch ID, Face ID, Windows Hello, or YubiKey without passwords.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={newPasskeyName}
                    onChange={(e) => setNewPasskeyName(e.target.value)}
                    placeholder="Device label (e.g. MacBook Pro Touch ID, Work Laptop)"
                    className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs flex-1 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={handleAddPasskey}
                    disabled={addingPasskey}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow shrink-0"
                  >
                    <Fingerprint className="w-4 h-4" />
                    <span>Register Passkey</span>
                  </button>
                </div>

                {passkeys.length > 0 ? (
                  <div className="space-y-2 pt-2">
                    {passkeys.map((pk) => (
                      <div
                        key={pk.id}
                        className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <Fingerprint className="w-4 h-4 text-cyan-400" />
                          <div>
                            <span className="font-semibold text-slate-200">{pk.name}</span>
                            <span className="text-[10px] text-slate-500 block">
                              Enrolled {new Date(pk.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeletePasskey(pk.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                          title="Remove passkey"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-xs text-slate-500 bg-slate-900/40 rounded-xl border border-slate-800/60">
                    No passkeys enrolled yet. Add your current device for one-tap biometric access.
                  </div>
                )}
              </div>

              {/* Factor 3: Mobile Identity Management */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Canonical Mobile Identity</h3>
                    <p className="text-xs text-slate-400">
                      Rule: One Verified Mobile = One CricSphere Identity. Current: <code className="text-emerald-400 font-mono">{currentUser?.normalizedPhone || currentUser?.phone}</code>
                    </p>
                  </div>
                </div>

                {mobileChangeSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>{mobileChangeSuccess}</span>
                  </div>
                )}

                {mobileChangeError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{mobileChangeError}</span>
                  </div>
                )}

                {mobileChangeStep === 1 ? (
                  <form onSubmit={handleRequestMobileChange} className="space-y-3 max-w-lg">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="tel"
                        value={newPhoneInput}
                        onChange={(e) => setNewPhoneInput(e.target.value)}
                        placeholder="New mobile (e.g. 0300 1234567)"
                        className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-purple-400"
                      />
                      <input
                        type="password"
                        value={mobilePasswordInput}
                        onChange={(e) => setMobilePasswordInput(e.target.value)}
                        placeholder="Current account password"
                        className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={mobileChangeLoading}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow"
                    >
                      {mobileChangeLoading ? 'Sending OTP...' : 'Send Verification OTP to New Mobile'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmMobileChange} className="space-y-3 max-w-md p-4 bg-slate-900 rounded-xl border border-slate-700">
                    <div className="text-xs font-bold text-white">Enter 6-digit SMS OTP sent to {newPhoneInput}</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={mobileChangeOtp}
                        onChange={(e) => setMobileChangeOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit OTP"
                        className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center tracking-widest text-sm font-bold focus:outline-none focus:border-purple-400"
                      />
                      <button
                        type="submit"
                        disabled={mobileChangeLoading || mobileChangeOtp.length < 4}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
                      >
                        Confirm &amp; Update Mobile
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileChangeStep(1)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 text-xs"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Factor 4: Self-Service Password Change */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Update Account Password</h3>
                    <p className="text-xs text-slate-400">
                      Changing your password will automatically terminate all other active user sessions.
                    </p>
                  </div>
                </div>

                {pwdSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>{pwdSuccess}</span>
                  </div>
                )}

                {pwdError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{pwdError}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-3 max-w-lg">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 chars)"
                      className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pwdLoading}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow"
                  >
                    {pwdLoading ? 'Updating...' : 'Commit New Password'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: ACTIVE SESSIONS */}
          {activeTab === 'sessions' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-white">Active Device Sessions</h3>
                  <p className="text-xs text-slate-400">
                    Sessions use rolling 30-day sliding renewals upon activity.
                  </p>
                </div>
                {sessions.length > 1 && (
                  <button
                    onClick={handleTerminateAllSessions}
                    className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800 text-rose-300 text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Terminate All Other Sessions</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {sessions.map((sess) => (
                  <div
                    key={sess.token}
                    className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      sess.isCurrent
                        ? 'bg-emerald-950/30 border-emerald-500/40 ring-1 ring-emerald-500/20'
                        : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          sess.isCurrent
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white">
                            {sess.deviceInfo || 'Web Browser'}
                          </span>
                          {sess.isCurrent && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                              Current Device
                            </span>
                          )}
                          {sess.isPrivileged && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase">
                              Privileged
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-3 mt-0.5">
                          <span>IP: {sess.ipAddress || '127.0.0.1'}</span>
                          <span>•</span>
                          <span>Last Active: {new Date(sess.lastActivityAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>

                    {!sess.isCurrent && (
                      <button
                        onClick={() => handleRevokeSession(sess.token)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 hover:border-rose-800 border border-slate-700 text-slate-400 text-xs font-semibold transition self-end sm:self-center"
                      >
                        Revoke Access
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-white">Immutable Security Audit Trail</h3>
                  <p className="text-xs text-slate-400">
                    Real-time cryptographic audit events and access logs.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="text"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      placeholder="Search events, IP, user..."
                      className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400 w-44 sm:w-56"
                    />
                  </div>

                  <select
                    value={auditFilter}
                    onChange={(e: any) => setAuditFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-xs focus:outline-none"
                  >
                    <option value="ALL">All Severities</option>
                    <option value="INFO">INFO</option>
                    <option value="WARN">WARN</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                {filteredEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-[9px] font-bold uppercase tracking-wider ${
                            evt.severity === 'CRITICAL'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : evt.severity === 'WARN'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {evt.severity}
                        </span>

                        <span className="font-bold text-white font-mono text-[11px]">
                          {evt.eventType}
                        </span>

                        <span
                          className={`text-[10px] font-bold ${
                            evt.status === 'SUCCESS'
                              ? 'text-emerald-400'
                              : evt.status === 'BLOCKED'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          [{evt.status}]
                        </span>
                      </div>

                      <p className="text-slate-300 text-xs">{evt.details}</p>

                      <div className="text-[10px] text-slate-500 flex items-center gap-2">
                        {evt.userEmailOrPhone && <span>User: {evt.userEmailOrPhone}</span>}
                        {evt.ipAddress && <span>• IP: {evt.ipAddress}</span>}
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-500 whitespace-nowrap">
                      {new Date(evt.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}

                {filteredEvents.length === 0 && (
                  <div className="text-center py-8 text-xs text-slate-500">
                    No security audit events matched your filter.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: APP ADMIN MASTER RBAC (Privileged App Admin Only) */}
          {activeTab === 'admin' && isUserAppAdmin && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs space-y-1.5">
                <div className="font-bold flex items-center gap-2 text-white">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  Privileged Platform RBAC &amp; Admin Seniority Hierarchy
                </div>
                <p className="text-amber-300/85">
                  You can promote any regular user to App Admin. Later-appointed admins are strictly blocked on the server from modifying, demoting, suspending, or deleting the admin who created them or any senior/founding admin.
                </p>
                <p className="text-emerald-200/90" dir="rtl">
                  ایپ ایڈمن کسی بھی عام یوزر کو ایڈمن بنا سکتا ہے، لیکن بعد میں بننے والے ایڈمنز پہلے والے سینئر ایڈمن (جس نے انہیں بنایا) کو تبدیل یا ڈیلیٹ نہیں کر سکتے۔
                </p>
              </div>

              {adminActionFeedback && (
                <div
                  role={adminActionFeedback.type === 'error' ? 'alert' : 'status'}
                  className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
                    adminActionFeedback.type === 'error'
                      ? 'bg-rose-950/70 border-rose-500/45 text-rose-100'
                      : 'bg-emerald-950/70 border-emerald-500/45 text-emerald-100'
                  }`}
                >
                  <span>{adminActionFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setAdminActionFeedback(null)}
                    className="p-1 rounded-lg hover:bg-white/10"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* User Filtering Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={adminUserSearch}
                    onChange={(e) => setAdminUserSearch(e.target.value)}
                    placeholder="Search platform users by name, email, mobile..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={adminRoleFilter}
                    onChange={(e) => setAdminRoleFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-xs focus:outline-none"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="APP_ADMIN">App Administrators Only</option>
                    <option value="super_admin">Super Admins</option>
                    <option value="admin">Admins</option>
                    <option value="board_admin">Board Admins</option>
                    <option value="coach">Coaches</option>
                    <option value="player">Players</option>
                  </select>
                </div>
              </div>

              {/* Users Table */}
              <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/80">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                      <tr>
                        <th className="p-3">User &amp; Identity</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Admin Rank &amp; Lineage</th>
                        <th className="p-3">Broadcast Perm</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredAdminUsers.map((u) => {
                        const isRoot =
                          u.isRootAdmin === true ||
                          u.id === 'usr_cricsphere_admin' ||
                          u.id === 'usr_cricsphere_owner';
                        const targetIsAdmin = Boolean(u.isAppAdmin || u.role === 'super_admin');
                        const canManage = u.canManageByCaller !== false && !isRoot;
                        const canDelete = u.canDeleteByCaller === true && !isRoot && u.id !== currentUser?.id;

                        return (
                          <tr key={u.id} className="hover:bg-slate-900/50 transition">
                            <td className="p-3">
                              <div className="font-bold text-white flex flex-wrap items-center gap-1.5">
                                <span>{u.name}</span>
                                {isRoot && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-500 text-slate-950">
                                    Founding Root
                                  </span>
                                )}
                                {u.id === currentUser?.id && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/35">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">
                                {u.localMobile || u.normalizedPhone || u.email}
                              </div>
                            </td>

                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-800 text-slate-200">
                                {u.role}
                              </span>
                            </td>

                            <td className="p-3">
                              {targetIsAdmin ? (
                                <div className="space-y-1">
                                  <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                    {u.appAdminLevel || 'SUPER_APP_ADMIN'}
                                    {typeof u.adminSequence === 'number' && u.adminSequence > 0 ? ` · #${u.adminSequence}` : ''}
                                  </span>
                                  {u.promotedByName && (
                                    <div className="text-[10px] text-slate-400">
                                      Appointed by <span className="text-emerald-300 font-semibold">{u.promotedByName}</span>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-500">Regular User</span>
                              )}
                            </td>

                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                  u.broadcastPermission && u.broadcastPermission !== 'NONE'
                                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                    : 'text-slate-500'
                                }`}
                              >
                                {u.broadcastPermission || 'NONE'}
                              </span>
                            </td>

                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                  u.accountStatus === 'SUSPENDED'
                                    ? 'bg-rose-950 text-rose-300'
                                    : u.accountStatus === 'LOCKED'
                                    ? 'bg-amber-950 text-amber-300'
                                    : 'bg-emerald-950 text-emerald-300'
                                }`}
                              >
                                {u.accountStatus || 'ACTIVE'}
                              </span>
                            </td>

                            <td className="p-3 text-right">
                              <div className="flex flex-wrap items-center justify-end gap-1.5">
                                {!targetIsAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPromoteInitialPwd('');
                                      setPromoteTargetUser(u);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition"
                                  >
                                    Make Admin
                                  </button>
                                )}

                                {canManage ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditInitialAdminPwd('');
                                        setEditIsAdminChoice(u.isAppAdmin ? 'true' : 'false');
                                        setSelectedUserForEdit(u);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
                                    >
                                      Configure
                                    </button>

                                    {u.id !== currentUser?.id && (
                                      <>
                                        {u.accountStatus === 'ACTIVE' ? (
                                          <button
                                            type="button"
                                            onClick={() => handleUpdateUserStatus(u.id, 'SUSPENDED')}
                                            className="px-2 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 text-xs transition"
                                            title="Suspend User"
                                          >
                                            Suspend
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => handleUpdateUserStatus(u.id, 'ACTIVE')}
                                            className="px-2 py-1 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-300 text-xs transition"
                                            title="Reactivate User"
                                          >
                                            Activate
                                          </button>
                                        )}
                                      </>
                                    )}

                                    {canDelete && (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteUser(u)}
                                        className="px-2 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 text-xs transition flex items-center gap-1"
                                        title="Delete User"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Delete</span>
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <span
                                    title={u.manageBlockedReason || 'Protected senior or founding administrator'}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-500/30 text-amber-300 text-[11px] font-semibold"
                                  >
                                    <Lock className="w-3 h-3" />
                                    <span>Protected Senior</span>
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 1-Click Promote Regular User Modal */}
              {promoteTargetUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                  <div className="w-full max-w-md bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-white">Promote to App Administrator</h4>
                        <p className="text-xs text-emerald-300">
                          {promoteTargetUser.name} ({promoteTargetUser.localMobile || promoteTargetUser.email})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPromoteTargetUser(null)}
                        className="p-1 rounded-lg text-slate-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 space-y-1">
                      <div className="font-semibold text-white">Hierarchy Safeguard Active</div>
                      <p dir="rtl">
                        یہ نیا ایڈمن بعد میں آپ کو یا کسی بھی پہلے سے موجود سینئر ایڈمن کو تبدیل، معطل یا ڈیلیٹ نہیں کر سکے گا۔
                      </p>
                    </div>

                    {!promoteTargetUser.hasPassword && (
                      <div>
                        <label htmlFor="promote-user-initial-pwd" className="block text-xs text-slate-300 font-semibold mb-1.5">
                          Set Initial Admin Password (Min 8 characters)
                        </label>
                        <input
                          id="promote-user-initial-pwd"
                          type="password"
                          value={promoteInitialPwd}
                          onChange={(e) => setPromoteInitialPwd(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setPromoteTargetUser(null)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickPromoteUserToAdmin(promoteTargetUser)}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition"
                      >
                        Grant App Admin Access
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Inline Delete Confirmation Modal */}
              {confirmDeleteUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                  <div className="w-full max-w-md bg-slate-900 border border-rose-500/40 rounded-2xl p-5 space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h4 className="font-bold text-sm text-white">Confirm Account Removal</h4>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUser(null)}
                        className="p-1 rounded-lg text-slate-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Remove <strong>{confirmDeleteUser.name}</strong> ({confirmDeleteUser.localMobile || confirmDeleteUser.email}) and revoke all active sessions?
                    </p>
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUser(null)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAdminUser(confirmDeleteUser)}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition"
                      >
                        Delete Account
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Edit User Modal Drawer */}
              {selectedUserForEdit && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                  <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-white">
                          Configure Access: {selectedUserForEdit.name}
                        </h4>
                        <p className="text-xs text-slate-400 font-mono">{selectedUserForEdit.id}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedUserForEdit(null)}
                        className="p-1 rounded-lg text-slate-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-slate-400 mb-1 font-semibold">User Role</label>
                        <select
                          defaultValue={selectedUserForEdit.role}
                          id="edit-role-select"
                          className="w-full p-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value="player">Player</option>
                          <option value="coach">Coach</option>
                          <option value="scorer">Scorer</option>
                          <option value="organizer">Organizer</option>
                          <option value="club_admin">Club Admin</option>
                          <option value="board_admin">Board Admin</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1 font-semibold">App Administrator Status</label>
                        <select
                          value={editIsAdminChoice}
                          onChange={(e) => setEditIsAdminChoice(e.target.value as 'true' | 'false')}
                          id="edit-admin-select"
                          disabled={
                            selectedUserForEdit.id === 'usr_cricsphere_admin' ||
                            selectedUserForEdit.id === 'usr_cricsphere_owner' ||
                            selectedUserForEdit.isRootAdmin === true ||
                            selectedUserForEdit.id === currentUser?.id
                          }
                          className="w-full p-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value="false">Normal User (Not App Admin)</option>
                          <option value="true">Elevated App Administrator</option>
                        </select>
                      </div>

                      {!selectedUserForEdit.hasPassword && editIsAdminChoice === 'true' && (
                        <div>
                          <label className="block text-emerald-300 mb-1 font-semibold">
                            Initial Admin Password (Min 8 characters)
                          </label>
                          <input
                            type="password"
                            value={editInitialAdminPwd}
                            onChange={(e) => setEditInitialAdminPwd(e.target.value)}
                            placeholder="Set password for this passwordless mobile user"
                            className="w-full p-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-white"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-slate-400 mb-1 font-semibold">App Admin Level</label>
                        <select
                          defaultValue={selectedUserForEdit.appAdminLevel || 'NONE'}
                          id="edit-admin-level-select"
                          className="w-full p-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value="NONE">NONE</option>
                          <option value="OPERATIONS_ADMIN">OPERATIONS_ADMIN</option>
                          <option value="SYSTEM_ADMIN">SYSTEM_ADMIN</option>
                          <option value="SECURITY_ADMIN">SECURITY_ADMIN</option>
                          <option value="SUPER_APP_ADMIN">SUPER_APP_ADMIN</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1 font-semibold">
                          Broadcast Center Permission (Guarded)
                        </label>
                        <select
                          defaultValue={selectedUserForEdit.broadcastPermission || 'NONE'}
                          id="edit-broadcast-select"
                          className="w-full p-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value="NONE">NONE (No Broadcast Center Access)</option>
                          <option value="BROADCAST_VIEWER">BROADCAST_VIEWER</option>
                          <option value="GRAPHICS_OPERATOR">GRAPHICS_OPERATOR</option>
                          <option value="BROADCAST_OPERATOR">BROADCAST_OPERATOR</option>
                          <option value="BROADCAST_MANAGER">BROADCAST_MANAGER</option>
                          <option value="APP_ADMIN">APP_ADMIN (Full Control)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setSelectedUserForEdit(null)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const role = (document.getElementById('edit-role-select') as HTMLSelectElement).value as any;
                          const isAppAdminVal = editIsAdminChoice === 'true';
                          const appAdminLevel = (document.getElementById('edit-admin-level-select') as HTMLSelectElement).value as any;
                          const broadcastPermission = (document.getElementById('edit-broadcast-select') as HTMLSelectElement).value as any;

                          handleSaveAdminUserPermissions(selectedUserForEdit.id, {
                            role,
                            isAppAdmin: isAppAdminVal,
                            appAdminLevel,
                            broadcastPermission,
                            ...(editInitialAdminPwd.length >= 8 ? { initialAdminPassword: editInitialAdminPwd } : {}),
                          });
                        }}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow transition"
                      >
                        Commit (Requires Step-Up)
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 text-center text-[11px] text-slate-500 shrink-0">
          CricSphere Multi-Factor Identity Architecture • Zero Duplicate Auth • Master Security Class
        </div>
      </div>

      {/* Step-Up Authentication Modal */}
      {stepUpOpen && stepUpAction && (
        <StepUpAuthModal
          isOpen={stepUpOpen}
          onClose={() => setStepUpOpen(false)}
          onSuccess={(token) => {
            setStepUpOpen(false);
            setStepUpRemaining(600); // 10 minutes
            stepUpAction.callback(token);
          }}
          actionTitle={stepUpAction.title}
          actionDescription={stepUpAction.description}
        />
      )}
    </div>
  );
};
