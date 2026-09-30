import { BroadcastGraphicType } from './broadcastTypes';

export type AutoGraphicsProfileStatus = 'ACTIVE' | 'INACTIVE' | 'DRAFT';
export type AutoGraphicsScopeType = 'TOURNAMENT' | 'MATCH' | 'BOARD';

export type GraphicTriggerType =
  | 'AFTER_EVERY_OVER'
  | 'END_OF_INNINGS'
  | 'MATCH_START'
  | 'MATCH_RESULT'
  | 'WICKET'
  | 'BOUNDARY_FOUR'
  | 'BOUNDARY_SIX'
  | 'MILESTONE_FIFTY'
  | 'MILESTONE_CENTURY'
  | 'DRINKS_BREAK';

export type GraphicPriorityLevel = 'CRITICAL' | 'HIGH' | 'NORMAL' | 'LOW';

export const GRAPHIC_PRIORITY_VALUES: Record<GraphicPriorityLevel, number> = {
  CRITICAL: 1000,
  HIGH: 750,
  NORMAL: 500,
  LOW: 250,
};

export interface AutoGraphicsSequence {
  sequenceId: string;
  profileId: string;
  triggerType: GraphicTriggerType;
  displayOrder: number;
  graphicType: BroadcastGraphicType;
  graphicId?: string;
  title?: string;
  subtitle?: string;
  duration: number; // in seconds
  delay: number; // in seconds
  enabled: boolean;
  priority: GraphicPriorityLevel | number;
  dataConfig?: {
    performerType?: 'batters' | 'bowlers';
    teamContext?: 'batting' | 'bowling' | 'teamA' | 'teamB';
    sponsorSlot?: string;
    customTitle?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AutoGraphicsProfile {
  profileId: string;
  boardId?: string;
  competitionId?: string;
  tournamentId: string;
  tournamentName?: string;
  name: string;
  description?: string;
  status: AutoGraphicsProfileStatus;
  scopeType: AutoGraphicsScopeType;
  isTournamentDefault?: boolean;
  sequences: AutoGraphicsSequence[];
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  isDeleted?: boolean;
}

export interface MatchGraphicsOverride {
  overrideId: string;
  matchId: string;
  tournamentId: string;
  profileId: string;
  profileName?: string;
  status: 'ACTIVE' | 'INACTIVE';
  customNotes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AutoGraphicsAuditEntry {
  id: string;
  timestamp: string;
  event: GraphicTriggerType | string;
  tournamentId: string;
  tournamentName: string;
  matchId: string;
  matchTitle: string;
  teamId?: string;
  teamName?: string;
  graphicType: BroadcastGraphicType;
  graphicTitle: string;
  playerName?: string;
  tournamentRuns?: number;
  tournamentWickets?: number;
  photoStatus: 'RESOLVED_UNIVERSAL_UPLOAD' | 'RESOLVED_PROFILE' | 'RESOLVED_BOARD' | 'FALLBACK_SILHOUETTE' | 'NOT_APPLICABLE';
  photoUrl?: string;
  status: 'PLAYED' | 'QUEUED' | 'SKIPPED' | 'INTERRUPTED' | 'FAILED';
  priority: number;
  error?: string;
  recoveryAction?: string;
}

export interface LiveQueueState {
  matchId: string;
  isPaused: boolean;
  currentlyPlaying: {
    id: string;
    type: BroadcastGraphicType;
    title: string;
    subtitle?: string;
    priority: number;
    startedAt: number;
    durationSeconds: number;
    data?: Record<string, any>;
  } | null;
  next: {
    id: string;
    type: BroadcastGraphicType;
    title: string;
    subtitle?: string;
    priority: number;
    durationSeconds: number;
    data?: Record<string, any>;
  } | null;
  queue: Array<{
    id: string;
    type: BroadcastGraphicType;
    title: string;
    subtitle?: string;
    priority: number;
    durationSeconds: number;
    status: 'QUEUED' | 'PLAYING' | 'COMPLETED' | 'PAUSED' | 'SKIPPED';
    data?: Record<string, any>;
  }>;
}
