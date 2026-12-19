import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Database,
  Edit3,
  LayoutDashboard,
  Link2,
  Lock,
  Mail,
  MapPin,
  Palette,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Tv,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Cpu,
} from 'lucide-react';
import type { SecurityAuditEvent, UserAccount } from '../../types';
import type { AppThemeId } from '../../types/aiAgentTypes';
import {
  AdminDataCollectionKey,
  AdminSystemOverview,
  UnifiedAdminDataRecord,
  adminSystemService,
} from '../../services/adminSystemService';
import { authService } from '../../services/authService';
import { securityService } from '../../services/securityService';
import { themeService } from '../../services/themeService';
import { isAppAdmin } from '../../utils/rbac';
import { AppFunctionsDashboardView } from '../AppFunctionsDashboardView';
import { StepUpAuthModal } from '../security/StepUpAuthModal';
import { UsersAnalyticsSection } from './UsersAnalyticsSection';
import { LiveTrafficDashboard } from './LiveTrafficDashboard';
import { Back3DButton } from '../common/Back3DButton';
import { AdaptiveShieldPanel } from '../security/AdaptiveShieldPanel';

export type AdminHubSection =
  | 'overview'
  | 'live_traffic'
  | 'analytics'
  | 'functions'
  | 'data_control'
  | 'users'
  | 'payments_ads'
  | 'appearance'
  | 'security';

interface AppAdminHubViewProps {
  user: UserAccount | null;
  initialSection?: AdminHubSection;
  onBackHome: () => void;
  onRequireAuth?: () => void;
  onOpenTarget?: (viewTarget: string) => void;
  onOpenAdminPayments: () => void;
  onOpenAdminAdvertising: () => void;
  onOpenThemeManager: () => void;
  onOpenBroadcastCenter: () => void;
  onOpenAiCommandCenter: () => void;
  onOpenArchitecture3D?: () => void;
  onOpenSecurityCenter: (tab?: 'overview' | 'factors' | 'sessions' | 'audit' | 'admin') => void;
}

const NAV_ITEMS: Array<{
  id: AdminHubSection;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'live_traffic',
    label: 'Live Traffic',
    icon: <Activity className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'analytics',
    label: 'Users & Locations',
    icon: <MapPin className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'functions',
    label: 'App Functions',
    icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'data_control',
    label: 'All App Data',
    icon: <Database className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'users',
    label: 'Users & Admins',
    icon: <Users className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'payments_ads',
    label: 'Payments & Ads',
    icon: <CreditCard className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'appearance',
    label: 'Themes & Live TV',
    icon: <Palette className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'security',
    label: 'Security & Logs',
    icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
  },
];

const DATA_COLLECTION_FILTERS: Array<{ id: 'all' | AdminDataCollectionKey; label: string }> = [
  { id: 'all', label: 'All Data' },
  { id: 'matches', label: 'Matches' },
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'leagues', label: 'Leagues' },
  { id: 'teams', label: 'Teams' },
  { id: 'boards', label: 'Cricket Boards' },
  { id: 'board_players', label: 'Board Players' },
  { id: 'academy_players', label: 'Academy Players' },
  { id: 'training_sessions', label: 'Training Sessions' },
  { id: 'targets', label: 'Smart Targets' },
  { id: 'bowling_plans', label: 'Bowling Plans' },
  { id: 'assessments', label: 'Assessments' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'ad_campaigns', label: 'Ad Campaigns' },
  { id: 'orders', label: 'Payment Orders' },
  { id: 'users', label: 'Users' },
];

export const AppAdminHubView: React.FC<AppAdminHubViewProps> = ({
  user,
  initialSection = 'overview',
  onBackHome,
  onRequireAuth,
  onOpenTarget,
  onOpenAdminPayments,
  onOpenAdminAdvertising,
  onOpenThemeManager,
  onOpenBroadcastCenter,
  onOpenAiCommandCenter,
  onOpenArchitecture3D,
  onOpenSecurityCenter,
}) => {
  const userIsAdmin = isAppAdmin(user);
  const [section, setSection] = useState<AdminHubSection>(initialSection);

  const [overview, setOverview] = useState<AdminSystemOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'ADMINS' | 'MEMBERS' | 'SUSPENDED'>('ALL');

  const [promotePhone, setPromotePhone] = useState('');
  const [promoteName, setPromoteName] = useState('');
  const [promotePassword, setPromotePassword] = useState('');
  const [promoting, setPromoting] = useState(false);

  const [auditEvents, setAuditEvents] = useState<SecurityAuditEvent[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditSeverityFilter, setAuditSeverityFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'CRITICAL'>('ALL');

  const [activeThemeId, setActiveThemeId] = useState<AppThemeId>(() => themeService.getActiveThemeId());
  const [applyingThemeId, setApplyingThemeId] = useState<string | null>(null);

  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserAccount | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpAction, setStepUpAction] = useState<{
    title: string;
    description: string;
    callback: (token: string) => Promise<void>;
  } | null>(null);

  const [dataRecords, setDataRecords] = useState<UnifiedAdminDataRecord[]>([]);
  const [dataCounts, setDataCounts] = useState<Record<string, number>>({});
  const [dataTotalMatched, setDataTotalMatched] = useState(0);
  const [dataCollectionFilter, setDataCollectionFilter] = useState<'all' | AdminDataCollectionKey>('all');
  const [dataSearch, setDataSearch] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [editingDataRecord, setEditingDataRecord] = useState<UnifiedAdminDataRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editOwnerId, setEditOwnerId] = useState('');
  const [savingDataEdit, setSavingDataEdit] = useState(false);
  const [confirmDeleteDataRecord, setConfirmDeleteDataRecord] = useState<UnifiedAdminDataRecord | null>(null);
  const [deletingDataRecord, setDeletingDataRecord] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    if (type === 'success') {
      setTimeout(() => {
        setBanner((cur) => (cur?.text === text ? null : cur));
      }, 5000);
    }
  };

  const loadOverview = async () => {
    if (!userIsAdmin) return;
    setLoadingOverview(true);
    try {
      const data = await adminSystemService.fetchOverview();
      setOverview(data);
    } catch (err: any) {
      showNotice('error', err?.message || 'Could not load App Admin overview.');
    } finally {
      setLoadingOverview(false);
    }
  };

  const loadUsers = async () => {
    if (!userIsAdmin) return;
    setLoadingUsers(true);
    try {
      const list = await securityService.getAdminUsers();
      setUsersList(list);
    } catch (err: any) {
      showNotice('error', err?.message || 'Could not load users directory.');
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadAudit = async () => {
    if (!userIsAdmin) return;
    setLoadingAudit(true);
    try {
      const events = await securityService.getSecurityEvents(80);
      setAuditEvents(events);
    } catch (err: any) {
      showNotice('error', err?.message || 'Could not load security audit trail.');
    } finally {
      setLoadingAudit(false);
    }
  };

  const loadDataExplorer = async (
    collectionOverride?: 'all' | AdminDataCollectionKey,
    searchOverride?: string
  ) => {
    if (!userIsAdmin) return;
    setLoadingData(true);
    try {
      const col = collectionOverride ?? dataCollectionFilter;
      const q = searchOverride !== undefined ? searchOverride : dataSearch;
      const res = await adminSystemService.fetchDataExplorer({
        collection: col,
        q,
      });
      setDataRecords(res.records);
      setDataCounts(res.counts || {});
      setDataTotalMatched(res.totalMatched || 0);
    } catch (err: any) {
      showNotice('error', err?.message || 'Could not load All App Data explorer.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!userIsAdmin) return;
    loadOverview();
    const unsubTheme = themeService.subscribe((t) => setActiveThemeId(t.id));
    return () => unsubTheme();
  }, [userIsAdmin, user?.id]);

  useEffect(() => {
    if (!userIsAdmin) return;
    if ((section === 'users' || section === 'data_control') && usersList.length === 0) {
      loadUsers();
    }
    if (section === 'security' && auditEvents.length === 0) {
      loadAudit();
    }
    if (section === 'data_control') {
      loadDataExplorer();
    }
  }, [section, userIsAdmin]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (userRoleFilter === 'ADMINS' && !isAppAdmin(u)) return false;
      if (userRoleFilter === 'MEMBERS' && isAppAdmin(u)) return false;
      if (
        userRoleFilter === 'SUSPENDED' &&
        u.accountStatus !== 'SUSPENDED' &&
        u.accountStatus !== 'LOCKED' &&
        u.accountStatus !== 'DEACTIVATED'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.localMobile || '').includes(q) ||
        (u.phone || '').includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [usersList, userSearch, userRoleFilter]);

  const filteredEvents = useMemo(() => {
    if (auditSeverityFilter === 'ALL') return auditEvents;
    return auditEvents.filter((e) => e.severity === auditSeverityFilter);
  }, [auditEvents, auditSeverityFilter]);

  const withStepUpFallback = async (
    title: string,
    description: string,
    actionFn: (stepUpToken?: string) => Promise<void>
  ) => {
    try {
      await actionFn(undefined);
    } catch (err: any) {
      if (err?.code === 'STEP_UP_REQUIRED') {
        setStepUpAction({
          title,
          description,
          callback: async (token) => {
            await actionFn(token);
          },
        });
        setStepUpOpen(true);
      } else {
        showNotice('error', err?.message || 'Action failed.');
      }
    }
  };

  const handlePromoteMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promotePhone.trim()) {
      showNotice('error', 'Enter a mobile number to appoint as App Admin.');
      return;
    }
    setPromoting(true);
    try {
      const res = await authService.promoteMobileToAdmin({
        phone: promotePhone.trim(),
        name: promoteName.trim() || undefined,
        password: promotePassword || undefined,
      });
      showNotice('success', res.message || 'Mobile number granted App Admin access.');
      setPromotePhone('');
      setPromoteName('');
      setPromotePassword('');
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (err: any) {
      showNotice('error', err?.message || 'Failed to add App Admin.');
    } finally {
      setPromoting(false);
    }
  };

  const handleToggleUserStatus = async (target: UserAccount) => {
    const nextStatus = target.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setBusyUserId(target.id);
    await withStepUpFallback(
      nextStatus === 'SUSPENDED' ? 'Suspend User Account' : 'Reactivate User Account',
      `Set ${target.name} (${target.localMobile || target.email}) status to ${nextStatus}.`,
      async (stepUpToken) => {
        await securityService.updateUserStatus(target.id, nextStatus, stepUpToken);
        showNotice('success', `${target.name} status set to ${nextStatus}.`);
        await Promise.all([loadUsers(), loadOverview()]);
      }
    );
    setBusyUserId(null);
  };

  const handleToggleUserAdminRole = async (target: UserAccount) => {
    const currentlyAdmin = isAppAdmin(target);
    if (!currentlyAdmin && !(target as any).hasPassword) {
      showNotice(
        'error',
        'Passwordless mobile users need an admin password set via the "Add App Admin by Mobile" form above.'
      );
      return;
    }
    setBusyUserId(target.id);
    await withStepUpFallback(
      currentlyAdmin ? 'Remove App Admin Access' : 'Grant App Admin Access',
      `${currentlyAdmin ? 'Demote' : 'Promote'} ${target.name} (${target.localMobile || target.email}).`,
      async (stepUpToken) => {
        await securityService.updateUserPermissions(
          target.id,
          currentlyAdmin
            ? { role: 'user', isAppAdmin: false, appAdminLevel: 'NONE', broadcastPermission: 'NONE' }
            : { role: 'super_admin', isAppAdmin: true, appAdminLevel: 'SYSTEM_ADMIN', broadcastPermission: 'APP_ADMIN' },
          stepUpToken
        );
        showNotice(
          'success',
          currentlyAdmin
            ? `${target.name} returned to standard user role.`
            : `${target.name} granted App Admin privileges.`
        );
        await Promise.all([loadUsers(), loadOverview()]);
      }
    );
    setBusyUserId(null);
  };

  const handleConfirmDeleteUser = async () => {
    if (!confirmDeleteUser) return;
    const target = confirmDeleteUser;
    setBusyUserId(target.id);
    await withStepUpFallback(
      'Delete User Account',
      `Permanently remove ${target.name} (${target.localMobile || target.email}).`,
      async (stepUpToken) => {
        await securityService.deleteAdminUser(target.id, stepUpToken);
        setConfirmDeleteUser(null);
        showNotice('success', `Account ${target.name} removed.`);
        await Promise.all([loadUsers(), loadOverview()]);
      }
    );
    setBusyUserId(null);
  };

  const handleApplyTheme = async (themeId: AppThemeId) => {
    setApplyingThemeId(themeId);
    const ok = await themeService.applyTheme(themeId, user?.name || 'App Admin');
    setApplyingThemeId(null);
    if (ok) {
      setActiveThemeId(themeId);
      showNotice('success', `Global theme updated for all users.`);
      loadOverview();
    } else {
      showNotice('error', 'Failed to persist theme change on server.');
    }
  };

  const openEditDataModal = (record: UnifiedAdminDataRecord) => {
    setEditingDataRecord(record);
    setEditName(record.editableFields.name ?? '');
    setEditStatus(record.editableFields.status ?? record.status ?? '');
    setEditVenue(record.editableFields.venue ?? '');
    setEditNotes(record.editableFields.notes ?? '');
    setEditOwnerId(record.editableFields.ownerId ?? record.ownerId ?? '');
  };

  const handleSaveDataRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDataRecord) return;
    setSavingDataEdit(true);
    try {
      const updates: {
        name?: string;
        status?: string;
        venue?: string;
        notes?: string;
        ownerId?: string;
      } = {};
      if (editingDataRecord.editableFields.name !== undefined) updates.name = editName;
      if (editingDataRecord.editableFields.status !== undefined) updates.status = editStatus;
      if (editingDataRecord.editableFields.venue !== undefined) updates.venue = editVenue;
      if (editingDataRecord.editableFields.notes !== undefined) updates.notes = editNotes;
      if (editingDataRecord.editableFields.ownerId !== undefined && editOwnerId) updates.ownerId = editOwnerId;

      await adminSystemService.updateAdminDataRecord(
        editingDataRecord.collection,
        editingDataRecord.id,
        updates
      );
      showNotice('success', `${editingDataRecord.collectionLabel} updated by App Admin.`);
      setEditingDataRecord(null);
      await Promise.all([loadDataExplorer(), loadOverview()]);
    } catch (err: any) {
      showNotice('error', err?.message || 'Failed to save changes.');
    } finally {
      setSavingDataEdit(false);
    }
  };

  const handleConfirmDeleteDataRecord = async () => {
    if (!confirmDeleteDataRecord) return;
    setDeletingDataRecord(true);
    try {
      await adminSystemService.deleteAdminDataRecord(
        confirmDeleteDataRecord.collection,
        confirmDeleteDataRecord.id
      );
      showNotice('success', `${confirmDeleteDataRecord.collectionLabel} deleted permanently.`);
      setConfirmDeleteDataRecord(null);
      await Promise.all([loadDataExplorer(), loadOverview()]);
    } catch (err: any) {
      showNotice('error', err?.message || 'Failed to delete record.');
    } finally {
      setDeletingDataRecord(false);
    }
  };

  // Strict Fail-Closed Gate: Never render App Admin Hub to non-admins
  if (!userIsAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="rounded-2xl bg-slate-900 border border-amber-500/35 p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-white">App Administrator Access Only</h1>
            <p className="text-sm text-amber-200">
              This unified App Admin control system is reserved exclusively for authorized App Administrators. Standard user accounts cannot access this console.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onRequireAuth && !user && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
            <Back3DButton onClick={onBackHome} label="Back" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* Clean Contextual Top Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={onBackHome}
              className="hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>CricSphere</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-slate-200 font-medium">App Admin System</span>
            <span aria-hidden="true">/</span>
            <span className="text-emerald-400 font-medium">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </span>
          </div>
          <h1
            className="text-xl sm:text-2xl font-bold tracking-tight text-white"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            App Admin Control System
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Complete platform governance — manage modules, admins, payments, ads, and security in one workspace.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              loadOverview();
              if (section === 'users') loadUsers();
              if (section === 'security') loadAudit();
              if (section === 'data_control') loadDataExplorer();
            }}
            disabled={loadingOverview}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Back3DButton onClick={onBackHome} label="Back" />
        </div>
      </header>

      {/* Inline Feedback Banner */}
      {banner && (
        <div
          role="alert"
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            banner.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100'
              : 'bg-rose-950/60 border-rose-500/40 text-rose-100'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-slate-400 hover:text-white text-xs font-semibold px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Mobile & Tablet Horizontal Navigation Tabs */}
      <nav
        aria-label="App Admin sections"
        className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800"
      >
        {NAV_ITEMS.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Workspace Canvas: Sidebar (Desktop 240px) + Main Content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 rounded-2xl bg-slate-900/90 border border-slate-800 p-3 space-y-1.5 sticky top-20">
          <div className="px-3 py-2 border-b border-slate-800 mb-1">
            <div className="text-xs font-bold text-white truncate">{user?.name}</div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5 truncate">
              {overview?.adminIdentity?.localMobile || user?.localMobile || user?.email}
            </div>
          </div>

          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left transition flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 text-xs whitespace-nowrap">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-slate-800 space-y-1">
            {onOpenArchitecture3D && (
              <button
                type="button"
                onClick={onOpenArchitecture3D}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs text-sky-300 hover:text-sky-200 hover:bg-sky-950/50 transition flex items-center gap-2 whitespace-nowrap font-semibold"
              >
                <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
                <span>3D Architecture</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAiCommandCenter}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs text-slate-300 hover:text-cyan-200 hover:bg-slate-800/70 transition flex items-center gap-2 whitespace-nowrap"
            >
              <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>AI Command Center</span>
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 w-full">
          {/* 1. OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {/* Connected Admin Backend Strip */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
                    <Server className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">
                      {overview?.adminIdentity?.name || user?.name}
                    </div>
                    <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                      <span>{overview?.adminIdentity?.appAdminLevel || 'SUPER_APP_ADMIN'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Direct Password Access</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-cyan-300 inline-flex items-center gap-1">
                        <Link2 className="w-3 h-3" />
                        {overview?.adminIdentity?.backendLink || '/api/admin/mobile/03026527624'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSecurityCenter('overview')}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition whitespace-nowrap shrink-0"
                >
                  Account &amp; Password
                </button>
              </div>

              {/* Clean 4-Card Tabular KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setSection('functions')}
                  className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>App Functions</span>
                    <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-bold text-white font-mono tabular-nums">
                    {overview ? `${overview.functionsSummary.active}/${overview.functionsSummary.total}` : '—'}
                  </div>
                  <div className="text-xs text-slate-400">
                    {overview
                      ? `${overview.functionsSummary.disabled} paused · ${overview.functionsSummary.deleted} archived`
                      : 'Loading registry...'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSection('live_traffic')}
                  className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Live Traffic &amp; Users</span>
                    <Activity className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="text-2xl font-bold text-white font-mono tabular-nums">
                    {overview ? overview.usersSummary.liveVisitorsNow ?? overview.usersSummary.onlineNowCount ?? 0 : '—'}
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {overview
                      ? `${overview.usersSummary.todayVisitors ?? 0} today (${(overview.usersSummary.todayVisitorsDelta ?? 0) >= 0 ? '+' : ''}${overview.usersSummary.todayVisitorsDelta ?? 0}) · ${overview.usersSummary.totalUsers} accounts`
                      : 'Loading traffic...'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSection('payments_ads')}
                  className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Payments &amp; Ads</span>
                    <CreditCard className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-bold text-white font-mono tabular-nums">
                    {overview ? `PKR ${overview.paymentsSummary.totalRevenuePKR.toLocaleString()}` : '—'}
                  </div>
                  <div className="text-xs text-slate-400">
                    {overview
                      ? `${overview.paymentsSummary.activeSubscriptionsCount} subs · ${overview.adsSummary.pendingAdReviewsCount} pending ads`
                      : 'Loading finance...'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSection('security')}
                  className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 text-left transition space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Security Audit</span>
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="text-2xl font-bold text-white font-mono tabular-nums">
                    {overview ? overview.securitySummary.totalEvents : '—'}
                  </div>
                  <div className="text-xs text-slate-400">
                    {overview
                      ? `${overview.securitySummary.alertEventsCount} alerts · Theme: ${overview.themeSummary.activeThemeName}`
                      : 'Loading logs...'}
                  </div>
                </button>
              </div>

              {/* Clean Quick-Action Workspace Map */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 divide-y divide-slate-800">
                <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white">Organized Admin Controls</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Open any administrative section directly from this workspace map.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800">
                  <button
                    type="button"
                    onClick={() => setSection('functions')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <SlidersHorizontal className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">App Functions Control</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Enable, pause, reorder, or add app modules for general users or admins.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSection('users')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <UserPlus className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Users &amp; App Admins</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Add another App Admin by mobile number, manage roles, or suspend accounts.
                      </div>
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800">
                  <button
                    type="button"
                    onClick={() => setSection('payments_ads')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <Radio className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Payments, Subscriptions &amp; Ads</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Review orders, execute refunds, configure gateways, and moderate live ad campaigns.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSection('appearance')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <Tv className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Global Themes &amp; Broadcast Studio</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Change app-wide stadium theme colors or open OBS / vMix broadcast overlays.
                      </div>
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800">
                  <button
                    type="button"
                    onClick={() => setSection('analytics')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <MapPin className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Users &amp; Location Analytics</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Track total registered users, online status, country/city breakdown, and device locations.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSection('security')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Security &amp; Audit Logs</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Inspect login activity, admin changes, and real-time security alerts.
                      </div>
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800">
                  <button
                    type="button"
                    onClick={() => setSection('data_control')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <Database className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">All App Data Control</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Inspect, search, edit, reassign owners, or delete every match, tournament, player, board, and order entered in the app.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenTarget?.('boards')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Cricket Boards &amp; Players Governance</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Manage district boards, clubs, official players, and view real board traffic counts.
                      </div>
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-1 divide-y divide-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenTarget?.('players')}
                    className="p-5 text-left hover:bg-slate-800/40 transition flex items-start gap-3"
                  >
                    <Users className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-white">Official Players Directory</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Enroll, update, or verify academy &amp; board player records (App Admin only).
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 1A. LIVE TRAFFIC & AREA ANALYTICS */}
          {section === 'live_traffic' && (
            <LiveTrafficDashboard
              onError={(msg) => showNotice('error', msg)}
              onSuccess={(msg) => showNotice('success', msg)}
            />
          )}

          {/* 1B. USERS & LIVE LOCATION ANALYTICS */}
          {section === 'analytics' && (
            <UsersAnalyticsSection
              onError={(msg) => showNotice('error', msg)}
              onJumpToManageUsers={(searchTerm) => {
                setUserSearch(searchTerm);
                setSection('users');
              }}
            />
          )}

          {/* 2. APP FUNCTIONS */}
          {section === 'functions' && (
            <div className="-mx-4 sm:-mx-6 -my-6">
              <AppFunctionsDashboardView
                user={user}
                onBackHome={() => setSection('overview')}
                onOpenTarget={onOpenTarget}
                onRequireAuth={onRequireAuth}
              />
            </div>
          )}

          {/* 2B. ALL APP DATA CONTROL */}
          {section === 'data_control' && (
            <div className="space-y-5">
              {/* Top Summary & Search Bar */}
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Database className="w-5 h-5 text-emerald-400 shrink-0" />
                      <h2 className="text-base font-bold text-white">All App Data Explorer</h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Every record entered by general users or admins across all collections, with owner mobile &amp; Gmail attribution.
                    </p>
                  </div>
                  <div className="text-xs font-mono tabular-nums px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 shrink-0 self-start sm:self-auto">
                    {dataCounts.all ?? dataTotalMatched} total records · {dataTotalMatched} shown
                  </div>
                </div>

                {/* Search Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadDataExplorer(dataCollectionFilter, dataSearch);
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={dataSearch}
                      onChange={(e) => setDataSearch(e.target.value)}
                      placeholder="Search by title, ID, owner name, mobile number, or Gmail..."
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="submit"
                      disabled={loadingData}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition whitespace-nowrap"
                    >
                      {loadingData ? 'Loading...' : 'Search'}
                    </button>
                    {dataSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setDataSearch('');
                          loadDataExplorer(dataCollectionFilter, '');
                        }}
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition whitespace-nowrap"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </form>

                {/* Collection Filter Chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {DATA_COLLECTION_FILTERS.map((col) => {
                    const active = dataCollectionFilter === col.id;
                    const count = dataCounts[col.id] ?? 0;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setDataCollectionFilter(col.id);
                          loadDataExplorer(col.id, dataSearch);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                          active
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        <span>{col.label}</span>
                        <span
                          className={`font-mono tabular-nums text-[11px] ${
                            active ? 'text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Records Table */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
                {loadingData ? (
                  <div className="p-10 text-center text-xs text-slate-400">Loading all app records...</div>
                ) : dataRecords.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    No records match the current filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                          <th className="py-3 px-4 font-semibold">Collection</th>
                          <th className="py-3 px-4 font-semibold">Record Details</th>
                          <th className="py-3 px-4 font-semibold">Submitted By (Mobile / Gmail)</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold">Updated</th>
                          <th className="py-3 px-4 font-semibold text-right">Admin Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {dataRecords.map((rec) => (
                          <tr key={`${rec.collection}:${rec.id}`} className="hover:bg-slate-800/30 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap align-top">
                              <span className="px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-[11px] font-semibold text-cyan-300">
                                {rec.collectionLabel}
                              </span>
                            </td>
                            <td className="py-3 px-4 align-top max-w-xs">
                              <div className="font-semibold text-white break-words">{rec.title}</div>
                              {rec.subtitle && (
                                <div className="text-[11px] text-slate-400 mt-0.5 break-words">{rec.subtitle}</div>
                              )}
                              <div className="text-[10px] font-mono text-slate-500 mt-1 truncate">ID: {rec.id}</div>
                            </td>
                            <td className="py-3 px-4 align-top">
                              <div className="font-medium text-slate-200">{rec.ownerName || 'Workspace User'}</div>
                              {rec.ownerMobile && (
                                <div className="text-[11px] font-mono tabular-nums text-emerald-300 mt-0.5">
                                  {rec.ownerMobile}
                                </div>
                              )}
                              {rec.ownerEmail && (
                                <div className="text-[11px] font-mono text-sky-300 mt-0.5 inline-flex items-center gap-1 break-all">
                                  <Mail className="w-3 h-3 shrink-0" />
                                  <span>{rec.ownerEmail}</span>
                                </div>
                              )}
                              {!rec.ownerMobile && !rec.ownerEmail && rec.ownerId && (
                                <div className="text-[10px] font-mono text-slate-500 mt-0.5">{rec.ownerId}</div>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap align-top">
                              <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[11px] font-semibold text-slate-200">
                                {rec.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[11px] text-slate-400 whitespace-nowrap align-top">
                              {rec.updatedAt || rec.createdAt
                                ? new Date(rec.updatedAt || rec.createdAt).toLocaleString()
                                : '—'}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditDataModal(rec)}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 font-medium inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDataRecord(rec)}
                                  aria-label={`Delete ${rec.title}`}
                                  className="p-1.5 rounded-lg border border-rose-500/30 hover:bg-rose-950/50 text-rose-300"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. USERS & ADMINS */}
          {section === 'users' && (
            <div className="space-y-6">
              {/* Simple Add App Admin by Mobile Form */}
              <form
                onSubmit={handlePromoteMobile}
                className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-white">Add App Admin by Mobile</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Grant App Admin privileges to any mobile number — senior admin seniority remains permanently protected.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="tel"
                    value={promotePhone}
                    onChange={(e) => setPromotePhone(e.target.value)}
                    placeholder="Mobile (e.g. 0300 1234567)"
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                  <input
                    type="text"
                    value={promoteName}
                    onChange={(e) => setPromoteName(e.target.value)}
                    placeholder="Name (optional)"
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                  <input
                    type="password"
                    value={promotePassword}
                    onChange={(e) => setPromotePassword(e.target.value)}
                    placeholder="Password (min 8 chars)"
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={promoting}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{promoting ? 'Adding...' : 'Grant App Admin Role'}</span>
                  </button>
                </div>
              </form>

              {/* Users & Admins Table */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, mobile, email..."
                      className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    {(['ALL', 'ADMINS', 'MEMBERS', 'SUSPENDED'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setUserRoleFilter(tab)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                          userRoleFilter === tab
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tab === 'ALL'
                          ? 'All'
                          : tab === 'ADMINS'
                          ? 'App Admins'
                          : tab === 'MEMBERS'
                          ? 'Members'
                          : 'Suspended'}
                      </button>
                    ))}
                  </div>
                </div>

                {loadingUsers ? (
                  <div className="p-8 text-center text-xs text-slate-400">Loading users...</div>
                ) : filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">No matching users found.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                          <th className="py-3 px-4 font-semibold">User</th>
                          <th className="py-3 px-4 font-semibold">Mobile / Email</th>
                          <th className="py-3 px-4 font-semibold">Role</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {filteredUsers.map((u) => {
                          const targetIsAdmin = isAppAdmin(u);
                          const canManage = (u as any).canManageByCaller !== false;
                          const canDelete = (u as any).canDeleteByCaller !== false;
                          const isBusy = busyUserId === u.id;
                          return (
                            <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                              <td className="py-3 px-4">
                                <div className="font-semibold text-white">{u.name}</div>
                                <div className="text-[11px] text-slate-400">
                                  {u.organization || 'CricSphere Member'}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                                <div>{u.localMobile || u.phone || '—'}</div>
                                <div className="text-[11px] text-slate-500">{u.email}</div>
                              </td>
                              <td className="py-3 px-4 text-slate-200">
                                {targetIsAdmin
                                  ? `App Admin · ${u.appAdminLevel || 'SUPER_APP_ADMIN'}`
                                  : u.role}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={
                                    u.accountStatus === 'ACTIVE'
                                      ? 'text-emerald-400 font-semibold'
                                      : 'text-rose-400 font-semibold'
                                  }
                                >
                                  {u.accountStatus || 'ACTIVE'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {canManage ? (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleToggleUserAdminRole(u)}
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 font-medium whitespace-nowrap shrink-0"
                                    >
                                      {targetIsAdmin ? 'Remove Admin' : 'Make Admin'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleToggleUserStatus(u)}
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                                    >
                                      {u.accountStatus === 'ACTIVE' ? (
                                        <>
                                          <UserX className="w-3.5 h-3.5 text-amber-400" />
                                          <span>Suspend</span>
                                        </>
                                      ) : (
                                        <>
                                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                                          <span>Activate</span>
                                        </>
                                      )}
                                    </button>
                                    {canDelete && (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setConfirmDeleteUser(u)}
                                        aria-label={`Delete ${u.name}`}
                                        className="p-1.5 rounded-lg border border-rose-500/30 hover:bg-rose-950/50 text-rose-300"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-500">Protected Senior Admin</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. PAYMENTS & ADS */}
          {section === 'payments_ads' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-amber-400">
                    <CreditCard className="w-5 h-5" />
                    <h2 className="text-base font-bold text-white">Payments &amp; Subscriptions</h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    Review member orders, approve refund requests, and switch payment gateway mode.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-3 text-xs border-t border-slate-800">
                    <div>
                      <div className="text-slate-400">Revenue</div>
                      <div className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                        PKR {overview ? overview.paymentsSummary.totalRevenuePKR.toLocaleString() : '0'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Active Subscriptions</div>
                      <div className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                        {overview?.paymentsSummary.activeSubscriptionsCount ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Pending Refunds</div>
                      <div className="text-sm font-semibold text-amber-300 font-mono tabular-nums mt-0.5">
                        {overview?.paymentsSummary.pendingRefundsCount ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Gateway Mode</div>
                      <div className="text-sm font-semibold text-slate-200 mt-0.5">
                        {overview?.paymentsSummary.gatewayMode || 'SANDBOX'}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenAdminPayments}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition whitespace-nowrap"
                >
                  Open Payment Operations
                </button>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <Radio className="w-5 h-5" />
                    <h2 className="text-base font-bold text-white">Advertising &amp; Sponsors</h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    Approve or reject ad creatives, issue coin refunds, create offers, and manage ad rules.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-3 text-xs border-t border-slate-800">
                    <div>
                      <div className="text-slate-400">Total Campaigns</div>
                      <div className="text-lg font-bold text-white font-mono tabular-nums mt-0.5">
                        {overview?.adsSummary.totalCampaigns ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Live Active</div>
                      <div className="text-lg font-bold text-emerald-300 font-mono tabular-nums mt-0.5">
                        {overview?.adsSummary.activeAdsCount ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Pending Reviews</div>
                      <div className="text-sm font-semibold text-amber-300 font-mono tabular-nums mt-0.5">
                        {overview?.adsSummary.pendingAdReviewsCount ?? 0}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenAdminAdvertising}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition whitespace-nowrap"
                >
                  Open Advertising Control Center
                </button>
              </div>
            </div>
          )}

          {/* 5. THEMES & BROADCAST */}
          {section === 'appearance' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white">App-Wide Stadium Theme</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Any theme selected here applies globally to all users immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenThemeManager}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition whitespace-nowrap shrink-0"
                  >
                    Open Full Theme Preview
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {themeService.getAvailableThemes().map((t) => {
                    const isSelected = activeThemeId === t.id;
                    const isBusy = applyingThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApplyTheme(t.id)}
                        className={`p-4 rounded-xl border text-left transition space-y-2 ${
                          isSelected
                            ? 'bg-emerald-950/40 border-emerald-500 text-white'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-600 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{t.name}</span>
                          <span
                            className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                            style={{ backgroundColor: t.primaryColor }}
                          />
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-400">
                          {isBusy ? 'Applying...' : isSelected ? 'Active Globally' : 'Apply Theme'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-white">Broadcast Studio &amp; Live Overlays</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Manage OBS / vMix broadcast sources, scorebugs, and graphics personnel permissions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenBroadcastCenter}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Tv className="w-4 h-4" />
                  <span>Open Broadcast Center</span>
                </button>
              </div>
            </div>
          )}

          {/* 6. SECURITY & AUDIT */}
          {section === 'security' && (
            <div className="space-y-5">
              <AdaptiveShieldPanel />

              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-sm font-bold text-white">Platform Security Audit Trail</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    {(['ALL', 'INFO', 'WARN', 'CRITICAL'] as const).map((sev) => (
                      <button
                        key={sev}
                        type="button"
                        onClick={() => setAuditSeverityFilter(sev)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                          auditSeverityFilter === sev
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSecurityCenter('factors')}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition whitespace-nowrap"
                  >
                    Change Admin Password
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
                {loadingAudit ? (
                  <div className="p-8 text-center text-xs text-slate-400">Loading audit events...</div>
                ) : filteredEvents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">No security audit events recorded.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                          <th className="py-3 px-4 font-semibold">Time</th>
                          <th className="py-3 px-4 font-semibold">Severity</th>
                          <th className="py-3 px-4 font-semibold">Event</th>
                          <th className="py-3 px-4 font-semibold">Actor</th>
                          <th className="py-3 px-4 font-semibold">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {filteredEvents.map((ev) => (
                          <tr key={ev.id} className="hover:bg-slate-800/30">
                            <td className="py-2.5 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                              {new Date(ev.timestamp).toLocaleString()}
                            </td>
                            <td className="py-2.5 px-4 font-semibold whitespace-nowrap">
                              <span
                                className={
                                  ev.severity === 'CRITICAL'
                                    ? 'text-rose-400'
                                    : ev.severity === 'WARN'
                                    ? 'text-amber-300'
                                    : 'text-emerald-400'
                                }
                              >
                                {ev.severity}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono text-slate-200 whitespace-nowrap">
                              {ev.eventType}
                            </td>
                            <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                              {ev.userEmailOrPhone || ev.userId || 'System'}
                            </td>
                            <td className="py-2.5 px-4 text-slate-300">{ev.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {confirmDeleteUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Delete Account Confirmation</h3>
            <p className="text-xs text-slate-300">
              Are you sure you want to remove <strong>{confirmDeleteUser.name}</strong> (
              {confirmDeleteUser.localMobile || confirmDeleteUser.email})? This action revokes all active
              sessions.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyUserId === confirmDeleteUser.id}
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
              >
                {busyUserId === confirmDeleteUser.id ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit App Data Record Modal */}
      {editingDataRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <form
            onSubmit={handleSaveDataRecord}
            className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                {editingDataRecord.collectionLabel} · {editingDataRecord.id}
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">Edit App Data Record</h3>
            </div>

            <div className="space-y-3">
              {editingDataRecord.editableFields.name !== undefined && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Title / Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {editingDataRecord.editableFields.status !== undefined && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Status
                  </label>
                  <input
                    type="text"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {editingDataRecord.editableFields.venue !== undefined && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Venue / City
                  </label>
                  <input
                    type="text"
                    value={editVenue}
                    onChange={(e) => setEditVenue(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {editingDataRecord.editableFields.notes !== undefined && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Notes / Description
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {editingDataRecord.editableFields.ownerId !== undefined && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Assigned Owner
                  </label>
                  <select
                    value={editOwnerId}
                    onChange={(e) => setEditOwnerId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    {!editOwnerId && <option value="">Select owner...</option>}
                    {editOwnerId && !usersList.some((u) => u.id === editOwnerId) && (
                      <option value={editOwnerId}>
                        {editingDataRecord.ownerName || editOwnerId}
                      </option>
                    )}
                    {usersList.map((u) => {
                      const contact =
                        u.localMobile ||
                        (u.email && !u.email.endsWith('@cricsphere.phone') ? u.email : u.id);
                      return (
                        <option key={u.id} value={u.id}>
                          {u.name} ({contact})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDataRecord(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDataEdit}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-xs font-bold text-slate-950"
              >
                {savingDataEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete App Data Record Confirmation */}
      {confirmDeleteDataRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Delete {confirmDeleteDataRecord.collectionLabel}</h3>
            <p className="text-xs text-slate-300">
              Are you sure you want to permanently delete <strong>{confirmDeleteDataRecord.title}</strong> (ID:{' '}
              <span className="font-mono">{confirmDeleteDataRecord.id}</span>)?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteDataRecord(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingDataRecord}
                onClick={handleConfirmDeleteDataRecord}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-bold text-white"
              >
                {deletingDataRecord ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step-Up Fallback Modal (only triggered if session lacks active step-up) */}
      {stepUpOpen && stepUpAction && (
        <StepUpAuthModal
          isOpen={stepUpOpen}
          onClose={() => {
            setStepUpOpen(false);
            setStepUpAction(null);
          }}
          actionTitle={stepUpAction.title}
          actionDescription={stepUpAction.description}
          onSuccess={(token) => {
            const cb = stepUpAction.callback;
            setStepUpOpen(false);
            setStepUpAction(null);
            cb(token).catch((err) => showNotice('error', err?.message || 'Action failed.'));
          }}
        />
      )}
    </div>
  );
};
