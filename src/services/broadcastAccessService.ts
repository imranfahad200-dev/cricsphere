import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { authService } from './authService';
import { auth, db } from './firebaseClient';
import { cloudPersistenceService } from './cloudPersistenceService';
import type {
  AdminBroadcastAccessOverview,
  BroadcastAccessAuditEntry,
  BroadcastAccessConfig,
  BroadcastFeatureKey,
  BroadcastUserGrant,
  UserBroadcastAccessSummary,
  WalletPaymentRequest,
  WalletProviderId,
} from '../types/broadcastAccess';

type AccessListener = () => void;
type SyncListener = (status: BroadcastCloudSyncStatus) => void;

export interface BroadcastCloudSyncStatus {
  cloudSignedIn: boolean;
  cloudEmail: string | null;
  isAuthorizedAdmin: boolean;
  syncing: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  syncedRequestsCount: number;
  syncedGrantsCount: number;
  restoredCount: number;
  vaultRequestsCount: number;
  vaultGrantsCount: number;
}

interface BroadcastVaultSnapshot {
  savedAt: string;
  config?: BroadcastAccessConfig;
  paymentRequests: WalletPaymentRequest[];
  grants: BroadcastUserGrant[];
  auditLog: BroadcastAccessAuditEntry[];
}

const ADMIN_VAULT_STORAGE_KEY = 'cricsphere_broadcast_access_admin_vault_v1';
const ADMIN_EMAIL_ALLOWLIST = new Set(['imranfahad200@gmail.com']);
const VALID_DOC_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const VALID_WALLETS: WalletProviderId[] = ['JazzCash', 'SadaPay', 'Easypaisa'];

function isValidDocId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_DOC_ID_RE.test(id);
}

function sanitizeForFirestore(value: unknown, depth = 0): unknown {
  if (depth > 12) return null;
  if (value === undefined) return null;
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined || typeof v === 'function') continue;
      out[k] = sanitizeForFirestore(v, depth + 1);
    }
    return out;
  }
  return null;
}

function parseIsoMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function requestSig(r: WalletPaymentRequest): string {
  return `${r.status}|${r.reviewedAt || ''}|${r.activatedGrantId || ''}|${r.reviewNote || ''}|${r.amountPKR}`;
}

function grantSig(g: BroadcastUserGrant): string {
  const used = Array.isArray(g.usedMatchIds) ? g.usedMatchIds.length : 0;
  return `${g.status}|${used}|${g.expiresAt || ''}|${g.note || ''}|${g.grantType}`;
}

function readLocalVault(): BroadcastVaultSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_VAULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BroadcastVaultSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
      config: parsed.config,
      paymentRequests: Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : [],
      grants: Array.isArray(parsed.grants) ? parsed.grants : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
    };
  } catch {
    return null;
  }
}

function writeLocalVault(overview: AdminBroadcastAccessOverview): void {
  if (typeof window === 'undefined') return;
  try {
    const hasData =
      overview.paymentRequests.length > 0 ||
      overview.grants.length > 0 ||
      Boolean(overview.config?.updatedByName);
    if (!hasData) return;
    const snapshot: BroadcastVaultSnapshot = {
      savedAt: new Date().toISOString(),
      config: overview.config,
      paymentRequests: overview.paymentRequests.slice(0, 600),
      grants: overview.grants.slice(0, 600),
      auditLog: overview.auditLog.slice(0, 120),
    };
    window.localStorage.setItem(ADMIN_VAULT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota warnings
  }
}

class BroadcastAccessService {
  private listeners: Set<AccessListener> = new Set();
  private syncListeners: Set<SyncListener> = new Set();
  private cachedAccess: UserBroadcastAccessSummary | null = null;
  private cachedUserId: string | null = null;
  private inFlightPromise: Promise<UserBroadcastAccessSummary | null> | null = null;
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;
  private lastFetchAt = 0;
  private authRejectedUserId: string | null = null;

  // Signature cache to avoid redundant Firestore writes on unchanged records
  private mirroredReqSigs: Map<string, string> = new Map();
  private mirroredGrantSigs: Map<string, string> = new Map();
  private mirroredConfigSig: string | null = null;
  private mirroredAuditSig: string | null = null;

  private syncStatus: BroadcastCloudSyncStatus = {
    cloudSignedIn: false,
    cloudEmail: null,
    isAuthorizedAdmin: false,
    syncing: false,
    lastSyncedAt: null,
    lastError: null,
    syncedRequestsCount: 0,
    syncedGrantsCount: 0,
    restoredCount: 0,
    vaultRequestsCount: 0,
    vaultGrantsCount: 0,
  };

  public subscribe(listener: AccessListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeSyncStatus(listener: SyncListener): () => void {
    this.syncListeners.add(listener);
    listener(this.getCloudSyncStatus());
    return () => {
      this.syncListeners.delete(listener);
    };
  }

  public getCloudSyncStatus(): BroadcastCloudSyncStatus {
    const fb = auth.currentUser;
    const email = fb?.email || null;
    const verified = Boolean(fb && fb.emailVerified);
    const isAuthAdmin = verified && Boolean(email && ADMIN_EMAIL_ALLOWLIST.has(email.toLowerCase()));
    const vault = readLocalVault();
    return {
      ...this.syncStatus,
      cloudSignedIn: verified,
      cloudEmail: email,
      isAuthorizedAdmin: isAuthAdmin,
      vaultRequestsCount: vault?.paymentRequests.length || 0,
      vaultGrantsCount: vault?.grants.length || 0,
    };
  }

  private updateSyncStatus(partial: Partial<BroadcastCloudSyncStatus>): void {
    this.syncStatus = { ...this.syncStatus, ...partial };
    const snap = this.getCloudSyncStatus();
    this.syncListeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // ignore listener failure
      }
    });
  }

  private isFirebaseAuthorizedAdmin(): boolean {
    const fb = auth.currentUser;
    if (!fb || !fb.emailVerified || !fb.email) return false;
    return ADMIN_EMAIL_ALLOWLIST.has(fb.email.toLowerCase());
  }

  public async connectGoogleBackupForAdmin(): Promise<boolean> {
    const ok = await cloudPersistenceService.connectGoogleBackup(authService.getUser());
    this.updateSyncStatus({ lastError: null });
    return ok;
  }

  private hasLiveServerSession(userId?: string | null): boolean {
    const user = authService.getUser();
    if (!user) return false;
    if (userId && user.id !== userId) return false;
    if (authService.getToken()) return true;
    if (user.offlineSession) return false;
    return true;
  }

  private notifyCacheUpdated(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore listener failure
      }
    });
  }

  public notifyChanged(): void {
    this.lastFetchAt = 0;
    this.authRejectedUserId = null;
    const uid = this.cachedUserId || authService.getUser()?.id || null;
    if (uid && this.hasLiveServerSession(uid)) {
      this.fetchMyAccess().catch(() => {
        this.notifyCacheUpdated();
      });
    } else {
      this.notifyCacheUpdated();
    }
  }

  private scheduleExpiryCheck(access: UserBroadcastAccessSummary): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    if (access.isAdmin) return;
    const now = Date.now();
    let soonestExpiryMs: number | null = null;
    for (const g of access.activeGrants || []) {
      if (!g.expiresAt) continue;
      const ms = new Date(g.expiresAt).getTime();
      if (Number.isFinite(ms) && ms > now) {
        soonestExpiryMs = soonestExpiryMs === null ? ms : Math.min(soonestExpiryMs, ms);
      }
    }
    if (soonestExpiryMs === null) return;
    // Cap timeout delay to max safe 32-bit int (~24 days)
    const delayMs = Math.min(Math.max(1000, soonestExpiryMs - now + 500), 2147483000);
    this.expiryTimer = setTimeout(() => {
      this.expiryTimer = null;
      this.lastFetchAt = 0;
      this.notifyCacheUpdated();
      if (this.cachedUserId && this.hasLiveServerSession(this.cachedUserId)) {
        this.fetchMyAccess().catch(() => {});
      }
    }, delayMs);
  }

  public clearCache(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    const hadState = Boolean(this.cachedAccess || this.cachedUserId);
    this.cachedAccess = null;
    this.cachedUserId = null;
    this.lastFetchAt = 0;
    this.authRejectedUserId = null;
    this.inFlightPromise = null;
    if (hadState) {
      this.notifyCacheUpdated();
    }
  }

  public getCachedAccess(userId?: string | null): UserBroadcastAccessSummary | null {
    if (!this.cachedAccess) return null;
    if (userId && this.cachedUserId && this.cachedUserId !== userId) return null;
    return this.cachedAccess;
  }

  private getActiveNonExpiredFeatures(access: UserBroadcastAccessSummary | null): BroadcastFeatureKey[] {
    if (!access) return [];
    if (access.isAdmin) {
      return ['obs_link_only', 'live_overlay', 'graphics_library', 'graphics_designer', 'autopilot_ads', 'screens_health'];
    }
    const now = Date.now();
    const validFeatures = new Set<BroadcastFeatureKey>();
    for (const g of access.activeGrants || []) {
      if (g.status !== 'ACTIVE') continue;
      if (g.expiresAt) {
        const expMs = new Date(g.expiresAt).getTime();
        if (!Number.isFinite(expMs) || expMs <= now) continue;
      }
      for (const f of g.allowedFeatures || []) {
        validFeatures.add(f);
      }
    }
    return Array.from(validFeatures);
  }

  public hasActiveAccess(userId?: string | null): boolean {
    const access = this.getCachedAccess(userId);
    if (!access) return false;
    if (access.isAdmin) return true;
    return access.hasAnyAccess && this.getActiveNonExpiredFeatures(access).length > 0;
  }

  public hasFeature(feature: BroadcastFeatureKey, userId?: string | null): boolean {
    const access = this.getCachedAccess(userId);
    if (!access) return false;
    if (access.isAdmin) return true;
    return this.getActiveNonExpiredFeatures(access).includes(feature);
  }

  public async ensureLoaded(userId?: string | null, maxAgeMs = 15000): Promise<UserBroadcastAccessSummary | null> {
    if (!userId) {
      if (this.cachedAccess || this.cachedUserId) this.clearCache();
      return null;
    }
    if (!this.hasLiveServerSession(userId)) {
      return this.getCachedAccess(userId);
    }
    if (this.authRejectedUserId === userId && Date.now() - this.lastFetchAt < maxAgeMs) {
      return this.getCachedAccess(userId);
    }
    if (
      this.cachedAccess &&
      this.cachedUserId === userId &&
      Date.now() - this.lastFetchAt < maxAgeMs
    ) {
      return this.cachedAccess;
    }
    if (this.inFlightPromise && this.cachedUserId === userId) {
      return this.inFlightPromise;
    }
    try {
      return await this.fetchMyAccess(false);
    } catch {
      return this.getCachedAccess(userId);
    }
  }

  public async fetchPublicConfig(): Promise<BroadcastAccessConfig> {
    const res = await fetch('/api/broadcast-access/config', {
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.config) {
      throw new Error(data?.error || 'Could not load Broadcast Access pricing.');
    }
    return data.config as BroadcastAccessConfig;
  }

  public async fetchMyAccess(allowSessionRecovery = true): Promise<UserBroadcastAccessSummary | null> {
    const initialUser = authService.getUser();
    if (!initialUser?.id) {
      this.clearCache();
      return null;
    }

    if (!this.hasLiveServerSession(initialUser.id)) {
      if (!allowSessionRecovery || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return null;
      }
      const restored = await authService.validateSession().catch(() => null);
      if (!restored?.id || !this.hasLiveServerSession(restored.id)) {
        this.authRejectedUserId = initialUser.id;
        this.lastFetchAt = Date.now();
        return null;
      }
    }

    const activeUser = authService.getUser();
    const userId = activeUser?.id || null;
    if (!userId) {
      this.clearCache();
      return null;
    }

    if (this.inFlightPromise && this.cachedUserId === userId) {
      return this.inFlightPromise;
    }

    if (this.cachedUserId !== userId) {
      this.cachedAccess = null;
      this.cachedUserId = userId;
      this.authRejectedUserId = null;
    }

    const requestAccess = () =>
      fetch('/api/broadcast-access/me', {
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
        cache: 'no-store',
      });

    const p = (async (): Promise<UserBroadcastAccessSummary | null> => {
      let res = await requestAccess();
      if (res.status === 401 && allowSessionRecovery && (typeof navigator === 'undefined' || navigator.onLine)) {
        const restored = await authService.validateSession().catch(() => null);
        if (restored?.id && this.hasLiveServerSession(restored.id)) {
          res = await requestAccess();
        }
      }

      if (res.status === 401) {
        this.clearCache();
        this.authRejectedUserId = userId;
        this.lastFetchAt = Date.now();
        return null;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.access) {
        throw new Error(data?.error || 'Could not load your Broadcast Access status.');
      }
      const access = data.access as UserBroadcastAccessSummary;
      this.cachedAccess = access;
      this.cachedUserId = userId;
      this.lastFetchAt = Date.now();
      this.authRejectedUserId = null;
      this.scheduleExpiryCheck(access);
      this.notifyCacheUpdated();
      return access;
    })();

    this.inFlightPromise = p;
    try {
      return await p;
    } finally {
      if (this.inFlightPromise === p) {
        this.inFlightPromise = null;
      }
    }
  }

  public async submitWalletPaymentRequest(params: {
    planType: 'FULL_BUNDLE' | 'CUSTOM_FEATURES';
    requestedFeatures: BroadcastFeatureKey[];
    walletProvider: WalletProviderId;
    senderAccountNumber: string;
    transactionId: string;
    note?: string;
  }): Promise<{ request: WalletPaymentRequest; message: string }> {
    const res = await fetch('/api/broadcast-access/payment-requests', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not submit payment confirmation request.');
    }
    this.notifyChanged();
    return {
      request: data.request as WalletPaymentRequest,
      message: data.message || 'Payment submitted for admin confirmation.',
    };
  }

  public async claimReferralMilestone(tierId: string): Promise<{
    grant: BroadcastUserGrant;
    access: UserBroadcastAccessSummary;
    message: string;
  }> {
    const res = await fetch('/api/broadcast-access/referral/claim-milestone', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ tierId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.access) {
      throw new Error(data?.error || 'Could not claim referral reward.');
    }
    const access = data.access as UserBroadcastAccessSummary;
    const uid = authService.getUser()?.id || null;
    this.cachedAccess = access;
    this.cachedUserId = uid;
    this.lastFetchAt = Date.now();
    this.authRejectedUserId = null;
    this.scheduleExpiryCheck(access);
    this.notifyCacheUpdated();
    return {
      grant: data.grant as BroadcastUserGrant,
      access,
      message: data.message || 'Reward claimed successfully!',
    };
  }

  public async consumeMatch(matchId: string): Promise<{
    allowed: boolean;
    reason?: string;
    remainingMatches: number | null;
  }> {
    const res = await fetch('/api/broadcast-access/consume-match', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ matchId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        allowed: false,
        reason: data?.error || 'Match limit reached for your current Broadcast access.',
        remainingMatches: 0,
      };
    }
    return {
      allowed: Boolean(data?.allowed),
      reason: data?.reason,
      remainingMatches: data?.remainingMatches ?? null,
    };
  }

  private async readFirestoreBackup(): Promise<BroadcastVaultSnapshot | null> {
    if (!this.isFirebaseAuthorizedAdmin()) return null;
    try {
      const [cfgSnap, auditSnap, reqSnap, grantSnap] = await Promise.all([
        getDoc(doc(db, 'broadcastSettings', 'config')),
        getDoc(doc(db, 'broadcastSettings', 'audit')),
        getDocs(query(collection(db, 'broadcastPaymentRequests'), limit(500))),
        getDocs(query(collection(db, 'broadcastUserGrants'), limit(500))),
      ]);

      const paymentRequests: WalletPaymentRequest[] = [];
      reqSnap.forEach((d) => {
        const payload = d.data()?.payload as WalletPaymentRequest | undefined;
        if (payload && payload.id && payload.userId) {
          paymentRequests.push(payload);
          this.mirroredReqSigs.set(payload.id, requestSig(payload));
        }
      });

      const grants: BroadcastUserGrant[] = [];
      grantSnap.forEach((d) => {
        const payload = d.data()?.payload as BroadcastUserGrant | undefined;
        if (payload && payload.id && payload.userId) {
          grants.push(payload);
          this.mirroredGrantSigs.set(payload.id, grantSig(payload));
        }
      });

      const configPayload = cfgSnap.exists() ? (cfgSnap.data()?.payload as BroadcastAccessConfig | undefined) : undefined;
      if (configPayload?.updatedAt) {
        this.mirroredConfigSig = `${configPayload.updatedAt}|${configPayload.updatedByName || ''}`;
      }
      const auditEntries = auditSnap.exists() && Array.isArray(auditSnap.data()?.payload?.entries)
        ? (auditSnap.data()?.payload?.entries as BroadcastAccessAuditEntry[])
        : [];
      if (auditEntries.length > 0) {
        this.mirroredAuditSig = `${auditEntries[0]?.id || ''}|${auditEntries.length}`;
      }

      return {
        savedAt: new Date().toISOString(),
        config: configPayload,
        paymentRequests,
        grants,
        auditLog: auditEntries,
      };
    } catch (err) {
      this.updateSyncStatus({
        lastError: err instanceof Error ? err.message : 'Could not read cloud backup.',
      });
      return null;
    }
  }

  private async mirrorPaymentRequestToFirestore(r: WalletPaymentRequest): Promise<void> {
    if (!this.isFirebaseAuthorizedAdmin() || !isValidDocId(r.id)) return;
    const sig = requestSig(r);
    if (this.mirroredReqSigs.get(r.id) === sig) return;
    const provider: WalletProviderId = VALID_WALLETS.includes(r.walletProvider) ? r.walletProvider : 'JazzCash';
    const docData = {
      requestId: r.id,
      userId: String(r.userId || 'unknown').slice(0, 128),
      status: r.status === 'CONFIRMED' || r.status === 'REJECTED' ? r.status : 'PENDING',
      walletProvider: provider,
      amountPKR: Math.max(0, Math.round(Number(r.amountPKR) || 0)),
      createdAtIso: String(r.createdAt || new Date().toISOString()).slice(0, 64),
      payload: sanitizeForFirestore(r) as Record<string, unknown>,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'broadcastPaymentRequests', r.id), docData);
    this.mirroredReqSigs.set(r.id, sig);
  }

  private async mirrorGrantToFirestore(g: BroadcastUserGrant): Promise<void> {
    if (!this.isFirebaseAuthorizedAdmin() || !isValidDocId(g.id)) return;
    const sig = grantSig(g);
    if (this.mirroredGrantSigs.get(g.id) === sig) return;
    const docData = {
      grantId: g.id,
      userId: String(g.userId || 'unknown').slice(0, 128),
      source: g.source === 'WALLET_PAYMENT' || g.source === 'REFERRAL_REWARD' ? g.source : 'ADMIN_GRANT',
      grantType: g.grantType === 'FULL' ? 'FULL' : 'LIMITED',
      status: g.status === 'EXPIRED' || g.status === 'REVOKED' ? g.status : 'ACTIVE',
      payload: sanitizeForFirestore(g) as Record<string, unknown>,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'broadcastUserGrants', g.id), docData);
    this.mirroredGrantSigs.set(g.id, sig);
  }

  private async mirrorConfigToFirestore(config: BroadcastAccessConfig): Promise<void> {
    if (!this.isFirebaseAuthorizedAdmin()) return;
    const sig = `${config.updatedAt || ''}|${config.updatedByName || ''}`;
    if (this.mirroredConfigSig === sig) return;
    const docData: Record<string, unknown> = {
      schemaVersion: Math.max(1, Number(config.schemaVersion) || 4),
      payload: sanitizeForFirestore(config) as Record<string, unknown>,
      updatedAt: serverTimestamp(),
    };
    if (config.updatedByName) {
      docData.updatedBy = String(config.updatedByName).slice(0, 120);
    }
    await setDoc(doc(db, 'broadcastSettings', 'config'), docData);
    this.mirroredConfigSig = sig;
  }

  private async mirrorAuditToFirestore(auditLog: BroadcastAccessAuditEntry[]): Promise<void> {
    if (!this.isFirebaseAuthorizedAdmin() || !Array.isArray(auditLog) || auditLog.length === 0) return;
    const trimmed = auditLog.slice(0, 100);
    const sig = `${trimmed[0]?.id || ''}|${trimmed.length}`;
    if (this.mirroredAuditSig === sig) return;
    await setDoc(doc(db, 'broadcastSettings', 'audit'), {
      schemaVersion: 1,
      payload: {
        entries: sanitizeForFirestore(trimmed),
      },
      updatedAt: serverTimestamp(),
    });
    this.mirroredAuditSig = sig;
  }

  private async mirrorOverviewToFirestore(overview: AdminBroadcastAccessOverview): Promise<void> {
    if (!this.isFirebaseAuthorizedAdmin()) return;
    try {
      await Promise.all([
        this.mirrorConfigToFirestore(overview.config),
        this.mirrorAuditToFirestore(overview.auditLog),
      ]);
      for (const r of overview.paymentRequests.slice(0, 300)) {
        await this.mirrorPaymentRequestToFirestore(r);
      }
      for (const g of overview.grants.slice(0, 300)) {
        await this.mirrorGrantToFirestore(g);
      }
      this.updateSyncStatus({
        lastSyncedAt: new Date().toISOString(),
        lastError: null,
        syncedRequestsCount: overview.paymentRequests.length,
        syncedGrantsCount: overview.grants.length,
      });
    } catch (err) {
      this.updateSyncStatus({
        lastError: err instanceof Error ? err.message : 'Cloud backup sync failed.',
      });
    }
  }

  private hasMissingOrNewerRecords(
    serverOverview: AdminBroadcastAccessOverview,
    backup: BroadcastVaultSnapshot
  ): boolean {
    const serverReqMap = new Map(serverOverview.paymentRequests.map((r) => [r.id, r]));
    for (const r of backup.paymentRequests) {
      const existing = serverReqMap.get(r.id);
      if (!existing) return true;
      const existingTerm = existing.status === 'CONFIRMED' || existing.status === 'REJECTED';
      const backupTerm = r.status === 'CONFIRMED' || r.status === 'REJECTED';
      if (backupTerm && !existingTerm) return true;
      if (
        backupTerm === existingTerm &&
        Math.max(parseIsoMs(r.reviewedAt), parseIsoMs(r.createdAt)) >
          Math.max(parseIsoMs(existing.reviewedAt), parseIsoMs(existing.createdAt))
      ) {
        return true;
      }
    }

    const grantRank: Record<string, number> = { ACTIVE: 1, EXPIRED: 2, REVOKED: 3 };
    const serverGrantMap = new Map(serverOverview.grants.map((g) => [g.id, g]));
    for (const g of backup.grants) {
      const existing = serverGrantMap.get(g.id);
      if (!existing) return true;
      if ((grantRank[g.status] || 1) > (grantRank[existing.status] || 1)) return true;
      const existingUsed = new Set(existing.usedMatchIds || []);
      if ((g.usedMatchIds || []).some((m) => !existingUsed.has(m))) return true;
    }

    if (backup.config?.updatedByName) {
      if (!serverOverview.config.updatedByName) return true;
      if (parseIsoMs(backup.config.updatedAt) > parseIsoMs(serverOverview.config.updatedAt)) return true;
    }

    return false;
  }

  private combineBackups(a: BroadcastVaultSnapshot | null, b: BroadcastVaultSnapshot | null): BroadcastVaultSnapshot | null {
    if (!a && !b) return null;
    if (a && !b) return a;
    if (b && !a) return b;
    const reqMap = new Map<string, WalletPaymentRequest>();
    for (const r of [...(a?.paymentRequests || []), ...(b?.paymentRequests || [])]) {
      const prev = reqMap.get(r.id);
      if (!prev) {
        reqMap.set(r.id, r);
        continue;
      }
      const prevTerm = prev.status === 'CONFIRMED' || prev.status === 'REJECTED';
      const nextTerm = r.status === 'CONFIRMED' || r.status === 'REJECTED';
      const prevTs = Math.max(parseIsoMs(prev.reviewedAt), parseIsoMs(prev.createdAt));
      const nextTs = Math.max(parseIsoMs(r.reviewedAt), parseIsoMs(r.createdAt));
      if ((nextTerm && !prevTerm) || (nextTerm === prevTerm && nextTs >= prevTs)) {
        reqMap.set(r.id, r);
      }
    }

    const grantRank: Record<string, number> = { ACTIVE: 1, EXPIRED: 2, REVOKED: 3 };
    const grantMap = new Map<string, BroadcastUserGrant>();
    for (const g of [...(a?.grants || []), ...(b?.grants || [])]) {
      const prev = grantMap.get(g.id);
      if (!prev) {
        grantMap.set(g.id, g);
        continue;
      }
      const mergedUsed = Array.from(new Set([...(prev.usedMatchIds || []), ...(g.usedMatchIds || [])]));
      const winner = (grantRank[g.status] || 1) >= (grantRank[prev.status] || 1) ? g : prev;
      grantMap.set(g.id, { ...winner, usedMatchIds: mergedUsed });
    }

    const cfgA = a?.config;
    const cfgB = b?.config;
    let config = cfgA;
    if (!cfgA) config = cfgB;
    else if (cfgB?.updatedByName && (!cfgA.updatedByName || parseIsoMs(cfgB.updatedAt) >= parseIsoMs(cfgA.updatedAt))) {
      config = cfgB;
    }

    const auditMap = new Map<string, BroadcastAccessAuditEntry>();
    for (const entry of [...(a?.auditLog || []), ...(b?.auditLog || [])]) {
      if (entry?.id && !auditMap.has(entry.id)) auditMap.set(entry.id, entry);
    }

    return {
      savedAt: new Date().toISOString(),
      config,
      paymentRequests: Array.from(reqMap.values()),
      grants: Array.from(grantMap.values()),
      auditLog: Array.from(auditMap.values())
        .sort((x, y) => parseIsoMs(y.createdAt) - parseIsoMs(x.createdAt))
        .slice(0, 150),
    };
  }

  private async postSyncRestore(backup: BroadcastVaultSnapshot): Promise<{
    overview: AdminBroadcastAccessOverview;
    restoredCount: number;
  }> {
    const res = await fetch('/api/admin/broadcast-access/sync-restore', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({
        config: backup.config,
        paymentRequests: backup.paymentRequests,
        grants: backup.grants,
        auditLog: backup.auditLog,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.overview) {
      throw new Error(data?.error || 'Could not restore Broadcast Access backup to server.');
    }
    const stats = data.restoredStats || {};
    const restoredCount =
      (Number(stats.addedRequests) || 0) +
      (Number(stats.addedGrants) || 0) +
      (stats.restoredConfig ? 1 : 0);
    return {
      overview: data.overview as AdminBroadcastAccessOverview,
      restoredCount,
    };
  }

  public async fetchAdminOverview(): Promise<AdminBroadcastAccessOverview> {
    this.updateSyncStatus({ syncing: true, lastError: null });
    try {
      const res = await fetch('/api/admin/broadcast-access/overview', {
        headers: authService.getAuthHeaders(false),
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not load Broadcast Access admin overview.');
      }

      let overview = data.overview as AdminBroadcastAccessOverview;

      // Combine durable Firestore backup (if signed in as verified admin) + local browser vault fallback
      const localVault = readLocalVault();
      const cloudBackup = await this.readFirestoreBackup();
      const combinedBackup = this.combineBackups(cloudBackup, localVault);

      let restoredCount = 0;
      if (combinedBackup && this.hasMissingOrNewerRecords(overview, combinedBackup)) {
        try {
          const restored = await this.postSyncRestore(combinedBackup);
          overview = restored.overview;
          restoredCount = restored.restoredCount;
        } catch (err) {
          this.updateSyncStatus({
            lastError: err instanceof Error ? err.message : 'Auto-restore warning.',
          });
        }
      }

      writeLocalVault(overview);
      if (this.isFirebaseAuthorizedAdmin()) {
        await this.mirrorOverviewToFirestore(overview);
      } else {
        this.updateSyncStatus({
          lastSyncedAt: overview.paymentRequests.length > 0 || overview.grants.length > 0 ? new Date().toISOString() : this.syncStatus.lastSyncedAt,
          syncedRequestsCount: cloudBackup?.paymentRequests.length || 0,
          syncedGrantsCount: cloudBackup?.grants.length || 0,
        });
      }

      this.updateSyncStatus({
        restoredCount,
        syncing: false,
      });

      return overview;
    } catch (err) {
      this.updateSyncStatus({
        syncing: false,
        lastError: err instanceof Error ? err.message : 'Failed to sync Broadcast Access data.',
      });
      throw err;
    }
  }

  public async updateConfig(config: Partial<BroadcastAccessConfig>): Promise<BroadcastAccessConfig> {
    const res = await fetch('/api/admin/broadcast-access/config', {
      method: 'PUT',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ config }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not save Broadcast pricing and wallet settings.');
    }
    const savedConfig = data.config as BroadcastAccessConfig;
    await this.mirrorConfigToFirestore(savedConfig).catch(() => {});
    const vault = readLocalVault();
    if (vault) {
      writeLocalVault({
        metrics: {
          totalConfirmedPKR: 0,
          pendingRequestsCount: 0,
          confirmedRequestsCount: 0,
          rejectedRequestsCount: 0,
          activeBroadcastersCount: 0,
          adminGrantsCount: 0,
          referralGrantsCount: 0,
          expiredGrantsCount: 0,
        },
        config: savedConfig,
        paymentRequests: vault.paymentRequests,
        grants: vault.grants,
        auditLog: vault.auditLog,
      });
    }
    this.notifyChanged();
    return savedConfig;
  }

  public async reviewPaymentRequest(
    requestId: string,
    decision: 'CONFIRM' | 'REJECT',
    reviewNote?: string
  ): Promise<{ request: WalletPaymentRequest; grant?: BroadcastUserGrant }> {
    const res = await fetch(`/api/admin/broadcast-access/payments/${encodeURIComponent(requestId)}/review`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ decision, reviewNote }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not process payment confirmation.');
    }
    const updatedReq = data.request as WalletPaymentRequest;
    const activatedGrant = data.grant as BroadcastUserGrant | undefined;
    await Promise.all([
      this.mirrorPaymentRequestToFirestore(updatedReq).catch(() => {}),
      activatedGrant ? this.mirrorGrantToFirestore(activatedGrant).catch(() => {}) : Promise.resolve(),
    ]);
    this.notifyChanged();
    return { request: updatedReq, grant: activatedGrant };
  }

  public async grantBroadcasterAccess(params: {
    targetUserId: string;
    grantType: 'FULL' | 'LIMITED';
    allowedFeatures: BroadcastFeatureKey[];
    durationDays: number | null; // null = permanent
    maxMatches: number | null; // null = unlimited
    note?: string;
  }): Promise<BroadcastUserGrant> {
    const res = await fetch('/api/admin/broadcast-access/grants', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not grant broadcaster access.');
    }
    const createdGrant = data.grant as BroadcastUserGrant;
    await this.mirrorGrantToFirestore(createdGrant).catch(() => {});
    this.notifyChanged();
    return createdGrant;
  }

  public async revokeGrant(grantId: string, reason?: string): Promise<void> {
    const res = await fetch(`/api/admin/broadcast-access/grants/${encodeURIComponent(grantId)}/revoke`, {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ reason }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not revoke grant.');
    }
    if (data.grant) {
      await this.mirrorGrantToFirestore(data.grant as BroadcastUserGrant).catch(() => {});
    }
    this.notifyChanged();
  }
}

export const broadcastAccessService = new BroadcastAccessService();
