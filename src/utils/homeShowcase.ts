import type {
  BoardCompetition,
  BoardOfficial,
  CricketBoard,
  Player,
  TournamentTeam,
} from '../types';

export interface HomeBoardSlide {
  boardId: string;
  name: string;
  logo?: string;
  country: string;
  region: string;
  city: string;
  registrationNumber: string;
  description?: string;
  teamsCount: number;
  playersCount: number;
  officialsCount: number;
  competitionsCount: number;
}

export interface HomeTopPerformerSlide {
  playerId: string;
  boardId: string;
  boardName: string;
  boardLogo?: string;
  boardLocation: string;
  boardRank: number;
  name: string;
  photoUrl?: string;
  teamName: string;
  primaryRole: string;
  battingStyle: string;
  bowlingStyle: string;
  matches: number;
  runs: number;
  average: number;
  strikeRate: number;
  highestScore: number;
  wickets: number;
  economy: number;
  bestBowling: string;
  overallRating: number;
  performanceScore: number;
}

export interface HomeOfficialSlide {
  officialId: string;
  boardId: string;
  boardName: string;
  boardLogo?: string;
  boardLocation: string;
  boardRank: number;
  hierarchyWeight: number;
  fullName: string;
  photo?: string;
  officialRole: string;
  designation: string;
  bio?: string;
}

const ROLE_RANK_TABLE: Array<{ match: RegExp; weight: number }> = [
  { match: /^(president|patron)/i, weight: 1 },
  { match: /^chairman$/i, weight: 2 },
  { match: /vice\s*president/i, weight: 3 },
  { match: /(chief\s*executive|\bceo\b)/i, weight: 4 },
  { match: /(general\s*secretary|secretary\s*general)/i, weight: 5 },
  { match: /(competition\s*director|head\s*of\s*cricket|director\s*of\s*cricket)/i, weight: 6 },
  { match: /(finance\s*secretary|treasurer)/i, weight: 7 },
  { match: /^chairman\s+.+/i, weight: 8 },
  { match: /joint\s*secretary/i, weight: 9 },
  { match: /(head\s*of\s*officials|chief\s*scorer)/i, weight: 10 },
  { match: /(media\s*officer|broadcast\s*officer)/i, weight: 11 },
  { match: /(committee\s*member|ceremony\s*official|award\s*presenter)/i, weight: 12 },
];

export function getOfficialHierarchyWeight(official: Pick<BoardOfficial, 'officialRole' | 'designation'>): number {
  const role = String(official.officialRole || '').trim();
  const designation = String(official.designation || '').trim();
  for (const entry of ROLE_RANK_TABLE) {
    if (entry.match.test(role)) return entry.weight;
  }
  for (const entry of ROLE_RANK_TABLE) {
    if (entry.match.test(designation)) return entry.weight;
  }
  return 20;
}

export function computePlayerPerformanceScore(player: Player): number {
  const runs = player.careerStats?.batting?.runs || 0;
  const wickets = player.careerStats?.bowling?.wickets || 0;
  const catches = player.careerStats?.fielding?.catches || 0;
  const runOuts = player.careerStats?.fielding?.runOuts || 0;
  const stumpings = player.careerStats?.fielding?.stumpings || 0;
  const rating = player.overallRating || 0;

  return runs + wickets * 22 + (catches + runOuts + stumpings) * 10 + rating;
}

export function buildBoardShowcaseSlides(params: {
  boards: CricketBoard[];
  teams: TournamentTeam[];
  players: Player[];
  officials: BoardOfficial[];
  competitions: BoardCompetition[];
}): HomeBoardSlide[] {
  const activeBoards = (params.boards || []).filter((b) => b && b.status !== 'INACTIVE');
  return activeBoards.map((board) => {
    const teamsCount = (params.teams || []).filter(
      (t) => t.boardId === board.id && t.status !== 'DEACTIVE' && !t.isArchived,
    ).length;
    const playersCount = (params.players || []).filter(
      (p) => p.boardId === board.id && !p.demoDeleted && p.status !== 'DEACTIVE',
    ).length;
    const officialsCount = (params.officials || []).filter(
      (o) => o.boardId === board.id && o.status === 'ACTIVE' && o.broadcastPublic !== false,
    ).length;
    const competitionsCount = (params.competitions || []).filter((c) => c.boardId === board.id).length;

    return {
      boardId: board.id,
      name: board.name,
      logo: board.logo,
      country: board.country,
      region: board.region,
      city: board.city,
      registrationNumber: board.registrationNumber,
      description: board.description,
      teamsCount,
      playersCount,
      officialsCount,
      competitionsCount,
    };
  });
}

export function buildTopPerformerShowcaseSlides(params: {
  boards: CricketBoard[];
  players: Player[];
  teams: TournamentTeam[];
  selectedBoardId?: string | 'ALL';
  maxPerBoard?: number;
}): HomeTopPerformerSlide[] {
  const maxPerBoard = params.maxPerBoard ?? 5;
  const activeBoards = (params.boards || []).filter((b) => {
    if (!b || b.status === 'INACTIVE') return false;
    if (params.selectedBoardId && params.selectedBoardId !== 'ALL') {
      return b.id === params.selectedBoardId;
    }
    return true;
  });

  const teamsById = new Map((params.teams || []).map((t) => [t.id, t]));
  const perBoardQueues: HomeTopPerformerSlide[][] = [];

  for (const board of activeBoards) {
    const eligiblePlayers = (params.players || []).filter(
      (p) =>
        p &&
        p.boardId === board.id &&
        !p.demoDeleted &&
        p.status !== 'DEACTIVE' &&
        p.status !== 'SUSPENDED' &&
        p.status !== 'RETIRED',
    );

    if (eligiblePlayers.length === 0) continue;

    const sorted = [...eligiblePlayers].sort((a, b) => {
      const scoreDiff = computePlayerPerformanceScore(b) - computePlayerPerformanceScore(a);
      if (scoreDiff !== 0) return scoreDiff;
      return (b.overallRating || 0) - (a.overallRating || 0);
    });

    const boardLocation = [board.city, board.country].filter(Boolean).join(', ') || board.region || 'Regional Board';
    const ranked = sorted.slice(0, maxPerBoard).map((player, index) => {
      const team = player.teamId ? teamsById.get(player.teamId) : undefined;
      return {
        playerId: player.id,
        boardId: board.id,
        boardName: board.name,
        boardLogo: board.logo,
        boardLocation,
        boardRank: index + 1,
        name: player.name,
        photoUrl: player.photoUrl,
        teamName: team?.name || 'Registered Squad',
        primaryRole: player.primaryRole,
        battingStyle: player.battingStyle,
        bowlingStyle: player.bowlingStyle,
        matches: player.careerStats?.batting?.matches || player.careerStats?.bowling?.matches || 0,
        runs: player.careerStats?.batting?.runs || 0,
        average: player.careerStats?.batting?.average || 0,
        strikeRate: player.careerStats?.batting?.strikeRate || 0,
        highestScore: player.careerStats?.batting?.highestScore || 0,
        wickets: player.careerStats?.bowling?.wickets || 0,
        economy: player.careerStats?.bowling?.economy || 0,
        bestBowling: player.careerStats?.bowling?.bestBowling || '0/0',
        overallRating: player.overallRating || 0,
        performanceScore: computePlayerPerformanceScore(player),
      };
    });

    perBoardQueues.push(ranked);
  }

  // Round-robin interleave across active boards so multiple boards rotate fairly
  const interleaved: HomeTopPerformerSlide[] = [];
  const maxLen = perBoardQueues.reduce((m, q) => Math.max(m, q.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const queue of perBoardQueues) {
      if (queue[i]) {
        interleaved.push(queue[i]);
      }
    }
  }
  return interleaved;
}

export function buildOfficialShowcaseSlides(params: {
  boards: CricketBoard[];
  officials: BoardOfficial[];
  selectedBoardId?: string | 'ALL';
  maxPerBoard?: number;
}): HomeOfficialSlide[] {
  const maxPerBoard = params.maxPerBoard ?? 8;
  const activeBoards = (params.boards || []).filter((b) => {
    if (!b || b.status === 'INACTIVE') return false;
    if (params.selectedBoardId && params.selectedBoardId !== 'ALL') {
      return b.id === params.selectedBoardId;
    }
    return true;
  });

  const perBoardQueues: HomeOfficialSlide[][] = [];

  for (const board of activeBoards) {
    const eligibleOfficials = (params.officials || []).filter(
      (o) =>
        o &&
        o.boardId === board.id &&
        o.status === 'ACTIVE' &&
        o.broadcastPublic !== false,
    );

    if (eligibleOfficials.length === 0) continue;

    const sorted = [...eligibleOfficials].sort((a, b) => {
      const weightA = getOfficialHierarchyWeight(a);
      const weightB = getOfficialHierarchyWeight(b);
      if (weightA !== weightB) return weightA - weightB;
      if ((a.displayOrder ?? 999) !== (b.displayOrder ?? 999)) {
        return (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
      }
      return String(a.fullName || '').localeCompare(String(b.fullName || ''));
    });

    const boardLocation = [board.city, board.country].filter(Boolean).join(', ') || board.region || 'Regional Board';
    const ranked = sorted.slice(0, maxPerBoard).map((official, index) => ({
      officialId: official.officialId,
      boardId: board.id,
      boardName: board.name,
      boardLogo: board.logo,
      boardLocation,
      boardRank: index + 1,
      hierarchyWeight: getOfficialHierarchyWeight(official),
      fullName: official.fullName,
      photo: official.photo,
      officialRole: official.officialRole,
      designation: official.designation || official.officialRole,
      bio: official.bio,
    }));

    perBoardQueues.push(ranked);
  }

  // Round-robin interleave across active boards
  const interleaved: HomeOfficialSlide[] = [];
  const maxLen = perBoardQueues.reduce((m, q) => Math.max(m, q.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const queue of perBoardQueues) {
      if (queue[i]) {
        interleaved.push(queue[i]);
      }
    }
  }
  return interleaved;
}
