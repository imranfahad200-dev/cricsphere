import { TrustedDeviceSummary, UserAccount, UserSessionRecord } from '../types';
import { isAppAdmin } from '../utils/rbac';
import { idbGet, idbRemove, idbSet } from '../utils/offlineStorage';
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
const KNOWN_ADMIN_DEVICE_KEY = 'cricsphere_known_admin_device_v1';

export function isValidMobileInput(rawPhone: string): boolean {
  const normalized = normalizePhone(rawPhone);
  const digits = normalized.replace(/\D/g, '');
  return Boolean(normalized && digits.length >= 10 && digits.length <= 15);
}

export function normalizeEmailInput(rawEmail: string): string {
  return String(rawEmail || '').trim().toLowerCase();
}

export function isValidEmailInput(rawEmail: string): boolean {
  const cleaned = normalizeEmailInput(rawEmail);
  if (!cleaned || cleaned.length > 160) return false;
  if (cleaned.endsWith('@cricsphere.phone') || cleaned.endsWith('@member.cricsphere.local')) {
    return false;
  }
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned);
}

export function buildGmailBackendLinkPreview(rawEmail: string): string {
  const cleaned = normalizeEmailInput(rawEmail);
  return cleaned ? `/api/users/gmail/${encodeURIComponent(cleaned)}` : '/api/users/gmail/you@gmail.com';
}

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
  private autoMemberPromise: Promise<UserAccount> | null = null;
  private lastPresenceSentAt = 0;
  public lastResumeMethod: 'session' | 'trusted_device' | null = null;
  private listeners: Set<(user: UserAccount | null) => void> = new Set();

  constructor() {
    this.purgeLegacyStorageTokens();
    const cached = this.loadCachedOfflineProfile();
    if (
      cached &&
      !this.isAdminMobileCandidate(cached.phone || cached.localMobile || cached.normalizedPhone) &&
      !this.isAdminEmailCandidate(cached.email)
    ) {
      this.currentUser = cached;
    }
  }

  private isAdminMobileCandidate(rawPhone?: string): boolean {
    if (!rawPhone) return false;
    const digitsOnly = rawPhone.replace(/\D/g, '');
    const normalizedCandidate = normalizePhone(rawPhone);
    return digitsOnly.endsWith('3026527624') || normalizedCandidate === '+923026527624';
  }

  private isAdminEmailCandidate(rawEmail?: string): boolean {
    if (!rawEmail) return false;
    const clean = normalizeEmailInput(rawEmail);
    return clean === 'imranfahad200@gmail.com' || clean === 'admin@cricsphere.com';
  }

  public isKnownAdminDevice(): boolean {
    if (isAppAdmin(this.currentUser)) return true;
    if (typeof window === 'undefined') return false;
    try {
      if (localStorage.getItem(KNOWN_ADMIN_DEVICE_KEY) === '1') return true;
      const qs = new URLSearchParams(window.location.search || '');
      if (qs.get('admin') === '1' || window.location.hash === '#admin') return true;
    } catch {
      // Ignore storage access errors
    }
    return false;
  }

  public markKnownAdminDevice(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(KNOWN_ADMIN_DEVICE_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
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
    // App Administrators must never auto-resume from client storage; always require server password session
    if (
      isAppAdmin(user) ||
      this.isAdminMobileCandidate(user.phone || user.localMobile || user.normalizedPhone) ||
      this.isAdminEmailCandidate(user.email)
    ) {
      this.clearCachedOfflineProfile();
      return;
    }
    try {
      // Never persist bearer tokens, secrets, or elevated admin privileges in localStorage or IndexedDB.
      const safeOfflineProfile: UserAccount = {
        id: user.id,
        name: user.name,
        email: user.email || '',
        role: 'user',
        phone: user.phone,
        normalizedPhone: user.normalizedPhone,
        localMobile: user.localMobile,
        mobileBackendLink: user.mobileBackendLink,
        gmailBackendLink: user.gmailBackendLink,
        avatar: user.avatar,
        organization: user.organization,
        authProvider: user.authProvider || 'name_signup',
        offlinePendingSync: Boolean(user.offlinePendingSync),
        createdAt: user.createdAt || new Date().toISOString(),
      };
      localStorage.setItem(OFFLINE_PROFILE_CACHE_KEY, JSON.stringify(safeOfflineProfile));
      void idbSet(OFFLINE_PROFILE_CACHE_KEY, safeOfflineProfile);
    } catch {
      // Ignore storage quota restrictions
    }
  }

  private sanitizeCachedProfile(parsed: UserAccount | null | undefined): UserAccount | null {
    if (!parsed || !parsed.id || !parsed.name) return null;
    if (
      (parsed.role as string) === 'admin' ||
      (parsed.role as string) === 'super_admin' ||
      parsed.isAppAdmin ||
      this.isAdminMobileCandidate(parsed.phone || parsed.localMobile || parsed.normalizedPhone) ||
      this.isAdminEmailCandidate(parsed.email)
    ) {
      return null;
    }
    return {
      ...parsed,
      role: parsed.role || 'user',
      isAppAdmin: false,
      offlineSession: true,
    };
  }

  private loadCachedOfflineProfile(): UserAccount | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(OFFLINE_PROFILE_CACHE_KEY);
      if (!raw) return null;
      return this.sanitizeCachedProfile(JSON.parse(raw) as UserAccount);
    } catch {
      return null;
    }
  }

  private async loadCachedOfflineProfileDurable(): Promise<UserAccount | null> {
    const syncCached = this.loadCachedOfflineProfile();
    if (syncCached) return syncCached;
    try {
      const fromIdb = await idbGet<UserAccount>(OFFLINE_PROFILE_CACHE_KEY);
      const sanitized = this.sanitizeCachedProfile(fromIdb);
      if (sanitized && typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(OFFLINE_PROFILE_CACHE_KEY, JSON.stringify({ ...sanitized, offlineSession: undefined }));
        } catch {
          // Ignore storage quota errors
        }
      }
      return sanitized;
    } catch {
      return null;
    }
  }

  private clearCachedOfflineProfile() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(OFFLINE_PROFILE_CACHE_KEY);
      void idbRemove(OFFLINE_PROFILE_CACHE_KEY);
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
    if (isAppAdmin(user)) {
      this.markKnownAdminDevice();
    }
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
   * 1-step sign-in / account recovery using ONLY a registered mobile number (for reinstalled app or new device).
   * Preserves original account name & workspace data. Privileged/Admin accounts require password authentication.
   */
  public async loginByMobile(
    phone: string,
    rememberDevice: boolean = true
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const cleanedPhone = phone.trim();
    if (!cleanedPhone) {
      const err: any = new Error('Please enter your mobile number.');
      err.code = 'MOBILE_REQUIRED';
      throw err;
    }
    if (!isValidMobileInput(cleanedPhone)) {
      const err: any = new Error('Please enter a valid mobile number (e.g., 0300 1234567).');
      err.code = 'INVALID_MOBILE_NUMBER';
      throw err;
    }

    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/mobile-quick', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ phone: cleanedPhone, requireExisting: true, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Mobile sign-in failed.');
      err.code = data.code;
      err.requiresPassword = !!data.requiresPassword || data.code === 'PASSWORD_LOGIN_REQUIRED';
      err.requiresAdminSetup = !!data.requiresAdminSetup || data.code === 'ADMIN_SETUP_REQUIRED';
      err.needsSignup = !!data.needsSignup || data.code === 'ACCOUNT_NOT_FOUND';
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
   * 1-step permanent account creation requiring BOTH Name and Mobile Number.
   * Your mobile number is your permanent account identity; your name is preserved across reinstalls.
   * Works offline and syncs automatically as soon as connectivity returns.
   */
  public async quickNameSignup(
    name: string,
    phone: string,
    rememberDevice: boolean = true
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const trimmedName = name.trim();
    const cleanedPhone = (phone || '').trim();

    if (trimmedName.length < 2) {
      const err: any = new Error('Please enter your name (at least 2 characters).');
      err.code = 'NAME_REQUIRED';
      throw err;
    }
    if (!cleanedPhone) {
      const err: any = new Error('Mobile number is required to create an account.');
      err.code = 'MOBILE_REQUIRED';
      throw err;
    }
    if (!isValidMobileInput(cleanedPhone)) {
      const err: any = new Error('Please enter a valid mobile number (e.g., 0300 1234567).');
      err.code = 'INVALID_MOBILE_NUMBER';
      throw err;
    }

    const normalizedCandidate = normalizePhone(cleanedPhone);
    const digitsOnly = normalizedCandidate.replace(/\D/g, '');
    const isAdminMobileCandidate = this.isAdminMobileCandidate(cleanedPhone);

    const createOfflineProfileResult = () => {
      if (isAdminMobileCandidate) {
        const err: any = new Error('App Admin login requires the registered password and network verification.');
        err.code = 'PASSWORD_LOGIN_REQUIRED';
        err.requiresPassword = true;
        throw err;
      }
      const localMobile = digitsOnly.startsWith('923') && digitsOnly.length === 12
        ? `0${digitsOnly.slice(2)}`
        : digitsOnly.length >= 10
        ? `0${digitsOnly.slice(-10)}`
        : digitsOnly;
      const offlineUser: UserAccount = {
        id: `offline_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        email: `${normalizedCandidate.replace(/\+/g, '')}@cricsphere.phone`,
        role: 'user',
        phone: cleanedPhone,
        normalizedPhone: normalizedCandidate,
        localMobile,
        mobileBackendLink: localMobile ? `/api/users/mobile/${localMobile}` : undefined,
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
   * 1-step permanent account creation requiring Name and Gmail address.
   * Your Gmail is linked directly on the backend (/api/users/gmail/<email>); stays logged in permanently.
   */
  public async quickGmailSignup(
    name: string,
    email: string,
    rememberDevice: boolean = true
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const trimmedName = name.trim();
    const cleanEmail = normalizeEmailInput(email);

    if (trimmedName.length < 2) {
      const err: any = new Error('Please enter your name (at least 2 characters).');
      err.code = 'NAME_REQUIRED';
      throw err;
    }
    if (!cleanEmail) {
      const err: any = new Error('Gmail address is required to create an account.');
      err.code = 'GMAIL_REQUIRED';
      throw err;
    }
    if (!isValidEmailInput(cleanEmail)) {
      const err: any = new Error('Please enter a valid Gmail address (e.g., name@gmail.com).');
      err.code = 'INVALID_EMAIL';
      throw err;
    }

    const isAdminEmail = this.isAdminEmailCandidate(cleanEmail);
    const createOfflineGmailResult = () => {
      if (isAdminEmail) {
        const err: any = new Error('App Admin login requires the registered password and network verification.');
        err.code = 'PASSWORD_LOGIN_REQUIRED';
        err.requiresPassword = true;
        throw err;
      }
      const offlineUser: UserAccount = {
        id: `offline_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        email: cleanEmail,
        role: 'user',
        gmailBackendLink: `/api/users/gmail/${encodeURIComponent(cleanEmail)}`,
        authProvider: 'gmail_signup',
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
      return createOfflineGmailResult();
    }

    const telemetry = this.getClientTelemetryPayload();
    try {
      const res = await fetch('/api/auth/gmail-signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          name: trimmedName,
          email: cleanEmail,
          clientTelemetry: telemetry,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const err: any = new Error(data.error || 'Gmail sign up failed.');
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
        return createOfflineGmailResult();
      }
      throw err;
    }
  }

  /**
   * 1-step returning login using ONLY a registered Gmail address for general users.
   * App Admin / privileged emails always require password authentication.
   */
  public async loginByGmail(
    email: string,
    rememberDevice: boolean = true
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const cleanEmail = normalizeEmailInput(email);
    if (!cleanEmail) {
      const err: any = new Error('Please enter your registered Gmail address.');
      err.code = 'GMAIL_REQUIRED';
      throw err;
    }
    if (!isValidEmailInput(cleanEmail)) {
      const err: any = new Error('Please enter a valid Gmail address (e.g., name@gmail.com).');
      err.code = 'INVALID_EMAIL';
      throw err;
    }

    const telemetry = this.getClientTelemetryPayload();
    const res = await fetch('/api/auth/gmail-login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
        ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ email: cleanEmail, clientTelemetry: telemetry }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Gmail sign-in failed.');
      err.code = data.code;
      err.requiresPassword = !!data.requiresPassword || data.code === 'PASSWORD_LOGIN_REQUIRED';
      err.needsSignup = !!data.needsSignup || data.code === 'ACCOUNT_NOT_FOUND';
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
   * Registers an offline-created Mobile or Gmail profile onto the server once internet reconnects.
   */
  public async syncPendingOfflineProfile(): Promise<UserAccount | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    const candidate = this.currentUser?.offlinePendingSync
      ? this.currentUser
      : await this.loadCachedOfflineProfileDurable();
    if (!candidate || !candidate.offlinePendingSync) {
      return null;
    }
    const mobileCandidate = candidate.phone || candidate.localMobile || candidate.normalizedPhone;
    const gmailCandidate = isValidEmailInput(candidate.email) ? normalizeEmailInput(candidate.email) : '';
    if (!mobileCandidate && !gmailCandidate) return null;
    try {
      const telemetry = this.getClientTelemetryPayload();
      const endpoint = mobileCandidate ? '/api/auth/quick-signup' : '/api/auth/gmail-signup';
      const payload = mobileCandidate
        ? { name: candidate.name, phone: mobileCandidate, clientTelemetry: telemetry }
        : { name: candidate.name, email: gmailCandidate, clientTelemetry: telemetry };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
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
    let res: Response;
    try {
      res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ ...payload, clientTelemetry: telemetry }),
      });
    } catch {
      throw new Error('Cannot reach login server. Check internet connection and try again.');
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
    if (!res.ok || !data.success) {
      const fallbackError = !contentType.includes('application/json')
        ? `Login server returned an unexpected page (HTTP ${res.status}). Refresh or open the latest published app.`
        : `Login failed (HTTP ${res.status}).`;
      const err: any = new Error(data.error || fallbackError);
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
   * Silently re-links a previously signed-in non-admin mobile or Gmail user if cookies or server sessions
   * were lost across container restarts or iframe cookie restrictions, keeping them permanently logged in.
   */
  private async reestablishStandardUserSession(
    cached: UserAccount
  ): Promise<{ user: UserAccount | null; accountInvalidated: boolean }> {
    const mobileCandidate = cached.localMobile || cached.normalizedPhone || cached.phone;
    const gmailCandidate = isValidEmailInput(cached.email) ? normalizeEmailInput(cached.email) : '';
    if (
      (!mobileCandidate && !gmailCandidate) ||
      this.isAdminMobileCandidate(mobileCandidate) ||
      this.isAdminEmailCandidate(gmailCandidate) ||
      isAppAdmin(cached)
    ) {
      return { user: null, accountInvalidated: false };
    }
    try {
      const telemetry = this.getClientTelemetryPayload();
      const endpoint = mobileCandidate ? '/api/auth/quick-signup' : '/api/auth/gmail-signup';
      const payload = mobileCandidate
        ? { name: cached.name, phone: mobileCandidate, clientTelemetry: telemetry }
        : { name: cached.name, email: gmailCandidate, clientTelemetry: telemetry };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.user) {
        this.lastResumeMethod = 'session';
        this.saveAuthSession({ ...data.user, offlinePendingSync: false, offlineSession: false }, data.token);
        if (!isAppAdmin(data.user)) {
          void this.bindTrustedDevice(data.user);
        }
        return { user: data.user, accountInvalidated: false };
      }
      if (
        res.status === 403 &&
        ['PASSWORD_LOGIN_REQUIRED', 'ACCOUNT_SUSPENDED', 'ACCOUNT_DEACTIVATED', 'ACCOUNT_LOCKED'].includes(data.code)
      ) {
        return { user: null, accountInvalidated: true };
      }
      if (res.status === 423) {
        return { user: null, accountInvalidated: true };
      }
      return { user: null, accountInvalidated: false };
    } catch {
      return { user: null, accountInvalidated: false };
    }
  }

  /**
   * Restores & validates the active server session via HttpOnly session cookie, in-memory token,
   * cryptographic trusted-device challenge-response, or durable non-admin local profile recovery.
   * Returns null when no signed-in user exists so the simple Mobile/Gmail Sign-Up & Login screen appears cleanly.
   */
  public async validateSession(): Promise<UserAccount | null> {
    const cachedProfile = await this.loadCachedOfflineProfileDurable();

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (!this.currentUser && cachedProfile) {
        this.saveAuthSession(cachedProfile);
        return cachedProfile;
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
          if (cachedProfile?.offlinePendingSync) {
            const synced = await this.syncPendingOfflineProfile();
            if (synced) return synced;
          }
          if (cachedProfile) {
            const relinked = await this.reestablishStandardUserSession(cachedProfile);
            if (relinked.accountInvalidated) {
              this.clearAuthSession(true);
              return null;
            }
            if (relinked.user) {
              return relinked.user;
            }
            // Preserve non-admin user locally even if server re-link failed temporarily
            this.saveAuthSession({ ...cachedProfile, offlineSession: true });
            return this.currentUser;
          }
          this.clearAuthSession(false);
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
      if (cachedProfile) {
        this.saveAuthSession({ ...cachedProfile, offlineSession: true });
        return this.currentUser;
      }
      this.clearAuthSession(false);
      return null;
    } catch {
      const resumed = await this.resumeWithTrustedDevice();
      if (resumed) {
        return resumed;
      }
      if (!this.currentUser && cachedProfile) {
        this.saveAuthSession(cachedProfile);
        return cachedProfile;
      }
      this.authInitialized = true;
      this.notify();
      return this.currentUser;
    }
  }

  private getOrCreateGuestDeviceKey(): string {
    const STORAGE_KEY = 'cricsphere_member_device_key_v1';
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        const existing = localStorage.getItem(STORAGE_KEY);
        if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
          return existing;
        }
        const generated = `mem_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
        localStorage.setItem(STORAGE_KEY, generated);
        return generated;
      } catch {
        // Fallback when localStorage is unavailable
      }
    }
    return `mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  /**
   * Automatically establishes a standard Cricket Member session without showing any sign-up or login screen.
   */
  public async ensureAutoMemberSession(): Promise<UserAccount> {
    if (this.currentUser) {
      this.authInitialized = true;
      return this.currentUser;
    }
    if (this.autoMemberPromise) {
      return this.autoMemberPromise;
    }

    this.autoMemberPromise = (async () => {
      const clientKey = this.getOrCreateGuestDeviceKey();
      const buildLocalMember = (): UserAccount => ({
        id: `usr_${clientKey}`,
        name: 'Cricket Player',
        email: `${clientKey}@member.cricsphere.local`,
        role: 'user',
        isAppAdmin: false,
        appAdminLevel: 'NONE',
        broadcastPermission: 'NONE',
        organization: 'CricSphere Club Member',
        accountStatus: 'ACTIVE',
        authProvider: 'guest_auto',
        offlineSession: true,
        createdAt: new Date().toISOString(),
      });

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const localMember = buildLocalMember();
        this.saveAuthSession(localMember);
        return localMember;
      }

      try {
        const telemetry = this.getClientTelemetryPayload();
        const res = await fetch('/api/auth/auto-member', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
            ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
          },
          credentials: 'same-origin',
          body: JSON.stringify({ clientKey, clientTelemetry: telemetry }),
        });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
        if (res.ok && data.success && data.user) {
          this.saveAuthSession(data.user, data.token);
          return data.user;
        }
      } catch {
        // Fall through to instant local member profile
      }

      const fallbackMember = buildLocalMember();
      this.saveAuthSession(fallbackMember);
      return fallbackMember;
    })().finally(() => {
      this.autoMemberPromise = null;
    });

    return this.autoMemberPromise;
  }

  /**
   * One-step App Admin passcode unlock (no separate login page required).
   */
  public async unlockAppAdmin(passcode: string): Promise<{ user: UserAccount; token: string }> {
    const cleanPasscode = String(passcode || '');
    if (!cleanPasscode) {
      throw new Error('Enter App Admin passcode.');
    }
    const telemetry = this.getClientTelemetryPayload();
    let res: Response;
    try {
      res = await fetch('/api/auth/admin/unlock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(telemetry.timezone ? { 'x-cricsphere-tz': telemetry.timezone } : {}),
          ...(telemetry.language ? { 'x-client-language': telemetry.language } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ passcode: cleanPasscode, clientTelemetry: telemetry }),
      });
    } catch {
      throw new Error('Cannot reach server. Check internet connection and try again.');
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
    if (!res.ok || !data.success || !data.user) {
      const fallbackMsg = !contentType.includes('application/json')
        ? `Server returned unexpected response (HTTP ${res.status}).`
        : `Unlock failed (HTTP ${res.status}).`;
      const err: any = new Error(data.error || fallbackMsg);
      err.code = data.code;
      throw err;
    }

    this.saveAuthSession(data.user, data.token);
    return { user: data.user, token: data.token };
  }

  /**
   * Exits App Admin mode and seamlessly restores the standard Member session without showing any login screen.
   */
  public async exitAdminMode(): Promise<UserAccount> {
    await this.logout();
    return this.ensureAutoMemberSession();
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
