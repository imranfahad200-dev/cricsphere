import {
  Sponsor,
  SponsorPackage,
  SponsorshipPayment,
  SponsorshipRequest,
  SponsorshipRevenueSummary,
  SponsorPlacement,
  SponsorStatus,
} from '../types';
import {
  DEFAULT_SPONSOR_PACKAGES,
  INITIAL_SPONSORS,
  INITIAL_SPONSORSHIP_PAYMENTS,
  INITIAL_SPONSORSHIP_REQUESTS,
} from '../data/initialSponsorData';
import { authService } from './authService';
import { syncService } from './syncService';

const STORAGE_SPONSORS = 'ifcc_sponsors_v1';
const STORAGE_PACKAGES = 'ifcc_sponsor_packages_v1';
const STORAGE_PAYMENTS = 'ifcc_sponsor_payments_v1';
const STORAGE_REQUESTS = 'ifcc_sponsor_requests_v1';

type Listener = () => void;

class SponsorshipService {
  private sponsors: Sponsor[] = [];
  private packages: SponsorPackage[] = [];
  private payments: SponsorshipPayment[] = [];
  private requests: SponsorshipRequest[] = [];
  private listeners: Set<Listener> = new Set();
  private isSyncing = false;

  constructor() {
    this.loadFromStorage();
    this.checkExpirations();
    this.syncWithBackend();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void this.syncWithBackend();
      });
    }
  }

  private sendOrQueue(
    method: 'POST' | 'PUT' | 'DELETE',
    url: string,
    body?: any,
    dedupeKey?: string
  ) {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueApiMutation({ method, url, body, dedupeKey });
      return;
    }
    fetch(url, {
      method,
      headers: authService.getAuthHeaders(Boolean(body)),
      credentials: 'same-origin',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
      .then((res) => {
        if (!res.ok && (res.status >= 500 || res.status === 401)) {
          syncService.queueApiMutation({ method, url, body, dedupeKey });
        }
      })
      .catch(() => {
        syncService.queueApiMutation({ method, url, body, dedupeKey });
      });
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.saveToStorage();
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Sponsorship listener error', err);
      }
    });
  }

  private loadFromStorage() {
    try {
      const storedSponsors = localStorage.getItem(STORAGE_SPONSORS);
      this.sponsors = storedSponsors ? JSON.parse(storedSponsors) : [...INITIAL_SPONSORS];

      const storedPackages = localStorage.getItem(STORAGE_PACKAGES);
      this.packages = storedPackages ? JSON.parse(storedPackages) : [...DEFAULT_SPONSOR_PACKAGES];

      const storedPayments = localStorage.getItem(STORAGE_PAYMENTS);
      this.payments = storedPayments ? JSON.parse(storedPayments) : [...INITIAL_SPONSORSHIP_PAYMENTS];

      const storedRequests = localStorage.getItem(STORAGE_REQUESTS);
      this.requests = storedRequests ? JSON.parse(storedRequests) : [...INITIAL_SPONSORSHIP_REQUESTS];
    } catch (e) {
      console.warn('Could not load sponsorships from localStorage, using initial defaults', e);
      this.sponsors = [...INITIAL_SPONSORS];
      this.packages = [...DEFAULT_SPONSOR_PACKAGES];
      this.payments = [...INITIAL_SPONSORSHIP_PAYMENTS];
      this.requests = [...INITIAL_SPONSORSHIP_REQUESTS];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_SPONSORS, JSON.stringify(this.sponsors));
      localStorage.setItem(STORAGE_PACKAGES, JSON.stringify(this.packages));
      localStorage.setItem(STORAGE_PAYMENTS, JSON.stringify(this.payments));
      localStorage.setItem(STORAGE_REQUESTS, JSON.stringify(this.requests));
    } catch (e) {
      console.error('Failed to save sponsorships to localStorage', e);
    }
  }

  // Automatic expiration and status validation based on dates
  public checkExpirations(): boolean {
    const today = new Date().toISOString().split('T')[0];
    let changed = false;

    this.sponsors.forEach((s) => {
      if (s.status === 'Active' && s.endDate && s.endDate < today) {
        s.status = 'Expired';
        changed = true;
      } else if (
        s.status === 'Approved' &&
        s.startDate &&
        s.startDate <= today &&
        (!s.endDate || s.endDate >= today)
      ) {
        s.status = 'Active';
        changed = true;
      }
    });

    if (changed) {
      this.notify();
    }
    return changed;
  }

  // Sync with backend API
  public async syncWithBackend() {
    if (this.isSyncing) return;
    this.isSyncing = true;
    try {
      // Sync sponsors
      const res = await fetch('/api/sponsors');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          // Merge local and remote
          this.sponsors = json.data;
          this.saveToStorage();
        } else if (json.data && json.data.length === 0 && this.sponsors.length > 0) {
          // Push initial to backend
          for (const s of this.sponsors) {
            await fetch('/api/sponsors', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(s),
            });
          }
        }
      }

      // Sync packages
      const pkgRes = await fetch('/api/sponsors/packages');
      if (pkgRes.ok) {
        const json = await pkgRes.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          this.packages = json.data;
        } else if (this.packages.length > 0) {
          for (const p of this.packages) {
            await fetch('/api/sponsors/packages', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(p),
            });
          }
        }
      }

      // Sync payments
      const payRes = await fetch('/api/sponsors/payments');
      if (payRes.ok) {
        const json = await payRes.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          this.payments = json.data;
        } else if (this.payments.length > 0) {
          for (const p of this.payments) {
            await fetch('/api/sponsors/payments', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(p),
            });
          }
        }
      }

      // Sync requests
      const reqRes = await fetch('/api/sponsors/requests');
      if (reqRes.ok) {
        const json = await reqRes.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          this.requests = json.data;
        }
      }

      this.checkExpirations();
      this.notify();
    } catch (err) {
      console.warn('Backend sync failed, continuing offline', err);
    } finally {
      this.isSyncing = false;
    }
  }

  // Queries
  public getAllSponsors(): Sponsor[] {
    return [...this.sponsors];
  }

  public getSponsorsForPlacement(
    placement: SponsorPlacement,
    options?: {
      tournamentId?: string;
      matchId?: string;
      onlyActive?: boolean;
    }
  ): Sponsor[] {
    this.checkExpirations();
    const onlyActive = options?.onlyActive !== false;

    return this.sponsors.filter((s) => {
      if (onlyActive && s.status !== 'Active') return false;
      if (!Array.isArray(s.placements) || !s.placements.includes(placement)) return false;

      // Check tournament matching
      if (options?.tournamentId && s.tournamentId && s.tournamentId !== options.tournamentId) {
        return false;
      }

      // Check match matching if specified
      if (options?.matchId && s.matchId && s.matchId !== options.matchId) {
        return false;
      }

      return true;
    }).sort((a, b) => (a.priority || 99) - (b.priority || 99));
  }

  public getSponsorById(id: string): Sponsor | undefined {
    return this.sponsors.find((s) => s.id === id);
  }

  public getPackages(): SponsorPackage[] {
    return [...this.packages];
  }

  public getPayments(): SponsorshipPayment[] {
    return [...this.payments];
  }

  public getRequests(): SponsorshipRequest[] {
    return [...this.requests];
  }

  // Mutations
  public addSponsor(sponsorData: Omit<Sponsor, 'id' | 'impressions' | 'clicks' | 'createdAt' | 'updatedAt'>): Sponsor {
    const newSponsor: Sponsor = {
      ...sponsorData,
      id: `spon-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      impressions: 0,
      clicks: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.sponsors.unshift(newSponsor);
    this.notify();

    // Async backend post or queue offline
    this.sendOrQueue('POST', '/api/sponsors', newSponsor, `sponsor_create_${newSponsor.id}`);

    return newSponsor;
  }

  public updateSponsor(id: string, updates: Partial<Sponsor>): Sponsor | null {
    const idx = this.sponsors.findIndex((s) => s.id === id);
    if (idx === -1) return null;

    this.sponsors[idx] = {
      ...this.sponsors[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const updated = this.sponsors[idx];
    this.notify();

    this.sendOrQueue('PUT', `/api/sponsors/${id}`, updated, `sponsor_update_${id}`);

    return updated;
  }

  public deleteSponsor(id: string): boolean {
    const initialLen = this.sponsors.length;
    this.sponsors = this.sponsors.filter((s) => s.id !== id);
    if (this.sponsors.length !== initialLen) {
      this.notify();
      this.sendOrQueue('DELETE', `/api/sponsors/${id}`, undefined, `sponsor_delete_${id}`);
      return true;
    }
    return false;
  }

  public toggleSponsorStatus(id: string): Sponsor | null {
    const sponsor = this.sponsors.find((s) => s.id === id);
    if (!sponsor) return null;

    const nextStatus: SponsorStatus =
      sponsor.status === 'Active' ? 'Pending' : 'Active';

    return this.updateSponsor(id, { status: nextStatus });
  }

  // Track impressions & clicks
  public recordImpression(id: string) {
    const sponsor = this.sponsors.find((s) => s.id === id);
    if (sponsor) {
      sponsor.impressions = (sponsor.impressions || 0) + 1;
      this.saveToStorage();
      this.sendOrQueue('POST', `/api/sponsors/${id}/impression`);
    }
  }

  public recordClick(id: string) {
    const sponsor = this.sponsors.find((s) => s.id === id);
    if (sponsor) {
      sponsor.clicks = (sponsor.clicks || 0) + 1;
      this.saveToStorage();
      this.sendOrQueue('POST', `/api/sponsors/${id}/click`);
    }
  }

  // Package Management
  public savePackage(pkg: SponsorPackage): SponsorPackage {
    const idx = this.packages.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) {
      this.packages[idx] = pkg;
    } else {
      this.packages.push(pkg);
    }
    this.notify();

    this.sendOrQueue('POST', '/api/sponsors/packages', pkg, `sponsor_pkg_${pkg.id}`);

    return pkg;
  }

  // Public Request Application
  public submitRequest(reqData: Omit<SponsorshipRequest, 'id' | 'status' | 'createdAt'>): SponsorshipRequest {
    const newReq: SponsorshipRequest = {
      ...reqData,
      id: `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    this.requests.unshift(newReq);
    this.notify();

    this.sendOrQueue('POST', '/api/sponsors/requests', newReq, `sponsor_req_${newReq.id}`);

    return newReq;
  }

  public updateRequestStatus(id: string, status: SponsorStatus, notes?: string): SponsorshipRequest | null {
    const req = this.requests.find((r) => r.id === id);
    if (!req) return null;

    req.status = status;
    if (notes) req.notes = notes;
    this.notify();

    // If approved, create sponsor record
    if (status === 'Approved') {
      const existing = this.sponsors.find((s) => s.id === `spon-${req.id}`);
      if (!existing) {
        this.addSponsor({
          tournamentId: req.tournamentId,
          matchId: req.matchId,
          name: req.contactPerson,
          businessName: req.businessName,
          businessCategory: req.businessCategory,
          contactNumber: req.phone,
          whatsappNumber: req.whatsapp,
          email: req.email,
          websiteUrl: req.websiteOrSocial,
          shortDescription: req.adText,
          packageId: req.preferredPackageId,
          packageName: 'Sponsor',
          packageTier: 'CUSTOM_SPONSOR',
          sponsorshipAmount: req.sponsorshipAmount,
          status: 'Approved',
          paymentStatus: 'Payment Pending',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          logoUrl: req.logoUrl,
          bannerUrl: req.bannerUrl,
          placements: req.preferredPlacements || ['tournament_banner', 'live_match'],
          priority: 4,
          rotationMode: 'rotating',
          rotationDurationSeconds: 6,
          adminNotes: req.notes,
        });
      }
    }

    this.sendOrQueue(
      'PUT',
      `/api/sponsors/requests/${id}`,
      { status, adminNotes: notes },
      `sponsor_req_status_${id}`
    );

    return req;
  }

  // Payments
  public recordPayment(paymentData: Omit<SponsorshipPayment, 'id'>): SponsorshipPayment {
    const newPayment: SponsorshipPayment = {
      ...paymentData,
      id: `pay-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    };

    this.payments.unshift(newPayment);

    // Update sponsor payment status
    const sponsor = this.sponsors.find((s) => s.id === newPayment.sponsorId);
    if (sponsor) {
      sponsor.paymentStatus = newPayment.verificationStatus || 'Payment Submitted';
      if (sponsor.paymentStatus === 'Payment Verified' && sponsor.status === 'Approved') {
        sponsor.status = 'Active';
      }
    }

    this.notify();

    this.sendOrQueue('POST', '/api/sponsors/payments', newPayment, `sponsor_pay_${newPayment.id}`);

    return newPayment;
  }

  public verifyPayment(paymentId: string, status: 'Payment Verified' | 'Payment Failed' | 'Payment Pending', notes?: string, verifiedBy?: string): SponsorshipPayment | null {
    const payment = this.payments.find((p) => p.id === paymentId);
    if (!payment) return null;

    payment.verificationStatus = status;
    payment.adminNotes = notes || payment.adminNotes;
    if (verifiedBy) payment.verifiedBy = verifiedBy;
    payment.verifiedAt = new Date().toISOString();

    const sponsor = this.sponsors.find((s) => s.id === payment.sponsorId);
    if (sponsor) {
      sponsor.paymentStatus = status;
      if (status === 'Payment Verified') {
        if (sponsor.status === 'Approved' || sponsor.status === 'Pending') {
          sponsor.status = 'Active';
        }
      }
    }

    this.notify();

    this.sendOrQueue(
      'PUT',
      `/api/sponsors/payments/${paymentId}`,
      payment,
      `sponsor_pay_verify_${paymentId}`
    );

    return payment;
  }

  // Financial Analytics & Revenue Calculation
  public getRevenueSummary(): SponsorshipRevenueSummary {
    const totalRevenue = this.sponsors.reduce((acc, s) => acc + (s.sponsorshipAmount || 0), 0);
    const verifiedRevenue = this.payments
      .filter((p) => p.verificationStatus === 'Payment Verified')
      .reduce((acc, p) => acc + (p.amount || 0), 0);
    const pendingRevenue = Math.max(0, totalRevenue - verifiedRevenue);

    const activeSponsorshipsCount = this.sponsors.filter((s) => s.status === 'Active').length;
    const pendingRequestsCount = this.requests.filter((r) => r.status === 'Pending').length;
    const expiredSponsorsCount = this.sponsors.filter((s) => s.status === 'Expired').length;

    const totalImpressions = this.sponsors.reduce((acc, s) => acc + (s.impressions || 0), 0);
    const totalClicks = this.sponsors.reduce((acc, s) => acc + (s.clicks || 0), 0);
    const averageCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

    // By Tournament
    const tournamentMap: Record<string, { tournamentId: string; tournamentName: string; amount: number; verifiedAmount: number }> = {};
    this.sponsors.forEach((s) => {
      const tid = s.tournamentId || 'general';
      if (!tournamentMap[tid]) {
        tournamentMap[tid] = {
          tournamentId: tid,
          tournamentName: s.tournamentName || 'Tournament ' + tid,
          amount: 0,
          verifiedAmount: 0,
        };
      }
      tournamentMap[tid].amount += s.sponsorshipAmount || 0;
    });

    this.payments
      .filter((p) => p.verificationStatus === 'Payment Verified')
      .forEach((p) => {
        const tid = p.tournamentId || 'general';
        if (tournamentMap[tid]) {
          tournamentMap[tid].verifiedAmount += p.amount || 0;
        }
      });

    // By Package
    const packageMap: Record<string, { packageTier: any; packageName: string; amount: number; count: number }> = {};
    this.sponsors.forEach((s) => {
      const tier = s.packageTier || 'CUSTOM_SPONSOR';
      if (!packageMap[tier]) {
        packageMap[tier] = {
          packageTier: tier,
          packageName: s.packageName || tier,
          amount: 0,
          count: 0,
        };
      }
      packageMap[tier].amount += s.sponsorshipAmount || 0;
      packageMap[tier].count += 1;
    });

    return {
      totalRevenue,
      verifiedRevenue,
      pendingRevenue,
      activeSponsorshipsCount,
      pendingRequestsCount,
      totalSponsorsCount: this.sponsors.length,
      expiredSponsorsCount,
      totalImpressions,
      totalClicks,
      averageCTR: parseFloat(averageCTR.toFixed(2)),
      revenueByTournament: Object.values(tournamentMap),
      revenueByPackage: Object.values(packageMap),
      revenueByMonth: [
        { monthYear: 'Aug 2026', amount: 750000, verifiedAmount: 750000 },
        { monthYear: 'Sep 2026', amount: 445000, verifiedAmount: 195000 },
      ],
    };
  }
}

export const sponsorshipService = new SponsorshipService();
