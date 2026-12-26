import React, { useEffect, useState } from 'react';
import { NotificationItem } from '../types';
import { db } from '../services/db';
import { dailyEngagementService, DailyNotifPrefs } from '../services/dailyEngagementService';
import { X, Bell, BellOff, Calendar, AlertTriangle, Award, ChevronRight, Smartphone } from 'lucide-react';

interface NotificationsModalProps {
  notifications: NotificationItem[];
  onClose: () => void;
  onNavigateToPlayer?: (playerId: string) => void;
  onNavigate?: (view: string, opts?: { matchId?: string; playerId?: string }) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  notifications,
  onClose,
  onNavigateToPlayer,
  onNavigate,
}) => {
  const [prefs, setPrefs] = useState<DailyNotifPrefs>(() => dailyEngagementService.getPrefs());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return dailyEngagementService.subscribePrefs((next) => setPrefs(next));
  }, []);

  const handleMarkAllRead = () => {
    db.markAllNotificationsRead();
  };

  const handleToggleDailyAlerts = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      if (prefs.enabled && prefs.pushSubscribed) {
        await dailyEngagementService.disableDailyAlerts();
        setStatusMsg('Daily alerts paused. You can turn them back on anytime.');
      } else {
        const res = await dailyEngagementService.enableBackgroundAlerts();
        setStatusMsg(res.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOpenNotification = (n: NotificationItem) => {
    if (!n.isRead) db.markNotificationRead(n.id);
    if (n.playerId && onNavigateToPlayer) {
      onClose();
      onNavigateToPlayer(n.playerId);
      return;
    }
    if (n.targetView && onNavigate) {
      onClose();
      onNavigate(n.targetView, {
        matchId: n.matchId,
        playerId: n.playerId,
      });
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'session':
        return <Calendar className="w-4 h-4 text-emerald-400" />;
      case 'target':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'assessment':
        return <Award className="w-4 h-4 text-blue-400" />;
      case 'fitness':
        return <Award className="w-4 h-4 text-teal-400" />;
      default:
        return <Bell className="w-4 h-4 text-emerald-400" />;
    }
  };

  const permission = dailyEngagementService.getNotificationPermission();
  const isAlertsActive = prefs.enabled && (permission === 'granted' || prefs.pushSubscribed);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Updates &amp; Daily Highlights</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Gentle Background Mobile Notification Toggle (Max 1/day, daytime only) */}
        <div className="mt-3 p-3 rounded-xl bg-slate-950/80 border border-emerald-500/25 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate">
                  Background Mobile Alerts
                </div>
                <div className="text-[10px] text-slate-400">
                  Max 1 highlight per day · Daytime only (9 AM – 9 PM)
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggleDailyAlerts()}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition shrink-0 flex items-center gap-1 cursor-pointer ${
                isAlertsActive
                  ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              } ${busy ? 'opacity-60' : ''}`}
            >
              {isAlertsActive ? (
                <>
                  <BellOff className="w-3 h-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Bell className="w-3 h-3" />
                  <span>Enable</span>
                </>
              )}
            </button>
          </div>
          {statusMsg && (
            <div className="text-[10px] text-emerald-300/90 leading-snug">{statusMsg}</div>
          )}
        </div>

        <div className="flex items-center justify-between py-2 mt-1 border-b border-slate-800/80 text-[11px]">
          <span className="text-slate-400">{notifications.length} updates</span>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
          >
            Mark all read
          </button>
        </div>

        <div className="overflow-y-auto pr-1 space-y-2 my-2 flex-1">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No active notifications.</div>
          ) : (
            notifications.map((n) => {
              const isActionable = Boolean(n.playerId || n.targetView);
              return (
                <div
                  key={n.id}
                  onClick={() => handleOpenNotification(n)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                    n.isRead
                      ? 'bg-slate-950/40 border-slate-800/60 text-slate-400'
                      : 'bg-slate-950 border-emerald-500/35 text-slate-200 shadow-md'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
                    {getIcon(n.type)}
                  </div>
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className={`text-xs font-bold truncate ${n.isRead ? 'text-slate-300' : 'text-white'}`}>
                        {n.title}
                      </h4>
                      <span className="text-[9px] text-slate-500 shrink-0">{n.date}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{n.message}</p>
                    {isActionable && (
                      <div className="pt-1 flex items-center gap-0.5 text-[10px] font-bold text-emerald-400">
                        <span>{n.ctaLabel || 'Open now'}</span>
                        <ChevronRight className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-2 border-t border-slate-800 text-center">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
