import { UserAccount, UserRole, UserSessionRecord } from '../types';

const TOKEN_STORAGE_KEY = 'criccoach_auth_token';
const USER_STORAGE_KEY = 'criccoach_current_user';
const INSPECTION_TOKEN_KEY = 'cricsphere_inspection_token';
const INSPECTION_META_KEY = 'cricsphere_inspection_meta';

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

type AuthListener = (user: UserAccount | null) => void;

class AuthService {
  private currentUser: UserAccount | null = null;
  private token: string | null = null;
  private inspectionToken: string | null = null;
  private inspectionMeta: { expiresAt?: string; environment?: string } | null = null;
  private inspectionInitPromise: Promise<{
    active: boolean;
    inspectionAvailable: boolean;
    token?: string;
    expiresAt?: string;
    remainingMinutes?: number;
    error?: string;
  }> | null = null;
  private listeners: AuthListener[] = [];
  private isInitialized = false;

  constructor() {
    this.loadFromStorage();
    if (typeof window !== 'undefined') {
      // Validate session with server asynchronously
      this.validateSession();
    }
  }

  private loadFromStorage() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      const savedTok = localStorage.getItem(TOKEN_STORAGE_KEY);
      // Clean up legacy sessions where insp_tok_ was saved in primary auth slot
      if (savedTok && savedTok.startsWith('insp_tok_')) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        this.token = null;
        this.currentUser = null;
      } else {
        this.token = savedTok;
        const userStr = localStorage.getItem(USER_STORAGE_KEY);
        if (userStr) {
          this.currentUser = JSON.parse(userStr);
        }
      }

      const savedInsp = sessionStorage.getItem(INSPECTION_TOKEN_KEY) || localStorage.getItem(INSPECTION_TOKEN_KEY);
      if (savedInsp && savedInsp.startsWith('insp_tok_')) {
        this.inspectionToken = savedInsp;
      }
      const savedMeta = sessionStorage.getItem(INSPECTION_META_KEY) || localStorage.getItem(INSPECTION_META_KEY);
      if (savedMeta) {
        this.inspectionMeta = JSON.parse(savedMeta);
      }
    } catch (e) {
      console.warn('Failed to load auth from localStorage', e);
    }
  }

  private saveToStorage(token: string | null, user: UserAccount | null) {
    this.token = token;
    this.currentUser = user;
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        if (token) {
          localStorage.setItem(TOKEN_STORAGE_KEY, token);
        } else {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        }
        if (user) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        } else {
          localStorage.removeItem(USER_STORAGE_KEY);
        }
      } catch (e) {
        console.warn('Failed to save auth to localStorage', e);
      }
    }
    this.notify();
  }

  public async validateSession(): Promise<UserAccount | null> {
    if (!this.token) {
      this.isInitialized = true;
      return null;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.user) {
          this.currentUser = json.user;
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(json.user));
          }
          this.notify();
          this.isInitialized = true;
          return this.currentUser;
        }
      } else if (res.status === 401) {
        // Only invalidate if online and server explicitly rejected the token
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          console.warn('[CricSphere Auth] Server session expired or revoked.');
          await this.logout();
        } else {
          console.warn('[CricSphere Auth] Network offline; maintaining cached credentials.');
        }
      }
    } catch (e) {
      // Network error / offline - NEVER log user out on network failure!
      console.warn('[CricSphere Auth] Network unreachable. Maintaining offline persistent session for', this.currentUser?.name);
    }
    this.isInitialized = true;
    return this.currentUser;
  }

  public async refreshSession(): Promise<UserAccount | null> {
    if (!this.token) return null;
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.user) {
          this.currentUser = json.user;
          this.notify();
          return this.currentUser;
        }
      }
    } catch (e) {
      // Keep existing session
    }
    return this.currentUser;
  }

  public hasSessionInitialized(): boolean {
    return this.isInitialized;
  }

  public async fetchCurrentUser(): Promise<UserAccount | null> {
    return this.validateSession();
  }

  public async sendOtp(
    phone: string,
    reason: 'login' | 'signup' | 'recovery' = 'login'
  ): Promise<{ success: boolean; message: string; otpCode?: string; cooldownSeconds?: number; normalizedPhone?: string }> {
    const cleanPhone = phone.trim();
    if (!cleanPhone) throw new Error('Mobile phone number is required');

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, reason }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err: any = new Error(data.error || 'Failed to send verification code');
        err.code = data.code;
        err.status = res.status;
        err.retryAfterSeconds = data.retryAfterSeconds;
        throw err;
      }
      return data;
    } catch (err: any) {
      if (err.code || err.status) throw err;
      // Offline fallback: generate mock OTP for instant testing when network is absent
      console.warn('Backend sendOtp unavailable or network offline, using fallback OTP generator', err);
      const fallbackOtp = Math.floor(100000 + Math.random() * 900000).toString();
      const norm = normalizePhone(cleanPhone);
      localStorage.setItem(`criccoach_otp_${norm}`, JSON.stringify({
        code: fallbackOtp,
        expiresAt: Date.now() + 5 * 60 * 1000,
        reason,
      }));
      return {
        success: true,
        message: `OTP sent successfully to ${cleanPhone}`,
        otpCode: fallbackOtp,
        normalizedPhone: norm,
        cooldownSeconds: 60,
      };
    }
  }

  public async verifyOtp(params: {
    phone: string;
    otp: string;
    reason?: 'login' | 'signup' | 'recovery';
    name?: string;
    role?: UserRole;
  }): Promise<{ user?: UserAccount; token?: string; verified?: boolean; message?: string }> {
    const cleanPhone = params.phone.trim();
    const cleanOtp = params.otp.trim();
    if (!cleanPhone) throw new Error('Mobile number is required');
    if (!cleanOtp) throw new Error('One-time password (OTP) is required');

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanPhone,
          otp: cleanOtp,
          reason: params.reason || 'login',
          name: params.name?.trim(),
          role: params.role || 'coach',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err: any = new Error(data.error || 'Invalid or expired OTP');
        err.code = data.code;
        err.remainingAttempts = data.remainingAttempts;
        throw err;
      }
      if (data.token && data.user) {
        this.saveToStorage(data.token, data.user);
      }
      return data;
    } catch (err: any) {
      if (err.code || err.remainingAttempts !== undefined) throw err;
      // Check offline fallback OTP
      const norm = normalizePhone(cleanPhone);
      const stored = localStorage.getItem(`criccoach_otp_${norm}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.code === cleanOtp && parsed.expiresAt > Date.now()) {
            localStorage.removeItem(`criccoach_otp_${norm}`);
            if (params.reason === 'signup') {
              return { verified: true, message: 'Verified successfully' };
            }
            const offlineUser: UserAccount = {
              id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              name: params.name?.trim() || `Player ${cleanPhone.slice(-4)}`,
              email: `${norm.replace(/\+/g, '')}@cricsphere.phone`,
              role: params.role || 'coach',
              phone: cleanPhone,
              normalizedPhone: norm,
              phoneVerified: true,
              authProvider: 'phone_otp',
              organization: 'CricSphere Club Member',
              createdAt: new Date().toISOString(),
            };
            const mockToken = `token_offline_${Date.now()}`;
            this.saveToStorage(mockToken, offlineUser);
            return { user: offlineUser, token: mockToken, verified: true };
          }
        } catch (e) {}
      }
      throw new Error(err.message || 'Verification failed. Please check the OTP and retry.');
    }
  }

  public async signup(params: {
    name: string;
    phone: string;
    password?: string;
    email?: string;
    role?: UserRole;
    organization?: string;
    bio?: string;
  }): Promise<UserAccount> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to create account');
      err.code = data.code;
      throw err;
    }
    this.saveToStorage(data.token, data.user);
    return data.user;
  }

  public async login(identifier: string, password?: string): Promise<UserAccount> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Invalid mobile number/email or password');
      err.code = data.code;
      err.lockedUntil = data.lockedUntil;
      err.remainingAttempts = data.remainingAttempts;
      throw err;
    }
    if (data.mfaRequired && data.tempToken) {
      const err: any = new Error(data.message || 'Two-Factor Authentication required.');
      err.code = 'MFA_REQUIRED';
      err.tempToken = data.tempToken;
      throw err;
    }
    this.saveToStorage(data.token, data.user);
    return data.user;
  }

  public async verifyMfa(tempToken: string, code: string): Promise<UserAccount> {
    const trimmed = code.trim();
    const isTotp = /^\d{6}$/.test(trimmed);
    const res = await fetch('/api/auth/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        isTotp ? { tempToken, totpCode: trimmed } : { tempToken, backupCode: trimmed }
      ),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.token || !data.user) {
      const err: any = new Error(data.error || 'Invalid MFA verification code');
      err.code = data.code;
      throw err;
    }
    this.saveToStorage(data.token, data.user);
    return data.user;
  }

  public async recoverPassword(params: {
    phone: string;
    otp: string;
    newPassword: string;
  }): Promise<{ user: UserAccount; token: string; message: string }> {
    const res = await fetch('/api/auth/recover-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to reset password');
      err.code = data.code;
      throw err;
    }
    this.saveToStorage(data.token, data.user);
    return data;
  }

  public async logout(): Promise<void> {
    if (this.token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${this.token}` },
        });
      } catch (e) {
        // Ignore network errors on logout
      }
    }
    this.saveToStorage(null, null);
  }

  public async logoutAll(): Promise<void> {
    if (this.token) {
      try {
        await fetch('/api/auth/logout-all', {
          method: 'POST',
          headers: { Authorization: `Bearer ${this.token}` },
        });
      } catch (e) {
        // Ignore network errors
      }
    }
    this.saveToStorage(null, null);
  }

  public async getSessions(): Promise<UserSessionRecord[]> {
    if (!this.token) return [];
    try {
      const res = await fetch('/api/auth/sessions', {
        headers: { Authorization: `Bearer ${this.token}` },
      });
      const data = await res.json();
      return data.sessions || [];
    } catch (e) {
      return [];
    }
  }

  public async revokeSession(sessionToken: string): Promise<boolean> {
    if (!this.token) return false;
    try {
      const res = await fetch(`/api/auth/sessions/${sessionToken}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${this.token}` },
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  public async loginWithGoogle(params: {
    email: string;
    name: string;
    avatar?: string;
    googleId?: string;
    role?: UserRole;
  }): Promise<UserAccount> {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail) throw new Error('Google email is required');

    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...params,
          email: cleanEmail,
          role: params.role || 'coach',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err: any = new Error(data.error || 'Google login failed');
        err.status = res.status;
        err.code = data.code;
        throw err;
      }
      this.saveToStorage(data.token, data.user);
      return data.user;
    } catch (err: any) {
      if (err?.status || err?.code) {
        throw err;
      }
      // Local fallback ONLY when backend is unreachable
      const googleUser: UserAccount = {
        id: `usr_goog_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`,
        name: params.name || cleanEmail.split('@')[0],
        email: cleanEmail,
        role: params.role === 'admin' || params.role === 'super_admin' ? 'coach' : (params.role || 'coach'),
        avatar: params.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(params.name || cleanEmail)}`,
        authProvider: 'google',
        createdAt: new Date().toISOString(),
      };
      const token = `token_goog_${Date.now()}`;
      this.saveToStorage(token, googleUser);
      return googleUser;
    }
  }

  public async updateProfile(params: Partial<UserAccount>): Promise<UserAccount> {
    if (!this.token) throw new Error('Not authenticated');
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.token}`,
      },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update profile');
    }
    this.saveToStorage(this.token, data.user);
    return data.user;
  }

  public getUser(): UserAccount | null {
    return this.currentUser;
  }

  public getToken(): string | null {
    return this.token;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser && !!this.token;
  }

  public subscribe(listener: AuthListener): () => void {
    this.listeners.push(listener);
    listener(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private saveInspectionToken(token: string | null, meta?: { expiresAt?: string; environment?: string } | null) {
    this.inspectionToken = token;
    this.inspectionMeta = meta || null;
    if (typeof window !== 'undefined') {
      try {
        if (token) {
          sessionStorage.setItem(INSPECTION_TOKEN_KEY, token);
          localStorage.setItem(INSPECTION_TOKEN_KEY, token);
        } else {
          sessionStorage.removeItem(INSPECTION_TOKEN_KEY);
          localStorage.removeItem(INSPECTION_TOKEN_KEY);
        }
        if (meta) {
          const s = JSON.stringify(meta);
          sessionStorage.setItem(INSPECTION_META_KEY, s);
          localStorage.setItem(INSPECTION_META_KEY, s);
        } else {
          sessionStorage.removeItem(INSPECTION_META_KEY);
          localStorage.removeItem(INSPECTION_META_KEY);
        }
      } catch {}
    }
  }

  public getInspectionToken(): string | null {
    return this.inspectionToken;
  }

  public getAiAuthHeaders(withJson = false): Record<string, string> {
    const headers: Record<string, string> = {};
    if (withJson) {
      headers['Content-Type'] = 'application/json';
    }
    const isRealAdmin =
      !!this.token &&
      !this.token.startsWith('insp_tok_') &&
      (this.currentUser?.role === 'super_admin' ||
        this.currentUser?.role === 'admin' ||
        this.currentUser?.isAppAdmin === true);

    if (isRealAdmin && this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
      return headers;
    }

    if (this.inspectionToken) {
      headers['X-Inspection-Token'] = this.inspectionToken;
    }
    if (this.token && !this.token.startsWith('insp_tok_')) {
      headers['Authorization'] = `Bearer ${this.token}`;
    } else if (this.inspectionToken) {
      headers['Authorization'] = `Bearer ${this.inspectionToken}`;
    }
    return headers;
  }

  public async ensureInspectionSession(): Promise<{
    active: boolean;
    inspectionAvailable: boolean;
    token?: string;
    expiresAt?: string;
    remainingMinutes?: number;
    error?: string;
  }> {
    if (this.inspectionInitPromise) {
      return this.inspectionInitPromise;
    }
    this.inspectionInitPromise = (async () => {
      try {
        const status = await this.getInspectionStatus();
        if (!status || !status.inspectionAvailable) {
          this.saveInspectionToken(null, null);
          return {
            active: false,
            inspectionAvailable: false,
            error: status?.reason || 'Development inspection mode is unavailable in this environment.',
          };
        }
        if (status.active && this.inspectionToken && (status.remainingMinutes ?? 0) >= 2) {
          return {
            active: true,
            inspectionAvailable: true,
            token: this.inspectionToken,
            expiresAt: status.expiresAt,
            remainingMinutes: status.remainingMinutes,
          };
        }
        const started = await this.startInspectionSession();
        if (started.success && this.inspectionToken) {
          return {
            active: true,
            inspectionAvailable: true,
            token: this.inspectionToken,
            expiresAt: started.expiresAt,
            remainingMinutes: started.remainingMinutes,
          };
        }
        return {
          active: false,
          inspectionAvailable: status.inspectionAvailable,
          error: started.error || 'Could not obtain short-lived inspection token.',
        };
      } finally {
        this.inspectionInitPromise = null;
      }
    })();
    return this.inspectionInitPromise;
  }

  public async startInspectionSession(bootstrapKey?: string): Promise<{
    success: boolean;
    expiresAt?: string;
    remainingMinutes?: number;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/admin/inspection/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bootstrapKey }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.token) {
        // Keep primary coach/user session completely intact; store insp_tok_* in separated slot
        this.saveInspectionToken(data.token, {
          expiresAt: data.expiresAt,
          environment: data.environment,
        });
        return {
          success: true,
          expiresAt: data.expiresAt,
          remainingMinutes: data.remainingMinutes ?? 15,
        };
      }
      this.saveInspectionToken(null, null);
      return { success: false, error: data.error || 'Failed to start inspection session.' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error starting inspection session.' };
    }
  }

  public async endInspectionSession(): Promise<void> {
    if (this.inspectionToken) {
      try {
        await fetch('/api/admin/inspection/end', {
          method: 'POST',
          headers: { 'X-Inspection-Token': this.inspectionToken },
        });
      } catch {}
    }
    this.saveInspectionToken(null, null);
    this.notify();
  }

  public async getInspectionStatus(): Promise<{
    active: boolean;
    environment: string;
    inspectionAvailable: boolean;
    isCloudRunPreview?: boolean;
    isSharedPreview?: boolean;
    expiresAt?: string;
    remainingMinutes?: number;
    ttlMinutes?: number;
    reason?: string;
  } | null> {
    try {
      const headers: Record<string, string> = {};
      if (this.inspectionToken) {
        headers['X-Inspection-Token'] = this.inspectionToken;
      }
      if (this.token) {
        headers.Authorization = `Bearer ${this.token}`;
      }
      const res = await fetch('/api/admin/inspection/status', {
        headers,
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (!data.inspectionAvailable || (!data.active && this.inspectionToken)) {
          if (!data.active && this.inspectionToken) {
            this.saveInspectionToken(null, null);
          }
        }
        return data;
      }
    } catch (e) {
      console.warn('Failed to fetch inspection status', e);
    }
    return null;
  }

  private notify() {
    this.listeners.forEach((l) => l(this.currentUser));
  }
}

export const authService = new AuthService();
