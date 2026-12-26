import React, { useEffect, useState, useCallback } from 'react';
import { UserAccount } from '../../types';
import { authService } from '../../services/authService';
import { isAppAdmin } from '../../utils/rbac';
import { Users, RefreshCw, Radio, ArrowUpRight, MonitorSmartphone } from 'lucide-react';

interface OnlineUserRow {
  id: string;
  name: string;
  role: string;
  isAppAdmin: boolean;
  city: string;
  country: string;
  deviceType: string;
  sessions: number;
  lastSeenAt: string;
}

interface OnlineUsersSnapshot {
  onlineCount: number;
  liveVisitorsNow: number;
  totalRegisteredUsers: number;
  pushSubscribers: number;
  onlineUsers: OnlineUserRow[];
  updatedAt: string;
}

interface AdminOnlineUsersTabProps {
  user: UserAccount | null;
  onOpenAdminHub?: () => void;
}

function formatLastSeen(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 45) return 'Active now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.floor(min / 60)}h ago`;
}

export const AdminOnlineUsersTab: React.FC<AdminOnlineUsersTabProps> = ({
  user,
  onOpenAdminHub,
}) => {
  const adminAuthorized = isAppAdmin(user);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<OnlineUsersSnapshot | null>(null);

  const fetchOnline = useCallback(async () => {
    if (!adminAuthorized) return;
    setLoading(true);
    try {
      const token = authService.getToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/online-users', {
        headers,
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success) {
        setSnapshot({
          onlineCount: Number(data.onlineCount || 0),
          liveVisitorsNow: Number(data.liveVisitorsNow || 0),
          totalRegisteredUsers: Number(data.totalRegisteredUsers || 0),
          pushSubscribers: Number(data.pushSubscribers || 0),
          onlineUsers: Array.isArray(data.onlineUsers) ? data.onlineUsers : [],
          updatedAt: String(data.updatedAt || new Date().toISOString()),
        });
      }
    } catch {
      // Keep previous snapshot cleanly on transient network issues
    } finally {
      setLoading(false);
    }
  }, [adminAuthorized]);

  useEffect(() => {
    if (!adminAuthorized) return;
    void fetchOnline();

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void fetchOnline();
      }
    }, 10_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchOnline();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [adminAuthorized, fetchOnline]);

  // Strict RBAC gate: render nothing for non-admins
  if (!adminAuthorized) return null;

  const liveTotal = snapshot ? Math.max(snapshot.onlineCount, snapshot.liveVisitorsNow) : 0;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void fetchOnline();
        }}
        className="min-h-[34px] flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition whitespace-nowrap cursor-pointer"
        title="Admin Live Online Users (Real-Time)"
        aria-label="Live online users"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
        <span className="font-mono tabular-nums text-[11px] font-black text-emerald-200 leading-none">
          {snapshot ? liveTotal : '—'}
        </span>
        <span className="hidden xl:inline text-[10px] text-emerald-300/90 leading-none">Online</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="fixed top-[56px] right-3 sm:absolute sm:top-full sm:right-0 sm:mt-2 w-[min(256px,calc(100vw-24px))] sm:w-64 cs-panel border border-white/15 rounded-xl shadow-[0_18px_42px_rgba(2,6,23,0.9)] p-2.5 z-50 text-xs space-y-2">
            {/* Compact Header */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
              <div className="flex items-center gap-1.5 min-w-0">
                <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-[11px] font-black text-white truncate">Online Users</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchOnline()}
                className="p-1 rounded-md bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition shrink-0 cursor-pointer"
                title="Refresh now"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Slim 3-metric bar */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 py-1.5 px-1">
                <div className="text-sm font-black font-mono tabular-nums text-emerald-300 leading-tight">
                  {snapshot ? snapshot.liveVisitorsNow : '—'}
                </div>
                <div className="text-[9px] text-slate-400 leading-tight">Live</div>
              </div>
              <div className="rounded-lg bg-cyan-500/10 border border-cyan-500/25 py-1.5 px-1">
                <div className="text-sm font-black font-mono tabular-nums text-cyan-300 leading-tight">
                  {snapshot ? snapshot.onlineCount : '—'}
                </div>
                <div className="text-[9px] text-slate-400 leading-tight">Users</div>
              </div>
              <div className="rounded-lg bg-slate-800/70 border border-white/10 py-1.5 px-1">
                <div className="text-sm font-black font-mono tabular-nums text-white leading-tight">
                  {snapshot ? snapshot.pushSubscribers : '—'}
                </div>
                <div className="text-[9px] text-slate-400 leading-tight">Alerts</div>
              </div>
            </div>

            {/* Compact Online List */}
            <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
              {!snapshot || snapshot.onlineUsers.length === 0 ? (
                <div className="py-3 text-center text-[10px] text-slate-400">
                  {snapshot && snapshot.liveVisitorsNow > 0
                    ? `${snapshot.liveVisitorsNow} guest(s) browsing now.`
                    : 'No signed-in users right now.'}
                </div>
              ) : (
                snapshot.onlineUsers.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-900/75 border border-white/5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span className="text-[11px] font-bold text-white truncate">{u.name}</span>
                      </div>
                      <div className="text-[9px] text-slate-400 truncate pl-3">
                        {u.role.replace('_', ' ')}
                        {u.city ? ` · ${u.city}` : u.country ? ` · ${u.country}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[9px] font-semibold text-emerald-300">
                        {formatLastSeen(u.lastSeenAt)}
                      </div>
                      {u.sessions > 1 && (
                        <div className="text-[8px] text-slate-500 flex items-center justify-end gap-0.5">
                          <MonitorSmartphone className="w-2.5 h-2.5" />
                          {u.sessions}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {onOpenAdminHub && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenAdminHub();
                }}
                className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-[10px] flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Users className="w-3 h-3 shrink-0" />
                <span>Traffic Console</span>
                <ArrowUpRight className="w-3 h-3 shrink-0" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
