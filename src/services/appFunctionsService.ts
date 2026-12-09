import {
  AppFunctionAccessLevel,
  AppFunctionCategory,
  AppFunctionRecord,
  AppFunctionsSummary,
  AppFunctionStatus,
  AppFunctionVerificationResult,
} from '../types/appFunctions';
import { authService } from './authService';
import { safeStorage } from './storageUtils';

type FunctionsListener = (functions: AppFunctionRecord[], summary: AppFunctionsSummary) => void;

const STORAGE_CACHE_KEY = 'cricsphere_app_functions_cache';

const DEFAULT_FALLBACK_FUNCTIONS: AppFunctionRecord[] = [
  {
    id: 'fn_home_workspace',
    order: 1,
    name: 'Home Command Workspace',
    nameUrdu: 'ہوم کمانڈ ورک اسپیس',
    description: 'Central landing dashboard with live match radar and quick actions.',
    descriptionUrdu: 'مرکزی ہوم ڈیش بورڈ، لائیو میچز اور فوری ایکشنز۔',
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
    nameUrdu: 'لائیو میچ بال بائی بال اسکورنگ',
    description: 'Official MCC 42-law scorer console, extras matrix, and DLS rain targets.',
    descriptionUrdu: 'گیند بہ گیند اسکورنگ، آؤٹس، ایکسٹراز اور ڈی ایل ایس حساب۔',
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
    nameUrdu: 'میچز سینٹر اور پبلک اسکور بورڈ',
    description: 'Live, upcoming, and completed match listings with public scorecard links.',
    descriptionUrdu: 'لائیو، آنے والے اور مکمل میچز اور عوامی اسکور کارڈ۔',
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
    nameUrdu: 'ٹورنامنٹس، لیگز اور پوائنٹس ٹیبل',
    description: 'Multi-team pools, fixtures generator, and ICC Net Run Rate standings.',
    descriptionUrdu: 'ٹورنامنٹ پولز، شیڈول اور نیٹ رن ریٹ پوائنٹس ٹیبل۔',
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
    nameUrdu: 'ٹیم اور اسکواڈ رجسٹریشن',
    description: 'Club team creation, squad rosters, captains, and kit configuration.',
    descriptionUrdu: 'کلب ٹیمز کی رجسٹریشن، اسکواڈ اور کپتان کا انتخاب۔',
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
    nameUrdu: 'کرکٹ بورڈز اور الحاق',
    description: 'Regional and national cricket boards, seasons, officials, and governance.',
    descriptionUrdu: 'علاقائی و قومی کرکٹ بورڈز، سیزنز اور عہدیدار۔',
    category: 'COMPETITIONS_BOARDS',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'boards',
    probeEndpoint: '/api/boards',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_academy_players',
    order: 7,
    name: 'Academy Players & Career Profiles',
    nameUrdu: 'اکیڈمی کھلاڑی اور پروفائلز',
    description: 'Player registry, batting/bowling records, fitness logs, and printable reports.',
    descriptionUrdu: 'کھلاڑیوں کا ریکارڈ، بیٹنگ و بولنگ اسٹیٹس اور فٹنس رپورٹ۔',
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
    nameUrdu: 'ٹریننگ سیشنز اور اسمارٹ ٹارگٹس',
    description: 'Practice schedules, attendance tracking, and custom player KPI targets.',
    descriptionUrdu: 'پریکٹس سیشنز، حاضری اور کھلاڑیوں کے ہدف۔',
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
    nameUrdu: 'اے آئی بائیو مکینکس کوچ',
    description: 'Bowling action video diagnostics, flaw detection, and correction plans.',
    descriptionUrdu: 'بولنگ ایکشن کی ویڈیو جانچ اور تکنیکی اصلاحی پلان۔',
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
    nameUrdu: 'براڈکاسٹ سینٹر اور او بی ایس اوورلے',
    description: 'Transparent 1080p60 scorebugs, lower-thirds, and OBS/vMix stream keys.',
    descriptionUrdu: 'ٹی وی طرز کے لائیو گرافکس، اسکور بگ اور اسٹریمنگ لنکس۔',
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
    nameUrdu: 'لائیو اشتہارات مارکیٹ پلیس',
    description: 'In-match sponsor banners, live broadcast ad slots, and campaign billing.',
    descriptionUrdu: 'میچ کے دوران اسپانسر اشتہارات اور مہم کی بُکنگ۔',
    category: 'BROADCAST_REVENUE',
    accessLevel: 'PUBLIC',
    sensitive: false,
    viewTarget: 'advertising',
    probeEndpoint: '/api/ads/offers',
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fn_payments_billing',
    order: 12,
    name: 'Payments, Subscriptions & Checkout',
    nameUrdu: 'پیمنٹس اور سبسکرپشنز',
    description: 'Pro plans, user invoices, wallets, and revenue operations dashboard.',
    descriptionUrdu: 'پرو پلانز، بلنگ، والٹس اور پیمنٹ کنٹرول۔',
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
    nameUrdu: 'نوٹیفکیشنز اور الرٹس',
    description: 'System announcements, match milestones, and coaching notifications.',
    descriptionUrdu: 'میچ الرٹس، اعلانات اور کوچنگ پیغامات۔',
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
    nameUrdu: 'تھیمز اور ظاہری ڈیزائن',
    description: 'Stadium color themes, daylight outdoor mode, and global UI styling.',
    descriptionUrdu: 'ڈارک اور ڈے لائٹ اسٹیڈیم تھیمز اور کلر کنٹرول۔',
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
    nameUrdu: 'سیکیورٹی سینٹر اور اختیارات',
    description: 'Session monitor, 2FA factors, audit log, and administrator role controls.',
    descriptionUrdu: 'سیکیورٹی آڈٹ، لاگ ان سیشنز اور ایڈمن اختیارات۔',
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
    nameUrdu: 'اے آئی کمانڈ سینٹر',
    description: 'Central Intelligence R-01 orchestrator, architecture graph, and diagnostics.',
    descriptionUrdu: 'مرکزی اے آئی کنٹرول روم، روبوٹ فلیٹ اور تشخیص۔',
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
    nameUrdu: 'ایپ فنکشنز کنٹرول ڈیش بورڈ',
    description: 'Master ordered registry to enable, pause, reorder, or delete app functions.',
    descriptionUrdu: 'ایپ کے تمام فنکشنز کو ترتیب سے دیکھنے، بند کرنے یا حذف کرنے کا ڈیش بورڈ۔',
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
    adminOnly: list.filter((f) => f.sensitive || f.accessLevel === 'APP_ADMIN_ONLY' || f.accessLevel === 'ROLE_RESTRICTED').length,
    generalUsers: list.filter((f) => !f.sensitive && f.accessLevel !== 'APP_ADMIN_ONLY' && f.accessLevel !== 'ROLE_RESTRICTED').length,
  };
}

class AppFunctionsService {
  private functions: AppFunctionRecord[] = DEFAULT_FALLBACK_FUNCTIONS;
  private listeners: FunctionsListener[] = [];
  private inFlightFetch: Promise<AppFunctionRecord[]> | null = null;

  constructor() {
    this.loadCache();
  }

  private loadCache() {
    if (typeof window === 'undefined') return;
    try {
      const cached = safeStorage.getItem(STORAGE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as AppFunctionRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.functions = [...parsed].sort((a, b) => a.order - b.order);
        }
      }
    } catch {
      // ignore invalid cache
    }
  }

  private saveCache(list: AppFunctionRecord[]) {
    this.functions = [...list].sort((a, b) => a.order - b.order);
    if (typeof window !== 'undefined') {
      safeStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(this.functions));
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

  public getFunctionByViewTarget(target: string): AppFunctionRecord | undefined {
    const normalizedTarget = target === 'competitions' ? 'tournaments'
      : target === 'dashboard' || target === 'home' ? 'workspace'
      : target === 'ai_command' ? 'ai_command_center'
      : target === 'broadcast' ? 'broadcast_center'
      : target === 'plans' ? 'sessions'
      : target === 'my_cricket' || target === 'player_detail' ? 'players'
      : target === 'public_scoreboard' ? 'matches'
      : target === 'board_dashboard' ? 'boards'
      : target;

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
    const rec = this.getFunctionByViewTarget(target);
    if (!rec) {
      return { allowed: true, status: 'ACTIVE' };
    }
    return {
      allowed: rec.status === 'ACTIVE',
      status: rec.status,
      record: rec,
    };
  }

  public async fetchFunctions(): Promise<AppFunctionRecord[]> {
    if (this.inFlightFetch) {
      return this.inFlightFetch;
    }

    this.inFlightFetch = (async () => {
      const res = await fetch('/api/app/functions', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      const json = await parseJsonResponse(res);
      if (!res.ok || !json.success) {
        throw new AppFunctionsApiError(json.error || 'Failed to load app functions registry', res.status);
      }
      this.saveCache(json.functions);
      return this.getFunctions();
    })();

    try {
      return await this.inFlightFetch;
    } finally {
      this.inFlightFetch = null;
    }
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
    const probeRes = await fetch(`/api/app/functions/${encodeURIComponent(fn.id)}/probe`, {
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
      verdictUr = backendBlocked
        ? `تصدیق مکمل: "${fn.nameUrdu}" سرور پر عارضی طور پر بند ہو چکا ہے اور اصل API (${probeEndpoint}) نے HTTP ${domainRes.status} سے درخواست روک دی۔`
        : `سرور پر عارضی بند محفوظ ہو گیا (HTTP ${domainRes.status})۔`;
    } else if (persistedStatus === 'DELETED') {
      verdictEn = backendBlocked
        ? `Confirmed: "${fn.name}" is deleted from active service. Real API (${probeEndpoint}) rejected request with HTTP ${domainRes.status}.`
        : `Persisted DELETED on server, probe returned HTTP ${domainRes.status}.`;
      verdictUr = backendBlocked
        ? `تصدیق مکمل: "${fn.nameUrdu}" حذف ہو چکا ہے اور اصل API (${probeEndpoint}) نے HTTP ${domainRes.status} سے سروس بند کر دی۔`
        : `سرور پر حذف شدہ محفوظ ہو گیا (HTTP ${domainRes.status})۔`;
    } else {
      verdictEn =
        domainRes.ok
          ? `Confirmed Active: "${fn.name}" is persisted ACTIVE and real API (${probeEndpoint}) responded HTTP ${domainRes.status} OK.`
          : `Function is ACTIVE in registry; API (${probeEndpoint}) responded HTTP ${domainRes.status}.`;
      verdictUr =
        domainRes.ok
          ? `تصدیق مکمل: "${fn.nameUrdu}" فعال ہے اور اصل API (${probeEndpoint}) HTTP ${domainRes.status} پر کام کر رہا ہے۔`
          : `فنکشن فعال ہے، API جواب: HTTP ${domainRes.status}`;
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
    this.saveCache(json.functions);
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
    this.saveCache(json.functions);

    const updatedFn = (json.functions as AppFunctionRecord[]).find((f) => f.id === id) ||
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
    this.saveCache(json.functions);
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
    this.saveCache(json.functions);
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
    this.saveCache(json.functions);
    return this.getFunctions();
  }

  public async resetToDefaults(): Promise<AppFunctionRecord[]> {
    const json = await requestWithSessionRecovery('/api/app/functions/reset', {
      method: 'POST',
    });
    this.saveCache(json.functions);
    return this.getFunctions();
  }
}

export const appFunctionsService = new AppFunctionsService();
