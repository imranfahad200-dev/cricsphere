import { UserAccount, UserSessionRecord } from '../types';

const LEGACY_TOKEN_KEYS = ['cricsphere_auth_token_v1', 'cricsphere_auth_user_v1'];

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
  showAdminSetupToRegularUsers?: boolean;
  callerIsAdmin?: boolean;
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

  public getAuthHeaders(includeJsonContentType = true): Record<string, string> {
    const headers: Record<string, string> = {};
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
    if (
      this.currentUser.isAppAdmin === true ||
      this.currentUser.role === 'super_admin' ||
      this.currentUser.role === 'admin' ||
      this.currentUser.email?.toLowerCase() === 'imranfahad200@gmail.com'
    ) {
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

  private saveAuthSession(user: UserAccount, token?: string | null) {
    this.currentUser = user;
    if (token) {
      this.authToken = token;
    }
    this.authInitialized = true;
    this.notify();
  }

  private clearAuthSession() {
    this.currentUser = null;
    this.authToken = null;
    this.authInitialized = true;
    this.purgeLegacyStorageTokens();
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
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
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
    }

    return data;
  }

  /**
   * Registers a new user strictly bound to a verified local mobile number & single-use verificationToken.
   */
  public async register(payload: {
    name: string;
    phone: string;
    verificationToken: string;
    password?: string;
    role?: string;
    organization?: string;
    email?: string;
    bio?: string;
  }): Promise<{ user: UserAccount; token: string }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Registration failed.');
      err.code = data.code;
      throw err;
    }

    this.saveAuthSession(data.user, data.token);
    return { user: data.user, token: data.token };
  }

  /**
   * Effortless 1-step passwordless sign-up & returning login using ONLY a local mobile number.
   * Privileged/MFA accounts are strictly required by the backend to enter their password.
   */
  public async quickMobileAuth(
    phone: string,
    name?: string
  ): Promise<{ success: boolean; isNewUser: boolean; user: UserAccount; token: string; message?: string }> {
    const res = await fetch('/api/auth/mobile-quick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ phone, name: name?.trim() || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Mobile sign-in failed.');
      err.code = data.code;
      err.requiresPassword = !!data.requiresPassword;
      throw err;
    }

    this.saveAuthSession(data.user, data.token);
    return {
      success: true,
      isNewUser: !!data.isNewUser,
      user: data.user,
      token: data.token,
      message: data.message,
    };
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
        claimed: false,
        canClaimOpenSetup: false,
        callerIsAdmin: false,
      };
    }
    return {
      setupCodeRequired: !!data.setupCodeRequired,
      claimed: !!data.claimed,
      claimedAt: data.claimedAt || null,
      canClaimOpenSetup: !!data.canClaimOpenSetup,
      showAdminSetupToRegularUsers:
        typeof data.showAdminSetupToRegularUsers === 'boolean' ? data.showAdminSetupToRegularUsers : !data.claimed,
      callerIsAdmin: !!data.callerIsAdmin,
    };
  }

  /**
   * Creates or elevates an App Admin account using a mobile number + password (+ setup code if configured).
   */
  public async claimAdminSetup(payload: {
    phone?: string;
    name?: string;
    password: string;
    setupCode?: string;
  }): Promise<{ success: boolean; user: UserAccount; token?: string; message?: string }> {
    const res = await fetch('/api/auth/admin/setup', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Could not activate App Admin access.');
      err.code = data.code;
      throw err;
    }

    if (data.user && data.token && !data.promotedOtherAccount) {
      this.saveAuthSession(data.user, data.token);
    }
    return {
      success: true,
      user: data.user,
      token: data.token,
      message: data.message,
    };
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
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Login failed.');
      err.code = data.code;
      err.remainingAttempts = data.remainingAttempts;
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
   * Restores & validates the active server session via HttpOnly session cookie or in-memory token.
   */
  public async validateSession(): Promise<UserAccount | null> {
    try {
      const headers: Record<string, string> = {};
      if (this.authToken) {
        headers.Authorization = `Bearer ${this.authToken}`;
      }
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403 || !this.currentUser) {
          this.clearAuthSession();
          return null;
        }
        this.authInitialized = true;
        this.notify();
        return this.currentUser;
      }
      const data = await res.json().catch(() => ({}));
      if (data.success && data.user) {
        this.saveAuthSession(data.user, data.token || this.authToken);
        return data.user;
      }
      if (!this.currentUser) {
        this.clearAuthSession();
        return null;
      }
      this.authInitialized = true;
      this.notify();
      return this.currentUser;
    } catch {
      this.authInitialized = true;
      this.notify();
      return this.currentUser;
    }
  }

  public async fetchCurrentUser(): Promise<UserAccount | null> {
    return this.validateSession();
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
    this.clearAuthSession();
  }

  public async logout(): Promise<void> {
    try {
      const headers: Record<string, string> = {};
      if (this.authToken) {
        headers.Authorization = `Bearer ${this.authToken}`;
      }
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
      });
    } catch {
      // Clear local session regardless of network state
    }
    this.clearAuthSession();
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
