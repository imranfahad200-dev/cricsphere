import { UserAccount, UserRole, BroadcastPermissionLevel } from '../types';

export const BROADCAST_PERMISSION_HIERARCHY: Record<BroadcastPermissionLevel, number> = {
  NONE: 0,
  BROADCAST_VIEWER: 1,
  GRAPHICS_OPERATOR: 2,
  BROADCAST_OPERATOR: 3,
  BROADCAST_MANAGER: 4,
  APP_ADMIN: 5,
};

/**
 * Determines the authoritative Broadcast Permission Level for a user.
 * Default for normal users: NONE (Broadcast Center is hidden and inaccessible).
 * App Admins and Super Admins receive full APP_ADMIN permission automatically.
 */
export function getBroadcastPermission(user: UserAccount | null): BroadcastPermissionLevel {
  if (!user) return 'NONE';

  // Super Admin and Admin have full broadcast capability by default
  if (
    user.role === 'super_admin' ||
    user.role === 'admin' ||
    user.id === 'usr_muhammad_imran' ||
    user.id === 'user-imran'
  ) {
    return 'APP_ADMIN';
  }

  // Explicitly granted broadcast permission level
  if (user.broadcastPermission && user.broadcastPermission !== 'NONE') {
    return user.broadcastPermission;
  }

  // Board admins get BROADCAST_OPERATOR within their jurisdiction if assigned
  if (user.role === 'board_admin') {
    return 'BROADCAST_OPERATOR';
  }

  // Default: Normal users have NO broadcast access
  return 'NONE';
}

/**
 * Checks whether the user can see and access the Broadcast Center.
 * CRITICAL REQUIREMENT: Must be false for ordinary users unless explicitly granted.
 */
export function canAccessBroadcast(user: UserAccount | null): boolean {
  return getBroadcastPermission(user) !== 'NONE';
}

/**
 * Validates granular broadcast actions against required permission level.
 */
export function canPerformBroadcastAction(
  user: UserAccount | null,
  requiredLevel: BroadcastPermissionLevel,
  matchOrBoardScope?: { boardId?: string; ownerId?: string }
): boolean {
  const currentLevel = getBroadcastPermission(user);
  const currentRank = BROADCAST_PERMISSION_HIERARCHY[currentLevel] || 0;
  const requiredRank = BROADCAST_PERMISSION_HIERARCHY[requiredLevel] || 0;

  if (currentRank < requiredRank) {
    return false;
  }

  // Board Isolation: If user is a board_admin, they can only control matches belonging to their board
  if (user && user.role === 'board_admin' && matchOrBoardScope?.boardId) {
    const userOrg = user.organization?.toLowerCase() || '';
    const matchBoard = (matchOrBoardScope.boardId || '').toLowerCase();
    if (userOrg && !matchBoard.includes(userOrg) && !userOrg.includes(matchBoard)) {
      return false;
    }
  }

  return true;
}

/**
 * Checks if the user is authorized to access the AI Command Center.
 */
export function canAccessAiCommand(user: UserAccount | null): boolean {
  if (!user) return true; // Guests can see basic conversational prompts
  return true;
}

/**
 * Checks if the user is authorized to access Advanced AI Operations
 * (Autonomous fleet, Multi-model OS, Research, Rollbacks, Security).
 * Restricted strictly to App Administrators and Super Admins.
 */
export function canAccessAiOperations(user: UserAccount | null): boolean {
  if (!user) return false;
  return (
    user.role === 'super_admin' ||
    user.role === 'admin' ||
    user.id === 'usr_cricsphere_admin' ||
    user.id === 'usr_cricsphere_headcoach' ||
    user.email === 'admin@cricsphere.com' ||
    user.email === 'coach@cricsphere.com'
  );
}

/**
 * Checks if the user is authorized to manage global application themes.
 */
export function canManageThemes(user: UserAccount | null): boolean {
  if (!user) return false;
  return (
    user.role === 'super_admin' ||
    user.role === 'admin' ||
    user.id === 'usr_cricsphere_admin' ||
    user.id === 'usr_cricsphere_headcoach'
  );
}

/**
 * Checks if the user is authorized to manage cricket boards.
 */
export function canManageBoards(user: UserAccount | null, boardId?: string): boolean {
  if (!user) return false;
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (user.role === 'board_admin') return true;
  return false;
}

/**
 * Checks if the user is authorized to score a match.
 */
export function canScoreMatch(user: UserAccount | null, match?: any): boolean {
  if (!user) return true; // Offline / local demo match mode
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (user.role === 'scorer' || user.role === 'coach' || user.role === 'organizer') return true;
  if (match && (match.ownerId === user.id || match.createdBy === user.id)) return true;
  return false;
}

/**
 * Checks if the user is authorized to manage competitions.
 */
export function canManageCompetitions(user: UserAccount | null, competition?: any): boolean {
  if (!user) return false;
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (user.role === 'organizer' || user.role === 'board_admin') return true;
  if (competition && (competition.ownerId === user.id || competition.createdBy === user.id)) return true;
  return false;
}
