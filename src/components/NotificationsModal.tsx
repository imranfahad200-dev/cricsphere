import React from 'react';
import { NotificationItem } from '../types';
import { db } from '../services/db';
import { X, Bell, Calendar, AlertTriangle, Award } from 'lucide-react';

interface NotificationsModalProps {
  notifications: NotificationItem[];
  onClose: () => void;
  onNavigateToPlayer?: (playerId: string) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  notifications,
  onClose,
  onNavigateToPlayer,
}) => {
  const handleMarkAllRead = () => {
    db.markAllNotificationsRead();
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-4 my-6 max-h-[92vh] flex flex-col text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-black text-white">Academy Notifications & Reminders</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between py-2 border-b border-slate-850 text-[11px]">
          <span className="text-slate-400">{notifications.length} updates</span>
          <button
            onClick={handleMarkAllRead}
            className="text-emerald-400 hover:text-emerald-300 font-semibold"
          >
            Mark all read
          </button>
        </div>

        <div className="overflow-y-auto pr-1 space-y-2 my-2 flex-1">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No active notifications.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.isRead) db.markNotificationRead(n.id);
                }}
                className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                  n.isRead
                    ? 'bg-slate-950/40 border-slate-850 text-slate-400'
                    : 'bg-slate-950 border-emerald-500/30 text-slate-200 shadow-md'
                }`}
              >
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
                  {getIcon(n.type)}
                </div>
                <div className="space-y-0.5 flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className={`text-xs font-bold truncate ${n.isRead ? 'text-slate-300' : 'text-white'}`}>
                      {n.title}
                    </h4>
                    <span className="text-[9px] text-slate-500 shrink-0 ml-2">{n.date}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{n.message}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-slate-800 text-center">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
