import React from 'react';
import { AiNotification } from '../../types/aiAgentTypes';
import { aiAgentService } from '../../services/aiAgentService';
import {
  Bell,
  X,
  AlertTriangle,
  AlertCircle,
  Info,
  Check,
  Trash2,
  ArrowRight,
} from 'lucide-react';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AiNotification[];
  onNavigateTab?: (tab: string) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onNavigateTab,
}) => {
  if (!isOpen) return null;

  const handleMarkRead = (id: string) => {
    aiAgentService.markNotificationRead(id);
  };

  const handleClearAll = () => {
    aiAgentService.clearAllNotifications();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-xl w-full p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              AI Command Center Notifications &amp; Alerts ({notifications.length})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {notifications.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors mr-2"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear All
              </button>
            )}
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white text-base font-bold"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto space-y-3 pr-1">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              <Check className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
              All systems clear. No unread notifications or active alerts.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-lg border text-xs space-y-2 transition-all ${
                  n.severity === 'CRITICAL'
                    ? 'bg-rose-950/40 border-rose-500/40'
                    : n.severity === 'HIGH'
                    ? 'bg-amber-950/30 border-amber-500/40'
                    : n.severity === 'MEDIUM'
                    ? 'bg-indigo-950/30 border-indigo-500/30'
                    : 'bg-slate-950/60 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        n.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300'
                          : n.severity === 'HIGH'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-indigo-500/20 text-indigo-300'
                      }`}
                    >
                      {n.severity}
                    </span>
                    <span className="font-bold text-white text-sm">{n.title}</span>
                  </div>

                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="text-[11px] text-slate-500 hover:text-slate-300"
                  >
                    Dismiss
                  </button>
                </div>

                <p className="text-slate-300 leading-relaxed">{n.description}</p>

                {n.recommendedAction && (
                  <div className="text-[11px] text-emerald-400/90 bg-emerald-950/20 p-2 rounded border border-emerald-500/20">
                    <span className="font-semibold text-emerald-300">Action:</span> {n.recommendedAction}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                  <span>System: {n.affectedSystem} · {new Date(n.timestamp).toLocaleTimeString()}</span>
                  {n.actionTab && onNavigateTab && (
                    <button
                      onClick={() => {
                        onNavigateTab(n.actionTab!);
                        onClose();
                      }}
                      className="text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
                    >
                      View in Tab <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
