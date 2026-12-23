import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db as firestoreDb } from './firebaseClient';
import { authService } from './authService';
import { safeStorage } from './storageUtils';
import {
  AppThemeId,
  ThemeDefinition,
  AppGlobalSettings,
} from '../types/aiAgentTypes';

export const DEFAULT_THEME_ID: AppThemeId = 'obsidian_arena';

export const AVAILABLE_THEMES: Record<AppThemeId, ThemeDefinition> = {
  obsidian_arena: {
    id: 'obsidian_arena',
    name: 'Obsidian Arena',
    nameUrdu: 'اوبسیڈین ایرینا (جدید ڈارک)',
    tagline: 'Sleek broadcast obsidian with electric mint & sky contrast',
    description:
      'High-contrast dark sports interface built for night scoring, live broadcast hubs, and effortless readability.',
    researchBasis:
      'Balanced deep obsidian surfaces (#070B12) paired with crisp alabaster ink (#F8FAFC) deliver 15.8:1 legibility with zero eye strain.',
    designStyle: 'Broadcast Glass',
    category: 'dark',
    contrastRatio: '15.8:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    primaryTextColor: '#04120c',
    accentColor: '#38bdf8',
    surfaceColor: '#0f1623',
    surfaceHoverColor: '#162033',
    surfaceElevatedColor: '#172133',
    backgroundColor: '#070b12',
    bgSubtleColor: '#0b111d',
    textColor: '#f8fafc',
    secondaryTextColor: '#cbd5e1',
    textSubtleColor: '#94a3b8',
    borderColor: '#253349',
    borderSubtleColor: '#1a2638',
    glowColor: 'rgba(16, 185, 129, 0.16)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    rootClass: 'theme-obsidian-arena',
    cardBgClass: 'bg-[#0f1623]',
    accentGradient: 'from-emerald-500 to-cyan-500',
    radiusCard: '18px',
    radiusControl: '12px',
  },
  crisp_daylight: {
    id: 'crisp_daylight',
    name: 'Crisp Daylight',
    nameUrdu: 'کرسپ ڈے لائٹ (روشن سفید)',
    tagline: 'Pure white paper studio with forest green & ink-black labels',
    description:
      'Ultra-clear daylight interface designed for outdoor cricket grounds and bright screens where dark mode disappears.',
    researchBasis:
      '16.9:1 ink-on-paper contrast ratio (#0F172A on #FFFFFF) with deep forest-green action buttons ensures every tab and label stays sharp under sunlight.',
    designStyle: 'Studio Minimal',
    category: 'light',
    contrastRatio: '16.9:1',
    primaryColor: '#047857',
    primaryHoverColor: '#065f46',
    primaryTextColor: '#ffffff',
    accentColor: '#0369a1',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#f1f5f9',
    surfaceElevatedColor: '#f8fafc',
    backgroundColor: '#eef2f6',
    bgSubtleColor: '#e2e8f0',
    textColor: '#0f172a',
    secondaryTextColor: '#334155',
    textSubtleColor: '#475569',
    borderColor: '#cbd5e1',
    borderSubtleColor: '#dce3ec',
    glowColor: 'rgba(4, 120, 87, 0.08)',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    rootClass: 'theme-crisp-daylight',
    cardBgClass: 'bg-white',
    accentGradient: 'from-emerald-700 to-teal-700',
    radiusCard: '12px',
    radiusControl: '8px',
  },
  lords_pavilion: {
    id: 'lords_pavilion',
    name: 'Pavilion Cream',
    nameUrdu: 'پویلین کریم (کلاسک ورثہ)',
    tagline: 'Warm ivory broadsheet with heritage maroon & espresso ink',
    description:
      'Refined members-club editorial design with warm paper surfaces, crisp hairline frames, and timeless cricket maroon accents.',
    researchBasis:
      'Warm ivory background (#F6F1E7) reduces blue-light glare during long tournament days while preserving 14.9:1 espresso-ink contrast.',
    designStyle: 'Editorial Framed',
    category: 'light',
    contrastRatio: '14.9:1',
    primaryColor: '#881337',
    primaryHoverColor: '#9f1239',
    primaryTextColor: '#fffdf9',
    accentColor: '#14532d',
    surfaceColor: '#fffdf9',
    surfaceHoverColor: '#f4eee2',
    surfaceElevatedColor: '#f7f2e8',
    backgroundColor: '#efe9dc',
    bgSubtleColor: '#e5dccb',
    textColor: '#1c1917',
    secondaryTextColor: '#44403c',
    textSubtleColor: '#57534e',
    borderColor: '#cfc3ae',
    borderSubtleColor: '#dfd6c5',
    glowColor: 'rgba(136, 19, 55, 0.07)',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    rootClass: 'theme-lords-pavilion',
    cardBgClass: 'bg-[#fffdf9]',
    accentGradient: 'from-rose-900 to-red-800',
    radiusCard: '8px',
    radiusControl: '6px',
    fontDisplayStyle: "'Georgia', 'Outfit', serif",
  },
  glacier_sport: {
    id: 'glacier_sport',
    name: 'Glacier Sport',
    nameUrdu: 'گلیشیئر سپورٹ (جدید آئس بلو)',
    tagline: 'Cool airy ice-blue surfaces with electric cobalt & teal tabs',
    description:
      'Fresh modern sports-platform layout featuring frosted white panels, sharp cobalt active navigation, and razor-clean tables.',
    researchBasis:
      'Cool sky canvas (#EBF3FA) separated from crisp white cards creates instant depth hierarchy with 15.6:1 navy-ink legibility.',
    designStyle: 'Athletic Frosted',
    category: 'light',
    contrastRatio: '15.6:1',
    primaryColor: '#1d4ed8',
    primaryHoverColor: '#1e40af',
    primaryTextColor: '#ffffff',
    accentColor: '#0d9488',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#eff6ff',
    surfaceElevatedColor: '#f4f8fc',
    backgroundColor: '#e8f0f8',
    bgSubtleColor: '#d7e5f2',
    textColor: '#0b192c',
    secondaryTextColor: '#243b53',
    textSubtleColor: '#486581',
    borderColor: '#b5cbe0',
    borderSubtleColor: '#cddceb',
    glowColor: 'rgba(29, 78, 216, 0.09)',
    badgeClass: 'bg-blue-50 text-blue-900 border-blue-300',
    rootClass: 'theme-glacier-sport',
    cardBgClass: 'bg-white',
    accentGradient: 'from-blue-700 to-cyan-600',
    radiusCard: '20px',
    radiusControl: '14px',
  },
  royal_championship: {
    id: 'royal_championship',
    name: 'Royal Championship',
    nameUrdu: 'رائل چیمپئن شپ (چارکول و گولڈ)',
    tagline: 'Matte velvet charcoal trimmed in luminous championship gold',
    description:
      'Stately trophy-night theme crafted for cricket boards, leagues, and executive match hubs with unmistakable warmth.',
    researchBasis:
      'High-luminance champagne gold (#F5B301) and warm ivory ink (#FAF7F2) over matte charcoal (#151319) achieve 14.4:1 contrast.',
    designStyle: 'Luxury Framed',
    category: 'dark',
    contrastRatio: '14.4:1',
    primaryColor: '#f5b301',
    primaryHoverColor: '#d99b00',
    primaryTextColor: '#120f08',
    accentColor: '#f59e0b',
    surfaceColor: '#16141b',
    surfaceHoverColor: '#201d27',
    surfaceElevatedColor: '#211e29',
    backgroundColor: '#0b0a0e',
    bgSubtleColor: '#110f15',
    textColor: '#faf7f2',
    secondaryTextColor: '#dcd4c6',
    textSubtleColor: '#b2a898',
    borderColor: '#3a3345',
    borderSubtleColor: '#272230',
    glowColor: 'rgba(245, 179, 1, 0.14)',
    badgeClass: 'bg-amber-950 text-amber-200 border-amber-700',
    rootClass: 'theme-royal-championship',
    cardBgClass: 'bg-[#16141b]',
    accentGradient: 'from-amber-400 to-yellow-500',
    radiusCard: '10px',
    radiusControl: '8px',
  },
  turf_horizon: {
    id: 'turf_horizon',
    name: 'Turf Horizon',
    nameUrdu: 'ٹرف ہورائزن (اسٹیڈیم گرین)',
    tagline: 'Nocturnal stadium turf with floodlight lime & gold accents',
    description:
      'Immersive deep-grass theme honoring iconic floodlit cricket grounds, featuring rounded athletic geometry and mint-white readability.',
    researchBasis:
      'Pure mint-white text (#F0FDF4) and soft sage secondary labels (#CBEAD8) against deep emerald turf (#0A2218) provide 14.8:1 night clarity.',
    designStyle: 'Stadium Curved',
    category: 'dark',
    contrastRatio: '14.8:1',
    primaryColor: '#34d399',
    primaryHoverColor: '#10b981',
    primaryTextColor: '#03150e',
    accentColor: '#fbbf24',
    surfaceColor: '#0a2218',
    surfaceHoverColor: '#103224',
    surfaceElevatedColor: '#113426',
    backgroundColor: '#04120c',
    bgSubtleColor: '#071a12',
    textColor: '#f0fdf4',
    secondaryTextColor: '#cbead8',
    textSubtleColor: '#8fd0ae',
    borderColor: '#1f533e',
    borderSubtleColor: '#143829',
    glowColor: 'rgba(52, 211, 153, 0.18)',
    badgeClass: 'bg-emerald-950 text-emerald-200 border-emerald-600',
    rootClass: 'theme-turf-horizon',
    cardBgClass: 'bg-[#0a2218]',
    accentGradient: 'from-emerald-400 to-lime-400',
    radiusCard: '24px',
    radiusControl: '9999px',
  },
};

export function normalizeThemeId(rawId?: string | null): AppThemeId {
  if (rawId && rawId in AVAILABLE_THEMES) {
    return rawId as AppThemeId;
  }
  return DEFAULT_THEME_ID;
}

const THEME_STORAGE_KEY = 'cricsphere_active_theme_id';
const THEME_EXPLICIT_KEY = 'cricsphere_active_theme_explicit';
const THEME_UPDATED_AT_KEY = 'cricsphere_active_theme_updated_at';
const GLOBAL_CONFIG_STORAGE_KEY = 'cricsphere_global_app_config';

export interface ThemeSyncStatus {
  savedLocally: boolean;
  savedOnServer: boolean;
  savedInCloud: boolean;
}

interface ThemeCandidate {
  themeId: AppThemeId;
  explicit: boolean;
  timestampMs: number;
  config?: AppGlobalSettings;
  source: 'local' | 'server' | 'cloud';
}

function parseTimestampMs(raw: unknown): number {
  if (!raw) return 0;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'object' && raw !== null && typeof (raw as { toMillis?: () => number }).toMillis === 'function') {
    try {
      return (raw as { toMillis: () => number }).toMillis();
    } catch {
      return 0;
    }
  }
  const ms = Date.parse(String(raw));
  return Number.isFinite(ms) ? ms : 0;
}

class ThemeService {
  private activeThemeId: AppThemeId = DEFAULT_THEME_ID;
  private globalSettings: AppGlobalSettings | null = null;
  private listeners: Array<(theme: ThemeDefinition, settings: AppGlobalSettings | null) => void> = [];
  private inFlightConfigFetch: Promise<AppGlobalSettings | null> | null = null;
  private lastSyncStatus: ThemeSyncStatus = { savedLocally: false, savedOnServer: false, savedInCloud: false };

  constructor() {
    this.initFromStorage();
  }

  public getLastSyncStatus(): ThemeSyncStatus {
    return this.lastSyncStatus;
  }

  private getLocalCandidate(): ThemeCandidate | null {
    if (typeof window === 'undefined') return null;
    const savedTheme = safeStorage.getItem(THEME_STORAGE_KEY);
    const isExplicit = safeStorage.getItem(THEME_EXPLICIT_KEY) === '1';
    const tsMs = parseTimestampMs(safeStorage.getItem(THEME_UPDATED_AT_KEY));
    if (savedTheme && savedTheme in AVAILABLE_THEMES) {
      return {
        themeId: savedTheme as AppThemeId,
        explicit: isExplicit,
        timestampMs: tsMs,
        source: 'local',
      };
    }
    if (this.globalSettings?.activeThemeId) {
      const cfgExplicit = Boolean(
        this.globalSettings.isExplicitTheme ||
          this.globalSettings.lastAppliedMutation?.type === 'THEME_CHANGE'
      );
      return {
        themeId: normalizeThemeId(this.globalSettings.activeThemeId),
        explicit: cfgExplicit,
        timestampMs: parseTimestampMs(
          this.globalSettings.themeUpdatedAt ||
            this.globalSettings.lastAppliedMutation?.appliedAtTimestamp ||
            this.globalSettings.lastAppliedMutation?.appliedAt ||
            this.globalSettings.updatedAt
        ),
        config: this.globalSettings,
        source: 'local',
      };
    }
    return null;
  }

  private saveLocalTheme(themeId: AppThemeId, explicit: boolean, updatedAtIso: string, config?: AppGlobalSettings) {
    if (typeof window === 'undefined') return;
    safeStorage.setItem(THEME_STORAGE_KEY, themeId);
    if (explicit) {
      safeStorage.setItem(THEME_EXPLICIT_KEY, '1');
    }
    safeStorage.setItem(THEME_UPDATED_AT_KEY, updatedAtIso);
    if (config) {
      safeStorage.setItem(GLOBAL_CONFIG_STORAGE_KEY, JSON.stringify({ ...config, activeThemeId: themeId }));
    }
  }

  private initFromStorage() {
    if (typeof window !== 'undefined') {
      try {
        const savedConfig = safeStorage.getItem(GLOBAL_CONFIG_STORAGE_KEY);
        if (savedConfig) {
          this.globalSettings = JSON.parse(savedConfig);
        }
      } catch (e) {
        console.warn('Failed to parse cached app global config:', e);
      }
      const savedTheme = safeStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme && savedTheme in AVAILABLE_THEMES) {
        this.activeThemeId = savedTheme as AppThemeId;
      } else if (this.globalSettings?.activeThemeId) {
        this.activeThemeId = normalizeThemeId(this.globalSettings.activeThemeId);
      } else {
        this.activeThemeId = DEFAULT_THEME_ID;
      }
      this.applyThemeDom(this.getActiveTheme());
    }
  }

  private async fetchCloudThemeCandidate(): Promise<ThemeCandidate | null> {
    if (typeof window === 'undefined') return null;
    try {
      const snap = await getDoc(doc(firestoreDb, 'appSettings', 'global'));
      if (!snap.exists()) return null;
      const data = snap.data() as { activeThemeId?: string; updatedAt?: unknown };
      if (!data?.activeThemeId || !(data.activeThemeId in AVAILABLE_THEMES)) return null;
      return {
        themeId: data.activeThemeId as AppThemeId,
        explicit: true,
        timestampMs: parseTimestampMs(data.updatedAt) || 1,
        source: 'cloud',
      };
    } catch {
      return null;
    }
  }

  private async persistCloudTheme(themeId: AppThemeId, updatedBy: string): Promise<boolean> {
    if (typeof window === 'undefined' || !auth.currentUser) return false;
    try {
      const safeBy = String(updatedBy || 'Admin').slice(0, 120);
      await setDoc(
        doc(firestoreDb, 'appSettings', 'global'),
        {
          activeThemeId: themeId,
          updatedBy: safeBy,
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
      return true;
    } catch {
      return false;
    }
  }

  public async fetchServerConfig(): Promise<AppGlobalSettings | null> {
    if (this.inFlightConfigFetch) {
      return this.inFlightConfigFetch;
    }

    this.inFlightConfigFetch = (async () => {
      const candidates: ThemeCandidate[] = [];
      const localCandidate = this.getLocalCandidate();
      if (localCandidate) candidates.push(localCandidate);

      let serverConfig: AppGlobalSettings | null = null;
      try {
        const [serverRes, cloudCandidate] = await Promise.all([
          fetch('/api/app/config', {
            cache: 'no-store',
            credentials: 'same-origin',
            headers: {
              Accept: 'application/json',
              'X-Requested-With': 'XMLHttpRequest',
            },
          }).catch(() => null),
          this.fetchCloudThemeCandidate(),
        ]);

        if (serverRes && serverRes.ok) {
          const data = await serverRes.json();
          if (data.success && data.config) {
            serverConfig = {
              ...data.config,
              activeThemeId: normalizeThemeId(data.config.activeThemeId),
            };
            const serverExplicit = Boolean(
              serverConfig.isExplicitTheme ||
                serverConfig.lastAppliedMutation?.type === 'THEME_CHANGE'
            );
            const serverTs = parseTimestampMs(
              serverConfig.themeUpdatedAt ||
                serverConfig.lastAppliedMutation?.appliedAtTimestamp ||
                serverConfig.lastAppliedMutation?.appliedAt ||
                serverConfig.updatedAt
            );
            candidates.push({
              themeId: serverConfig.activeThemeId,
              explicit: serverExplicit,
              timestampMs: serverExplicit ? serverTs || 1 : 0,
              config: serverConfig,
              source: 'server',
            });
          }
        }

        if (cloudCandidate) {
          candidates.push(cloudCandidate);
        }
      } catch (e) {
        console.warn('Could not sync app config from server:', e);
      }

      // Never let an unmodified default reset overwrite an explicitly saved theme!
      const explicitCandidates = candidates.filter((c) => c.explicit);
      const pool = explicitCandidates.length > 0 ? explicitCandidates : candidates;

      if (pool.length > 0) {
        pool.sort((a, b) => {
          if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
          const rank = { cloud: 3, server: 2, local: 1 };
          return rank[b.source] - rank[a.source];
        });
        const winner = pool[0];
        this.activeThemeId = winner.themeId;
        this.globalSettings = {
          ...(serverConfig || this.globalSettings || { featureFlags: {
            aiBallByBallCommentary: true,
            autoDlsCalculation: true,
            alphaOverlay60fps: true,
            highContrastDayMode: false,
            soundEffects: true,
            hapticFeedback: true,
          }, updatedAt: new Date().toISOString() }),
          activeThemeId: winner.themeId,
          isExplicitTheme: winner.explicit,
          themeUpdatedAt: winner.timestampMs ? new Date(winner.timestampMs).toISOString() : undefined,
        };
        const updatedIso = winner.timestampMs ? new Date(winner.timestampMs).toISOString() : new Date().toISOString();
        this.saveLocalTheme(winner.themeId, winner.explicit, updatedIso, this.globalSettings);
        this.applyThemeDom(this.getActiveTheme());
        this.notify();
      }

      return this.globalSettings;
    })();

    try {
      return await this.inFlightConfigFetch;
    } finally {
      this.inFlightConfigFetch = null;
    }
  }

  public getActiveTheme(): ThemeDefinition {
    return AVAILABLE_THEMES[this.activeThemeId] || AVAILABLE_THEMES[DEFAULT_THEME_ID];
  }

  public getActiveThemeId(): AppThemeId {
    return this.activeThemeId;
  }

  public getAvailableThemes(): ThemeDefinition[] {
    return Object.values(AVAILABLE_THEMES);
  }

  public getGlobalSettings(): AppGlobalSettings | null {
    return this.globalSettings;
  }

  public async applyTheme(
    themeId: AppThemeId,
    adminUser: string = 'CricSphere Administrator'
  ): Promise<boolean> {
    const resolvedId = normalizeThemeId(themeId);
    const themeDef = AVAILABLE_THEMES[resolvedId];
    const nowIso = new Date().toISOString();

    // Immediately lock selected theme as this device's permanent default (NEVER roll back on logout or update!)
    this.activeThemeId = resolvedId;
    this.globalSettings = {
      ...(this.globalSettings || {
        featureFlags: {
          aiBallByBallCommentary: true,
          autoDlsCalculation: true,
          alphaOverlay60fps: true,
          highContrastDayMode: false,
          soundEffects: true,
          hapticFeedback: true,
        },
        updatedAt: nowIso,
      }),
      activeThemeId: resolvedId,
      isExplicitTheme: true,
      themeUpdatedAt: nowIso,
      updatedAt: nowIso,
    };
    this.saveLocalTheme(resolvedId, true, nowIso, this.globalSettings);
    this.applyThemeDom(themeDef);
    this.notify();

    let savedOnServer = false;
    let savedInCloud = false;

    const postThemeUpdate = async (): Promise<Response> => {
      const token = authService.getToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      return fetch('/api/app/config/theme', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers,
        body: JSON.stringify({
          themeId: resolvedId,
          appliedBy: adminUser,
        }),
      });
    };

    try {
      const [serverOutcome, cloudOutcome] = await Promise.all([
        (async () => {
          let res = await postThemeUpdate();
          if (res.status === 401) {
            const restored = await authService.validateSession();
            if (restored) {
              res = await postThemeUpdate();
            }
          }
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.config) {
              this.globalSettings = {
                ...data.config,
                activeThemeId: resolvedId,
                isExplicitTheme: true,
                themeUpdatedAt: data.config.themeUpdatedAt || nowIso,
              };
              this.saveLocalTheme(
                resolvedId,
                true,
                this.globalSettings.themeUpdatedAt || nowIso,
                this.globalSettings
              );
              return true;
            }
          }
          return false;
        })().catch(() => false),
        this.persistCloudTheme(resolvedId, adminUser),
      ]);

      savedOnServer = serverOutcome;
      savedInCloud = cloudOutcome;
    } catch (e) {
      console.warn('Theme persisted locally; remote sync skipped:', e);
    }

    this.lastSyncStatus = { savedLocally: true, savedOnServer, savedInCloud };
    this.notify();
    // Always succeed because the selected theme is permanently saved locally (and synced to server/cloud when authorized)
    return true;
  }

  private applyThemeDom(theme: ThemeDefinition) {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const body = document.body;

    // Remove all known theme classes cleanly (including any legacy ones)
    Array.from(root.classList)
      .filter((c) => c.startsWith('theme-'))
      .forEach((c) => root.classList.remove(c));
    Array.from(body.classList)
      .filter((c) => c.startsWith('theme-'))
      .forEach((c) => body.classList.remove(c));

    // Add active theme class & mode flags
    root.classList.add(theme.rootClass);
    body.classList.add(theme.rootClass);
    root.setAttribute('data-theme', theme.id);
    root.setAttribute('data-theme-mode', theme.category);
    root.style.colorScheme = theme.category;

    // Inject semantic CSS tokens directly on root
    root.style.setProperty('--cs-bg', theme.backgroundColor);
    root.style.setProperty('--cs-surface', theme.surfaceColor);
    root.style.setProperty('--cs-surface-2', theme.surfaceElevatedColor || theme.surfaceHoverColor || theme.surfaceColor);
    root.style.setProperty('--cs-surface-inset', theme.bgSubtleColor || theme.backgroundColor);
    root.style.setProperty('--cs-border', theme.borderColor);
    // Keep per-theme --cs-border-strong defined in CSS (stronger than --cs-border) instead of clobbering it
    root.style.removeProperty('--cs-border-strong');
    root.style.setProperty('--cs-text', theme.textColor);
    root.style.setProperty('--cs-text-secondary', theme.secondaryTextColor);
    root.style.setProperty('--cs-text-muted', theme.textSubtleColor || theme.secondaryTextColor);
    root.style.setProperty('--cs-accent', theme.primaryColor);
    root.style.setProperty('--cs-accent-hover', theme.primaryHoverColor || theme.primaryColor);
    root.style.setProperty('--cs-accent-ink', theme.primaryTextColor || '#ffffff');
    root.style.setProperty('--cs-accent-secondary', theme.accentColor);
    root.style.setProperty('--cs-glow', theme.glowColor);
    root.style.setProperty('--cs-radius-card', theme.radiusCard);
    root.style.setProperty('--cs-radius-control', theme.radiusControl);

    window.dispatchEvent(
      new CustomEvent('cricsphere_theme_changed', {
        detail: { themeId: theme.id, theme },
      })
    );
  }

  public subscribe(cb: (theme: ThemeDefinition, settings: AppGlobalSettings | null) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private notify() {
    const theme = this.getActiveTheme();
    this.listeners.forEach((l) => l(theme, this.globalSettings));
  }
}

export const themeService = new ThemeService();
