import { authService } from './authService';
import type { AdaptiveShieldStatusSnapshot } from '../types/shield';

class ShieldDefenseService {
  private getHeaders(): Record<string, string> {
    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  public async getAdminShieldStatus(): Promise<AdaptiveShieldStatusSnapshot> {
    const res = await fetch('/api/admin/shields/status', {
      method: 'GET',
      headers: this.getHeaders(),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.status) {
      throw new Error(data?.error || 'Failed to load Adaptive Defense Matrix status.');
    }
    return data.status as AdaptiveShieldStatusSnapshot;
  }

  public async rotateShieldMatrix(reason?: string): Promise<AdaptiveShieldStatusSnapshot> {
    const res = await fetch('/api/admin/shields/rotate', {
      method: 'POST',
      headers: this.getHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ reason }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.status) {
      throw new Error(data?.error || 'Failed to rotate defense shields.');
    }
    return data.status as AdaptiveShieldStatusSnapshot;
  }

  public async unblockQuarantinedIp(ipAddress: string): Promise<AdaptiveShieldStatusSnapshot> {
    const res = await fetch('/api/admin/shields/unblock', {
      method: 'POST',
      headers: this.getHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ ipAddress }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.status) {
      throw new Error(data?.error || 'Failed to release IP from quarantine.');
    }
    return data.status as AdaptiveShieldStatusSnapshot;
  }
}

export const shieldDefenseService = new ShieldDefenseService();
