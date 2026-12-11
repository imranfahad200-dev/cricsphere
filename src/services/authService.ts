import { TrustedDeviceSummary, UserAccount, UserSessionRecord } from '../types';
import { isAppAdmin } from '../utils/rbac';
import {
  clearTrustedDeviceIdentity,
  getExistingTrustedDevice,
  getOrCreateTrustedDevice,
  isTrustedDeviceSupported,
  markTrustedDeviceBoundUser,
  signDeviceChallengeNonce,
} from '../utils/trustedDeviceVault';

const LEGACY_TOKEN_KEYS = ['cricsphere_auth_token_v1', 'cricsphere_auth_user_v1'];
const OFFLINE_PROFILE_CACHE_KEY = 'cricsphere_offline_profile_v1';

export function normalizePhone(rawPhone: string): string {
  if (!rawPhone) return '';
  let cleaned = rawPhone.trim().replace(/[^\d+]/g, '');
  if (cleaned.startsWith('00')) {
    cleaned = '+' + cleaned.slice(2);
  }
  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    if (digits.startsWith('92')) {
      const rest = digits.slice(2).replace(/^0+/, '');
      return `+92${rest}`;
    }
    return `+${digits}`;
  }
  if (/^03\d{9}$/.test(cleaned)) {
    return `+92${cleaned.slice(1)}`;
  }
  if (/^923\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^3\d{9}$/.test(cleaned)) {
    return `+92${cleaned}`;
  }
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export interface SmsGatewayReadiness {
  configured: boolean;
  provider: string;
  senderLabel?: string | null;
}

export interface AdminSetupStatus {
  setupCodeRequired: boolean;
  claimed: boolean;
  claimedAt?: string | null;
  canClaimOpenSetup: boolean;
  requiresFirstRunSetup?: boolean;
  envPasscodeConfigured?: boolean;
  passwordConfigured?: boolean;
  showAdminSetupToRegularUsers?: boolean;
  callerIsAdmin?: boolean;
  adminOtpRequired?: boolean;
  connectedToServer?: boolean;
  mobileLinked?: boolean;
  maskedAdminMobile?: string;
  mobileBackendLink?: string;
  smsConfigured?: boolean;
  smsProvider?: string;
}

export interface AdminBackendLinkStatus {
  success: boolean;
  connectedToServer: boolean;
  mobileLinked: boolean;
  otpRequired: boolean;
  requiresFirstRunSetup?: boolean;
  envPasscodeConfigured?: boolean;
  passwordConfigured?: boolean;
  smsConfigured: boolean;
  smsProvider: string;
  senderLabel?: string | null;
  maskedMobile: string;
  backendLink: string;
  registeredMobile?: string;
  normalizedPhone?: string;
  callerIsAdmin?: boolean;
  serverTimestamp?: string;
}

export interface AdminMobileConnectedState {
  success: boolean;
  connectedToServer: boolean;
  mobileLinked: boolean;
  backendLink: string;
  userMobileLink: string;
  localMobile: string;
  normalizedPhone: string;
  smsGateway: SmsGatewayReadiness;
  functionsSummary?: {
    total: number;
    active: number;
    disabled: number;
    deleted: number;
  };
  serverTime?: string;
}

export interface MobileBackendLinkInfo {
  userId: string;
  name: string;
  phone: string | null;
  normalizedPhone: string | null;
  localMobile: string | null;
  mobileBackendLink: string | null;
  phoneVerified: boolean;
  workspaceSummary: {
    matchesCount: number;
    tournamentsCount: number;
    boardsCount: number;
  };
}

class AuthService {
  private currentUser: UserAccount | null = null;
  private authToken: string | null = null;
  private authInitialized = false;
  private deviceResumePromise: Promise<UserAccount | null> | null = null;
  private deviceBindPromise: Promise<boolean> | null = null;
  private lastPresenceSentAt = 0;
  public lastResumeMethod: 'session' | 'trusted_device' | null = null;
  private listeners: Set<(user: UserAccount | null) => void> = new Set();

  constructor() {
    this.purgeLegacyStorageTokens();
  }

  private purgeLegacyStorageTokens() {
    if (typeof window === 'undefined') return;
    try {
      for (const key of LEGACY_TOKEN_KEYS) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      }
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('criccoach_otp_')) {
          localStorage.removeItem(k);
        }
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }

  public isAuthInitialized(): boolean {
    return this.authInitialized;
  }

  public getUser(): UserAccount | null {
    return this.currentUser;
  }

  public getToken(): string | null {
    return this.authToken;
  }

  private getClientTelemetryPayload(): {
    timezone?: string;
    language?: string;
    platform?: string;
    screen?: string;
  } {
    if (typeof window === 'undefined') return {};
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
      const language = typeof navigator !== 'undefined' ? navigator.language || undefined : undefined;
      const platform = typeof navigator !== 'undefined' ? navigator.platform || undefined : undefined;
      const screenSize =
        typeof window.screen !== 'undefined'
          ? `${window.screen.width}x${window.screen.height}`
          : undefined;
      return { timezone, language, platform, screen: screenSize };
    } catch {
      return {};
    }
  }

  public getAuthHeaders(includeJsonContentType = true): Record<string, string> {
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
    };
    const telemetry = this.getClientTelemetryPayload();
    if (telemetry.timezone) {
      headers['x-cricsphere-tz'] = telemetry.timezone;
    }
    if (telemetry.language) {
      headers['x-client-language'] = telemetry.language;
    }
    if (includeJsonContentType) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.authToken) {
      headers.Authorization = `Bearer ${this.authToken}`;
    }
    return headers;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser;
  }

  public hasPermission(permission: string): boolean {
    if (!this.currentUser) return false;
    if (isAppAdmin(this.currentUser)) {
      return true;
    }
    return this.currentUser.permissions?.includes(permission) ?? false;
  }

  public subscribe(listener: (user: UserAccount | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.currentUser);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l(this.currentUser));
  }

  private cacheOfflineProfile(user: UserAccount) {
    if (typeof window === 'undefined') return;
    try {
      // Never persist bearer tokens, secrets, or elevated admin privileges in localStorage.
      const safeOfflineProfile: UserAccount = {
        id: user.id,
        name: user.name,
        email: user.email || '',
        role: isAppAdmin(user) ? 'user' : user.role,
        phone: user.phone,
        normalizedPhone: user.normalizedPhone,
        localMobile: user.localMobile,
        avatar: user.avatar,
        organization: user.organization,
        authProvider: user.authProvider || 'name_signup',
        offlinePendingSync: Boolean(user.offlinePendingSync),
        createdAt: user.createdAt || new Date().toISOString(),
      };
      localStorage.setItem(OFFLINE_PROFILE_CACHE_KEY, JSON.stringify(safeOfflineProfile));
    } catch {
      // Ignore storage quota restrictions
    }
  }

  private loadCachedOfflineProfile(): UserAccount | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(OFFLINE_PROFILE_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UserAccount;
      if (!parsed || !parsed.id || !parsed.name) return null;
      return {
        ...parsed,
        role: parsed.role === 'admin' || parsed.role === 'super_admin' ? 'user' : parsed.role,
        isAppAdmin: false,
        offlineSession: true,
      };
    } catch {
      return null;
    }
  }

  private clearCachedOfflineProfile() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(OFFLINE_PROFILE_CACHE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }

  private saveAuthSession(user: UserAccount, token?: string | null) {
    this.currentUser = user;
    if (token) {
      this.authToken = token;
    }
    this.authInitialized = true;
    this.cacheOfflineProfile(user);
    this.notify();
  }

  private clearAuthSession(clearCachedProfile = false) {
    this.currentUser = null;
    this.authToken = null;
    this.lastPresenceSentAt = 0;
    this.authInitialized = true;
    this.purgeLegacyStorageTokens();
    if (clearCachedProfile) {
      this.clearCachedOfflineProfile();
    }
    this.notify();
  }

  /**
   * Checks whether a real server-side SMS OTP provider is configured.
   */
  public async fetchSmsStatus(): Promise<SmsGatewayReadiness> {
    const res = await fetch('/api/auth/sms-status', { credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { configured: false, provider: 'unconfigured', senderLabel: null };
    }
    return {
      configured: !!data.configured,
      provider: data.provider || 'unconfigured',
      senderLabel: data.senderLabel || null,
    };
  }

  /**
   * Formats local or E.164 phone numbers nicely for display.
   */
  public normalizePhoneDisplay(raw: string): string {
    if (!raw) return '';
    const cleaned = raw.trim().replace(/[^\d+]/g, '');
    if (cleaned.startsWith('03') && cleaned.length === 11) {
      return `+92 ${cleaned.slice(1, 4)} ${cleaned.slice(4)}`;
    }
    if (cleaned.startsWith('+923') && cleaned.length === 13) {
      return `+92 ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
    }
    return raw.trim();
  }

  /**
   * Requests a real SMS OTP via the server SMS gateway.
   * Never creates or exposes offline/client-side fallback OTPs.
   */
  public async sendOtp(
    phone: string,
    reason: 'signup' | 'login' | 'recovery' = 'login'
  ): Promise<{
    success: boolean;
    message: string;
    cooldownSeconds?: number;
    expiresInSeconds?: number;
    normalizedPhone?: string;
    localMobile?: string;
    mobileBackendLink?: string;
    provider?: string;
  }> {
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ phone, reason }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to dispatch SMS verification code.');
      err.code = data.code;
      err.retryAfterSeconds = data.retryAfterSeconds;
      err.smsConfigured = data.smsConfigured;
      throw err;
    }
    return data;
  }

  /**
   * Verifies the 6-digit SMS OTP code against the server.
   * For signup/recovery, returns a single-use server `verificationToken`.
   */
  public async verifyOtp(payload: {
    phone: string;
    otp: string;
    reason?: 'signup' | 'login' | 'recovery';
  }): Promise<{
    success: boolean;
    user?: UserAccount;
    token?: string;
    verified?: boolean;
    recoveryVerified?: boolean;
    normalizedPhone?: string;
    localMobile?: string;
    mobileBackendLink?: string;
    verificationToken?: string;
    expiresInSeconds?: number;
    message?: string;
  }> {
    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ ...payload, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Invalid or expired SMS verification code.');
      err.code = data.code;
      err.remainingAttempts = data.remainingAttempts;
      throw err;
    }

    if (data.user && data.token) {
      this.saveAuthSession(data.user, data.token);
      if (!isAppAdmin(data.user)) {
        await this.bindTrustedDevice(data.user);
      }
    }

    return data;
  }

  /**
   * Registers a new user strictly bound to a verified local mobile number & single-use verificationToken.
   */
  public async register(
    payload: {
      name: string;
      phone: string;
      verificationToken: string;
      password?: string;
      role?: string;
      organization?: string;
      email?: string;
      bio?: string;
    },
    rememberDevice: boolean = true
  ): Promise<{ user: UserAccount; token: string }> {
    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ ...payload, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Registration failed.');
      err.code = data.code;
      throw err;
    }

    this.saveAuthSession(data.user, data.token);
    if (rememberDevice && !isAppAdmin(data.user)) {
      await this.bindTrustedDevice(data.user);
    } else if (!rememberDevice) {
      await clearTrustedDeviceIdentity();
    }
    return { user: data.user, token: data.token };
  }

  /**
   * Effortless 1-step passwordless sign-up & returning login using ONLY a local mobile number.
   * Privileged/MFA accounts are strictly required by the backend to enter their password.
   */
  public async quickMobileAuth(
    phone: string,
    name?: string,
    rememberDevice: boolean = true
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/mobile-quick', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ phone, name: name?.trim() || undefined, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Mobile sign-in failed.');
      err.code = data.code;
      err.requiresPassword = !!data.requiresPassword || data.code === 'PASSWORD_LOGIN_REQUIRED';
      err.requiresAdminSetup = !!data.requiresAdminSetup || data.code === 'ADMIN_SETUP_REQUIRED';
      err.backendLink = data.backendLink;
      throw err;
    }

    this.saveAuthSession(data.user, data.token);
    if (rememberDevice && !isAppAdmin(data.user)) {
      await this.bindTrustedDevice(data.user);
    } else if (!rememberDevice) {
      await clearTrustedDeviceIdentity();
    }
    return {
      success: true,
      isNewUser: !!data.isNewUser,
      user: data.user,
      token: data.token,
      message: data.message,
    };
  }

  /**
   * 1-step name-only sign-up for general users (optional mobile number; remembers device automatically).
   * Seamlessly creates a temporary offline profile when offline and syncs automatically on reconnect.
   */
  public async quickNameSignup(
    name: string,
    phone?: string,
    rememberDevice: boolean = true
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const trimmedName = name.trim();
    const cleanedPhone = phone?.trim() || undefined;
    const normalizedCandidate = cleanedPhone ? normalizePhone(cleanedPhone) : undefined;
    const digitsOnly = cleanedPhone ? cleanedPhone.replace(/\D/g, '') : '';
    const isAdminMobileCandidate =
      digitsOnly.endsWith('3026527624') || normalizedCandidate === '+923026527624';

    const createOfflineProfileResult = () => {
      if (isAdminMobileCandidate) {
        const err: any = new Error('App Admin login requires the registered password and network verification.');
        err.code = 'PASSWORD_LOGIN_REQUIRED';
        err.requiresPassword = true;
        throw err;
      }
      const offlineUser: UserAccount = {
        id: `offline_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        email: '',
        role: 'user',
        phone: cleanedPhone,
        normalizedPhone: normalizedCandidate,
        localMobile: digitsOnly.length >= 10 ? `0${digitsOnly.slice(-10)}` : undefined,
        authProvider: 'name_signup',
        offlinePendingSync: true,
        offlineSession: true,
        createdAt: new Date().toISOString(),
      };
      this.saveAuthSession(offlineUser);
      return {
        success: true,
        isNewUser: true,
        user: offlineUser,
        token: '',
        message: 'Saved offline — will sync to server automatically when online.',
      };
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return createOfflineProfileResult();
    }

    const telemetry = this.getClientTelemetryPayload();
    try {
      const res = await fetch('/api/auth/quick-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          name: trimmedName,
          phone: cleanedPhone,
          clientTelemetry: telemetry,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const err: any = new Error(data.error || 'Sign up failed.');
        err.code = data.code;
        err.requiresPassword = !!data.requiresPassword || data.code === 'PASSWORD_LOGIN_REQUIRED';
        throw err;
      }

      this.saveAuthSession(data.user, data.token);
      if (rememberDevice && !isAppAdmin(data.user)) {
        await this.bindTrustedDevice(data.user);
      } else if (!rememberDevice) {
        await clearTrustedDeviceIdentity();
      }
      return {
        success: true,
        isNewUser: !!data.isNewUser,
        user: data.user,
        token: data.token,
        message: data.message,
      };
    } catch (err: any) {
      if (err?.requiresPassword || err?.code === 'PASSWORD_LOGIN_REQUIRED') {
        throw err;
      }
      if (err instanceof TypeError || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return createOfflineProfileResult();
      }
      throw err;
    }
  }

  /**
   * Registers an offline-created name-only profile onto the server once internet reconnects.
   */
  public async syncPendingOfflineProfile(): Promise<UserAccount | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    const candidate = this.currentUser?.offlinePendingSync
      ? this.currentUser
      : this.loadCachedOfflineProfile();
    if (!candidate || !candidate.offlinePendingSync) {
      return null;
    }
    try {
      const telemetry = this.getClientTelemetryPayload();
      const res = await fetch('/api/auth/quick-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          name: candidate.name,
          phone: candidate.phone || candidate.localMobile || undefined,
          clientTelemetry: telemetry,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => ({}));
      if (data.success && data.user) {
        this.saveAuthSession({ ...data.user, offlinePendingSync: false, offlineSession: false }, data.token);
        if (!isAppAdmin(data.user)) {
          void this.bindTrustedDevice(data.user);
        }
        return data.user;
      }
    } catch {
      // Remain offline-pending until network stabilizes
    }
    return null;
  }

  /**
   * Fetches safe server status on whether App Admin setup is open for first-run claim or requires a setup code.
   */
  public async fetchAdminSetupStatus(): Promise<AdminSetupStatus> {
    const res = await fetch('/api/auth/admin/setup-status', {
      headers: this.authToken ? { Authorization: `Bearer ${this.authToken}` } : undefined,
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        setupCodeRequired: false,
        claimed: true,
        canClaimOpenSetup: false,
        requiresFirstRunSetup: false,
        showAdminSetupToRegularUsers: false,
        callerIsAdmin: false,
        adminOtpRequired: false,
        connectedToServer: false,
      };
    }
    return {
      setupCodeRequired: !!data.setupCodeRequired,
      claimed: !!data.claimed,
      claimedAt: data.claimedAt || null,
      canClaimOpenSetup: !!data.canClaimOpenSetup,
      requiresFirstRunSetup: !!data.requiresFirstRunSetup,
      envPasscodeConfigured: !!data.envPasscodeConfigured,
      passwordConfigured: !!data.passwordConfigured,
      showAdminSetupToRegularUsers:
        typeof data.showAdminSetupToRegularUsers === 'boolean' ? data.showAdminSetupToRegularUsers : !data.claimed,
      callerIsAdmin: !!data.callerIsAdmin,
      adminOtpRequired: !!data.adminOtpRequired,
      connectedToServer: !!data.connectedToServer,
      mobileLinked: !!data.mobileLinked,
      maskedAdminMobile: data.maskedAdminMobile,
      mobileBackendLink: data.mobileBackendLink,
      smsConfigured: !!data.smsConfigured,
      smsProvider: data.smsProvider,
    };
  }

  public async fetchAdminBackendLink(): Promise<AdminBackendLinkStatus> {
    const res = await fetch('/api/auth/admin/backend-link', {
      headers: this.authToken ? { Authorization: `Bearer ${this.authToken}` } : undefined,
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        connectedToServer: false,
        mobileLinked: false,
        otpRequired: false,
        requiresFirstRunSetup: false,
        smsConfigured: false,
        smsProvider: 'disabled',
        maskedMobile: '0302****624',
        backendLink: '/api/admin/mobile/registered',
      };
    }
    return data;
  }

  /**
   * One-time first-run password setup for the registered App Admin mobile (03026527624) without SMS OTP.
   */
  public async setupAdminPassword(
    phone: string,
    password: string
  ): Promise<{
    success: boolean;
    user: UserAccount;
    token: string;
    backendLink?: string;
    message?: string;
  }> {
    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/admin/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ phone, password, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Could not configure App Admin password.');
      err.code = data.code;
      throw err;
    }
    if (data.user && data.token) {
      this.saveAuthSession(data.user, data.token);
    }
    return data;
  }

  public async fetchAdminMobileBackendStatus(mobileKey: string): Promise<AdminMobileConnectedState> {
    const cleanKey = String(mobileKey || '').trim().replace(/[^\d+]/g, '');
    const res = await fetch(`/api/admin/mobile/${encodeURIComponent(cleanKey)}`, {
      headers: this.getAuthHeaders(false),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to load App Admin mobile backend link.');
      err.code = data.code;
      throw err;
    }
    return data;
  }

  /**
   * Existing App Admin grants App Admin privileges to any mobile number in 1 step.
   */
  public async promoteMobileToAdmin(payload: {
    phone: string;
    name?: string;
    password?: string;
  }): Promise<{ success: boolean; user: UserAccount; message?: string }> {
    const res = await fetch('/api/admin/users/promote-mobile', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to grant App Admin role.');
      err.code = data.code;
      throw err;
    }
    return {
      success: true,
      user: data.user,
      message: data.message,
    };
  }

  /**
   * Resets password via verified mobile OTP proof and logs user in.
   */
  public async recoverPassword(payload: {
    phone: string;
    otp?: string;
    verificationToken?: string;
    newPassword: string;
  }): Promise<{ user: UserAccount; token: string; message?: string }> {
    const res = await fetch('/api/auth/recover-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Password recovery failed.');
      err.code = data.code;
      throw err;
    }

    if (data.user && data.token) {
      this.saveAuthSession(data.user, data.token);
    }
    return data;
  }

  /**
   * Authoritative Password Sign In via Mobile Number OR Email.
   */
  public async login(payload: {
    email?: string;
    phone?: string;
    identifier?: string;
    password: string;
  }): Promise<{ user?: UserAccount; token?: string; mfaRequired?: boolean; tempToken?: string; message?: string }> {
    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ ...payload, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Login failed.');
      err.code = data.code;
      err.remainingAttempts = data.remainingAttempts;
      err.requiresAdminSetup = !!data.requiresAdminSetup || data.code === 'ADMIN_SETUP_REQUIRED';
      err.backendLink = data.backendLink;
      throw err;
    }

    if (data.mfaRequired && data.tempToken) {
      return {
        mfaRequired: true,
        tempToken: data.tempToken,
        message: data.message,
      };
    }

    this.saveAuthSession(data.user, data.token);
    return { user: data.user, token: data.token };
  }

  /**
   * Completes Second-Factor Authentication (TOTP or Backup Recovery Code).
   */
  public async verifyMfaChallenge(
    tempToken: string,
    code: string,
    isTotp: boolean = true
  ): Promise<{ user: UserAccount; token: string }> {
    const res = await fetch('/api/auth/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(isTotp ? { tempToken, totpCode: code } : { tempToken, backupCode: code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'MFA verification failed.');
      err.code = data.code;
      throw err;
    }

    this.saveAuthSession(data.user, data.token);
    return { user: data.user, token: data.token };
  }

  /**
   * Cryptographically binds the current non-admin mobile/browser device using a non-exportable
   * ECDSA P-256 keypair stored in IndexedDB so returning users do not need to re-enter their mobile number.
   */
  public async bindTrustedDevice(user?: UserAccount | null): Promise<boolean> {
    const target = user || this.currentUser;
    if (!target || isAppAdmin(target) || !isTrustedDeviceSupported()) {
      return false;
    }
    if (this.deviceBindPromise) {
      return this.deviceBindPromise;
    }

    this.deviceBindPromise = (async () => {
      try {
        const vault = await getOrCreateTrustedDevice(target.id);
        if (!vault) return false;

        const res = await fetch('/api/auth/device/trust', {
          method: 'POST',
          headers: this.getAuthHeaders(),
          credentials: 'same-origin',
          body: JSON.stringify({
            deviceId: vault.deviceId,
            publicKeyJwk: vault.publicKeyJwk,
            deviceLabel: vault.deviceLabel,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          await markTrustedDeviceBoundUser(vault, target.id);
          return true;
        }
        if (res.status === 403 && data.code === 'ADMIN_DEVICE_RESUME_DISABLED') {
          await clearTrustedDeviceIdentity();
        }
        return false;
      } catch {
        return false;
      }
    })().finally(() => {
      this.deviceBindPromise = null;
    });

    return this.deviceBindPromise;
  }

  /**
   * Attempts silent challenge-response sign-in using the locally stored ECDSA P-256 device key
   * when session cookies are missing or rotated across IP/network changes.
   */
  public async resumeWithTrustedDevice(): Promise<UserAccount | null> {
    if (this.deviceResumePromise) {
      return this.deviceResumePromise;
    }

    this.deviceResumePromise = (async () => {
      try {
        if (!isTrustedDeviceSupported()) return null;
        const existing = await getExistingTrustedDevice();
        if (!existing) return null;

        const chRes = await fetch('/api/auth/device/challenge', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          credentials: 'same-origin',
          body: JSON.stringify({ deviceId: existing.deviceId }),
        });
        const chData = await chRes.json().catch(() => ({}));
        if (!chRes.ok || !chData.success || !chData.challengeId || !chData.nonce) {
          if (
            chRes.status === 404 ||
            chRes.status === 403 ||
            chData.code === 'DEVICE_NOT_FOUND' ||
            chData.code === 'DEVICE_REVOKED' ||
            chData.code === 'ADMIN_DEVICE_RESUME_DISABLED'
          ) {
            await clearTrustedDeviceIdentity();
          }
          return null;
        }

        const signature = await signDeviceChallengeNonce(existing.privateKey, chData.nonce);
        if (!signature) return null;

        const telemetry = this.getClientTelemetryPayload();
        const resumeRes = await fetch('/api/auth/device/resume', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
            ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
          },
          credentials: 'same-origin',
          body: JSON.stringify({
            deviceId: existing.deviceId,
            challengeId: chData.challengeId,
            signature,
            clientTelemetry: telemetry,
          }),
        });
        const resumeData = await resumeRes.json().catch(() => ({}));
        if (!resumeRes.ok || !resumeData.success || !resumeData.user) {
          if (
            resumeData.code === 'DEVICE_REVOKED' ||
            resumeData.code === 'ADMIN_DEVICE_RESUME_DISABLED' ||
            resumeData.code === 'ACCOUNT_NOT_FOUND'
          ) {
            await clearTrustedDeviceIdentity();
          }
          return null;
        }

        await markTrustedDeviceBoundUser(existing, resumeData.user.id);
        this.lastResumeMethod = 'trusted_device';
        this.saveAuthSession(resumeData.user, resumeData.token);
        return resumeData.user;
      } catch {
        return null;
      }
    })().finally(() => {
      this.deviceResumePromise = null;
    });

    return this.deviceResumePromise;
  }

  public async fetchTrustedDevices(): Promise<TrustedDeviceSummary[]> {
    const res = await fetch('/api/auth/devices', {
      headers: this.getAuthHeaders(false),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load trusted devices.');
    }
    return data.devices || [];
  }

  public async revokeTrustedDevice(deviceId: string): Promise<void> {
    const res = await fetch('/api/auth/device/revoke', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ deviceId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to revoke trusted device.');
    }
    const existing = await getExistingTrustedDevice().catch(() => null);
    if (existing?.deviceId === deviceId) {
      await clearTrustedDeviceIdentity();
    }
  }

  /**
   * Restores & validates the active server session via HttpOnly session cookie, in-memory token,
   * or cryptographic trusted-device challenge-response fallback.
   */
  public async validateSession(): Promise<UserAccount | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (!this.currentUser) {
        const offlineProfile = this.loadCachedOfflineProfile();
        if (offlineProfile) {
          this.saveAuthSession(offlineProfile);
          return offlineProfile;
        }
      }
      this.authInitialized = true;
      this.notify();
      return this.currentUser;
    }

    try {
      const headers = this.getAuthHeaders(false);
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403 || !this.currentUser) {
          const resumed = await this.resumeWithTrustedDevice();
          if (resumed) {
            return resumed;
          }
          const pendingOffline = this.loadCachedOfflineProfile();
          if (pendingOffline?.offlinePendingSync) {
            const synced = await this.syncPendingOfflineProfile();
            if (synced) return synced;
          }
          this.clearAuthSession(res.status === 401 || res.status === 403);
          return null;
        }
        this.authInitialized = true;
        this.notify();
        return this.currentUser;
      }
      const data = await res.json().catch(() => ({}));
      if (data.success && data.user) {
        this.lastResumeMethod = 'session';
        this.saveAuthSession(data.user, data.token || this.authToken);
        if (!isAppAdmin(data.user)) {
          void this.bindTrustedDevice(data.user);
        }
        return data.user;
      }
      const resumed = await this.resumeWithTrustedDevice();
      if (resumed) {
        return resumed;
      }
      if (!this.currentUser) {
        this.clearAuthSession();
        return null;
      }
      this.authInitialized = true;
      this.notify();
      return this.currentUser;
    } catch {
      const resumed = await this.resumeWithTrustedDevice();
      if (resumed) {
        return resumed;
      }
      if (!this.currentUser) {
        const offlineProfile = this.loadCachedOfflineProfile();
        if (offlineProfile) {
          this.saveAuthSession(offlineProfile);
          return offlineProfile;
        }
      }
      this.authInitialized = true;
      this.notify();
      return this.currentUser;
    }
  }

  public async fetchCurrentUser(): Promise<UserAccount | null> {
    return this.validateSession();
  }

  /**
   * Sends a lightweight presence & timezone heartbeat so App Admin live counts and locations stay accurate.
   */
  public async reportPresence(force: boolean = false): Promise<void> {
    if (!this.currentUser) return;
    const now = Date.now();
    if (!force && now - this.lastPresenceSentAt < 45_000) {
      return;
    }
    this.lastPresenceSentAt = now;
    try {
      await fetch('/api/auth/presence', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify(this.getClientTelemetryPayload()),
      });
    } catch {
      // Non-blocking presence update
    }
  }

  /**
   * Fetches the authenticated user's mobile-linked backend endpoint metadata & workspace counts.
   */
  public async fetchMobileLink(): Promise<MobileBackendLinkInfo> {
    const headers: Record<string, string> = {};
    if (this.authToken) {
      headers.Authorization = `Bearer ${this.authToken}`;
    }
    const res = await fetch('/api/auth/mobile-link', {
      headers,
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load user mobile backend link.');
    }
    return data;
  }

  public async getSessions(): Promise<UserSessionRecord[]> {
    const res = await fetch('/api/auth/sessions', {
      headers: this.getAuthHeaders(),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load active sessions.');
    }
    return data.sessions || [];
  }

  public async revokeSession(token: string): Promise<void> {
    const res = await fetch(`/api/auth/sessions/${encodeURIComponent(token)}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to revoke session.');
    }
  }

  public async logoutAll(): Promise<void> {
    try {
      await fetch('/api/auth/logout-all', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        credentials: 'same-origin',
      });
    } catch {
      // Clear local state regardless of network failure
    }
    await clearTrustedDeviceIdentity().catch(() => {});
    this.lastResumeMethod = null;
    this.clearAuthSession(true);
  }

  public async logout(): Promise<void> {
    const existing = await getExistingTrustedDevice().catch(() => null);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        credentials: 'same-origin',
        body: JSON.stringify({ deviceId: existing?.deviceId }),
      });
    } catch {
      // Clear local session regardless of network state
    }
    await clearTrustedDeviceIdentity().catch(() => {});
    this.lastResumeMethod = null;
    this.clearAuthSession(true);
  }

  public async loginWithGoogle(googlePayload: {
    email: string;
    name: string;
    avatar?: string;
    role?: string;
  }): Promise<{ user: UserAccount; token: string }> {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(googlePayload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Google authentication failed.');
    }
    this.saveAuthSession(data.user, data.token);
    return { user: data.user, token: data.token };
  }
}

export const authService = new AuthService();
