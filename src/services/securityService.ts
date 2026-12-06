import {
  UserAccount,
  UserRole,
  AppAdminLevel,
  BroadcastPermissionLevel,
  PaymentPermission,
  SecurityAuditEvent,
  PasskeyRecord,
  AccountStatus,
} from '../types';
import { authService } from './authService';

export interface SecurityOverview {
  user: UserAccount;
  mfaEnabled: boolean;
  totpConfigured: boolean;
  passkeyCount: number;
  activeSessionCount: number;
  backupCodesRemaining: number;
  passwordLastChanged?: string;
  stepUpActive: boolean;
  stepUpRemainingSeconds: number;
  isAppAdmin: boolean;
  appAdminLevel: AppAdminLevel;
}

export interface MfaSetupData {
  secret: string;
  otpauthUri: string;
  qrSvgDataUri: string;
}

class SecurityService {
  private getAuthHeaders(stepUpToken?: string): HeadersInit {
    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (stepUpToken) {
      headers['x-step-up-token'] = stepUpToken;
    }
    return headers;
  }

  public async getSecurityOverview(): Promise<SecurityOverview> {
    const res = await fetch('/api/security/overview', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch security overview');
    }
    return data.overview;
  }

  public async getSecurityEvents(limit = 50): Promise<SecurityAuditEvent[]> {
    const res = await fetch(`/api/security/events?limit=${limit}`, {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch security audit events');
    }
    return data.events || [];
  }

  public async setupMfa(): Promise<MfaSetupData> {
    const res = await fetch('/api/security/mfa/setup', {
      method: 'POST',
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to initiate MFA setup');
    }
    return data;
  }

  public async enableMfa(totpCode: string): Promise<{ backupCodes: string[] }> {
    const res = await fetch('/api/security/mfa/enable', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ totpCode }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to enable MFA');
    }
    // Update local user state
    await authService.validateSession();
    return { backupCodes: data.backupCodes || [] };
  }

  public async disableMfa(password: string): Promise<void> {
    const res = await fetch('/api/security/mfa/disable', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to disable MFA');
    }
    await authService.validateSession();
  }

  public async requestChangeMobile(
    newPhone: string,
    currentPassword?: string
  ): Promise<{ success: boolean; message: string; cooldownSeconds?: number }> {
    const res = await fetch('/api/security/change-mobile/request', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ newPhone, currentPassword }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to request mobile number change');
      err.code = data.code;
      throw err;
    }
    return data;
  }

  public async confirmChangeMobile(newPhone: string, otp: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/security/change-mobile/confirm', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ newPhone, otp }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to confirm mobile number change');
      err.code = data.code;
      throw err;
    }
    await authService.validateSession();
    return data;
  }

  public async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/security/change-password', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to change password');
    }
    return data;
  }

  public async stepUpReauthenticate(
    credential: string,
    method: 'password' | 'totp' | 'backup_code' | 'passkey' = 'password'
  ): Promise<{ stepUpToken: string; expiresAt: string; validSeconds: number }> {
    const res = await fetch('/api/security/step-up', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ credential, method }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Reauthentication failed. Invalid credential.');
    }
    return data;
  }

  public async getPasskeys(): Promise<PasskeyRecord[]> {
    const res = await fetch('/api/security/passkeys', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch passkeys');
    }
    return data.passkeys || [];
  }

  public async registerPasskey(name: string): Promise<PasskeyRecord> {
    const res = await fetch('/api/security/passkeys', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to register passkey');
    }
    await authService.validateSession();
    return data.passkey;
  }

  public async deletePasskey(id: string): Promise<void> {
    const res = await fetch(`/api/security/passkeys/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to delete passkey');
    }
    await authService.validateSession();
  }

  // App Admin User Role & Permission Delegation (App Admin Only)
  public async getAdminUsers(): Promise<UserAccount[]> {
    const res = await fetch('/api/admin/users', {
      headers: this.getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch platform users');
    }
    return data.users || [];
  }

  public async updateUserPermissions(
    targetUserId: string,
    payload: {
      role?: UserRole;
      isAppAdmin?: boolean;
      appAdminLevel?: AppAdminLevel;
      broadcastPermission?: BroadcastPermissionLevel;
      paymentPermissions?: PaymentPermission[];
      initialAdminPassword?: string;
    },
    stepUpToken?: string
  ): Promise<UserAccount> {
    const res = await fetch(`/api/admin/users/${targetUserId}/permissions`, {
      method: 'PUT',
      headers: this.getAuthHeaders(stepUpToken),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to update user permissions');
      err.code = data.code;
      throw err;
    }
    return data.user;
  }

  public async updateUserStatus(
    targetUserId: string,
    accountStatus: AccountStatus,
    stepUpToken?: string
  ): Promise<UserAccount> {
    const res = await fetch(`/api/admin/users/${targetUserId}/status`, {
      method: 'PUT',
      headers: this.getAuthHeaders(stepUpToken),
      body: JSON.stringify({ accountStatus }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to update user status');
      err.code = data.code;
      throw err;
    }
    return data.user;
  }

  public async deleteAdminUser(targetUserId: string, stepUpToken?: string): Promise<void> {
    const res = await fetch(`/api/admin/users/${targetUserId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(stepUpToken),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to delete user account');
      err.code = data.code;
      throw err;
    }
  }

  // Payment Configuration (Preparation for Part 3)
  public async getPaymentSettings(stepUpToken?: string): Promise<any> {
    const res = await fetch('/api/admin/payment-settings', {
      headers: this.getAuthHeaders(stepUpToken),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to fetch payment settings');
      err.code = data.code;
      throw err;
    }
    return data.settings;
  }

  public async updatePaymentSettings(settings: any, stepUpToken?: string): Promise<any> {
    const res = await fetch('/api/admin/payment-settings', {
      method: 'PUT',
      headers: this.getAuthHeaders(stepUpToken),
      body: JSON.stringify({ settings }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      const err: any = new Error(data.error || 'Failed to update payment settings');
      err.code = data.code;
      throw err;
    }
    return data.settings;
  }
}

export const securityService = new SecurityService();
