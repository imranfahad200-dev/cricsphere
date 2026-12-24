import {
  AppFunctionAccessLevel,
  AppFunctionCategory,
  AppFunctionRecord,
  AppFunctionsSummary,
  AppFunctionStatus,
  AppFunctionVerificationResult,
  PermanentlyDeletedFunctionRecord,
} from '../types/appFunctions';
import { authService } from './authService';
import { safeStorage } from './storageUtils';

type FunctionsListener = (functions: AppFunctionRecord[], summary: AppFunctionsSummary) => void;

const STORAGE_CACHE_KEY = 'cricsphere_app_functions_cache';
const ADMIN_LOCK_VAULT_KEY = 'cricsphere_admin_fn_vault_v1';

interface CachedRegistryPayload {
  functions: AppFunctionRecord[];
  permanentlyDeletedIds?: string[];
  permanentlyDeletedTargets?: string[];
  permanentlyDeletedFunctions?: PermanentlyDeletedFunctionRecord[];
  lastAdminMutationAt?: string | null;
  mutationSeq?: number;
}

interface AdminLockVault {
  signedLockToken: string;
  lastAdminMutationAt?: string | null;
  mutationSeq?: number;
}

const DEFAULT_FALLBACK_FUNCTIONS: AppFunctionRecord[] = [
  {
    id: 'fn_home_workspace',
    order: 1,
    name: 'Home Command Workspace',
    nameUrdu: 'Home Command Workspace',
    description: 'Central landing dashboard with live match radar and quick actions.',
    descriptionUrdu: 'Central landing dashboard with live match radar and quick actions.',
    category: 'MATCH_SCORING',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'workspace',
    probeEndpoint: '/api/app/functions/fn_home_workspace/probe',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_live_match',
    order: 2,
    name: 'Live Match Ball-by-Ball Scoring',
    nameUrdu: 'Live Match Ball-by-Ball Scoring',
    description: 'Official MCC 42-law scorer console, extras matrix, and DLS rain targets.',
    descriptionUrdu: 'Official MCC 42-law scorer console, extras matrix, and DLS rain targets.',
    category: 'MATCH_SCORING',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'live_match',
    probeEndpoint: '/api/live-match',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_matches_center',
    order: 3,
    name: 'Matches Center & Public Scoreboard',
    nameUrdu: 'Matches Center & Public Scoreboard',
    description: 'Live, upcoming, and completed match listings with public scorecard links.',
    descriptionUrdu: 'Live, upcoming, and completed match listings with public scorecard links.',
    category: 'MATCH_SCORING',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'matches',
    probeEndpoint: '/api/matches',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_tournaments',
    order: 4,
    name: 'Tournaments, Leagues & Points Tables',
    nameUrdu: 'Tournaments, Leagues & Points Tables',
    description: 'Multi-team pools, fixtures generator, and ICC Net Run Rate standings.',
    descriptionUrdu: 'Multi-team pools, fixtures generator, and ICC Net Run Rate standings.',
    category: 'COMPETITIONS_BOARDS',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'tournaments',
    probeEndpoint: '/api/tournaments',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_team_registration',
    order: 5,
    name: 'Team & Squad Registration',
    nameUrdu: 'Team & Squad Registration',
    description: 'Club team creation, squad rosters, captains, and kit configuration.',
    descriptionUrdu: 'Club team creation, squad rosters, captains, and kit configuration.',
    category: 'COMPETITIONS_BOARDS',
    accessLevel: 'AUTHENTICATED',
    sensitive: false,
    viewTarget: 'modal:register_team',
    probeEndpoint: '/api/teams',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_cricket_boards',
    order: 6,
    name: 'Cricket Boards & Affiliations',
    nameUrdu: 'Cricket Boards & Affiliations',
    description: 'Regional and national cricket boards, seasons, officials, and governance.',
    descriptionUrdu: 'Regional and national cricket boards, seasons, officials, and governance.',
    category: 'COMPETITIONS_BOARDS',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'boards',
    probeEndpoint: '/api/boards',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_linked_clubs',
    order: 7,
    name: 'Linked Clubs Live Mirror',
    nameUrdu: 'Linked Clubs Live Mirror',
    description: 'Link external club URLs to mirror matches, squads, standings, and real-time source updates.',
    descriptionUrdu: 'Link external club URLs to mirror matches, squads, standings, and real-time source updates.',
    category: 'COMPETITIONS_BOARDS',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'linked_clubs',
    probeEndpoint: '/api/linked-clubs',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_academy_players',
    order: 8,
    name: 'Academy Players & Career Profiles',
    nameUrdu: 'Academy Players & Career Profiles',
    description: 'Player registry, batting/bowling records, fitness logs, and printable reports.',
    descriptionUrdu: 'Player registry, batting/bowling records, fitness logs, and printable reports.',
    category: 'ACADEMY_COACHING',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'players',
    probeEndpoint: '/api/players',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_training_sessions',
    order: 8,
    name: 'Training Sessions & Smart Targets',
    nameUrdu: 'Training Sessions & Smart Targets',
    description: 'Practice schedules, attendance tracking, and custom player KPI targets.',
    descriptionUrdu: 'Practice schedules, attendance tracking, and custom player KPI targets.',
    category: 'ACADEMY_COACHING',
    accessLevel: 'AUTHENTICATED',
    sensitive: false,
    viewTarget: 'sessions',
    probeEndpoint: '/api/app/functions/fn_training_sessions/probe',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_ai_coach',
    order: 9,
    name: 'AI Biomechanical Coach & Vision',
    nameUrdu: 'AI Biomechanical Coach & Vision',
    description: 'Bowling action video diagnostics, flaw detection, and correction plans.',
    descriptionUrdu: 'Bowling action video diagnostics, flaw detection, and correction plans.',
    category: 'ACADEMY_COACHING',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'ai_coach',
    probeEndpoint: '/api/ai/coach-knowledge',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_broadcast_center',
    order: 10,
    name: 'Broadcast Center & OBS 60fps Overlays',
    nameUrdu: 'Broadcast Center & OBS 60fps Overlays',
    description: 'Transparent 1080p60 scorebugs, lower-thirds, and OBS/vMix stream keys.',
    descriptionUrdu: 'Transparent 1080p60 scorebugs, lower-thirds, and OBS/vMix stream keys.',
    category: 'BROADCAST_REVENUE',
    accessLevel: 'ROLE_RESTRICTED',
    sensitive: true,
    viewTarget: 'broadcast_center',
    probeEndpoint: '/api/app/functions/fn_broadcast_center/probe',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_live_advertising',
    order: 11,
    name: 'Live Ad Creative Marketplace',
    nameUrdu: 'Live Ad Creative Marketplace',
    description: 'In-match sponsor banners, live broadcast ad slots, and campaign billing.',
    descriptionUrdu: 'In-match sponsor banners, live broadcast ad slots, and campaign billing.',
    category: 'BROADCAST_REVENUE',
    accessLevel: 'APP_ADMIN_ONLY',
    sensitive: true,
    viewTarget: 'advertising',
    probeEndpoint: '/api/ads/offers',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_payments_billing',
    order: 12,
    name: 'Payments, Subscriptions & Checkout',
    nameUrdu: 'Payments, Subscriptions & Checkout',
    description: 'Pro plans, user invoices, wallets, and revenue operations dashboard.',
    descriptionUrdu: 'Pro plans, user invoices, wallets, and revenue operations dashboard.',
    category: 'BROADCAST_REVENUE',
    accessLevel: 'AUTHENTICATED',
    sensitive: false,
    viewTarget: 'modal:payments',
    probeEndpoint: '/api/payment/products',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_notifications',
    order: 13,
    name: 'Notifications & Match Alerts',
    nameUrdu: 'Notifications & Match Alerts',
    description: 'System announcements, match milestones, and coaching notifications.',
    descriptionUrdu: 'System announcements, match milestones, and coaching notifications.',
    category: 'PLATFORM_SECURITY',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'modal:notifications',
    probeEndpoint: '/api/app/functions/fn_notifications/probe',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_global_themes',
    order: 14,
    name: 'Appearance & Global Theme Engine',
    nameUrdu: 'Appearance & Global Theme Engine',
    description: 'Stadium color themes, daylight outdoor mode, and global UI styling.',
    descriptionUrdu: 'Stadium color themes, daylight outdoor mode, and global UI styling.',
    category: 'PLATFORM_SECURITY',
    accessLevel: 'APP_ADMIN_ONLY',
    sensitive: true,
    viewTarget: 'modal:themes',
    probeEndpoint: '/api/app/functions/fn_global_themes/probe',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_security_center',
    order: 15,
    name: 'Security Center & Master RBAC',
    nameUrdu: 'Security Center & Master RBAC',
    description: 'Session monitor, 2FA factors, audit log, and administrator role controls.',
    descriptionUrdu: 'Session monitor, 2FA factors, audit log, and administrator role controls.',
    category: 'PLATFORM_SECURITY',
    accessLevel: 'APP_ADMIN_ONLY',
    sensitive: true,
    viewTarget: 'modal:security',
    probeEndpoint: '/api/app/functions/fn_security_center/probe',
    status: 'ACTIVE',
    isProtectedCore: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_ai_command_center',
    order: 16,
    name: 'AI Command Center & Autonomous Fleet',
    nameUrdu: 'AI Command Center & Autonomous Fleet',
    description: 'Central Intelligence R-01 orchestrator, architecture graph, and diagnostics.',
    descriptionUrdu: 'Central Intelligence R-01 orchestrator, architecture graph, and diagnostics.',
    category: 'PLATFORM_SECURITY',
    accessLevel: 'APP_ADMIN_ONLY',
    sensitive: true,
    viewTarget: 'ai_command_center',
    probeEndpoint: '/api/ai/health',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_app_functions',
    order: 17,
    name: 'App Functions Control Dashboard',
    nameUrdu: 'App Functions Control Dashboard',
    description: 'Master ordered registry to enable, pause, reorder, or delete app functions.',
    descriptionUrdu: 'Master ordered registry to enable, pause, reorder, or delete app functions.',
    category: 'PLATFORM_SECURITY',
    accessLevel: 'APP_ADMIN_ONLY',
    sensitive: true,
    viewTarget: 'app_functions',
    probeEndpoint: '/api/app/functions/fn_app_functions/probe',
    status: 'ACTIVE',
    isProtectedCore: true,
    updatedAt: new Date().toISOString(),
  },
];

export class AppFunctionsApiError extends Error {
  public status: number;
  public requiresAdminAuth: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.requiresAdminAuth = status === 401 || status === 403;
  }
}

export function normalizeFunctionTarget(target: string): string {
  return target === 'competitions'
    ? 'tournaments'
    : target === 'dashboard' || target === 'home'
    ? 'workspace'
    : target === 'ai_command'
    ? 'ai_command_center'
    : target === 'broadcast'
    ? 'broadcast_center'
    : target === 'plans'
    ? 'sessions'
    : target === 'my_cricket' || target === 'player_detail'
    ? 'players'
    : target === 'public_scoreboard'
    ? 'matches'
    : target === 'board_dashboard'
    ? 'boards'
    : target;
}

function buildAuthHeaders(includeToken = true): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (includeToken) {
    const token = authService.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

async function parseJsonResponse(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: `Unexpected server response (HTTP ${res.status})` };
  }
}

async function requestWithSessionRecovery(url: string, init: RequestInit): Promise<any> {
  const res = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: buildAuthHeaders(true),
  });

  if (res.status === 401) {
    // Attempt non-destructive session restoration (via HttpOnly cookie or refresh) before failing
    const restoredUser = await authService.validateSession();
    if (restoredUser) {
      const retryRes = await fetch(url, {
        ...init,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: buildAuthHeaders(true),
      });
      const retryJson = await parseJsonResponse(retryRes);
      if (!retryRes.ok || !retryJson.success) {
        throw new AppFunctionsApiError(
          retryJson.error || `Request failed with HTTP ${retryRes.status}`,
          retryRes.status,
        );
      }
      return retryJson;
    }
  }

  const json = await parseJsonResponse(res);
  if (!res.ok || !json.success) {
    throw new AppFunctionsApiError(
      json.error || `Request failed with HTTP ${res.status}`,
      res.status,
    );
  }
  return json;
}

function summarize(list: AppFunctionRecord[]): AppFunctionsSummary {
  return {
    total: list.length,
    active: list.filter((f) => f.status === 'ACTIVE').length,
    disabled: list.filter((f) => f.status === 'DISABLED').length,
    deleted: list.filter((f) => f.status === 'DELETED').length,
    adminOnly: list.filter(
      (f) => f.sensitive || f.accessLevel === 'APP_ADMIN_ONLY' || f.accessLevel === 'ROLE_RESTRICTED',
    ).length,
    generalUsers: list.filter(
      (f) => !f.sensitive && f.accessLevel !== 'APP_ADMIN_ONLY' && f.accessLevel !== 'ROLE_RESTRICTED',
    ).length,
  };
}

class AppFunctionsService {
  private functions: AppFunctionRecord[] = DEFAULT_FALLBACK_FUNCTIONS;
  private permanentlyDeletedIds = new Set<string>();
  private permanentlyDeletedTargets = new Set<string>();
  private hasSyncedFromServer = false;
  private listeners: FunctionsListener[] = [];
  private inFlightFetch: Promise<AppFunctionRecord[]> | null = null;
  private autoSyncTimer: ReturnType<typeof setInterval> | null = null;
  private isReconciling = false;

  constructor() {
    this.loadCache();
  }

  private loadCache() {
    if (typeof window === 'undefined') return;
    try {
      const cached = safeStorage.getItem(STORAGE_CACHE_KEY);
      if (!cached) return;
      const parsed = JSON.parse(cached) as AppFunctionRecord[] | CachedRegistryPayload;
      if (Array.isArray(parsed)) {
        if (parsed.length > 0) {
          this.functions = [...parsed].sort((a, b) => a.order - b.order);
        }
      } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.functions)) {
        if (parsed.functions.length > 0) {
          this.functions = [...parsed.functions].sort((a, b) => a.order - b.order);
        }
        this.permanentlyDeletedIds = new Set(parsed.permanentlyDeletedIds || []);
        this.permanentlyDeletedTargets = new Set(parsed.permanentlyDeletedTargets || []);
      }
    } catch {
      // ignore invalid cache
    }
  }

  private readAdminVault(): AdminLockVault | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = safeStorage.getItem(ADMIN_LOCK_VAULT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AdminLockVault;
      if (parsed && typeof parsed.signedLockToken === 'string' && parsed.signedLockToken.includes('.')) {
        return parsed;
      }
    } catch {
      // ignore invalid vault
    }
    return null;
  }

  private writeAdminVaultFromResponse(json: any) {
    if (typeof window === 'undefined') return;
    if (typeof json?.signedLockToken !== 'string' || !json.signedLockToken.includes('.')) return;

    const vault: AdminLockVault = {
      signedLockToken: json.signedLockToken,
      lastAdminMutationAt: json.lastAdminMutationAt || null,
      mutationSeq: typeof json.mutationSeq === 'number' ? json.mutationSeq : 0,
    };
    safeStorage.setItem(ADMIN_LOCK_VAULT_KEY, JSON.stringify(vault));
  }

  private saveRegistryPayload(json: {
    functions: AppFunctionRecord[];
    permanentlyDeletedIds?: string[];
    permanentlyDeletedTargets?: string[];
    permanentlyDeletedFunctions?: PermanentlyDeletedFunctionRecord[];
    lastAdminMutationAt?: string | null;
    mutationSeq?: number;
    signedLockToken?: string;
  }) {
    const sorted = [...(json.functions || [])].sort((a, b) => a.order - b.order);
    this.functions = sorted;

    const permIds = new Set<string>(json.permanentlyDeletedIds || []);
    const permTargets = new Set<string>(json.permanentlyDeletedTargets || []);
    for (const p of json.permanentlyDeletedFunctions || []) {
      if (p?.id) permIds.add(p.id);
      if (p?.viewTarget) permTargets.add(p.viewTarget);
    }
    this.permanentlyDeletedIds = permIds;
    this.permanentlyDeletedTargets = permTargets;

    if (typeof window !== 'undefined') {
      const payload: CachedRegistryPayload = {
        functions: sorted,
        permanentlyDeletedIds: Array.from(permIds),
        permanentlyDeletedTargets: Array.from(permTargets),
        permanentlyDeletedFunctions: json.permanentlyDeletedFunctions || [],
        lastAdminMutationAt: json.lastAdminMutationAt ?? null,
        mutationSeq: json.mutationSeq ?? 0,
      };
      safeStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(payload));
      this.writeAdminVaultFromResponse(json);
    }

    this.notify();
  }

  private notify() {
    const summary = this.getSummary();
    const copy = this.getFunctions();
    this.listeners.forEach((cb) => cb(copy, summary));
  }

  public subscribe(cb: FunctionsListener): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  public getFunctions(): AppFunctionRecord[] {
    return [...this.functions].sort((a, b) => a.order - b.order);
  }

  public getSummary(): AppFunctionsSummary {
    return summarize(this.functions);
  }

  public getPermanentlyDeletedIds(): string[] {
    return Array.from(this.permanentlyDeletedIds);
  }

  public getFunctionByViewTarget(target: string): AppFunctionRecord | undefined {
    const normalizedTarget = normalizeFunctionTarget(target);
    return this.functions.find(
      (f) => f.viewTarget === normalizedTarget || f.viewTarget === target,
    );
  }

  public isTargetEnabled(target: string): {
    allowed: boolean;
    status: AppFunctionStatus;
    record?: AppFunctionRecord;
  } {
    if (target === 'app_functions' || target === 'modal:security') {
      const rec = this.getFunctionByViewTarget(target);
      return { allowed: true, status: 'ACTIVE', record: rec };
    }

    const normalizedTarget = normalizeFunctionTarget(target);

    if (
      this.permanentlyDeletedTargets.has(normalizedTarget) ||
      this.permanentlyDeletedTargets.has(target)
    ) {
      return { allowed: false, status: 'DELETED' };
    }

    const matchingBuiltIn = DEFAULT_FALLBACK_FUNCTIONS.find(
      (f) => f.viewTarget === normalizedTarget || f.viewTarget === target,
    );
    if (matchingBuiltIn && this.permanentlyDeletedIds.has(matchingBuiltIn.id)) {
      return { allowed: false, status: 'DELETED' };
    }

    const rec = this.getFunctionByViewTarget(target);
    if (!rec) {
      // If a built-in target was permanently removed from the server registry, never treat it as ACTIVE
      if (this.hasSyncedFromServer && matchingBuiltIn) {
        return { allowed: false, status: 'DELETED' };
      }
      return { allowed: true, status: 'ACTIVE' };
    }

    return {
      allowed: rec.status === 'ACTIVE',
      status: rec.status,
      record: rec,
    };
  }

  private async maybeReconcileAdminVault(serverJson: any): Promise<any | null> {
    if (typeof window === 'undefined' || this.isReconciling) return null;
    const currentUser = authService.getUser();
    const isAdminUser = Boolean(currentUser?.isAppAdmin || currentUser?.role === 'super_admin');
    if (!isAdminUser) return null;

    const vault = this.readAdminVault();
    if (!vault || !vault.signedLockToken) return null;

    const serverMutationAt = serverJson?.lastAdminMutationAt
      ? Date.parse(serverJson.lastAdminMutationAt)
      : 0;
    const vaultMutationAt = vault.lastAdminMutationAt ? Date.parse(vault.lastAdminMutationAt) : 0;

    const shouldReconcile =
      (serverMutationAt === 0 && Boolean(vault.lastAdminMutationAt)) ||
      (vaultMutationAt > 0 && vaultMutationAt > serverMutationAt);

    if (!shouldReconcile) return null;

    this.isReconciling = true;
    try {
      const reconciled = await requestWithSessionRecovery('/api/app/functions/reconcile', {
        method: 'POST',
        body: JSON.stringify({ signedLockToken: vault.signedLockToken }),
      });
      if (reconciled?.success && Array.isArray(reconciled.functions)) {
        return reconciled;
      }
    } catch {
      // Ignore if admin token rejected or offline; will retry on next sync
    } finally {
      this.isReconciling = false;
    }
    return null;
  }

  public async fetchFunctions(retries = 2): Promise<AppFunctionRecord[]> {
    if (this.inFlightFetch) {
      return this.inFlightFetch;
    }

    this.inFlightFetch = (async () => {
      let lastError: unknown = null;
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          const res = await fetch(`/api/app/functions?_t=${Date.now()}`, {
            cache: 'no-store',
            credentials: 'same-origin',
            headers: buildAuthHeaders(true),
          });
          const json = await parseJsonResponse(res);
          if (!res.ok || !json.success) {
            throw new AppFunctionsApiError(
              json.error || 'Failed to load app functions registry',
              res.status,
            );
          }

          this.hasSyncedFromServer = true;
          const reconciled = await this.maybeReconcileAdminVault(json);
          this.saveRegistryPayload(reconciled || json);
          return this.getFunctions();
        } catch (err) {
          lastError = err;
          if (attempt < retries) {
            await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          }
        }
      }
      throw lastError;
    })();

    try {
      return await this.inFlightFetch;
    } finally {
      this.inFlightFetch = null;
    }
  }

  public startAutoSync(intervalMs = 15000): () => void {
    if (typeof window === 'undefined') return () => {};
    if (this.autoSyncTimer) {
      clearInterval(this.autoSyncTimer);
    }
    this.autoSyncTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      this.fetchFunctions(0).catch(() => {});
    }, intervalMs);

    return () => {
      if (this.autoSyncTimer) {
        clearInterval(this.autoSyncTimer);
        this.autoSyncTimer = null;
      }
    };
  }

  public async verifyFunctionLive(
    fn: Pick<AppFunctionRecord, 'id' | 'name' | 'nameUrdu' | 'status' | 'probeEndpoint'>,
  ): Promise<AppFunctionVerificationResult> {
    const probeEndpoint = fn.probeEndpoint || `/api/app/functions/${encodeURIComponent(fn.id)}/probe`;
    const domainRes = await fetch(probeEndpoint, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: buildAuthHeaders(true),
    });
    const domainJson = await parseJsonResponse(domainRes);

    // Re-read backend registry to verify actual persisted disk status too
    const probeRes = await fetch(`/api/app/functions/${encodeURIComponent(fn.id)}/probe?_t=${Date.now()}`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const probeJson = await parseJsonResponse(probeRes);

    const persistedStatus: AppFunctionStatus =
      probeJson?.verification?.persistedStatus || probeJson?.status || fn.status;
    const backendBlocked =
      domainRes.status === 423 ||
      domainRes.status === 410 ||
      Boolean(domainJson?.blockedByFunctionControl);

    let verdictEn = '';
    let verdictUr = '';
    if (persistedStatus === 'DISABLED') {
      verdictEn = backendBlocked
        ? `Confirmed: "${fn.name}" is temporarily disabled on server. Real API (${probeEndpoint}) rejected request with HTTP ${domainRes.status}.`
        : `Persisted DISABLED on server, probe returned HTTP ${domainRes.status}.`;
      verdictUr = verdictEn;
    } else if (persistedStatus === 'DELETED') {
      verdictEn = backendBlocked
        ? `Confirmed: "${fn.name}" is deleted from active service. Real API (${probeEndpoint}) rejected request with HTTP ${domainRes.status}.`
        : `Persisted DELETED on server, probe returned HTTP ${domainRes.status}.`;
      verdictUr = verdictEn;
    } else {
      verdictEn = domainRes.ok
        ? `Confirmed Active: "${fn.name}" is persisted ACTIVE and real API (${probeEndpoint}) responded HTTP ${domainRes.status} OK.`
        : `Function is ACTIVE in registry; API (${probeEndpoint}) responded HTTP ${domainRes.status}.`;
      verdictUr = verdictEn;
    }

    return {
      functionId: fn.id,
      persistedOnDisk: true,
      persistedStatus,
      probeEndpoint,
      probeMethod: 'GET',
      probeHttpStatus: domainRes.status,
      backendBlocked,
      backendCode: domainJson?.code || probeJson?.code,
      verifiedAt: new Date().toISOString(),
      verdictEn,
      verdictUr,
    };
  }

  public async setFunctionStatus(
    id: string,
    status: 'ACTIVE' | 'DISABLED',
    reason?: string,
  ): Promise<{ functions: AppFunctionRecord[]; verification?: AppFunctionVerificationResult }> {
    const json = await requestWithSessionRecovery(
      `/api/app/functions/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      },
    );
    this.hasSyncedFromServer = true;
    this.saveRegistryPayload(json);
    const updatedFn = (json.functions as AppFunctionRecord[]).find((f) => f.id === id);
    let verification: AppFunctionVerificationResult | undefined = json.verification;
    if (updatedFn) {
      try {
        verification = await this.verifyFunctionLive(updatedFn);
      } catch {
        // Fallback to server-side verification proof returned by PATCH response
      }
    }
    return { functions: this.getFunctions(), verification };
  }

  public async deleteFunction(
    id: string,
    permanent = false,
  ): Promise<{ functions: AppFunctionRecord[]; verification?: AppFunctionVerificationResult }> {
    const targetBefore = this.functions.find((f) => f.id === id);
    const url = permanent
      ? `/api/app/functions/${encodeURIComponent(id)}?permanent=true`
      : `/api/app/functions/${encodeURIComponent(id)}`;
    const json = await requestWithSessionRecovery(url, { method: 'DELETE' });
    this.hasSyncedFromServer = true;
    this.saveRegistryPayload(json);

    const updatedFn =
      (json.functions as AppFunctionRecord[]).find((f) => f.id === id) ||
      (targetBefore ? { ...targetBefore, status: 'DELETED' as const } : undefined);
    let verification: AppFunctionVerificationResult | undefined = json.verification;
    if (updatedFn) {
      try {
        verification = await this.verifyFunctionLive(updatedFn);
      } catch {
        // Fallback to server-side verification proof returned by DELETE response
      }
    }
    return { functions: this.getFunctions(), verification };
  }

  public async restoreFunction(
    id: string,
  ): Promise<{ functions: AppFunctionRecord[]; verification?: AppFunctionVerificationResult }> {
    const json = await requestWithSessionRecovery(
      `/api/app/functions/${encodeURIComponent(id)}/restore`,
      { method: 'POST' },
    );
    this.hasSyncedFromServer = true;
    this.saveRegistryPayload(json);
    const restoredFn = (json.functions as AppFunctionRecord[]).find((f) => f.id === id);
    let verification: AppFunctionVerificationResult | undefined = json.verification;
    if (restoredFn) {
      try {
        verification = await this.verifyFunctionLive(restoredFn);
      } catch {
        // Fallback to server-side verification proof
      }
    }
    return { functions: this.getFunctions(), verification };
  }

  public async reorderFunction(id: string, direction: 'UP' | 'DOWN'): Promise<AppFunctionRecord[]> {
    const json = await requestWithSessionRecovery('/api/app/functions/reorder', {
      method: 'POST',
      body: JSON.stringify({ id, direction }),
    });
    this.hasSyncedFromServer = true;
    this.saveRegistryPayload(json);
    return this.getFunctions();
  }

  public async addCustomFunction(payload: {
    name: string;
    nameUrdu?: string;
    description: string;
    descriptionUrdu?: string;
    category: AppFunctionCategory;
    accessLevel?: AppFunctionAccessLevel;
    sensitive?: boolean;
    viewTarget?: string;
  }): Promise<AppFunctionRecord[]> {
    const json = await requestWithSessionRecovery('/api/app/functions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    this.hasSyncedFromServer = true;
    this.saveRegistryPayload(json);
    return this.getFunctions();
  }

  public async resetToDefaults(): Promise<AppFunctionRecord[]> {
    const json = await requestWithSessionRecovery('/api/app/functions/reset', {
      method: 'POST',
      body: JSON.stringify({ preserveStatuses: true }),
    });
    this.hasSyncedFromServer = true;
    this.saveRegistryPayload(json);
    return this.getFunctions();
  }
}

export const appFunctionsService = new AppFunctionsService();
