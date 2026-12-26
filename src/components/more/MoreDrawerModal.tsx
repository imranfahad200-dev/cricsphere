import React, { useEffect, useState } from 'react';
import {
  X,
  Bell,
  Search,
  Palette,
  Award,
  Terminal,
  Tv,
  Settings,
  Shield,
  HelpCircle,
  LogOut,
  LogIn,
  User,
  ExternalLink,
  ChevronRight,
  Database,
  Activity,
  CheckCircle2,
  Lock,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  Zap,
  Radio,
  SlidersHorizontal,
  Link2,
  Copy,
  Check,
  Cpu,
  Eye,
  EyeOff,
  Flame,
  MessageCircle,
} from 'lucide-react';
import { UserAccount } from '../../types';
import {
  canAccessAdminHub,
  canAccessAppFunctionsControl,
  canAccessBroadcast,
  canAccessAiCommand,
  canAccessSecurityCenter,
  canManageThemes,
  isAppAdmin,
} from '../../utils/rbac';
import { appFunctionsService } from '../../services/appFunctionsService';
import { authService } from '../../services/authService';
import { useBroadcastAccess } from '../../hooks/useBroadcastAccess';
import { ReferralRewardTargetsCard } from '../broadcast/ReferralRewardTargetsCard';

interface MoreDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserAccount | null;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onLogout: () => void;
  onOpenNotifications: () => void;
  onOpenSecurityCenter?: (initialTab?: 'overview' | 'factors' | 'sessions' | 'audit' | 'admin') => void;
  onOpenCheckout?: (productId?: string) => void;
  onOpenPurchases?: () => void;
  onOpenAdminPayments?: () => void;
  onOpenThemeManager: () => void;
  onOpenBrandIdentity: () => void;
  onNavigateToAiCommand?: () => void;
  onNavigateToBroadcast?: () => void;
  onNavigateToBoards?: () => void;
  onNavigateToLinkedClubs?: () => void;
  onNavigateToAdvertising?: () => void;
  onNavigateToAdminAdvertising?: () => void;
  onNavigateToAppFunctions?: () => void;
  onNavigateToAdminHub?: () => void;
  onNavigateToArchitecture3D?: () => void;
  onOpenAdminAccess?: () => void;
  onOpenWhatsNew?: () => void;
  onOpenShareApp?: () => void;
}

export const MoreDrawerModal: React.FC<MoreDrawerModalProps> = ({
  isOpen,
  onClose,
  user,
  onOpenAuth,
  onLogout,
  onOpenNotifications,
  onOpenSecurityCenter,
  onOpenCheckout,
  onOpenPurchases,
  onOpenAdminPayments,
  onOpenThemeManager,
  onOpenBrandIdentity,
  onNavigateToAiCommand,
  onNavigateToBroadcast,
  onNavigateToBoards,
  onNavigateToLinkedClubs,
  onNavigateToAdvertising,
  onNavigateToAdminAdvertising,
  onNavigateToAppFunctions,
  onNavigateToAdminHub,
  onNavigateToArchitecture3D,
  onOpenAdminAccess,
  onOpenWhatsNew,
  onOpenShareApp,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [showAdminUnlock, setShowAdminUnlock] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [, setFnRevision] = useState(0);

  useEffect(() => {
    return appFunctionsService.subscribe(() => setFnRevision((v) => v + 1));
  }, []);

  const broadcastAccess = useBroadcastAccess(user);

  if (!isOpen) return null;

  const isTargetActive = (target: string) => appFunctionsService.isTargetEnabled(target).allowed;
  const hasBroadcastAccess =
    (canAccessBroadcast(user) || broadcastAccess.hasActiveAccess) &&
    isTargetActive('broadcast_center');
  const hasAiAccess = canAccessAiCommand(user) && isTargetActive('ai_command_center');
  const hasAppAdminAccess = isAppAdmin(user);

  const handleUnlockAppAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    if (!adminPasscode) {
      setUnlockError('Enter App Admin passcode.');
      return;
    }
    setUnlockLoading(true);
    try {
      await authService.unlockAppAdmin(adminPasscode);
      setAdminPasscode('');
      setShowAdminUnlock(false);
    } catch (err: any) {
      setUnlockError(err?.message || 'Invalid App Admin passcode.');
    } finally {
      setUnlockLoading(false);
    }
  };

  const linkedEndpointPath = user?.mobileBackendLink || user?.gmailBackendLink;

  const handleCopyMobileLink = () => {
    if (!linkedEndpointPath) return;
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${linkedEndpointPath}`
        : linkedEndpointPath;
    navigator.clipboard?.writeText(fullUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }).catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-sm sm:max-w-md bg-slate-900 border-l border-slate-800 shadow-2xl h-full flex flex-col justify-between overflow-y-auto z-10">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
              +
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">More Options &amp; Services</h3>
              <p className="text-[11px] text-slate-400">Settings, tools &amp; platform utilities</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-5 flex-1">
          {/* Share App Install Link Card */}
          {onOpenShareApp && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShareApp();
              }}
              className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-green-950/75 to-slate-900 hover:from-emerald-900/90 border border-emerald-400/45 flex items-center justify-between gap-3 text-left transition shadow-md"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-emerald-200 truncate">
                    Share App on WhatsApp
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    دوستوں کو ایپ انسٹال کرنے کا لنک بھیجیں
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-300 shrink-0" />
            </button>
          )}

          {/* User Account Tile */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-600 to-blue-800 text-white font-black text-lg flex items-center justify-center border border-cyan-400/40 shrink-0">
                {user?.name
                  ? user.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
                  : 'CP'}
              </div>
              <div className="overflow-hidden">
                <div className="font-bold text-sm text-white truncate">
                  {user ? user.name : 'CricSphere Member'}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {user?.localMobile ||
                    (user?.email && !user.email.endsWith('@member.cricsphere.local') && !user.email.endsWith('@cricsphere.phone')
                      ? user.email
                      : 'Mobile & Gmail Linked Account')}
                </div>
                <div className="mt-1">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                    {hasAppAdminAccess ? 'APP ADMIN ACTIVE' : 'CRICSPHERE MEMBER'}
                  </span>
                </div>
              </div>
            </div>

            {linkedEndpointPath && (
              <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2 text-[10px]">
                <div className="min-w-0">
                  <div className="text-slate-400 font-semibold">
                    {user?.mobileBackendLink ? 'Backend Mobile Link' : 'Backend Gmail Link'}
                  </div>
                  <div className="font-mono text-cyan-300 truncate">{linkedEndpointPath}</div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyMobileLink}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
                  title="Copy backend link"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}

            {hasAppAdminAccess ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/40 font-bold text-xs transition flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out Admin</span>
              </button>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth('login');
                      }}
                      className="py-2 px-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 border border-cyan-500/35 font-bold text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5 shrink-0" />
                      <span>Switch Account</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="py-2 px-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40 font-bold text-xs transition flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>

                {authService.isKnownAdminDevice() && (!showAdminUnlock ? (
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockError(null);
                      setShowAdminUnlock(true);
                    }}
                    className="w-full py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/35 font-bold text-xs transition flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>App Admin Sign In</span>
                  </button>
                ) : (
                  <form onSubmit={handleUnlockAppAdmin} className="space-y-2 pt-1">
                    {unlockError && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-[11px] text-rose-200">
                        {unlockError}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type={showPasscode ? 'text' : 'password'}
                          value={adminPasscode}
                          onChange={(e) => setAdminPasscode(e.target.value)}
                          placeholder="App Admin passcode"
                          autoFocus
                          className="w-full pl-3 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode((p) => !p)}
                          aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          {showPasscode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={unlockLoading}
                        className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition shrink-0"
                      >
                        {unlockLoading ? '...' : 'Unlock'}
                      </button>
                    </div>
                  </form>
                ))}
              </div>
            )}
          </div>

          {/* Referral Reward Targets & Glowing Box (visible on every user profile) */}
          <ReferralRewardTargetsCard
            user={user}
            compact
            onOpenAuth={(mode) => {
              onClose();
              onOpenAuth?.(mode || 'login');
            }}
            onOpenShareApp={
              onOpenShareApp
                ? () => {
                    onClose();
                    onOpenShareApp();
                  }
                : undefined
            }
            onOpenBroadcastCenter={
              onNavigateToBroadcast
                ? () => {
                    onClose();
                    onNavigateToBroadcast();
                  }
                : undefined
            }
          />

          {/* Quick Platform Services */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">
              Platform Utilities
            </div>

            {onOpenWhatsNew && (
              <button
                onClick={() => {
                  onClose();
                  onOpenWhatsNew();
                }}
                className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-cyan-500/10 border border-amber-500/30 hover:border-amber-400/55 flex items-center justify-between text-xs text-amber-200 transition my-1"
              >
                <div className="flex items-center gap-2.5">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span className="font-bold">What&apos;s New &amp; Live Updates</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {isTargetActive('modal:notifications') && (
              <button
                onClick={() => {
                  onClose();
                  onOpenNotifications();
                }}
                className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-slate-200 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-amber-400" />
                  <span>Notifications &amp; Announcements</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {canManageThemes(user) && isTargetActive('modal:themes') && (
              <button
                onClick={() => {
                  onClose();
                  onOpenThemeManager();
                }}
                className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-slate-200 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Palette className="w-4 h-4 text-purple-400" />
                  <span>Appearance &amp; Global Themes</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            <button
              onClick={() => {
                onClose();
                onOpenBrandIdentity();
              }}
              className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-slate-200 transition"
            >
              <div className="flex items-center gap-2.5">
                <Award className="w-4 h-4 text-cyan-400" />
                <span>Brand Identity System &amp; Logo Specs</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {canAccessAppFunctionsControl(user) && onNavigateToAppFunctions && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToAppFunctions();
                }}
                className="w-full p-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-200 transition my-1"
              >
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold">App Functions Control Dashboard</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {canAccessSecurityCenter(user) && onOpenSecurityCenter && (
              <button
                onClick={() => {
                  onClose();
                  onOpenSecurityCenter('overview');
                }}
                className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-slate-200 transition"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>Security Center &amp; Account Protection</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {hasBroadcastAccess && onNavigateToBroadcast && !hasAppAdminAccess && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToBroadcast();
                }}
                className="w-full p-2.5 rounded-xl bg-rose-950/45 hover:bg-rose-900/50 border border-rose-500/40 flex items-center justify-between text-xs text-rose-200 transition my-1"
              >
                <div className="flex items-center gap-2.5 text-left">
                  <Tv className="w-4 h-4 text-rose-400 shrink-0" />
                  <div>
                    <span className="font-bold block">
                      {broadcastAccess.isObsLinkOnly ? 'Match OBS Live Link' : 'Open Broadcast Center'}
                    </span>
                    <span className="text-[10px] text-rose-300/80 block">
                      {broadcastAccess.isObsLinkOnly
                        ? 'Live OBS/vMix link only (no graphics)'
                        : `${broadcastAccess.allowedFeatures.length} approved feature${broadcastAccess.allowedFeatures.length === 1 ? '' : 's'} active`}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              </button>
            )}

            {onOpenPurchases && isTargetActive('modal:payments') && (
              <button
                onClick={() => {
                  onClose();
                  onOpenPurchases();
                }}
                className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-slate-200 transition"
              >
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>My Broadcast Access</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {onOpenCheckout && isTargetActive('modal:payments') && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCheckout();
                }}
                className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-cyan-500/10 border border-amber-500/30 hover:border-amber-500/50 flex items-center justify-between text-xs text-amber-300 transition my-1"
              >
                <div className="flex items-center gap-2.5">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span className="font-bold">Unlock Broadcast (Wallet / Referrals)</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {onNavigateToBoards && isTargetActive('boards') && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToBoards();
                }}
                className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-slate-200 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span>Cricket Boards &amp; Governance</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {onNavigateToLinkedClubs && isTargetActive('linked_clubs') && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToLinkedClubs();
                }}
                className="w-full p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between text-xs text-cyan-200 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Link2 className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold">Linked Clubs (Real-Time Mirror)</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}

            {hasAppAdminAccess && onNavigateToAdvertising && isTargetActive('advertising') && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToAdvertising();
                }}
                className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-teal-500/10 border border-amber-500/30 hover:border-amber-500/50 flex items-center justify-between text-xs text-amber-300 transition my-1"
              >
                <div className="flex items-center gap-2.5">
                  <Radio className="w-4 h-4 text-amber-400 animate-pulse" />
                  <div>
                    <span className="font-bold">Live Ad Creative Marketplace</span>
                    <span className="text-[10px] text-slate-400 block">Showcase your brand live on screen</span>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}
          </div>

          {/* Authorized Admin Services (Strictly Gated) */}
          {(hasBroadcastAccess || hasAiAccess || hasAppAdminAccess) && (
            <div className="space-y-1.5 pt-3 border-t border-slate-800">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-cyan-400" />
                Authorized Admin Systems
              </div>

              {canAccessAdminHub(user) && onNavigateToAdminHub && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToAdminHub();
                  }}
                  className="w-full p-3 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/45 flex items-center justify-between text-xs text-emerald-200 transition"
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-bold block">App Admin Control System</span>
                      <span className="text-[10px] text-emerald-300/80 block">
                        Unified platform governance &amp; controls
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-300 shrink-0" />
                </button>
              )}

              {canAccessAdminHub(user) && onNavigateToArchitecture3D && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToArchitecture3D();
                  }}
                  className="w-full p-2.5 rounded-xl bg-sky-950/45 hover:bg-sky-900/50 border border-sky-500/40 flex items-center justify-between text-xs text-sky-200 transition"
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
                    <div>
                      <span className="font-bold block">3D App Architecture</span>
                      <span className="text-[10px] text-sky-300/80 block">
                        Real-time workflow, overloads &amp; weak modules
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
                </button>
              )}

              {hasAppAdminAccess && onOpenSecurityCenter && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenSecurityCenter('admin');
                  }}
                  className="w-full p-2.5 rounded-xl bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/40 flex items-center justify-between text-xs text-amber-300 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <span className="font-bold">App Admin Master Security &amp; RBAC</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}

              {hasAppAdminAccess && onOpenAdminAccess && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAdminAccess();
                  }}
                  className="w-full p-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/35 flex items-center justify-between text-xs text-emerald-300 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold">Add App Admin by Mobile</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}

              {hasAppAdminAccess && onOpenAdminPayments && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAdminPayments();
                  }}
                  className="w-full p-2.5 rounded-xl bg-yellow-950/40 hover:bg-yellow-900/50 border border-yellow-500/40 flex items-center justify-between text-xs text-yellow-300 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-4 h-4 text-yellow-400" />
                    <span className="font-bold">Broadcast Access &amp; Wallet Control</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}

              {hasAppAdminAccess && onNavigateToAdminAdvertising && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToAdminAdvertising();
                  }}
                  className="w-full p-2.5 rounded-xl bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/40 flex items-center justify-between text-xs text-amber-200 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Radio className="w-4 h-4 text-amber-400" />
                    <span className="font-bold">Admin Advertising Control Center</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}

              {hasBroadcastAccess && onNavigateToBroadcast && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToBroadcast();
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Tv className="w-4 h-4 text-rose-400 animate-pulse" />
                    <span className="font-semibold">
                      {broadcastAccess.isObsLinkOnly ? 'Match OBS Live Link' : 'Broadcast Center & OBS Overlays'}
                    </span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}

              {hasAiAccess && onNavigateToAiCommand && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToAiCommand();
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-cyan-500/30 flex items-center justify-between text-xs text-cyan-300 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Terminal className="w-4 h-4 text-cyan-400" />
                    <span className="font-semibold">AI Command Center &amp; Diagnostics</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              )}
            </div>
          )}

          {/* About & Security */}
          <div className="pt-3 border-t border-slate-800 space-y-1 text-slate-400 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/40 text-[11px] space-y-1">
              <div className="font-bold text-slate-300">CricSphere v2.5 Enterprise</div>
              <div>MCC 42-Law Cricket Match Engine</div>
              <div className="text-slate-500">Persistent Auth • Offline Resilience • OBS / vMix Ready</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 text-center text-[10px] text-slate-500">
          © 2026 CricSphere Global Cricket Technology Platform
        </div>
      </div>
    </div>
  );
};
