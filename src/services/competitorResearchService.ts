import { authService } from './authService';

export interface CompetitorEvidence {
  competitorApp: 'CricHeroes' | 'CricHQ' | 'Chauka' | 'NV Play' | 'PitchVision';
  market: string;
  evidenceUrl: string;
  observationDate: string;
  sourceType: 'OFFICIAL_STORE_LISTING' | 'DEVELOPER_DOCS' | 'PUBLIC_SPEC';
  publicFeatureDescription: string;
}

export type FeatureParityStatus =
  | 'IMPLEMENTED_AND_VERIFIED'
  | 'IMPLEMENTED_BUT_INCOMPLETE'
  | 'MISSING'
  | 'NEEDS_VERIFICATION'
  | 'NOT_RELEVANT';

export interface FeatureParityItem {
  featureId: string;
  category: 'SCORING' | 'TOURNAMENTS' | 'BROADCAST' | 'COACHING_AI' | 'OFFLINE_SYNC' | 'MONETIZATION' | 'SECURITY';
  name: string;
  description: string;
  competitors: CompetitorEvidence[];
  cricsphereModule: string;
  status: FeatureParityStatus;
  gapSeverity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  userBenefit: string;
  dependencies: string[];
  effort: 'SMALL' | 'MEDIUM' | 'LARGE';
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  acceptanceCriteria: string[];
  testPlan: string;
  updatedAt: string;
}

export interface CompetitorCapabilities {
  scoring: string;
  tournamentsAndLeagues: string;
  teamAndPlayers: string;
  statisticsAndAnalytics: string;
  broadcastAndStreaming: string;
  coachingAndVision: string;
  offlineAndSync: string;
}

export interface CompetitorProfile {
  name: string;
  officialUrl: string;
  googlePlayUrl?: string;
  developer?: string;
  rating?: number | string;
  reviewCount?: string;
  lastUpdated?: string;
  market: string;
  observationDate: string;
  supportedFormats: string[];
  keyFeaturesObserved: string[];
  capabilities: CompetitorCapabilities;
  recentChangesAndPainPoints: string[];
  cricsphereParityPercentage: number;
  isEstimate: boolean;
  scoringFormula: string;
  unverifiedClaims: string[];
  evidenceSnippet: string;
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CompetitorResearchRun {
  runId: string;
  timestamp: string;
  initiatedBy: string;
  targetRegion: string;
  competitorsResearched: CompetitorProfile[];
  topGapIdentified: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'FAILED';
  notes: string;
  lastFreshnessCheck?: string;
  deduplicatedCount?: number;
}

class CompetitorResearchService {
  private static instance: CompetitorResearchService;

  private constructor() {}

  public static getInstance(): CompetitorResearchService {
    if (!CompetitorResearchService.instance) {
      CompetitorResearchService.instance = new CompetitorResearchService();
    }
    return CompetitorResearchService.instance;
  }

  public async getParityMatrix(): Promise<{
    matrix: FeatureParityItem[];
    latestRun: CompetitorResearchRun | null;
  }> {
    try {
      const token = authService.getToken();
      const res = await fetch('/api/ai/competitors/matrix', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return {
        matrix: data.matrix || [],
        latestRun: data.latestRun || null,
      };
    } catch {
      return { matrix: [], latestRun: null };
    }
  }

  public async getResearchRuns(): Promise<CompetitorResearchRun[]> {
    try {
      const token = authService.getToken();
      const res = await fetch('/api/ai/competitors/research/runs', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.runs || [];
    } catch {
      return [];
    }
  }

  public async triggerResearchNow(): Promise<CompetitorResearchRun> {
    const token = authService.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/ai/competitors/research/run-now', {
      method: 'POST',
      headers,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to trigger research: ${res.statusText}`);
    }

    const data = await res.json();
    return data.run;
  }

  public async runSelfImprovementCycle(): Promise<any> {
    const token = authService.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/ai/self-improvement/run-cycle', {
      method: 'POST',
      headers,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Cycle failed: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.result;
  }

  public async getSelfImprovementStatus(): Promise<{
    state: any;
    tasks: any[];
    recentKnowledge: any[];
  }> {
    try {
      const token = authService.getToken();
      const res = await fetch('/api/ai/self-improvement/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return {
        state: data.state || null,
        tasks: data.tasks || [],
        recentKnowledge: data.recentKnowledge || [],
      };
    } catch {
      return { state: null, tasks: [], recentKnowledge: [] };
    }
  }

  public async getImprovementTasks(): Promise<any[]> {
    try {
      const token = authService.getToken();
      const res = await fetch('/api/ai/self-improvement/tasks', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data.tasks || [];
    } catch {
      return [];
    }
  }

  /**
   * Phase 5: Autonomous Continuous Operations & Scheduler API
   */
  public async getSchedulerStatus(): Promise<any> {
    try {
      const token = authService.getToken();
      const res = await fetch('/api/ai/scheduler/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return data;
    } catch {
      return null;
    }
  }

  public async updateSchedulerConfig(updates: any): Promise<any> {
    const token = authService.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/ai/scheduler/config', {
      method: 'POST',
      headers,
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data.config;
  }

  public async triggerSchedulerNow(source: 'ADMIN_MANUAL' | 'EXTERNAL_CRON_TRIGGER' = 'ADMIN_MANUAL'): Promise<any> {
    const token = authService.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/ai/scheduler/trigger', {
      method: 'POST',
      headers,
      body: JSON.stringify({ source }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data.report;
  }
}

export const competitorResearchService = CompetitorResearchService.getInstance();
