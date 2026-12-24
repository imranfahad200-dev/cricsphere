import { BoardOfficial, BoardOfficialRole, UserAccount } from '../types';
import { isAppAdmin } from './rbac';

export type BoardPermissionAction =
  | 'editBoardProfile'
  | 'manageTeams'
  | 'transferTeams'
  | 'managePlayers'
  | 'viewSensitivePii'
  | 'manageOfficials'
  | 'createTournaments'
  | 'deleteTournaments'
  | 'managePools'
  | 'scheduleMatches'
  | 'scoreMatches'
  | 'editBoundary'
  | 'manageSeasons'
  | 'pushOfficialBroadcast';

export interface BoardRolePermissions {
  isAppAdmin: boolean;
  isActiveOfficial: boolean;
  matchedRoles: string[];
  roleLabel: string;
  tierLabel: 'App Admin' | 'Executive Governance' | 'Operations & Panels' | 'Limited Official' | 'Public Viewer';
  summary: string;
  allowedBadges: string[];

  // Governance
  canEditBoardProfile: boolean;
  canManageTeams: boolean;
  canTransferTeams: boolean;
  canManagePlayers: boolean;
  canViewSensitivePii: boolean;
  canManageOfficials: boolean;

  // Tournaments & Pools
  canCreateTournaments: boolean;
  canDeleteTournaments: boolean;
  canManagePools: boolean;

  // Matches & Scoring
  canScheduleMatches: boolean;
  canScoreMatches: boolean;

  // Map / Boundary
  canEditBoundary: boolean;

  // Seasons & Broadcast
  canManageSeasons: boolean;
  canPushOfficialBroadcast: boolean;
}

export const BOARD_OFFICIAL_ROLE_OPTIONS: {
  value: BoardOfficialRole;
  label: string;
  group: 'Executive' | 'Panels & Operations' | 'Support & Media';
}[] = [
  { value: 'General Secretary', label: 'General Secretary', group: 'Executive' },
  { value: 'President', label: 'President', group: 'Executive' },
  { value: 'Chairman', label: 'Chairman', group: 'Executive' },
  { value: 'Vice President', label: 'Vice President', group: 'Executive' },
  { value: 'Joint Secretary', label: 'Joint Secretary', group: 'Executive' },
  { value: 'Chief Executive', label: 'Chief Executive', group: 'Executive' },
  { value: 'Chairman Scheduling Panel', label: 'Chairman Scheduling Panel', group: 'Panels & Operations' },
  { value: 'Chairman Tournament Committee', label: 'Chairman Tournament Committee', group: 'Panels & Operations' },
  { value: 'Tournament Director', label: 'Tournament Director', group: 'Panels & Operations' },
  { value: 'Competition Director', label: 'Competition Director', group: 'Panels & Operations' },
  { value: 'Chairman Selection Panel', label: 'Chairman Selection Panel', group: 'Panels & Operations' },
  { value: 'Chairman Cricket Committee', label: 'Chairman Cricket Committee', group: 'Panels & Operations' },
  { value: 'Chairman Umpires Panel', label: 'Chairman Umpires Panel', group: 'Panels & Operations' },
  { value: 'Chairman Disciplinary Panel', label: 'Chairman Disciplinary Panel', group: 'Panels & Operations' },
  { value: 'Head of Cricket', label: 'Head of Cricket', group: 'Panels & Operations' },
  { value: 'Head of Officials', label: 'Head of Officials', group: 'Panels & Operations' },
  { value: 'Chief Scorer', label: 'Chief Scorer', group: 'Panels & Operations' },
  { value: 'Finance Secretary', label: 'Finance Secretary', group: 'Support & Media' },
  { value: 'Treasurer', label: 'Treasurer', group: 'Support & Media' },
  { value: 'Media Officer', label: 'Media Officer', group: 'Support & Media' },
  { value: 'Broadcast Officer', label: 'Broadcast Officer', group: 'Support & Media' },
  { value: 'Committee Member', label: 'Committee Member', group: 'Support & Media' },
  { value: 'Ceremony Official', label: 'Ceremony Official', group: 'Support & Media' },
  { value: 'Award Presenter', label: 'Award Presenter', group: 'Support & Media' },
];

type BaseFlags = Omit<
  BoardRolePermissions,
  'isAppAdmin' | 'isActiveOfficial' | 'matchedRoles' | 'roleLabel' | 'allowedBadges'
>;

function emptyFlags(): BaseFlags {
  return {
    tierLabel: 'Public Viewer',
    summary: 'View-only access to public board information, standings, and matches.',
    canEditBoardProfile: false,
    canManageTeams: false,
    canTransferTeams: false,
    canManagePlayers: false,
    canViewSensitivePii: false,
    canManageOfficials: false,
    canCreateTournaments: false,
    canDeleteTournaments: false,
    canManagePools: false,
    canScheduleMatches: false,
    canScoreMatches: false,
    canEditBoundary: false,
    canManageSeasons: false,
    canPushOfficialBroadcast: false,
  };
}

function buildAllowedBadges(p: Pick<
  BaseFlags,
  | 'canEditBoardProfile'
  | 'canManageTeams'
  | 'canManagePlayers'
  | 'canCreateTournaments'
  | 'canDeleteTournaments'
  | 'canManagePools'
  | 'canScheduleMatches'
  | 'canScoreMatches'
  | 'canEditBoundary'
  | 'canManageSeasons'
  | 'canManageOfficials'
  | 'canViewSensitivePii'
>): string[] {
  const badges: string[] = [];
  if (p.canEditBoardProfile) badges.push('Edit Board Profile');
  if (p.canManageTeams) badges.push('Teams & Clubs');
  if (p.canManagePlayers) badges.push('Players & Eligibility');
  if (p.canCreateTournaments) badges.push('Create Tournaments');
  if (p.canDeleteTournaments) badges.push('Delete Tournaments');
  if (p.canManagePools) badges.push('Tournament Pools');
  if (p.canScheduleMatches) badges.push('Schedule Fixtures');
  if (p.canScoreMatches) badges.push('Live Scoring');
  if (p.canEditBoundary) badges.push('Area Boundaries');
  if (p.canManageSeasons) badges.push('Seasons & Rankings');
  if (p.canManageOfficials) badges.push('Manage Officials');
  if (p.canViewSensitivePii) badges.push('Full Admin Security');
  if (badges.length === 0) badges.push('Read-Only Board Access');
  return badges;
}

/**
 * Returns the exact permission profile for a single Cricket Board official role.
 * Matches role names case-insensitively and handles common aliases/Urdu-English spellings.
 */
export function getPermissionsForSingleRole(
  rawRole: string | undefined | null,
  explicitCanManageBoundary?: boolean
): BoardRolePermissions {
  const norm = String(rawRole || '').trim().toLowerCase();
  const base = emptyFlags();

  const is = (...patterns: string[]) => patterns.some((pt) => norm.includes(pt));

  if (
    is('general secretary', 'gen secretary', 'gen. secretary', 'secretary general', 'chief executive', 'ceo')
  ) {
    base.tierLabel = 'Executive Governance';
    base.summary =
      'Full board operational access: profile, teams, players, tournaments, pools, match scheduling, scoring, boundaries, and seasons.';
    base.canEditBoardProfile = true;
    base.canManageTeams = true;
    base.canManagePlayers = true;
    base.canCreateTournaments = true;
    base.canManagePools = true;
    base.canScheduleMatches = true;
    base.canScoreMatches = true;
    base.canEditBoundary = true;
    base.canManageSeasons = true;
  } else if (is('president', 'chairman') && !is('selection', 'schedul', 'umpire', 'disciplin', 'tournament', 'cricket committee', 'vice')) {
    base.tierLabel = 'Executive Governance';
    base.summary =
      'Executive board authority: board profile, teams, players, creating tournaments, pools, scheduling, boundaries, and seasons.';
    base.canEditBoardProfile = true;
    base.canManageTeams = true;
    base.canManagePlayers = true;
    base.canCreateTournaments = true;
    base.canManagePools = true;
    base.canScheduleMatches = true;
    base.canEditBoundary = true;
    base.canManageSeasons = true;
  } else if (is('vice president', 'vp')) {
    base.tierLabel = 'Executive Governance';
    base.summary = 'Assists board leadership: teams, tournament pools, match scheduling, and boundaries.';
    base.canManageTeams = true;
    base.canManagePools = true;
    base.canScheduleMatches = true;
    base.canEditBoundary = true;
  } else if (is('joint secretary')) {
    base.tierLabel = 'Executive Governance';
    base.summary = 'Assists General Secretary: teams, players, tournament pools, scheduling, scoring, and boundaries.';
    base.canManageTeams = true;
    base.canManagePlayers = true;
    base.canManagePools = true;
    base.canScheduleMatches = true;
    base.canScoreMatches = true;
    base.canEditBoundary = true;
  } else if (
    is('scheduling panel', 'schedule panel', 'scheduler', 'fixtures')
  ) {
    // STRICTLY LIMITED: Scheduling & pool allocation only — no team/player governance, no board profile edits, no tournament create/delete
    base.tierLabel = 'Operations & Panels';
    base.summary =
      'Limited scheduling access: manage tournament pools, assign teams to pools, and schedule board matches & fixtures only.';
    base.canManagePools = true;
    base.canScheduleMatches = true;
    base.canEditBoundary = false;
  } else if (
    is('tournament committee', 'tournament director', 'competition director', 'cricket operations')
  ) {
    base.tierLabel = 'Operations & Panels';
    base.summary =
      'Tournament operations: create tournaments, manage pools, schedule matches, run live scoring, and update seasons.';
    base.canCreateTournaments = true;
    base.canManagePools = true;
    base.canScheduleMatches = true;
    base.canScoreMatches = true;
    base.canManageSeasons = true;
  } else if (
    is('selection panel', 'selector', 'head of cricket', 'cricket committee')
  ) {
    base.tierLabel = 'Operations & Panels';
    base.summary = 'Selection access: register/update players and manage player eligibility & squads only.';
    base.canManagePlayers = true;
  } else if (is('disciplinary')) {
    base.tierLabel = 'Operations & Panels';
    base.summary = 'Disciplinary access: update player eligibility/suspension status only.';
    base.canManagePlayers = true;
  } else if (is('umpires panel', 'umpire', 'head of officials')) {
    base.tierLabel = 'Operations & Panels';
    base.summary = 'Match officials panel: schedule match assignments and operate live scoring console.';
    base.canScheduleMatches = true;
    base.canScoreMatches = true;
  } else if (is('chief scorer', 'scorer')) {
    base.tierLabel = 'Operations & Panels';
    base.summary = 'Scoring access: operate live scoring console for board matches only.';
    base.canScoreMatches = true;
  } else {
    // Finance Secretary, Treasurer, Media Officer, Broadcast Officer, Committee Member, Ceremony Official, Award Presenter, generic Board Official
    base.tierLabel = 'Limited Official';
    base.summary =
      'Limited board role: view-only access to board records and standings (plus boundary editing only if explicitly enabled).';
  }

  // Respect explicit per-official boundary toggle set by App Admin
  if (explicitCanManageBoundary === false) {
    base.canEditBoundary = false;
  } else if (explicitCanManageBoundary === true && base.tierLabel === 'Limited Official') {
    base.canEditBoundary = true;
  }

  const label = String(rawRole || 'Board Official').trim() || 'Board Official';
  return {
    ...base,
    isAppAdmin: false,
    isActiveOfficial: true,
    matchedRoles: [label],
    roleLabel: label,
    allowedBadges: buildAllowedBadges(base),
  };
}

/**
 * Resolves the effective combined board permissions for a user on a specific Cricket Board.
 * App Admin always gets full access. Multiple active official roles on the same board are unioned.
 */
export function resolveBoardRolePermissions(
  user: UserAccount | null | undefined,
  officials: BoardOfficial[],
  boardId: string
): BoardRolePermissions {
  if (isAppAdmin(user || null)) {
    const full: BaseFlags = {
      tierLabel: 'App Admin',
      summary: 'Full platform & board administrator authority across all governance and security controls.',
      canEditBoardProfile: true,
      canManageTeams: true,
      canTransferTeams: true,
      canManagePlayers: true,
      canViewSensitivePii: true,
      canManageOfficials: true,
      canCreateTournaments: true,
      canDeleteTournaments: true,
      canManagePools: true,
      canScheduleMatches: true,
      canScoreMatches: true,
      canEditBoundary: true,
      canManageSeasons: true,
      canPushOfficialBroadcast: true,
    };
    return {
      ...full,
      isAppAdmin: true,
      isActiveOfficial: false,
      matchedRoles: ['App Admin'],
      roleLabel: 'App Admin',
      allowedBadges: buildAllowedBadges(full),
    };
  }

  if (!user) {
    const viewer = emptyFlags();
    return {
      ...viewer,
      isAppAdmin: false,
      isActiveOfficial: false,
      matchedRoles: [],
      roleLabel: 'Public Viewer',
      allowedBadges: buildAllowedBadges(viewer),
    };
  }

  const uEmail = (user.email || '').trim().toLowerCase();
  const activeMatches = officials.filter((o) => {
    if (o.boardId !== boardId || o.status !== 'ACTIVE') return false;
    if (o.linkedUserId && o.linkedUserId === user.id) return true;
    if (uEmail && o.linkedUserEmail && o.linkedUserEmail.trim().toLowerCase() === uEmail) return true;
    return false;
  });

  if (activeMatches.length === 0) {
    const viewer = emptyFlags();
    return {
      ...viewer,
      isAppAdmin: false,
      isActiveOfficial: false,
      matchedRoles: [],
      roleLabel: 'Public Viewer',
      allowedBadges: buildAllowedBadges(viewer),
    };
  }

  const combined = emptyFlags();
  const matchedRoles: string[] = [];
  let highestTierRank = 0;
  const tierRank: Record<BaseFlags['tierLabel'], number> = {
    'Public Viewer': 0,
    'Limited Official': 1,
    'Operations & Panels': 2,
    'Executive Governance': 3,
    'App Admin': 4,
  };
  let bestSummary = '';

  for (const off of activeMatches) {
    const roleKey = off.officialRole || off.designation || 'Board Official';
    const single = getPermissionsForSingleRole(roleKey, off.canManageBoundary);
    const displayTitle = (off.designation || '').trim() || off.officialRole || 'Board Official';
    if (!matchedRoles.includes(displayTitle)) matchedRoles.push(displayTitle);

    if (tierRank[single.tierLabel] > highestTierRank) {
      highestTierRank = tierRank[single.tierLabel];
      combined.tierLabel = single.tierLabel;
      bestSummary = single.summary;
    } else if (!bestSummary) {
      bestSummary = single.summary;
    }

    combined.canEditBoardProfile ||= single.canEditBoardProfile;
    combined.canManageTeams ||= single.canManageTeams;
    combined.canManagePlayers ||= single.canManagePlayers;
    combined.canCreateTournaments ||= single.canCreateTournaments;
    combined.canManagePools ||= single.canManagePools;
    combined.canScheduleMatches ||= single.canScheduleMatches;
    combined.canScoreMatches ||= single.canScoreMatches;
    combined.canEditBoundary ||= single.canEditBoundary;
    combined.canManageSeasons ||= single.canManageSeasons;
  }

  combined.summary = bestSummary;

  return {
    ...combined,
    isAppAdmin: false,
    isActiveOfficial: true,
    matchedRoles,
    roleLabel: matchedRoles.join(' · '),
    allowedBadges: buildAllowedBadges(combined),
  };
}

export function hasBoardPermission(
  perms: BoardRolePermissions,
  action: BoardPermissionAction
): boolean {
  switch (action) {
    case 'editBoardProfile':
      return perms.canEditBoardProfile;
    case 'manageTeams':
      return perms.canManageTeams;
    case 'transferTeams':
      return perms.canTransferTeams;
    case 'managePlayers':
      return perms.canManagePlayers;
    case 'viewSensitivePii':
      return perms.canViewSensitivePii;
    case 'manageOfficials':
      return perms.canManageOfficials;
    case 'createTournaments':
      return perms.canCreateTournaments;
    case 'deleteTournaments':
      return perms.canDeleteTournaments;
    case 'managePools':
      return perms.canManagePools;
    case 'scheduleMatches':
      return perms.canScheduleMatches;
    case 'scoreMatches':
      return perms.canScoreMatches;
    case 'editBoundary':
      return perms.canEditBoundary;
    case 'manageSeasons':
      return perms.canManageSeasons;
    case 'pushOfficialBroadcast':
      return perms.canPushOfficialBroadcast;
    default:
      return false;
  }
}
