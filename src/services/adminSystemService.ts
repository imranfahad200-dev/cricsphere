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
}

export const adminSystemService = new AdminSystemService();
