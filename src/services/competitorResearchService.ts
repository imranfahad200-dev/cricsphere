import { authService } from './authService';

export interface CompetitorEvidence {
  competitorApp: 'CricHeroes' | 'CricHQ' | 'Chauka' | 'NV Play' | 'PitchVision';
  market: string;
  evidenceUrl: string;
  observationDate: string;
  sourceType: 'OFFICIAL_STORE_LISTING' | 'DEVELOPER_DOCS' | 'PUBLIC_SPEC';
  publicFeatureDescription: string;
}

export interface FeatureParityItem {
  featureId: string;
  category: 'SCORING' | 'TOURNAMENTS' | 'BROADCAST' | 'COACHING_AI' | 'OFFLINE_SYNC' | 'MONETIZATION' | 'SECURITY';
  name: string;
  description: string;
  competitors: CompetitorEvidence[];
  cricsphereModule: string;
  status:
    | 'IMPLEMENTED_AND_VERIFIED'
    | 'PARTIAL'
    | 'MISSING'
    | 'BROKEN'
    | 'UNVERIFIED'
    | 'NOT_APPLICABLE'
    | 'BLOCKED_BY_LICENSE_OR_API';
  gapSeverity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  userBenefit: string;
  dependencies: string[];
  effort: 'SMALL' | 'MEDIUM' | 'LARGE';
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  acceptanceCriteria: string[];
  testPlan: string;
  updatedAt: string;
}

export interface CompetitorProfile {
  name: string;
  officialUrl: string;
  market: string;
  observationDate: string;
  keyFeaturesObserved: string[];
  cricsphereParityPercentage: number;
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
      const res = await fetch('/api/ai/competitors/matrix');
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
      const res = await fetch('/api/ai/competitors/research/runs');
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
}

export const competitorResearchService = CompetitorResearchService.getInstance();
