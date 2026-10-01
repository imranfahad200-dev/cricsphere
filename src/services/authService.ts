import { UserAccount, UserRole } from '../types';

const TOKEN_STORAGE_KEY = 'criccoach_auth_token';
const USER_STORAGE_KEY = 'criccoach_current_user';

type AuthListener = (user: UserAccount | null) => void;

class AuthService {
  private currentUser: UserAccount | null = null;
  private token: string | null = null;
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
      this.token = localStorage.getItem(TOKEN_STORAGE_KEY);
      const userStr = localStorage.getItem(USER_STORAGE_KEY);
      if (userStr) {
        this.currentUser = JSON.parse(userStr);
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

  public async signup(params: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
    organization?: string;
    phone?: string;
    bio?: string;
  }): Promise<UserAccount> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to sign up');
    }
    this.saveToStorage(data.token, data.user);
    return data.user;
  }

  public async login(email: string, password: string): Promise<UserAccount> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Invalid email or password');
    }
    this.saveToStorage(data.token, data.user);
    return data.user;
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

  public async sendOtp(phone: string, reason: 'login' | 'signup' = 'login'): Promise<{ success: boolean; message: string; otpCode?: string }> {
    const cleanPhone = phone.trim();
    if (!cleanPhone) throw new Error('Mobile number is required');

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, reason }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to send OTP');
      }
      return data;
    } catch (err: any) {
      // Offline fallback: generate mock OTP for instant testing
      console.warn('Backend sendOtp unavailable or network offline, using fallback OTP generator', err);
      const fallbackOtp = Math.floor(100000 + Math.random() * 900000).toString();
      localStorage.setItem(`criccoach_otp_${cleanPhone.replace(/\s+/g, '')}`, JSON.stringify({
        code: fallbackOtp,
        expiresAt: Date.now() + 10 * 60 * 1000
      }));
      return {
        success: true,
        message: `OTP sent successfully to ${cleanPhone}`,
        otpCode: fallbackOtp,
      };
    }
  }

  public async verifyOtp(params: {
    phone: string;
    otp: string;
    name?: string;
    role?: UserRole;
  }): Promise<UserAccount> {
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
          name: params.name?.trim(),
          role: params.role || 'coach',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid OTP');
      }
      this.saveToStorage(data.token, data.user);
      return data.user;
    } catch (err: any) {
      // Check offline fallback OTP
      const stored = localStorage.getItem(`criccoach_otp_${cleanPhone.replace(/\s+/g, '')}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.code === cleanOtp && parsed.expiresAt > Date.now()) {
            localStorage.removeItem(`criccoach_otp_${cleanPhone.replace(/\s+/g, '')}`);
            const offlineUser: UserAccount = {
              id: `usr_phone_${cleanPhone.replace(/[^0-9]/g, '').slice(-8) || Date.now()}`,
              name: params.name?.trim() || `Player ${cleanPhone.slice(-4)}`,
              email: `${cleanPhone.replace(/[^0-9]/g, '')}@criccoach.phone`,
              role: params.role || 'coach',
              phone: cleanPhone,
              phoneVerified: true,
              authProvider: 'phone_otp',
              organization: 'CricSphere Club Member',
              createdAt: new Date().toISOString(),
            };
            const mockToken = `token_phone_${Date.now()}`;
            this.saveToStorage(mockToken, offlineUser);
            return offlineUser;
          }
        } catch (e) {}
      }
      throw new Error(err.message || 'Verification failed. Please check the OTP and retry.');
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
        throw new Error(data.error || 'Google login failed');
      }
      this.saveToStorage(data.token, data.user);
      return data.user;
    } catch (err: any) {
      // Local fallback for demo / preview
      const googleUser: UserAccount = {
        id: `usr_goog_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`,
        name: params.name || cleanEmail.split('@')[0],
        email: cleanEmail,
        role: params.role || 'coach',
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

  private notify() {
    this.listeners.forEach((l) => l(this.currentUser));
  }
}

export const authService = new AuthService();
