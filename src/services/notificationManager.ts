import { AiNotification, NotificationType, IncidentSeverity } from '../types/aiAgentTypes';

const NOTIFICATIONS_KEY = 'cricsphere_ai_notifications';

export class NotificationManager {
  public static getNotifications(): AiNotification[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(NOTIFICATIONS_KEY);
      if (!data) {
        const initial: AiNotification[] = [
          {
            id: 'NOTIF-001',
            title: 'Action Required: Sync Conflict Detected in Live Match',
            severity: 'MEDIUM',
            type: 'SYNC_CONFLICT',
            description: 'Innings 1 Total Score conflict detected between local offline scorer (168/4) and remote cache (167/4).',
            affectedSystem: 'Offline & Live Sync Subsystem',
            recommendedAction: 'Review conflict resolution in Sync Agent console and approve local authoritative state.',
            timestamp: new Date(Date.now() - 1200000).toISOString(),
            read: false,
            actionTab: 'sync'
          },
          {
            id: 'NOTIF-002',
            title: 'Social Media Draft Pending Admin Approval',
            severity: 'LOW',
            type: 'PENDING_APPROVAL',
            description: 'Social Content Agent drafted "Match Result: Lahore Lions clinch thriller". Awaiting Level 2 Admin Approval.',
            affectedSystem: 'Social Media Publishing',
            recommendedAction: 'Inspect caption and approve post in Social Media tab.',
            timestamp: new Date(Date.now() - 3600000).toISOString(),
            read: false,
            actionTab: 'social'
          },
          {
            id: 'NOTIF-003',
            title: 'Performance Benchmark Verified: 100% Green',
            severity: 'INFO',
            type: 'PERFORMANCE_DEGRADATION',
            description: 'Live scoring calculation verified at <4ms latency across all MCC delivery test combinations.',
            affectedSystem: 'Scoring Engine Latency',
            recommendedAction: 'No action needed. System operating within optimal SLA limits.',
            timestamp: new Date(Date.now() - 7200000).toISOString(),
            read: true,
            actionTab: 'performance'
          }
        ];
        localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  public static addNotification(
    notif: Omit<AiNotification, 'id' | 'timestamp' | 'read'>
  ): AiNotification {
    const item: AiNotification = {
      ...notif,
      id: `NOTIF-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString(),
      read: false
    };

    const notifications = this.getNotifications();
    notifications.unshift(item);
    if (typeof window !== 'undefined') {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    }
    return item;
  }

  public static markAsRead(id: string): void {
    const notifications = this.getNotifications();
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    if (typeof window !== 'undefined') {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    }
  }

  public static markAllAsRead(): void {
    const notifications = this.getNotifications();
    const updated = notifications.map((n) => ({ ...n, read: true }));
    if (typeof window !== 'undefined') {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    }
  }

  public static clearAll(): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([]));
    }
  }
}
