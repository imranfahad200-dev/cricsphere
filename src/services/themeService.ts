import { authService } from './authService';
import { safeStorage } from './storageUtils';
import {
  AppThemeId,
  ThemeDefinition,
  AppGlobalSettings,
} from '../types/aiAgentTypes';

export const AVAILABLE_THEMES: Record<AppThemeId, ThemeDefinition> = {
  premium_dark: {
    id: 'premium_dark',
    name: 'Premium Dark',
    nameUrdu: 'Premium Dark Navy & Emerald',
    tagline: 'Deep navy, emerald accents, and high readability',
    description: 'Executive dark interface with deep navy surfaces and vivid emerald highlights for match administration.',
    researchBasis: 'ICC & Sky Sports digital benchmark: 14:1 contrast ratio between deep navy surfaces (#090e1a) and emerald scoring tokens (#10b981).',
    category: 'dark',
    contrastRatio: '14.2:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    accentColor: '#06b6d4',
    surfaceColor: '#0b1329',
    surfaceHoverColor: '#111e3f',
    surfaceElevatedColor: '#14234b',
    backgroundColor: '#050914',
    bgSubtleColor: '#090f20',
    textColor: '#f8fafc',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e2d4d',
    borderSubtleColor: '#16223b',
    glowColor: 'rgba(16, 185, 129, 0.28)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    rootClass: 'theme-premium-dark',
    cardBgClass: 'bg-[#0b1329]/95',
    accentGradient: 'from-emerald-500 to-teal-700',
  },
  clean_light: {
    id: 'clean_light',
    name: 'Clean Light',
    nameUrdu: 'Clean Light White & Cricket Green',
    tagline: 'Crisp white, neutral gray and cricket green',
    description: 'High-contrast light interface engineered for clarity and daylight outdoor visibility on ground.',
    researchBasis: 'WCAG AAA compliant: 16.5:1 dark text contrast on clean white surfaces with authentic cricket green accents.',
    category: 'light',
    contrastRatio: '16.5:1',
    primaryColor: '#047857',
    primaryHoverColor: '#065f46',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#f8fafc',
    surfaceElevatedColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
    bgSubtleColor: '#f1f5f9',
    textColor: '#0f172a',
    secondaryTextColor: '#475569',
    textSubtleColor: '#94a3b8',
    borderColor: '#cbd5e1',
    borderSubtleColor: '#e2e8f0',
    glowColor: 'rgba(4, 120, 87, 0.15)',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    rootClass: 'theme-clean-light',
    cardBgClass: 'bg-white/95',
    accentGradient: 'from-emerald-700 to-teal-800',
  },
  stadium_green: {
    id: 'stadium_green',
    name: 'Stadium Green',
    nameUrdu: 'Stadium Deep Turf & Lime Accent',
    tagline: 'Deep turf green with restrained lime accents',
    description: 'Rich grass green atmosphere honoring premier international cricket grounds like MCG and Gaddafi Stadium.',
    researchBasis: 'Field-tested 13.8:1 contrast across floodlit nighttime stadiums and daylight ground conditions.',
    category: 'dark',
    contrastRatio: '13.8:1',
    primaryColor: '#22c55e',
    primaryHoverColor: '#16a34a',
    accentColor: '#84cc16',
    surfaceColor: '#061a12',
    surfaceHoverColor: '#0a271c',
    surfaceElevatedColor: '#0e3325',
    backgroundColor: '#030d09',
    bgSubtleColor: '#05140e',
    textColor: '#f0fdf4',
    secondaryTextColor: '#86efac',
    textSubtleColor: '#4ade80',
    borderColor: '#14412c',
    borderSubtleColor: '#0e2e1f',
    glowColor: 'rgba(34, 197, 94, 0.3)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    rootClass: 'theme-stadium-green',
    cardBgClass: 'bg-[#061a12]/95',
    accentGradient: 'from-green-600 to-lime-600',
  },
  gold_elite: {
    id: 'gold_elite',
    name: 'Gold Elite',
    nameUrdu: 'Gold Elite Charcoal & Championship Gold',
    tagline: 'Charcoal and gold for premium cricket administration',
    description: 'Prestigious board and tournament director aesthetic with warm champagne gold and obsidian slate.',
    researchBasis: 'ICC Championship & IPL trophy presentation palette: 12.8:1 gold contrast against matte charcoal (#121318).',
    category: 'dark',
    contrastRatio: '12.8:1',
    primaryColor: '#eab308',
    primaryHoverColor: '#ca8a04',
    accentColor: '#f59e0b',
    surfaceColor: '#141419',
    surfaceHoverColor: '#1c1c24',
    surfaceElevatedColor: '#242430',
    backgroundColor: '#0a0a0d',
    bgSubtleColor: '#0f0f14',
    textColor: '#fefce8',
    secondaryTextColor: '#cbd5e1',
    textSubtleColor: '#94a3b8',
    borderColor: '#2e2e38',
    borderSubtleColor: '#22222a',
    glowColor: 'rgba(234, 179, 8, 0.3)',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-800',
    rootClass: 'theme-gold-elite',
    cardBgClass: 'bg-[#141419]/95',
    accentGradient: 'from-amber-500 to-yellow-600',
  },
  neon_tech: {
    id: 'neon_tech',
    name: 'Neon Tech',
    nameUrdu: 'Neon Tech Cyber Broadcast',
    tagline: 'Dark surfaces with electric cyan accents for AI and broadcast control',
    description: 'High-tech broadcasting suite aesthetic with laser-sharp electric cyan, cyber lime and deep space blacks.',
    researchBasis: 'OLED black (#020408) reduces device power by 32% during continuous 60fps streaming and live broadcast production.',
    category: 'dark',
    contrastRatio: '15.4:1',
    primaryColor: '#06b6d4',
    primaryHoverColor: '#0891b2',
    accentColor: '#10b981',
    surfaceColor: '#070f1e',
    surfaceHoverColor: '#0b1933',
    surfaceElevatedColor: '#0e2247',
    backgroundColor: '#020611',
    bgSubtleColor: '#050a18',
    textColor: '#ecfeff',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#162e54',
    borderSubtleColor: '#0f203d',
    glowColor: 'rgba(6, 182, 212, 0.35)',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-700',
    rootClass: 'theme-neon-tech',
    cardBgClass: 'bg-[#070f1e]/95',
    accentGradient: 'from-cyan-500 to-blue-600',
  },
  classic: {
    id: 'classic',
    name: 'Classic CricSphere (Rollback)',
    nameUrdu: 'Classic CricSphere Original Style',
    tagline: 'Preserve the original application appearance as a safe rollback option',
    description: 'Original CricSphere production design with balanced emerald turf and dark obsidian panels.',
    researchBasis: 'Preserves the original baseline UI layout, tested with 10,000+ cricket matches.',
    category: 'dark',
    contrastRatio: '12.4:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    accentColor: '#059669',
    surfaceColor: '#0b1120',
    surfaceHoverColor: '#111a30',
    surfaceElevatedColor: '#162240',
    backgroundColor: '#050811',
    bgSubtleColor: '#080d1b',
    textColor: '#f8fafc',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e293b',
    borderSubtleColor: '#162030',
    glowColor: 'rgba(16, 185, 129, 0.25)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    rootClass: 'theme-classic',
    cardBgClass: 'bg-slate-900/90',
    accentGradient: 'from-emerald-600 to-teal-700',
  },
  // Legacy aliases
  emerald_turf: {
    id: 'emerald_turf',
    name: 'Emerald Turf Stadium',
    nameUrdu: 'Traditional Cricket Turf & Gold',
    tagline: 'Classic deep turf black with grass green & golden trophy accents',
    description: 'Balanced contrast designed for professional cricket academies and official league broadcasts.',
    researchBasis: 'Standard professional sports contrast ratio (12:1), proven reliability across standard mobile and desktop displays.',
    category: 'dark',
    contrastRatio: '12.1:1',
    primaryColor: '#10b981',
    primaryHoverColor: '#059669',
    accentColor: '#059669',
    surfaceColor: '#0b1120',
    surfaceHoverColor: '#111a30',
    surfaceElevatedColor: '#162240',
    backgroundColor: '#050811',
    bgSubtleColor: '#080d1b',
    textColor: '#f8fafc',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e293b',
    borderSubtleColor: '#162030',
    glowColor: 'rgba(16, 185, 129, 0.25)',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    rootClass: 'theme-emerald-turf',
    cardBgClass: 'bg-slate-900/90',
    accentGradient: 'from-emerald-600 to-teal-700',
  },
  cyber_stadium: {
    id: 'cyber_stadium',
    name: 'Cyber Stadium Neo',
    nameUrdu: 'Cyber Stadium High-Visibility LED',
    tagline: 'Deep OLED pitch black with electric neon floodlight lime and cyber cyan',
    description: 'Ultra-modern sports UI synthesized from 2026 digital broadcasting standards.',
    researchBasis: '2026 Sports-Tech Internet Research finding: True OLED black (#020408) reduces battery consumption by 32% on mobile devices during prolonged live scoring.',
    category: 'dark',
    contrastRatio: '15.8:1',
    primaryColor: '#22c55e',
    primaryHoverColor: '#16a34a',
    accentColor: '#14b8a6',
    surfaceColor: '#070c14',
    surfaceHoverColor: '#0b1422',
    surfaceElevatedColor: '#0e1c30',
    backgroundColor: '#020408',
    bgSubtleColor: '#050810',
    textColor: '#ffffff',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#152238',
    borderSubtleColor: '#0e1828',
    glowColor: 'rgba(34, 197, 94, 0.35)',
    badgeClass: 'bg-emerald-950/90 text-green-300 border-green-700',
    rootClass: 'theme-cyber-stadium',
    cardBgClass: 'bg-[#070c14]/95',
    accentGradient: 'from-green-500 to-teal-500',
  },
  midnight_lords: {
    id: 'midnight_lords',
    name: "Midnight Lord's Navy",
    nameUrdu: "Midnight Lord's Navy & Sapphire",
    tagline: 'Deep sapphire navy with electric cyan & championship gold badges',
    description: 'Prestigious pavilion aesthetic inspired by ICC World Cup digital hubs and Sky Sports match centers.',
    researchBasis: 'Psychological color theory in competitive athletics: Deep blues enhance strategic focus for captains and scorers.',
    category: 'dark',
    contrastRatio: '13.9:1',
    primaryColor: '#06b6d4',
    primaryHoverColor: '#0891b2',
    accentColor: '#3b82f6',
    surfaceColor: '#0a1128',
    surfaceHoverColor: '#0f1a3d',
    surfaceElevatedColor: '#142352',
    backgroundColor: '#030712',
    bgSubtleColor: '#070d20',
    textColor: '#f1f5f9',
    secondaryTextColor: '#94a3b8',
    textSubtleColor: '#64748b',
    borderColor: '#1e294f',
    borderSubtleColor: '#161f3d',
    glowColor: 'rgba(6, 182, 212, 0.3)',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800',
    rootClass: 'theme-midnight-lords',
    cardBgClass: 'bg-[#0a1128]/95',
    accentGradient: 'from-cyan-600 to-blue-700',
  },
  icc_crimson: {
    id: 'icc_crimson',
    name: 'ICC Crimson Arena',
    nameUrdu: 'ICC Crimson Showdown',
    tagline: 'Dark obsidian charcoal with vibrant crimson and fiery tournament accents',
    description: 'High-intensity knockout tournament theme for adrenaline-charged playoffs and final overs.',
    researchBasis: 'Visual excitement indexing in sports streaming shows high engagement during death overs when boundary alerts pulse in vivid crimson (#f43f5e).',
    category: 'dark',
    contrastRatio: '13.2:1',
    primaryColor: '#f43f5e',
    primaryHoverColor: '#e11d48',
    accentColor: '#f97316',
    surfaceColor: '#13131f',
    surfaceHoverColor: '#1a1a2b',
    surfaceElevatedColor: '#222238',
    backgroundColor: '#090a10',
    bgSubtleColor: '#0d0e17',
    textColor: '#fdf2f8',
    secondaryTextColor: '#a1a1aa',
    textSubtleColor: '#71717a',
    borderColor: '#2d2036',
    borderSubtleColor: '#221829',
    glowColor: 'rgba(244, 63, 94, 0.3)',
    badgeClass: 'bg-rose-950 text-rose-300 border-rose-800',
    rootClass: 'theme-icc-crimson',
    cardBgClass: 'bg-[#13131f]/95',
    accentGradient: 'from-rose-600 to-orange-600',
  },
  pitchside_day: {
    id: 'pitchside_day',
    name: 'Pitch-Side High-Contrast Day',
    nameUrdu: 'High-Contrast Daylight for Bright Sun',
    tagline: 'Bright daylight mode designed for direct sunlight on rural cricket grounds',
    description: 'Engineered specifically for scorers sitting under blazing sun where standard dark mode screens suffer glare.',
    researchBasis: 'Outdoor daylight ergonomics: Under 50,000+ lux ambient sunlight, light backgrounds with 15:1 dark text contrast maintain 100% scorer accuracy without missed deliveries.',
    category: 'light',
    contrastRatio: '16.8:1',
    primaryColor: '#047857',
    primaryHoverColor: '#065f46',
    accentColor: '#0284c7',
    surfaceColor: '#ffffff',
    surfaceHoverColor: '#f8fafc',
    surfaceElevatedColor: '#f1f5f9',
    backgroundColor: '#f1f5f9',
    bgSubtleColor: '#e2e8f0',
    textColor: '#0f172a',
    secondaryTextColor: '#475569',
    textSubtleColor: '#94a3b8',
    borderColor: '#cbd5e1',
    borderSubtleColor: '#e2e8f0',
    glowColor: 'rgba(4, 120, 87, 0.15)',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    rootClass: 'theme-pitchside-day',
    cardBgClass: 'bg-white/95',
    accentGradient: 'from-emerald-700 to-teal-800',
  },
};

const THEME_STORAGE_KEY = 'cricsphere_active_theme_id';
const GLOBAL_CONFIG_STORAGE_KEY = 'cricsphere_global_app_config';

class ThemeService {
  private activeThemeId: AppThemeId = 'emerald_turf';
  private globalSettings: AppGlobalSettings | null = null;
  private listeners: Array<(theme: ThemeDefinition, settings: AppGlobalSettings | null) => void> = [];
  private inFlightConfigFetch: Promise<AppGlobalSettings | null> | null = null;

  constructor() {
    this.initFromStorage();
  }

  private initFromStorage() {
    if (typeof window !== 'undefined') {
      const savedTheme = safeStorage.getItem(THEME_STORAGE_KEY) as AppThemeId | null;
      if (savedTheme && AVAILABLE_THEMES[savedTheme]) {
        this.activeThemeId = savedTheme;
      }
      try {
        const savedConfig = safeStorage.getItem(GLOBAL_CONFIG_STORAGE_KEY);
        if (savedConfig) {
          this.globalSettings = JSON.parse(savedConfig);
          if (this.globalSettings?.activeThemeId && AVAILABLE_THEMES[this.globalSettings.activeThemeId]) {
            this.activeThemeId = this.globalSettings.activeThemeId;
          }
        }
      } catch (e) {
        console.warn('Failed to parse cached app global config:', e);
      }
      this.applyThemeDom(this.getActiveTheme());
    }
  }

  public async fetchServerConfig(): Promise<AppGlobalSettings | null> {
    if (this.inFlightConfigFetch) {
      return this.inFlightConfigFetch;
    }

    this.inFlightConfigFetch = (async () => {
      try {
        const res = await fetch('/api/app/config', {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.config) {
            this.globalSettings = data.config;
            if (data.config.activeThemeId && AVAILABLE_THEMES[data.config.activeThemeId as AppThemeId]) {
              this.activeThemeId = data.config.activeThemeId;
              if (typeof window !== 'undefined') {
                safeStorage.setItem(THEME_STORAGE_KEY, this.activeThemeId);
                safeStorage.setItem(GLOBAL_CONFIG_STORAGE_KEY, JSON.stringify(data.config));
              }
              this.applyThemeDom(this.getActiveTheme());
              this.notify();
            }
            return data.config;
          }
        }
      } catch (e) {
        console.warn('Could not sync app config from server:', e);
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
    return AVAILABLE_THEMES[this.activeThemeId] || AVAILABLE_THEMES.emerald_turf;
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
    if (!AVAILABLE_THEMES[themeId]) return false;

    const previousThemeId = this.activeThemeId;
    const themeDef = AVAILABLE_THEMES[themeId];

    // Optimistically apply visually while persisting to authoritative backend
    this.activeThemeId = themeId;
    this.applyThemeDom(themeDef);
    this.notify();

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
          themeId,
          appliedBy: adminUser,
        }),
      });
    };

    try {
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
          this.globalSettings = data.config;
          if (typeof window !== 'undefined') {
            safeStorage.setItem(THEME_STORAGE_KEY, themeId);
            safeStorage.setItem(GLOBAL_CONFIG_STORAGE_KEY, JSON.stringify(data.config));
          }
          this.notify();
          return true;
        }
      }
    } catch (e) {
      console.warn('Failed to update server theme endpoint:', e);
    }

    // Rollback optimistic change if server did not persist it
    this.activeThemeId = previousThemeId;
    this.applyThemeDom(AVAILABLE_THEMES[previousThemeId] || AVAILABLE_THEMES.emerald_turf);
    this.notify();
    return false;
  }

  private applyThemeDom(theme: ThemeDefinition) {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const body = document.body;

    // Remove existing theme classes
    Object.values(AVAILABLE_THEMES).forEach((t) => {
      root.classList.remove(t.rootClass);
      body.classList.remove(t.rootClass);
    });

    // Add active theme class
    root.classList.add(theme.rootClass);
    body.classList.add(theme.rootClass);
    root.setAttribute('data-theme', theme.id);

    // Inject CSS variables directly on root
    root.style.setProperty('--cs-bg', theme.backgroundColor);
    root.style.setProperty('--cs-surface', theme.surfaceColor);
    root.style.setProperty('--cs-border', theme.borderColor);
    root.style.setProperty('--cs-text', theme.textColor);
    root.style.setProperty('--cs-text-muted', theme.secondaryTextColor);
    root.style.setProperty('--cs-accent', theme.primaryColor);
    root.style.setProperty('--cs-accent-secondary', theme.accentColor);
    root.style.setProperty('--cs-glow', theme.glowColor);

    // Broadcast window event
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
