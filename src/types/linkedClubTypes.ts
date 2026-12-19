export type LinkedClubSourcePlatform =
  | 'CRICSPHERE_REMOTE'
  | 'CRICCLUBS'
  | 'CRICHEROES'
  | 'PLAY_CRICKET'
  | 'JSON_FEED'
  | 'SCHEMA_ORG_SITE'
  | 'EXTERNAL_WEB';

export type LinkedClubSyncStatus = 'SYNCED' | 'SYNCING' | 'UNCHANGED' | 'ERROR';

export interface LinkedClubMatchRecord {
  id: string;
  title: string;
  format?: string;
  status: 'Live' | 'Fixture' | 'Completed' | 'Unknown';
  teamA: string;
  teamB: string;
  scoreA?: string;
  scoreB?: string;
  resultText?: string;
  venue?: string;
  dateText?: string;
  competition?: string;
  tossText?: string;
  playerOfMatch?: string;
  playerOfMatchSummary?: string;
  externalUrl?: string;
}

export interface LinkedClubPlayerRecord {
  id: string;
  name: string;
  role?: string;
  teamName?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  matches?: number;
  innings?: number;
  notOuts?: number;
  runs?: number;
  ballsFaced?: number;
  fours?: number;
  sixes?: number;
  fifties?: number;
  hundreds?: number;
  wickets?: number;
  overs?: string;
  maidens?: number;
  runsConceded?: number;
  average?: number;
  strikeRate?: number;
  bowlingAverage?: number;
  bowlingStrikeRate?: number;
  economy?: number;
  highScore?: string;
  bestBowling?: string;
  twoPlusWickets?: number;
  fivePlusWickets?: number;
  catches?: number;
  caughtBehind?: number;
  stumpings?: number;
  runOuts?: number;
  totalDismissals?: number;
  isWicketKeeper?: boolean;
  jerseyNumber?: string;
  city?: string;
  country?: string;
  photoUrl?: string;
}

export interface LinkedClubTeamRecord {
  id: string;
  name: string;
  shortName?: string;
  division?: string;
  captain?: string;
  playersCount?: number;
  logoUrl?: string;
}

export interface LinkedClubStandingRecord {
  id: string;
  teamName: string;
  competition?: string;
  played?: number;
  won?: number;
  lost?: number;
  tied?: number;
  noResult?: number;
  points?: number;
  nrr?: string;
  position?: number;
}

export interface LinkedClubTeamSummaryStats {
  totalMatches?: number;
  totalWin?: number;
  totalLose?: number;
  totalDraws?: number;
  totalTie?: number;
  totalNoResult?: number;
  totalRuns?: number;
  playerCount?: number;
  followerCount?: number;
  visitCount?: number;
  matchesShown?: number;
  fieldingMatchesCompiled?: number;
}

export interface LinkedClubUpdateEvent {
  id: string;
  timestamp: string;
  category: 'PROFILE' | 'MATCHES' | 'PLAYERS' | 'STANDINGS' | 'TEAMS' | 'SYNC';
  summary: string;
  changedFields: string[];
}

export interface LinkedClubMirror {
  id: string;
  sourceUrl: string;
  resolvedFetchUrl: string;
  normalizedOrigin: string;
  domain: string;
  platform: LinkedClubSourcePlatform;
  clubName: string;
  shortName?: string;
  city?: string;
  country?: string;
  season?: string;
  affiliation?: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  externalClubId?: string;
  syncStatus: LinkedClubSyncStatus;
  syncIntervalSec: number;
  autoSyncEnabled: boolean;
  readOnlyMirror: true;
  contentHash: string;
  etag?: string;
  lastModified?: string;
  lastCheckedAt: string;
  lastUpdatedFromSourceAt: string;
  lastSyncLatencyMs?: number;
  lastError?: string | null;
  linkedByUserId?: string | null;
  counts: {
    matches: number;
    liveMatches: number;
    players: number;
    teams: number;
    standings: number;
  };
  teamStats?: LinkedClubTeamSummaryStats | null;
  matches: LinkedClubMatchRecord[];
  players: LinkedClubPlayerRecord[];
  teams: LinkedClubTeamRecord[];
  standings: LinkedClubStandingRecord[];
  updatesFeed: LinkedClubUpdateEvent[];
  sourceHighlights?: string[];
  diagnosticHint?: string | null;
  discoveredPagesCount?: number;
}

export type LinkedClubWsEvent =
  | {
      type: 'LINKED_CLUBS_INITIAL';
      clubs: LinkedClubMirror[];
      serverTime: string;
    }
  | {
      type: 'LINKED_CLUB_LINKED';
      club: LinkedClubMirror;
      serverTime: string;
    }
  | {
      type: 'LINKED_CLUB_UPDATED';
      club: LinkedClubMirror;
      newUpdates: LinkedClubUpdateEvent[];
      serverTime: string;
    }
  | {
      type: 'LINKED_CLUB_CHECKED';
      club: LinkedClubMirror;
      changed: false;
      serverTime: string;
    }
  | {
      type: 'LINKED_CLUB_ERROR';
      clubId: string;
      error: string;
      club?: LinkedClubMirror;
      serverTime: string;
    }
  | {
      type: 'LINKED_CLUB_REMOVED';
      clubId: string;
      serverTime: string;
    };
