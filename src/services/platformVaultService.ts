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
import { broadcastAccessService } from './broadcastAccessService';
import { cloudPersistenceService } from './cloudPersistenceService';

export type VaultModuleKey =
  | 'core_users'
  | 'payments_entitlements'
  | 'ads_wallets'
  | 'app_config'
  | 'clubs_academy'
  | 'matches_index';

const VAULT_MODULES: VaultModuleKey[] = [
  'core_users',
  'payments_entitlements',
  'ads_wallets',
  'app_config',
  'clubs_academy',
  'matches_index',
];

const ADMIN_EMAIL_ALLOWLIST = new Set(['imranfahad200@gmail.com']);
const MAX_FIRESTORE_CHUNK_BYTES = 680_000;

export interface VaultOverview {
  counts: {
    users: number;
    broadcastPaymentRequests: number;
    broadcastPending: number;
    broadcastConfirmed: number;
    broadcastRejected: number;
    broadcastActiveGrants: number;
    broadcastTotalGrants: number;
    legacyOrders: number;
    legacyEntitlements: number;
    legacySubscriptions: number;
    adCampaigns: number;
    adOffers: number;
    adWallets: number;
    linkedClubs: number;
    appFunctions: number;
    matches: number;
  };
  activeThemeId: string | null;
  localBackupCount: number;
  latestLocalBackupAt: string | null;
  securityPosture: {
    csrfOriginGuard: boolean;
    rateLimitingActive: boolean;
    webhookSignatureRequired: boolean;
    liveMatchAuthProtected: boolean;
    broadcastSyncTokenProtected: boolean;
    adWalletAuthProtected: boolean;
    firestoreDefaultDenyEnabled: boolean;
    passwordHashingScrypt: boolean;
  };
}

export interface VaultRestoreSummary {
  usersAdded: number;
  usersUpdated: number;
  ordersAdded: number;
  entitlementsAdded: number;
  subscriptionsAdded: number;
  adWalletsAdded: number;
  adCampaignsAdded: number;
  adOffersAdded: number;
  matchesAdded: number;
  themeRestored: boolean;
  broadcastRestoredCount: number;
}

function sanitizeForFirestore(value: unknown, depth = 0): unknown {
  if (depth > 14) return null;
  if (value === undefined) return null;
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > 4096) return '';
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined || typeof v === 'function') continue;
      if (k === 'passwordHash' || k === 'salt' || k === 'mfaSecret' || k === 'otpHash' || k === 'sessionToken') {
        continue;
      }
      out[k] = sanitizeForFirestore(v, depth + 1);
    }
    return out;
  }
  return null;
}

export function isVaultCloudAdminSignedIn(): boolean {
  const fb = auth.currentUser;
  if (!fb || !fb.emailVerified || !fb.email) return false;
  return ADMIN_EMAIL_ALLOWLIST.has(fb.email.toLowerCase());
}

export async function connectVaultCloudBackup(): Promise<boolean> {
  return cloudPersistenceService.connectGoogleBackup(authService.getUser());
}

export async function fetchVaultOverview(): Promise<VaultOverview> {
  const res = await fetch('/api/admin/vault/overview', {
    headers: authService.getAuthHeaders(false),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.overview) {
    throw new Error(data?.error || 'Could not load Security & Data Vault overview.');
  }
  return data.overview as VaultOverview;
}

export async function createFullBackupNow(): Promise<{
  overview: VaultOverview;
  cloudSyncedModules: number;
  skippedOversizedModules: string[];
  exportPayload: Record<string, unknown>;
}> {
  const res = await fetch('/api/admin/vault/snapshot', {
    method: 'POST',
    headers: authService.getAuthHeaders(true),
    credentials: 'same-origin',
    body: JSON.stringify({}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Could not create server backup snapshot.');
  }

  let cloudSyncedModules = 0;
  const skippedOversizedModules: string[] = [];

  if (isVaultCloudAdminSignedIn() && data.modules && typeof data.modules === 'object') {
    for (const moduleKey of VAULT_MODULES) {
      const mod = data.modules[moduleKey];
      if (!mod || !mod.payload) continue;
      const cleanPayload = sanitizeForFirestore(mod.payload) as Record<string, unknown>;
      const approxBytes = JSON.stringify(cleanPayload).length;
      if (approxBytes > MAX_FIRESTORE_CHUNK_BYTES) {
        skippedOversizedModules.push(moduleKey);
        continue;
      }
      const docData: Record<string, unknown> = {
        snapshotId: moduleKey,
        module: moduleKey,
        schemaVersion: 1,
        recordCount: Math.max(0, Math.round(Number(mod.recordCount) || 0)),
        payload: cleanPayload,
        updatedAt: serverTimestamp(),
      };
      if (data.createdBy) {
        docData.updatedBy = String(data.createdBy).slice(0, 120);
      }
      await setDoc(doc(db, 'adminVaultSnapshots', moduleKey), docData);
      cloudSyncedModules++;
    }

    // Also ensure all Broadcast Access requests, grants, config & audit are fully mirrored
    await broadcastAccessService.fetchAdminOverview().catch(() => null);
  }

  return {
    overview: data.overview as VaultOverview,
    cloudSyncedModules,
    skippedOversizedModules,
    exportPayload: {
      schemaVersion: 1,
      exportedAt: data.createdAt,
      createdBy: data.createdBy,
      modules: Object.fromEntries(
        VAULT_MODULES.map((k) => [k, data.modules?.[k]?.payload || {}])
      ),
      broadcastAccess: data.broadcastAccess || null,
    },
  };
}

export async function restoreFromCloudVault(): Promise<{
  overview: VaultOverview;
  restored: VaultRestoreSummary;
  cloudModulesFound: number;
}> {
  if (!isVaultCloudAdminSignedIn()) {
    throw new Error('Please connect Google Cloud Backup first to restore cloud snapshots.');
  }

  // First restore Broadcast Access (requests, active grants, config, audit)
  await broadcastAccessService.fetchAdminOverview();
  const bcStatus = broadcastAccessService.getCloudSyncStatus();

  const snap = await getDocs(query(collection(db, 'adminVaultSnapshots'), limit(20)));
  const modules: Record<string, unknown> = {};
  let cloudModulesFound = 0;
  snap.forEach((d) => {
    const docData = d.data();
    const modKey = String(docData?.module || d.id);
    if (docData?.payload && typeof docData.payload === 'object') {
      modules[modKey] = docData.payload;
      cloudModulesFound++;
    }
  });

  const res = await fetch('/api/admin/vault/restore', {
    method: 'POST',
    headers: authService.getAuthHeaders(true),
    credentials: 'same-origin',
    body: JSON.stringify({ modules }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Could not restore cloud snapshots to server.');
  }

  return {
    overview: data.overview as VaultOverview,
    restored: {
      ...(data.restored || {}),
      broadcastRestoredCount: bcStatus.restoredCount || 0,
    },
    cloudModulesFound,
  };
}

let boardVaultBackupTimer: ReturnType<typeof setTimeout> | null = null;
let lastBoardVaultRestoreAttemptMs = 0;

/**
 * Automatically mirrors boards, officials, appointed account links, competitions,
 * seasons, pools, and revokedOfficialIds to Firestore (adminVaultSnapshots/clubs_academy)
 * whenever the verified App Admin makes a governance change. Non-blocking and debounced.
 */
export function scheduleBoardGovernanceCloudBackup(): void {
  if (typeof window === 'undefined' || !isVaultCloudAdminSignedIn()) return;
  if (boardVaultBackupTimer) clearTimeout(boardVaultBackupTimer);
  boardVaultBackupTimer = setTimeout(() => {
    boardVaultBackupTimer = null;
    void backupBoardGovernanceToCloud();
  }, 1200);
}

export async function backupBoardGovernanceToCloud(): Promise<boolean> {
  if (!isVaultCloudAdminSignedIn()) return false;
  try {
    const res = await fetch('/api/admin/vault/snapshot', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success || !data?.modules?.clubs_academy?.payload) return false;
    const mod = data.modules.clubs_academy;
    const cleanPayload = sanitizeForFirestore(mod.payload) as Record<string, unknown>;
    if (JSON.stringify(cleanPayload).length > MAX_FIRESTORE_CHUNK_BYTES) return false;
    const docData: Record<string, unknown> = {
      snapshotId: 'clubs_academy',
      module: 'clubs_academy',
      schemaVersion: 1,
      recordCount: Math.max(0, Math.round(Number(mod.recordCount) || 0)),
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    };
    if (data.createdBy) {
      docData.updatedBy = String(data.createdBy).slice(0, 120);
    }
    await setDoc(doc(db, 'adminVaultSnapshots', 'clubs_academy'), docData);
    return true;
  } catch {
    return false;
  }
}

/**
 * Automatically restores missing boards & appointed officials from Firestore (1 single doc read)
 * when the verified App Admin opens the app after a server reset or deployment update.
 * Never resurrects IDs explicitly recorded in revokedOfficialIds.
 */
export async function restoreBoardGovernanceFromCloudIfNeeded(): Promise<boolean> {
  if (!isVaultCloudAdminSignedIn()) return false;
  const now = Date.now();
  if (now - lastBoardVaultRestoreAttemptMs < 30_000) return false;
  lastBoardVaultRestoreAttemptMs = now;
  try {
    const snap = await getDoc(doc(db, 'adminVaultSnapshots', 'clubs_academy'));
    if (!snap.exists()) return false;
    const docData = snap.data();
    if (!docData?.payload || typeof docData.payload !== 'object') return false;
    const res = await fetch('/api/admin/vault/restore', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({ modules: { clubs_academy: docData.payload } }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function restoreFromUploadedSnapshot(fileContent: string): Promise<{
  overview: VaultOverview;
  restored: VaultRestoreSummary;
}> {
  const parsed = JSON.parse(fileContent);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup JSON file.');
  }

  let broadcastRestoredCount = 0;
  if (parsed.broadcastAccess && typeof parsed.broadcastAccess === 'object') {
    const bcRes = await fetch('/api/admin/broadcast-access/sync-restore', {
      method: 'POST',
      headers: authService.getAuthHeaders(true),
      credentials: 'same-origin',
      body: JSON.stringify({
        config: parsed.broadcastAccess.config,
        paymentRequests: parsed.broadcastAccess.paymentRequests || [],
        grants: parsed.broadcastAccess.grants || [],
        auditLog: parsed.broadcastAccess.auditLog || [],
      }),
    });
    const bcData = await bcRes.json().catch(() => ({}));
    if (bcRes.ok && bcData?.restoredStats) {
      broadcastRestoredCount =
        (Number(bcData.restoredStats.addedRequests) || 0) +
        (Number(bcData.restoredStats.addedGrants) || 0) +
        (bcData.restoredStats.restoredConfig ? 1 : 0);
    }
  }

  const res = await fetch('/api/admin/vault/restore', {
    method: 'POST',
    headers: authService.getAuthHeaders(true),
    credentials: 'same-origin',
    body: JSON.stringify({
      modules: parsed.modules || {},
      users: parsed.users,
      payments: parsed.payments,
      ads: parsed.ads,
      appSettings: parsed.appSettings,
      matches: parsed.matches,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Could not restore uploaded backup file.');
  }

  return {
    overview: data.overview as VaultOverview,
    restored: {
      ...(data.restored || {}),
      broadcastRestoredCount,
    },
  };
}

export function triggerDownloadBackupFile(payload: Record<string, unknown>): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  a.href = url;
  a.download = `cricsphere-full-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
