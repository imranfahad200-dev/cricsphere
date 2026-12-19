import { SecurityAuditEvent } from '../types';
import { authService } from './authService';

export interface AdminSystemOverview {
  adminIdentity: {
    id: string;
    name: string;
    localMobile: string;
    isAppAdmin?: boolean;
    appAdminLevel: string;
    adminDepth: number;
    adminSequence: number;
    backendLink: string;
    connectedToServer: boolean;
    otpRequired: boolean;
  };
  usersSummary: {
    totalUsers: number;
    adminUsersCount: number;
    activeUsersCount: number;
    suspendedUsersCount: number;
    onlineNowCount?: number;
    activeTodayCount?: number;
    countriesCount?: number;
    citiesCount?: number;
    liveVisitorsNow?: number;
    todayVisitors?: number;
    todayVisitorsDelta?: number;
  };
  functionsSummary: {
    total: number;
    active: number;
    disabled: number;
    deleted: number;
    adminOnly?: number;
    generalUsers?: number;
  };
  paymentsSummary: {
    totalOrders: number;
    paidOrders: number;
    totalRevenuePKR: number;
    activeSubscriptionsCount: number;
    pendingRefundsCount: number;
    gatewayMode: string;
  };
  adsSummary: {
    totalCampaigns: number;
    activeAdsCount: number;
    pendingAdReviewsCount: number;
  };
  themeSummary: {
    activeThemeId: string;
    activeThemeName: string;
    updatedBy: string;
    updatedAt?: string;
  };
  securitySummary: {
    totalEvents: number;
    alertEventsCount: number;
    recentEvents: SecurityAuditEvent[];
  };
  serverTime: string;
}

export interface UserLocationRecord {
  country: string;
  countryCode: string;
  region?: string;
  city: string;
  timezone?: string;
  language?: string;
  ipAddress?: string;
  maskedIp?: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API';
  os: string;
  browser: string;
  userAgent?: string;
  source:
    | 'gps_verified'
    | 'proxy_geo'
    | 'ip_geo'
    | 'timezone_inferred'
    | 'phone_prefix'
    | 'local_network'
    | 'network_ip'
    | 'unknown';
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface AdminAnalyticsUserItem {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  localMobile?: string;
  mobileBackendLink?: string;
  role: string;
  isAppAdmin: boolean;
  appAdminLevel: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'LOCKED' | 'PENDING_VERIFICATION' | 'DEACTIVATED';
  authProvider: string;
  createdAt: string;
  lastLoginAt?: string;
  lastSeenAt: string;
  onlineNow: boolean;
  activeToday: boolean;
  activeThisWeek: boolean;
  activeSessionsCount: number;
  matchesCreated: number;
  tournamentsCreated: number;
  location: UserLocationRecord;
}

export interface CountryAnalyticsBucket {
  country: string;
  countryCode: string;
  totalUsers: number;
  onlineNow: number;
  activeToday: number;
  percentage: number;
}

export interface CityAnalyticsBucket {
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  totalUsers: number;
  onlineNow: number;
  activeToday: number;
  percentage: number;
}

export interface DeviceAnalyticsBucket {
  deviceType: string;
  os: string;
  count: number;
  percentage: number;
}

export interface RoleAnalyticsBucket {
  role: string;
  count: number;
  percentage: number;
}

export interface AdminUsersAnalytics {
  summary: {
    totalUsers: number;
    onlineNowCount: number;
    activeTodayCount: number;
    activeThisWeekCount: number;
    newTodayCount: number;
    newThisWeekCount: number;
    activeSessionsCount: number;
    appAdminsCount: number;
    regularMembersCount: number;
    suspendedCount: number;
    countriesCount: number;
    citiesCount: number;
  };
  byCountry: CountryAnalyticsBucket[];
  byCity: CityAnalyticsBucket[];
  byDevice: DeviceAnalyticsBucket[];
  byRole: RoleAnalyticsBucket[];
  users: AdminAnalyticsUserItem[];
  generatedAt: string;
}

export type TrafficRangeKey = '7d' | '14d' | '30d';

export interface TrafficGrowthMetric {
  current: number;
  previous: number;
  delta: number;
  deltaPct: number | null;
  trend: 'up' | 'down' | 'flat';
}

export interface TrafficAreaRow {
  key: string;
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  source: UserLocationRecord['source'];
  liveNow: number;
  currentVisitors: number;
  previousVisitors: number;
  deltaVisitors: number;
  deltaPct: number | null;
  trend: 'up' | 'down' | 'flat';
  signedInUsers: number;
  pageViews: number;
  sharePct: number;
}

export interface TrafficDailyPoint {
  date: string;
  label: string;
  uniqueVisitors: number;
  signedInUsers: number;
  guestVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  pageViews: number;
  newSignups: number;
  peakLive: number;
  deltaVisitorsVsPrevDay: number;
}

export interface TrafficVisitorItem {
  visitorId: string;
  shortId: string;
  displayName: string;
  isAuthenticated: boolean;
  isAppAdmin: boolean;
  userRole?: string;
  currentScreen: string;
  area: string;
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  timezone?: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'API';
  os: string;
  browser: string;
  maskedIp: string;
  ipAddress?: string;
  source: UserLocationRecord['source'];
  onlineNow: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  totalPageViews: number;
}

export interface TrafficOverviewPayload {
  range: TrafficRangeKey;
  rangeDays: number;
  todayDate: string;
  yesterdayDate: string;
  live: {
    activeNowCount: number;
    onlineSignedInCount: number;
    onlineGuestCount: number;
    peakLiveToday: number;
    active5mCount: number;
    uniqueAreasLive: number;
  };
  today: {
    visitors: TrafficGrowthMetric;
    signedInUsers: TrafficGrowthMetric;
    guestVisitors: TrafficGrowthMetric;
    pageViews: TrafficGrowthMetric;
    newSignups: TrafficGrowthMetric;
    returningVisitors: number;
    newVisitors: number;
  };
  period: {
    visitors: TrafficGrowthMetric;
    signedInUsers: TrafficGrowthMetric;
    guestVisitors: TrafficGrowthMetric;
    pageViews: TrafficGrowthMetric;
    newSignups: TrafficGrowthMetric;
    totalRegisteredUsers: number;
    totalDaysWithTraffic: number;
  };
  dailySeries: TrafficDailyPoint[];
  byArea: TrafficAreaRow[];
  byCity: TrafficAreaRow[];
  byCountry: TrafficAreaRow[];
  topScreens: Array<{ screen: string; views: number; sharePct: number }>;
  byDevice: Array<{ deviceType: string; os: string; count: number; sharePct: number }>;
  liveVisitors: TrafficVisitorItem[];
  recentVisitors: TrafficVisitorItem[];
  generatedAt: string;
}

export type AdminDataCollectionKey =
  | 'matches'
  | 'tournaments'
  | 'leagues'
  | 'teams'
  | 'boards'
  | 'board_players'
  | 'academy_players'
  | 'training_sessions'
  | 'targets'
  | 'bowling_plans'
  | 'assessments'
  | 'sponsors'
  | 'ad_campaigns'
  | 'orders'
  | 'users';

export interface UnifiedAdminDataRecord {
  id: string;
  collection: AdminDataCollectionKey;
  collectionLabel: string;
  title: string;
  subtitle: string;
  status: string;
  ownerId: string;
  ownerName: string;
  ownerMobile: string;
  ownerEmail: string;
  createdAt: string;
  updatedAt: string;
  editableFields: {
    name?: string;
    status?: string;
    venue?: string;
    notes?: string;
    ownerId?: string;
  };
}

export interface AdminDataExplorerResponse {
  success: boolean;
  counts: Record<string, number>;
  totalMatched: number;
  records: UnifiedAdminDataRecord[];
}

class AdminSystemService {
  public async fetchOverview(): Promise<AdminSystemOverview> {
    const res = await fetch('/api/admin/system/overview', {
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load App Admin system overview.');
    }
    return data as AdminSystemOverview;
  }

  public async fetchUsersAnalytics(): Promise<AdminUsersAnalytics> {
    const res = await fetch('/api/admin/analytics/users', {
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load user & location analytics.');
    }
    return data as AdminUsersAnalytics;
  }

  public async fetchTrafficOverview(range: TrafficRangeKey = '7d'): Promise<TrafficOverviewPayload> {
    const res = await fetch(`/api/admin/traffic/overview?range=${encodeURIComponent(range)}`, {
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load live traffic analytics.');
    }
    return data as TrafficOverviewPayload;
  }

  public subscribeTrafficStream(
    range: TrafficRangeKey,
    onData: (payload: TrafficOverviewPayload) => void,
    onStatus?: (status: 'connecting' | 'connected' | 'reconnecting' | 'error') => void
  ): () => void {
    let closed = false;
    let controller: AbortController | null = null;
    let reconnectTimer: number | null = null;

    const connect = async () => {
      if (closed) return;
      onStatus?.('connecting');
      controller = new AbortController();
      try {
        const res = await fetch(`/api/admin/traffic/stream?range=${encodeURIComponent(range)}`, {
          method: 'GET',
          headers: {
            ...authService.getAuthHeaders(false),
            Accept: 'text/event-stream',
          },
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          onStatus?.('error');
          if (!closed && res.status !== 401 && res.status !== 403) {
            reconnectTimer = window.setTimeout(connect, 5000);
          }
          return;
        }
        onStatus?.('connected');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            const lines = frame.split('\n');
            for (const line of lines) {
              if (line.startsWith('data:')) {
                const jsonStr = line.slice(5).trim();
                if (!jsonStr) continue;
                try {
                  const parsed = JSON.parse(jsonStr);
                  onData(parsed as TrafficOverviewPayload);
                } catch {
                  // ignore malformed SSE chunk
                }
              }
            }
          }
        }
        if (!closed) {
          onStatus?.('reconnecting');
          reconnectTimer = window.setTimeout(connect, 3500);
        }
      } catch {
        if (!closed) {
          onStatus?.('reconnecting');
          reconnectTimer = window.setTimeout(connect, 5000);
        }
      }
    };

    void connect();

    return () => {
      closed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      try {
        controller?.abort();
      } catch {
        // ignore abort error
      }
    };
  }

  public async fetchDataExplorer(params?: {
    collection?: string;
    q?: string;
    ownerId?: string;
  }): Promise<AdminDataExplorerResponse> {
    const qs = new URLSearchParams();
    if (params?.collection && params.collection !== 'all') qs.set('collection', params.collection);
    if (params?.q?.trim()) qs.set('q', params.q.trim());
    if (params?.ownerId?.trim()) qs.set('ownerId', params.ownerId.trim());
    const url = `/api/admin/data/explorer${qs.toString() ? `?${qs.toString()}` : ''}`;

    const res = await fetch(url, {
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load App Admin data explorer.');
    }
    return data as AdminDataExplorerResponse;
  }

  public async updateAdminDataRecord(
    collection: AdminDataCollectionKey,
    id: string,
    updates: {
      name?: string;
      status?: string;
      venue?: string;
      notes?: string;
      ownerId?: string;
    }
  ): Promise<void> {
    const res = await fetch(`/api/admin/data/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify(updates),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update record.');
    }
  }

  public async deleteAdminDataRecord(
    collection: AdminDataCollectionKey,
    id: string
  ): Promise<void> {
    const res = await fetch(`/api/admin/data/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authService.getAuthHeaders(false),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to delete record.');
    }
  }
}

export const adminSystemService = new AdminSystemService();
