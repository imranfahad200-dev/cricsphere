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
  source: 'proxy_geo' | 'timezone_inferred' | 'phone_prefix' | 'local_network' | 'network_ip' | 'unknown';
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
