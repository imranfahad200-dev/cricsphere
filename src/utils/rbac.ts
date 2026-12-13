import {
  UserAccount,
  UserRole,
  BroadcastPermissionLevel,
  AppAdminLevel,
  PaymentPermission,
} from '../types';

export const BROADCAST_PERMISSION_HIERARCHY: Record<BroadcastPermissionLevel, number> = {
  NONE: 0,
  BROADCAST_VIEWER: 1,
  GRAPHICS_OPERATOR: 2,
  BROADCAST_OPERATOR: 3,
  BROADCAST_MANAGER: 4,
  APP_ADMIN: 5,
};

export const APP_ADMIN_HIERARCHY: Record<AppAdminLevel, number> = {
  NONE: 0,
  OPERATIONS_ADMIN: 1,
  SYSTEM_ADMIN: 2,
  SECURITY_ADMIN: 3,
  SUPER_APP_ADMIN: 4,
};

/**
 * Validates whether the user is an authoritative App Administrator.
 * CRITICAL BUSINESS RULE: App Admin is a different security class.
 * Ordinary users (or users attempting to send role="admin" from client)
 * are never recognized unless verified by server session metadata.
 */
const AUTHORITATIVE_ADMIN_EMAILS = ['admin@cricsphere.com', 'imranfahad200@gmail.com'];

export function isAppAdmin(user: UserAccount | null): boolean {
  if (!user) return false;
  if (user.isAppAdmin === true) return true;
  if (user.role === 'super_admin') return true;
  const emailLower = user.email?.trim().toLowerCase() || '';
  if (
    user.id === 'usr_cricsphere_admin' ||
    user.id === 'usr_cricsphere_owner' ||
    AUTHORITATIVE_ADMIN_EMAILS.includes(emailLower)
  ) {
    return true;
  }
  return false;
}

/**
 * Returns the granular App Admin tier.
 */
export function getAppAdminLevel(user: UserAccount | null): AppAdminLevel {
  if (!user) return 'NONE';
  const emailLower = user.email?.trim().toLowerCase() || '';
  if (
    user.id === 'usr_cricsphere_admin' ||
    user.id === 'usr_cricsphere_owner' ||
    AUTHORITATIVE_ADMIN_EMAILS.includes(emailLower)
  ) {
    return 'SUPER_APP_ADMIN';
  }
  if (user.appAdminLevel && user.appAdminLevel !== 'NONE') {
    return user.appAdminLevel;
  }
  if (user.role === 'super_admin') return 'SUPER_APP_ADMIN';
  if (user.isAppAdmin) return 'SYSTEM_ADMIN';
  return 'NONE';
}

/**
 * Checks whether user can perform high-level platform administrative actions.
 */
export function canPerformAppAdminAction(
  user: UserAccount | null,
  requiredLevel: AppAdminLevel = 'SYSTEM_ADMIN'
): boolean {
  const currentLevel = getAppAdminLevel(user);
  return (APP_ADMIN_HIERARCHY[currentLevel] || 0) >= (APP_ADMIN_HIERARCHY[requiredLevel] || 0);
}

/**
 * Actions that strictly require step-up authentication (reauthentication).
 */
export const SENSITIVE_ACTIONS_REQUIRING_STEP_UP: string[] = [
  'ADD_APP_ADMIN',
  'REMOVE_APP_ADMIN',
  'CHANGE_ADMIN_ROLE',
  'CHANGE_PAYMENT_GATEWAY',
  'CHANGE_PAYMENT_CREDENTIALS',
  'VIEW_SENSITIVE_PAYMENT_INFO',
  'CHANGE_API_KEYS',
  'CHANGE_AUTH_POLICY',
  'DISABLE_MFA',
  'CHANGE_BROADCAST_PERMISSIONS',
  'CHANGE_AI_PERMISSIONS',
  'APPROVE_AI_DEPLOYMENT',
  'DEPLOY_SYSTEM_ROLLBACK',
  'MUTATE_DATABASE_SETTINGS',
  'DELETE_USER',
  'RESTORE_USER',
  'EXECUTE_REFUND',
  'CHANGE_SUBSCRIPTION_RULES',
  'CHANGE_MOBILE_NUMBER',
];

export function isStepUpRequired(action: string): boolean {
  return SENSITIVE_ACTIONS_REQUIRING_STEP_UP.includes(action);
}

export function hasActiveStepUp(user: UserAccount | null): boolean {
  if (!user || !user.stepUpActiveUntil) return false;
  return new Date(user.stepUpActiveUntil).getTime() > Date.now();
}

/**
 * Determines the authoritative Broadcast Permission Level for a user.
 * Default for normal users: NONE (Broadcast Center is hidden and inaccessible).
 * App Admins receive full APP_ADMIN permission automatically.
 */
export function getBroadcastPermission(user: UserAccount | null): BroadcastPermissionLevel {
  if (!user) return 'NONE';

  // App Admins have full broadcast capability by default
  if (isAppAdmin(user)) {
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
 * Sensitive system intelligence and fleet controls are strictly restricted to App Administrators.
 */
export function canAccessAiCommand(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to access Advanced AI Operations
 * (Autonomous fleet, Multi-model OS, Research, Rollbacks, Security).
 * Restricted strictly to App Administrators.
 */
export function canAccessAiOperations(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to access the App Functions Control Dashboard.
 * Restricted strictly to App Administrators.
 */
export function canAccessAppFunctionsControl(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to access the unified App Admin Hub.
 * Restricted strictly to App Administrators.
 */
export function canAccessAdminHub(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to manage global application themes.
 * Global UI theming affects the entire application and is restricted to App Administrators.
 */
export function canManageThemes(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to access the Security Center modal.
 * Signed-in users can view their personal security profile; platform-wide RBAC and audit remain App Admin only.
 */
export function canAccessSecurityCenter(user: UserAccount | null): boolean {
  return Boolean(user);
}

/**
 * Checks if the user is authorized to manage sponsors, revenue, or advertising admin controls.
 */
export function canManageSponsors(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Unified frontend target access checker for general users vs. App Administrators.
 */
export function canAccessFunctionTarget(
  user: UserAccount | null,
  target: string,
): {
  allowed: boolean;
  requiresAuth: boolean;
  requiresAdmin: boolean;
  reasonEn: string;
  reasonUr: string;
} {
  const normalized =
    target === 'ai_command'
      ? 'ai_command_center'
      : target === 'broadcast'
      ? 'broadcast_center'
      : target === 'admin'
      ? 'admin_hub'
      : target;

  if (
    normalized === 'admin_hub' ||
    normalized === 'app_functions' ||
    normalized === 'ai_command_center' ||
    normalized === 'architecture_3d' ||
    normalized === 'modal:themes' ||
    normalized === 'modal:admin_payments' ||
    normalized === 'modal:admin_ads'
  ) {
    if (isAppAdmin(user)) {
      return { allowed: true, requiresAuth: false, requiresAdmin: false, reasonEn: '', reasonUr: '' };
    }
    return {
      allowed: false,
      requiresAuth: !user,
      requiresAdmin: true,
      reasonEn: 'This sensitive system module is restricted strictly to authorized App Administrators.',
      reasonUr: 'This sensitive system module is restricted strictly to authorized App Administrators.',
    };
  }

  if (normalized === 'broadcast_center') {
    if (canAccessBroadcast(user)) {
      return { allowed: true, requiresAuth: false, requiresAdmin: false, reasonEn: '', reasonUr: '' };
    }
    return {
      allowed: false,
      requiresAuth: !user,
      requiresAdmin: true,
      reasonEn: 'Broadcast Center requires App Administrator or granted Broadcast Personnel clearance.',
      reasonUr: 'Broadcast Center requires App Administrator or granted Broadcast Personnel clearance.',
    };
  }

  if (normalized === 'modal:security') {
    if (canAccessSecurityCenter(user)) {
      return { allowed: true, requiresAuth: false, requiresAdmin: false, reasonEn: '', reasonUr: '' };
    }
    return {
      allowed: false,
      requiresAuth: true,
      requiresAdmin: false,
      reasonEn: 'Please sign in to access Security Center & Account Protection.',
      reasonUr: 'Please sign in to access Security Center & Account Protection.',
    };
  }

  return { allowed: true, requiresAuth: false, requiresAdmin: false, reasonEn: '', reasonUr: '' };
}

/**
 * Checks if the user is authorized to manage cricket boards.
 * STRICT GOVERNANCE: Board creation, configuration, teams, and officials are locked to App Admin only.
 */
export function canManageBoards(user: UserAccount | null, _boardId?: string): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to manage official Board & Academy player records.
 * STRICT GOVERNANCE: Regular users & guests have read-only access to player profiles.
 */
export function canManageBoardPlayers(user: UserAccount | null): boolean {
  return isAppAdmin(user);
}

/**
 * Checks if the user is authorized to score a match.
 */
export function canScoreMatch(user: UserAccount | null, match?: any): boolean {
  if (!user) return true; // Offline / local demo match mode
  if (isAppAdmin(user)) return true;
  if (user.role === 'scorer' || user.role === 'coach' || user.role === 'organizer') return true;
  if (match && (match.ownerId === user.id || match.createdBy === user.id)) return true;
  return false;
}

/**
 * Checks if the user is authorized to manage competitions.
 * Board-linked competitions are strictly App Admin only; non-board personal club events preserve owner control.
 */
export function canManageCompetitions(user: UserAccount | null, resource?: any): boolean {
  if (!user) return false;
  if (isAppAdmin(user)) return true;
  if (resource?.boardId) return false;
  if (user.role === 'organizer') return true;
  if (resource && (resource.createdBy === user.id || resource.ownerId === user.id)) return true;
  return false;
}

/**
 * Payment Permissions (Preparation for Part 3)
 */
export function canPerformPaymentAction(
  user: UserAccount | null,
  permission: PaymentPermission
): boolean {
  if (!user) return false;
  if (isAppAdmin(user)) return true;
  if (user.paymentPermissions && user.paymentPermissions.includes(permission)) {
    return true;
  }
  return false;
}
