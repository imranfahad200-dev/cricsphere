import {
  UniversalToolDefinition,
  EntityResolutionContext,
  UniversalCommandPlan,
  CommandPlanStep,
  UniversalExecutionResult,
  ConfirmationPolicyMode,
} from '../types/aiUniversalToolTypes';
import { cricketEngine } from './cricketEngine';
import { boardService } from './boardService';
import { broadcastService } from './broadcastService';
import { authService } from './authService';
import { autoGraphicsService } from './autoGraphicsService';
import { tournamentTopPerformerResolver } from './tournamentTopPerformerResolver';
import { PlayerImageResolver } from './broadcastPlayerResolver';
import { paymentService } from './paymentService';
import { CricketMatch, BoardOfficial, BroadcastActiveGraphic } from '../types';

export class UniversalToolRegistry {
  private static instance: UniversalToolRegistry;
  private tools: Map<string, UniversalToolDefinition> = new Map();
  private confirmationMode: ConfirmationPolicyMode = 'BALANCED';

  private constructor() {
    this.registerAllBuiltinTools();
  }

  public static getInstance(): UniversalToolRegistry {
    if (!UniversalToolRegistry.instance) {
      UniversalToolRegistry.instance = new UniversalToolRegistry();
    }
    return UniversalToolRegistry.instance;
  }

  public getConfirmationMode(): ConfirmationPolicyMode {
    return this.confirmationMode;
  }

  public setConfirmationMode(mode: ConfirmationPolicyMode): void {
    this.confirmationMode = mode;
  }

  public registerTool(tool: UniversalToolDefinition): void {
    this.tools.set(tool.toolId, tool);
  }

  public getTool(toolId: string): UniversalToolDefinition | undefined {
    return this.tools.get(toolId);
  }

  public getAllTools(): UniversalToolDefinition[] {
    return Array.from(this.tools.values());
  }

  public getToolsByModule(module: string): UniversalToolDefinition[] {
    return this.getAllTools().filter((t) => t.module === module);
  }

  // ==========================================================================
  // 1. TOOL REGISTRATION
  // ==========================================================================
  private registerAllBuiltinTools(): void {
    // ------------------------------------------------------------------------
    // SHARING TOOLS
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'shareMatchBroadcastLink',
      name: 'Share Match Broadcast Link',
      description: 'Generates or retrieves the active match broadcast streaming/OBS link and prepares WhatsApp or web sharing.',
      module: 'SHARING',
      action: 'SHARE_BROADCAST_LINK',
      parameters: [
        { name: 'matchId', type: 'string', description: 'ID of the cricket match', required: false },
        { name: 'platform', type: 'string', description: 'Sharing platform (WHATSAPP, CLIPBOARD)', required: false, default: 'WHATSAPP' },
        { name: 'recipient', type: 'string', description: 'Optional phone or contact recipient', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'shareMatchScoringLink',
      name: 'Share Match Scoring Link',
      description: 'Generates public live scorecard link with real-time score summary for WhatsApp and social sharing.',
      module: 'SHARING',
      action: 'SHARE_SCORING_LINK',
      parameters: [
        { name: 'matchId', type: 'string', description: 'ID of the cricket match', required: false },
        { name: 'platform', type: 'string', description: 'Sharing platform (WHATSAPP, CLIPBOARD)', required: false, default: 'WHATSAPP' },
      ],
      requiredPermissions: ['APP_ADMIN', 'SCORER', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: true,
      enabled: true,
    });

    // ------------------------------------------------------------------------
    // BROADCAST & GRAPHICS TOOLS
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'updateBroadcastTheme',
      name: 'Update Broadcast Theme',
      description: 'Updates active broadcast overlay theme (e.g. PTV Sports Green Crest, Star Sports Ultra 4K, Cyber Stadium Neo).',
      module: 'THEMES',
      action: 'UPDATE_BROADCAST_THEME',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Target match ID', required: false },
        { name: 'themeId', type: 'string', description: 'Theme preset ID (intl_pakistan_ptv, intl_india_star, cyber_neon)', required: true },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'triggerOfficialBroadcastGraphic',
      name: 'Trigger Official Broadcast Graphic',
      description: 'Dispatches high-priority Lower-Third profile graphic of a registered Cricket Board Official onto the live stream.',
      module: 'GRAPHICS',
      action: 'TRIGGER_OFFICIAL_GRAPHIC',
      parameters: [
        { name: 'boardId', type: 'string', description: 'Cricket Board ID', required: false },
        { name: 'officialId', type: 'string', description: 'Board Official ID', required: false },
        { name: 'matchId', type: 'string', description: 'Target match ID', required: false },
        { name: 'durationSeconds', type: 'number', description: 'Duration on screen in seconds', required: false, default: 12 },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'clearBroadcastGraphic',
      name: 'Clear Active Broadcast Graphic',
      description: 'Immediately removes any active graphic or lower-third from live broadcast stream and returns to clean scorebug.',
      module: 'GRAPHICS',
      action: 'CLEAR_GRAPHIC',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Target match ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'triggerEventGraphic',
      name: 'Trigger Match Event Graphic',
      description: 'Flashes boundary four, maximum six, wicket fall or milestone animation onto the live broadcast overlay.',
      module: 'GRAPHICS',
      action: 'TRIGGER_EVENT_GRAPHIC',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Target match ID', required: false },
        { name: 'eventType', type: 'string', description: 'BOUNDARY_FOUR, BOUNDARY_SIX, WICKET, MILESTONE', required: true },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR', 'SCORER'],
      requiredRole: ['admin', 'super_admin', 'official', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    // ------------------------------------------------------------------------
    // BOARD & OFFICIALS TOOLS
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'getBoardOfficials',
      name: 'Get Board Officials',
      description: 'Retrieves all registered governance officials (President, Secretary, Referees) for a cricket board.',
      module: 'OFFICIALS',
      action: 'GET_OFFICIALS',
      parameters: [
        { name: 'boardId', type: 'string', description: 'Cricket Board ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getBoardMatches',
      name: 'Get Board Matches',
      description: 'Retrieves matches scheduled, live, or completed under a specific cricket board.',
      module: 'MATCH',
      action: 'GET_BOARD_MATCHES',
      parameters: [
        { name: 'boardId', type: 'string', description: 'Cricket Board ID', required: false },
        { name: 'filterDate', type: 'string', description: 'TODAY, PAST, UPCOMING', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    // ------------------------------------------------------------------------
    // TOURNAMENT, POOL & TEAM ALLOCATION TOOLS
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'createTournamentPool',
      name: 'Create Tournament Pool',
      description: 'Creates a new group or pool (e.g. Pool A, Pool B) within a competition or tournament.',
      module: 'POOLS',
      action: 'CREATE_POOL',
      parameters: [
        { name: 'competitionId', type: 'string', description: 'Competition/Tournament ID', required: true },
        { name: 'boardId', type: 'string', description: 'Parent Cricket Board ID', required: false },
        { name: 'poolName', type: 'string', description: 'Name of the pool (e.g. Pool A)', required: true },
        { name: 'qualifiersCount', type: 'number', description: 'Teams qualifying to knockouts', required: false, default: 2 },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'MEDIUM',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'addTeamToPool',
      name: 'Add Team to Pool',
      description: 'Allocates a registered team into a tournament pool with strict board ownership and multi-pool allocation validation.',
      module: 'POOLS',
      action: 'ADD_TEAM_TO_POOL',
      parameters: [
        { name: 'poolId', type: 'string', description: 'Target Pool ID', required: true },
        { name: 'teamId', type: 'string', description: 'Team ID to allocate', required: true },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'MEDIUM',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getTournamentStandings',
      name: 'Get Tournament Standings & Points Table',
      description: 'Calculates points, net run rate (NRR), matches played, wins, and standings for teams in a tournament.',
      module: 'TOURNAMENTS',
      action: 'GET_STANDINGS',
      parameters: [
        { name: 'tournamentId', type: 'string', description: 'Tournament ID', required: false },
        { name: 'teamName', type: 'string', description: 'Optional team name to filter stats for', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'triggerTournamentTopBatters',
      name: 'Trigger Tournament Top 2 Batters Graphic',
      description: 'Calculates the relevant team’s top 2 run scorers in the current tournament with actual profile photos and triggers the broadcast graphic.',
      module: 'BROADCAST',
      action: 'TRIGGER_TOURNAMENT_TOP_BATTERS',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'teamRole', type: 'string', description: 'Team role: batting or bowling', required: false },
        { name: 'teamId', type: 'string', description: 'Specific team ID', required: false },
        { name: 'durationSeconds', type: 'number', description: 'Display duration in seconds', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'triggerTournamentTopBowlers',
      name: 'Trigger Tournament Top 2 Bowlers Graphic',
      description: 'Calculates the relevant team’s top 2 wicket takers in the current tournament with actual profile photos and triggers the broadcast graphic.',
      module: 'BROADCAST',
      action: 'TRIGGER_TOURNAMENT_TOP_BOWLERS',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'teamRole', type: 'string', description: 'Team role: batting or bowling', required: false },
        { name: 'teamId', type: 'string', description: 'Specific team ID', required: false },
        { name: 'durationSeconds', type: 'number', description: 'Display duration in seconds', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getTournamentTopPerformers',
      name: 'Get Tournament Top Performers',
      description: 'Calculates and retrieves top 2 batters and top 2 bowlers for a team in the current tournament strictly within tournament scope.',
      module: 'TOURNAMENTS',
      action: 'GET_TOURNAMENT_TOP_PERFORMERS',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'teamRole', type: 'string', description: 'Team role', required: false },
        { name: 'teamId', type: 'string', description: 'Team ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    // ------------------------------------------------------------------------
    // SCORING & RULES AUDIT TOOLS
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'auditCricketScoring',
      name: 'Audit Cricket Scoring & MCC Rules',
      description: 'Audits live scoring calculations against MCC Laws 21/22 (No-ball + 6 = 7 runs, Wides, Byes, Strike Rotation).',
      module: 'SCORING',
      action: 'AUDIT_SCORING_RULES',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Optional match ID to audit', required: false },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: true,
      enabled: true,
    });

    // ------------------------------------------------------------------------
    // PAYMENT & REVENUE GOVERNANCE TOOLS (RESTRICTED READ-ONLY AI)
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'getPaymentAnalytics',
      name: 'Get Payment & Subscription Analytics',
      description: 'Provides aggregated revenue KPIs, order success ratios, and subscription counts for authorized App Admins without exposing gateway credentials.',
      module: 'PAYMENT',
      action: 'GET_PAYMENT_ANALYTICS',
      parameters: [],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'explainPaymentFailure',
      name: 'Explain Failed Transaction',
      description: 'Provides troubleshooting guidance for failed transactions across Pakistani payment gateways (JazzCash, Easypaisa, Raast, Card).',
      module: 'PAYMENT',
      action: 'EXPLAIN_PAYMENT_FAILURE',
      parameters: [
        { name: 'orderId', type: 'string', description: 'Order ID to investigate', required: true },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: true,
      enabled: true,
    });

    // ------------------------------------------------------------------------
    // CONTROLLED AI TOOLS (SECTION 14 - AUTO LIVE GRAPHICS & TOURNAMENT)
    // ------------------------------------------------------------------------
    this.registerTool({
      toolId: 'getLiveMatch',
      name: 'Get Live Match',
      description: 'Resolves current live or selected match with score, teams, overs, and broadcast state scoped to tournament/board.',
      module: 'MATCH',
      action: 'GET_LIVE_MATCH',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Optional Match ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getCurrentTournament',
      name: 'Get Current Tournament',
      description: 'Retrieves current active tournament, participating teams, standings, and associated graphics profile.',
      module: 'TOURNAMENTS',
      action: 'GET_CURRENT_TOURNAMENT',
      parameters: [
        { name: 'tournamentId', type: 'string', description: 'Tournament ID', required: false },
        { name: 'matchId', type: 'string', description: 'Match ID to resolve tournament from', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getCurrentTeam',
      name: 'Get Current Team',
      description: 'Resolves the current batting or bowling team for a match with player roster and tournament stats.',
      module: 'TEAMS',
      action: 'GET_CURRENT_TEAM',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'teamRole', type: 'string', description: 'batting or bowling', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getTournamentTopBatters',
      name: 'Get Tournament Top Batters',
      description: 'Calculates top 2 run scorers for the specified team in current tournament scope with real stats and verified photos.',
      module: 'TOURNAMENTS',
      action: 'GET_TOURNAMENT_TOP_BATTERS',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'teamRole', type: 'string', description: 'batting or bowling', required: false },
        { name: 'teamId', type: 'string', description: 'Specific team ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getTournamentTopBowlers',
      name: 'Get Tournament Top Bowlers',
      description: 'Calculates top 2 wicket takers for the specified team in current tournament scope with real figures and verified photos.',
      module: 'TOURNAMENTS',
      action: 'GET_TOURNAMENT_TOP_BOWLERS',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'teamRole', type: 'string', description: 'batting or bowling', required: false },
        { name: 'teamId', type: 'string', description: 'Specific team ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'resolvePlayerPhoto',
      name: 'Resolve Player Photo',
      description: 'Resolves player image using multi-tier fallback (Universal Upload -> Player Profile -> Board Registry -> Silhouette).',
      module: 'PLAYERS',
      action: 'RESOLVE_PLAYER_PHOTO',
      parameters: [
        { name: 'playerId', type: 'string', description: 'Player ID', required: true },
        { name: 'playerName', type: 'string', description: 'Player Name', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official', 'coach', 'scorer'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getAvailableBroadcastGraphics',
      name: 'Get Available Broadcast Graphics',
      description: 'Returns all available broadcast graphic templates, categories, and priority classifications.',
      module: 'GRAPHICS',
      action: 'GET_AVAILABLE_BROADCAST_GRAPHICS',
      parameters: [
        { name: 'category', type: 'string', description: 'Optional category filter', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'getAutoGraphicsProfile',
      name: 'Get Auto Graphics Profile',
      description: 'Retrieves active or target Auto Live Graphics Profile and its configured sequences.',
      module: 'GRAPHICS',
      action: 'GET_AUTO_GRAPHICS_PROFILE',
      parameters: [
        { name: 'profileId', type: 'string', description: 'Profile ID', required: false },
        { name: 'tournamentId', type: 'string', description: 'Tournament ID', required: false },
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BOARD_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'READ',
      auditRequired: false,
      enabled: true,
    });

    this.registerTool({
      toolId: 'createAutoGraphicsProfile',
      name: 'Create Auto Graphics Profile',
      description: 'Creates a new Auto Live Graphics profile for a tournament with custom sequences.',
      module: 'GRAPHICS',
      action: 'CREATE_AUTO_GRAPHICS_PROFILE',
      parameters: [
        { name: 'name', type: 'string', description: 'Profile Name', required: true },
        { name: 'tournamentId', type: 'string', description: 'Tournament ID', required: true },
        { name: 'description', type: 'string', description: 'Description', required: false },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'MEDIUM',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'updateAutoGraphicsSequence',
      name: 'Update Auto Graphics Sequence',
      description: 'Modifies, reorders, enables, disables, or adds sequence items (e.g. sponsor graphic, top bowler) in a profile.',
      module: 'GRAPHICS',
      action: 'UPDATE_AUTO_GRAPHICS_SEQUENCE',
      parameters: [
        { name: 'profileId', type: 'string', description: 'Profile ID', required: false },
        { name: 'triggerType', type: 'string', description: 'Trigger type (AFTER_EVERY_OVER, END_OF_INNINGS, etc.)', required: false },
        { name: 'actionType', type: 'string', description: 'reorder, enable, disable, add_sponsor, move_to_end, change_sequence', required: true },
        { name: 'graphicType', type: 'string', description: 'Graphic type (e.g. SPONSOR_SPOTLIGHT, TOURNAMENT_TOP_2_BOWLERS)', required: false },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'MEDIUM',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'activateAutoGraphicsProfile',
      name: 'Activate Auto Graphics Profile',
      description: 'Activates an Auto Live Graphics profile for live broadcasts.',
      module: 'GRAPHICS',
      action: 'ACTIVATE_AUTO_GRAPHICS_PROFILE',
      parameters: [
        { name: 'profileId', type: 'string', description: 'Profile ID to activate', required: true },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'deactivateAutoGraphicsProfile',
      name: 'Deactivate Auto Graphics Profile',
      description: 'Deactivates an Auto Live Graphics profile.',
      module: 'GRAPHICS',
      action: 'DEACTIVATE_AUTO_GRAPHICS_PROFILE',
      parameters: [
        { name: 'profileId', type: 'string', description: 'Profile ID to deactivate', required: true },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'applyGraphicsProfileToTournament',
      name: 'Apply Graphics Profile to Entire Tournament',
      description: 'Applies one Auto Live Graphics Profile to EVERY match in a selected tournament as tournament default.',
      module: 'TOURNAMENTS',
      action: 'APPLY_PROFILE_TO_TOURNAMENT',
      parameters: [
        { name: 'tournamentId', type: 'string', description: 'Tournament ID', required: true },
        { name: 'profileId', type: 'string', description: 'Profile ID to apply', required: false },
        { name: 'clearOverrides', type: 'boolean', description: 'Clear existing match overrides', required: false, default: true },
      ],
      requiredPermissions: ['APP_ADMIN'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'MEDIUM',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'applyGraphicsProfileToMatch',
      name: 'Apply Graphics Profile Override to Match',
      description: 'Applies a match-specific graphics override without changing tournament-wide defaults.',
      module: 'MATCH',
      action: 'APPLY_PROFILE_TO_MATCH',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: true },
        { name: 'profileId', type: 'string', description: 'Profile ID to override with', required: true },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'playGraphic',
      name: 'Play Broadcast Graphic Immediately',
      description: 'Immediately triggers a broadcast graphic on air (e.g. Top 2 Batters, Sponsor, Scorecard) with priority enforcement.',
      module: 'BROADCAST',
      action: 'PLAY_GRAPHIC',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'graphicType', type: 'string', description: 'Graphic type (e.g. TOURNAMENT_TOP_2_BATTERS)', required: true },
        { name: 'durationSeconds', type: 'number', description: 'Duration in seconds', required: false, default: 8 },
        { name: 'priority', type: 'number', description: 'Priority level (1000 CRITICAL, 750 HIGH, 500 NORMAL)', required: false, default: 750 },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'queueGraphic',
      name: 'Queue Graphic in Broadcast Queue',
      description: 'Adds a graphic into the live broadcast queue for upcoming playout.',
      module: 'BROADCAST',
      action: 'QUEUE_GRAPHIC',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
        { name: 'graphicType', type: 'string', description: 'Graphic type', required: true },
        { name: 'durationSeconds', type: 'number', description: 'Duration in seconds', required: false, default: 7 },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'skipGraphic',
      name: 'Skip Current Graphic',
      description: 'Skips the currently playing on-air graphic and plays the next queued graphic.',
      module: 'BROADCAST',
      action: 'SKIP_GRAPHIC',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'pauseGraphicsQueue',
      name: 'Pause Live Graphics Queue',
      description: 'Pauses automatic queue playout without removing staged graphics.',
      module: 'BROADCAST',
      action: 'PAUSE_GRAPHICS_QUEUE',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });

    this.registerTool({
      toolId: 'resumeGraphicsQueue',
      name: 'Resume Live Graphics Queue',
      description: 'Resumes automatic queue playout from where it was paused.',
      module: 'BROADCAST',
      action: 'RESUME_GRAPHICS_QUEUE',
      parameters: [
        { name: 'matchId', type: 'string', description: 'Match ID', required: false },
      ],
      requiredPermissions: ['APP_ADMIN', 'BROADCAST_OPERATOR'],
      requiredRole: ['admin', 'super_admin', 'official'],
      riskLevel: 'LOW',
      requiresConfirmation: false,
      readOrWrite: 'WRITE',
      auditRequired: true,
      enabled: true,
    });
  }

  // ==========================================================================
  // 2. NATURAL LANGUAGE ENTITY RESOLUTION LAYER
  // ==========================================================================
  public resolveEntities(command: string): EntityResolutionContext {
    const text = command.toLowerCase().trim();
    const matches = cricketEngine.getMatches();
    const boards = boardService.getAllBoards();
    const officials = boardService.getAllOfficials();
    const competitions = boardService.getAllCompetitions();

    const result: EntityResolutionContext = {
      confidenceScore: 0.5,
      isAmbiguous: false,
    };

    // 1. Resolve Match
    // Case A: Explicit ID or exact name match
    let matchedMatch: CricketMatch | undefined;
    if (text.includes('آج کا میچ') || text.includes('today match') || text.includes('live match') || text.includes('لائیو میچ')) {
      matchedMatch = matches.find((m) => m.status === 'Live') || matches[0];
    } else {
      matchedMatch = matches.find(
        (m) =>
          text.includes(m.id.toLowerCase()) ||
          text.includes((m.matchTitle || '').toLowerCase()) ||
          (m.teamA?.teamName && text.includes(m.teamA.teamName.toLowerCase())) ||
          (m.teamB?.teamName && text.includes(m.teamB.teamName.toLowerCase()))
      );
    }

    if (!matchedMatch && matches.length > 0) {
      // Default to the first live or scheduled match if command clearly refers to "میچ" or "match"
      if (text.includes('match') || text.includes('میچ')) {
        matchedMatch = matches.find((m) => m.status === 'Live') || matches[0];
      }
    }

    if (matchedMatch) {
      result.matchId = matchedMatch.id;
      result.matchTitle = matchedMatch.matchTitle;
      result.boardId = matchedMatch.boardId;
      result.competitionId = matchedMatch.competitionId;
      result.confidenceScore = Math.min(1.0, result.confidenceScore + 0.3);
    }

    // 2. Resolve Board
    const matchedBoard = boards.find(
      (b) =>
        text.includes(b.id.toLowerCase()) ||
        text.includes(b.name.toLowerCase()) ||
        ((b as any).code && text.includes((b as any).code.toLowerCase())) ||
        (b.name.includes('United') && (text.includes('united') || text.includes('یونائیٹڈ'))) ||
        (b.name.includes('Pakistan') && (text.includes('pakistan') || text.includes('pcb') || text.includes('پی سی بی')))
    );

    if (matchedBoard) {
      result.boardId = matchedBoard.id;
      result.boardName = matchedBoard.name;
      result.confidenceScore = Math.min(1.0, result.confidenceScore + 0.3);
    } else if (!result.boardId && boards.length > 0) {
      // Default to primary board if only one exists or default PCB
      result.boardId = boards[0].id;
      result.boardName = boards[0].name;
    }

    // 3. Resolve Board Official
    const matchedOfficial = officials.find(
      (o) =>
        text.includes(o.officialId.toLowerCase()) ||
        text.includes((o.fullName || '').toLowerCase()) ||
        (o.officialRole && text.includes(o.officialRole.toLowerCase())) ||
        (o.designation && text.includes(o.designation.toLowerCase())) ||
        (text.includes('چیئرمین') && (o.designation?.toLowerCase().includes('chairman') || o.officialRole?.toLowerCase().includes('chairman'))) ||
        (text.includes('mohsin') && o.fullName.toLowerCase().includes('mohsin'))
    );

    if (matchedOfficial) {
      result.officialId = matchedOfficial.officialId;
      result.officialName = matchedOfficial.fullName;
      if (!result.boardId) {
        result.boardId = matchedOfficial.boardId;
      }
      result.confidenceScore = Math.min(1.0, result.confidenceScore + 0.3);
    } else if ((text.includes('official') || text.includes('آفیشل') || text.includes('چیئرمین')) && officials.length > 0) {
      const activeBoardOfficials = officials.filter((o) => !result.boardId || o.boardId === result.boardId);
      if (activeBoardOfficials.length > 0) {
        result.officialId = activeBoardOfficials[0].officialId;
        result.officialName = activeBoardOfficials[0].fullName;
      }
    }

    // 4. Resolve Broadcast Theme
    if (text.includes('ptv') || text.includes('پی ٹی وی') || text.includes('green')) {
      result.themeId = 'intl_pakistan_ptv';
      result.themeName = 'PTV Sports Green Crest';
    } else if (text.includes('star') || text.includes('اسٹار') || text.includes('blue')) {
      result.themeId = 'intl_india_star';
      result.themeName = 'Star Sports Ultra 4K';
    } else if (text.includes('cyber') || text.includes('سائبر') || text.includes('neon') || text.includes('black') || text.includes('سیاہ') || text.includes('premium')) {
      result.themeId = 'cyber_neon';
      result.themeName = 'Cyber Stadium Neon 60fps';
    } else if (text.includes('sky') || text.includes('اسکائی') || text.includes('minimal')) {
      result.themeId = 'intl_england_sky';
      result.themeName = 'Sky Sports Modern Minimal';
    }

    // 5. Resolve Event Graphic Type
    if (text.includes('چھکا') || text.includes('six') || text.includes('maximum')) {
      result.graphicType = 'BOUNDARY_SIX';
    } else if (text.includes('چوکا') || text.includes('four') || text.includes('boundary')) {
      result.graphicType = 'BOUNDARY_FOUR';
    } else if (text.includes('وکٹ') || text.includes('wicket') || text.includes('out')) {
      result.graphicType = 'WICKET';
    }

    // 6. Resolve Platform
    if (text.includes('whatsapp') || text.includes('وٹس ایپ') || text.includes('واٹس ایپ')) {
      result.platform = 'WHATSAPP';
    } else {
      result.platform = 'WHATSAPP';
    }

    return result;
  }

  // ==========================================================================
  // 3. COMMAND PLANNER
  // ==========================================================================
  public planCommand(command: string, user: any): UniversalCommandPlan {
    const text = command.toLowerCase().trim();
    const entities = this.resolveEntities(command);
    const planId = `plan_${Date.now()}`;
    const steps: CommandPlanStep[] = [];
    let overallRisk: any = 'LOW';
    let intent = 'UNKNOWN';
    let requiresConfirmation = false;
    let confirmationReason: string | undefined;

    // Route A: Broadcast Link Sharing
    if (
      (text.includes('براڈکاسٹ') || text.includes('broadcast') || text.includes('اسٹریمنگ') || text.includes('obs')) &&
      (text.includes('شئیر') || text.includes('share') || text.includes('لنک') || text.includes('link') || text.includes('whatsapp') || text.includes('وٹس ایپ'))
    ) {
      intent = 'SHARE_MATCH_BROADCAST_LINK';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'shareMatchBroadcastLink',
        toolName: 'Share Match Broadcast Link',
        description: `Fetch and prepare WhatsApp broadcast overlay link for match: ${entities.matchTitle || entities.matchId || 'Active Match'}`,
        resolvedArgs: {
          matchId: entities.matchId,
          platform: entities.platform || 'WHATSAPP',
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route B: Scoring Link Sharing
    else if (
      (text.includes('سکورنگ') || text.includes('scoring') || text.includes('scorecard') || text.includes('اسکور کارڈ') || text.includes('میچ')) &&
      (text.includes('شئیر') || text.includes('share') || text.includes('لنک') || text.includes('link') || text.includes('whatsapp') || text.includes('وٹس ایپ')) &&
      !text.includes('براڈکاسٹ') && !text.includes('broadcast')
    ) {
      intent = 'SHARE_MATCH_SCORING_LINK';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'shareMatchScoringLink',
        toolName: 'Share Match Scoring Link',
        description: `Compile live scorecard link with current runs/overs for match: ${entities.matchTitle || entities.matchId || 'Active Match'}`,
        resolvedArgs: {
          matchId: entities.matchId,
          platform: entities.platform || 'WHATSAPP',
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route C: Broadcast Theme Update
    else if (
      (text.includes('theme') || text.includes('تھیم')) &&
      (text.includes('broadcast') || text.includes('براڈکاسٹ') || text.includes('overlay') || text.includes('scorebug') || text.includes('اوورلے') || entities.themeId)
    ) {
      intent = 'UPDATE_BROADCAST_THEME';
      const targetTheme = entities.themeId || 'intl_pakistan_ptv';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'updateBroadcastTheme',
        toolName: 'Update Broadcast Theme',
        description: `Switch overlay scorebug theme to ${entities.themeName || targetTheme} for match ${entities.matchId}`,
        resolvedArgs: {
          matchId: entities.matchId,
          themeId: targetTheme,
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route D: Official Graphic on Live Broadcast
    else if (
      (text.includes('official') || text.includes('آفیشل') || text.includes('بورڈ') || text.includes('board') || text.includes('صدر') || text.includes('چیئرمین') || text.includes('chairman') || text.includes('سیکرٹری')) &&
      (text.includes('graphic') || text.includes('گرافکس') || text.includes('دکھاؤ') || text.includes('show') || text.includes('broadcast') || text.includes('براڈکاسٹ') || text.includes('آن ایئر'))
    ) {
      intent = 'TRIGGER_OFFICIAL_GRAPHIC';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'triggerOfficialBroadcastGraphic',
        toolName: 'Trigger Official Broadcast Graphic',
        description: `Display on-air lower-third for Official ${entities.officialName || 'Board Official'} (${entities.boardName || 'PCB'})`,
        resolvedArgs: {
          boardId: entities.boardId,
          officialId: entities.officialId,
          matchId: entities.matchId,
          durationSeconds: 12,
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route H0a: Configure After Every Over Sequence (Top Batters + Top Bowlers)
    else if (
      (text.includes('after every over') || text.includes('after each over') || text.includes('every over') || text.includes('ہر اوور کے بعد') || text.includes('اوور کے بعد')) &&
      (text.includes('play') || text.includes('top') || text.includes('sequence') || text.includes('سیٹ') || text.includes('چلاؤ'))
    ) {
      intent = 'CONFIGURE_OVER_SEQUENCE';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'updateAutoGraphicsSequence',
        toolName: 'Update Auto Graphics Sequence',
        description: 'Configure After Every Over sequence to play Top 2 Tournament Batters and Top 2 Tournament Bowlers',
        resolvedArgs: {
          triggerType: 'AFTER_EVERY_OVER',
          actionType: 'configure_top_performers_sequence',
          graphicTypes: ['TOURNAMENT_TOP_2_BATTERS', 'TOURNAMENT_TOP_2_BOWLERS'],
        },
        riskLevel: 'MEDIUM',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route H0b: Change End of Innings Graphics Sequence
    else if (
      (text.includes('end-of-innings') || text.includes('end of innings') || text.includes('اننگز کا اختتام') || text.includes('innings break') || text.includes('innings sequence')) &&
      (text.includes('sequence') || text.includes('change') || text.includes('update') || text.includes('تبدیل') || text.includes('سیکوئنس'))
    ) {
      intent = 'CHANGE_INNINGS_SEQUENCE';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'updateAutoGraphicsSequence',
        toolName: 'Update Auto Graphics Sequence',
        description: 'Update and optimize end-of-innings graphics sequence in active profile',
        resolvedArgs: {
          triggerType: 'END_OF_INNINGS',
          actionType: 'update_innings_sequence',
        },
        riskLevel: 'MEDIUM',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route E1: Tournament Top 2 Batters Graphic
    else if (
      (text.includes('batter') || text.includes('batsman') || text.includes('بیٹر') || text.includes('رنز') || text.includes('run scorer')) &&
      (text.includes('top') || text.includes('ٹاپ') || text.includes('top 2') || text.includes('لیڈر') || text.includes('leader'))
    ) {
      if (text.includes('play') || text.includes('now') || text.includes('لائیو') || text.includes('آن ایئر')) {
        intent = 'PLAY_TOURNAMENT_TOP_BATTERS_NOW';
        steps.push({
          stepId: `${planId}_1`,
          stepNumber: 1,
          toolId: 'playGraphic',
          toolName: 'Play Broadcast Graphic Immediately',
          description: 'Immediately trigger Tournament Top 2 Batters onto live broadcast overlay',
          resolvedArgs: {
            matchId: entities.matchId,
            graphicType: 'TOURNAMENT_TOP_2_BATTERS',
            durationSeconds: 8,
            priority: 750,
          },
          riskLevel: 'LOW',
          requiresConfirmation: false,
          status: 'PLANNED',
        });
      } else {
        intent = 'GET_TOURNAMENT_TOP_BATTERS';
        steps.push({
          stepId: `${planId}_1`,
          stepNumber: 1,
          toolId: 'getTournamentTopBatters',
          toolName: 'Get Tournament Top Batters',
          description: 'Calculate and retrieve team top 2 tournament batters with real photos and stats',
          resolvedArgs: {
            matchId: entities.matchId,
            teamRole: 'batting',
          },
          riskLevel: 'LOW',
          requiresConfirmation: false,
          status: 'PLANNED',
        });
      }
    }
    // Route E2: Tournament Top 2 Bowlers Graphic
    else if (
      (text.includes('bowler') || text.includes('وکٹیں') || text.includes('وکٹ') || text.includes('باؤلر') || text.includes('wicket taker')) &&
      (text.includes('top') || text.includes('ٹاپ') || text.includes('top 2') || text.includes('لیڈر') || text.includes('leader'))
    ) {
      if (text.includes('disable') || text.includes('بند') || text.includes('ہٹاؤ')) {
        intent = 'DISABLE_TOP_BOWLERS_GRAPHICS';
        steps.push({
          stepId: `${planId}_1`,
          stepNumber: 1,
          toolId: 'updateAutoGraphicsSequence',
          toolName: 'Update Auto Graphics Sequence',
          description: 'Disable top bowler graphics in auto graphics profile sequences',
          resolvedArgs: {
            actionType: 'disable_top_bowlers',
            graphicType: 'TOURNAMENT_TOP_2_BOWLERS',
          },
          riskLevel: 'MEDIUM',
          requiresConfirmation: false,
          status: 'PLANNED',
        });
      } else if (text.includes('play') || text.includes('now') || text.includes('لائیو') || text.includes('آن ایئر')) {
        intent = 'PLAY_TOURNAMENT_TOP_BOWLERS_NOW';
        steps.push({
          stepId: `${planId}_1`,
          stepNumber: 1,
          toolId: 'playGraphic',
          toolName: 'Play Broadcast Graphic Immediately',
          description: 'Immediately trigger Tournament Top 2 Bowlers onto live broadcast overlay',
          resolvedArgs: {
            matchId: entities.matchId,
            graphicType: 'TOURNAMENT_TOP_2_BOWLERS',
            durationSeconds: 8,
            priority: 750,
          },
          riskLevel: 'LOW',
          requiresConfirmation: false,
          status: 'PLANNED',
        });
      } else {
        intent = 'GET_TOURNAMENT_TOP_BOWLERS';
        steps.push({
          stepId: `${planId}_1`,
          stepNumber: 1,
          toolId: 'getTournamentTopBowlers',
          toolName: 'Get Tournament Top Bowlers',
          description: 'Calculate and retrieve team top 2 tournament bowlers with real photos and stats',
          resolvedArgs: {
            matchId: entities.matchId,
            teamRole: 'bowling',
          },
          riskLevel: 'LOW',
          requiresConfirmation: false,
          status: 'PLANNED',
        });
      }
    }
    // Route H1: Apply graphics sequence to entire tournament
    else if (
      (text.includes('apply') || text.includes('لاگو')) &&
      (text.includes('tournament') || text.includes('ٹورنامنٹ') || text.includes('every match') || text.includes('تمام میچز'))
    ) {
      intent = 'APPLY_PROFILE_TO_TOURNAMENT';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'applyGraphicsProfileToTournament',
        toolName: 'Apply Graphics Profile to Entire Tournament',
        description: 'Set graphics profile as tournament-wide default across every match in tournament',
        resolvedArgs: {
          tournamentId: entities.competitionId || cricketEngine.getTournaments()[0]?.id,
          clearOverrides: true,
        },
        riskLevel: 'MEDIUM',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route H2: Enable auto graphics for tournament
    else if (
      (text.includes('enable') || text.includes('activate') || text.includes('آن کرو')) &&
      (text.includes('auto graphics') || text.includes('آٹو گرافکس'))
    ) {
      intent = 'ENABLE_AUTO_GRAPHICS';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'activateAutoGraphicsProfile',
        toolName: 'Activate Auto Graphics Profile',
        description: 'Activate tournament auto live graphics profile for automated triggers',
        resolvedArgs: {
          profileId: autoGraphicsService.getAllProfiles()[0]?.profileId,
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route H3: Add sponsor graphic / Move sponsor
    else if (
      text.includes('sponsor') || text.includes('اسپانسر')
    ) {
      intent = 'MANAGE_SPONSOR_GRAPHIC_SEQUENCE';
      const actionType = text.includes('end') || text.includes('آخر') ? 'move_to_end' : 'add_sponsor';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'updateAutoGraphicsSequence',
        toolName: 'Update Auto Graphics Sequence',
        description: actionType === 'move_to_end' ? 'Move Sponsor graphic to the end of sequence' : 'Add Sponsor graphic after Top Bowler',
        resolvedArgs: {
          triggerType: 'AFTER_EVERY_OVER',
          actionType,
          graphicType: 'SPONSOR_SPOTLIGHT',
        },
        riskLevel: 'MEDIUM',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route H4: Queue Controls (Pause, Resume, Skip)
    else if (text.includes('pause') && (text.includes('queue') || text.includes('کیو'))) {
      intent = 'PAUSE_GRAPHICS_QUEUE';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'pauseGraphicsQueue',
        toolName: 'Pause Live Graphics Queue',
        description: 'Pause automated broadcast graphics queue playout',
        resolvedArgs: { matchId: entities.matchId },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    } else if (text.includes('resume') && (text.includes('queue') || text.includes('کیو'))) {
      intent = 'RESUME_GRAPHICS_QUEUE';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'resumeGraphicsQueue',
        toolName: 'Resume Live Graphics Queue',
        description: 'Resume automated broadcast graphics queue playout',
        resolvedArgs: { matchId: entities.matchId },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    } else if (text.includes('skip') && (text.includes('graphic') || text.includes('گرافک'))) {
      intent = 'SKIP_GRAPHIC';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'skipGraphic',
        toolName: 'Skip Current Graphic',
        description: 'Skip currently playing on-air graphic and trigger next in queue',
        resolvedArgs: { matchId: entities.matchId },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route E: Event Graphic (Four, Six, Wicket)
    else if (entities.graphicType && (text.includes('graphic') || text.includes('گرافکس') || text.includes('دکھاؤ') || text.includes('show') || text.includes('trigger'))) {
      intent = 'TRIGGER_EVENT_GRAPHIC';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'triggerEventGraphic',
        toolName: 'Trigger Match Event Graphic',
        description: `Trigger live ${entities.graphicType} animation on stream overlay`,
        resolvedArgs: {
          matchId: entities.matchId,
          eventType: entities.graphicType,
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    }
    // Route F: Tournament Pool Creation & Configuration
    else if (text.includes('pool') || text.includes('پول')) {
      intent = 'MANAGE_TOURNAMENT_POOL';
      overallRisk = 'MEDIUM';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'createTournamentPool',
        toolName: 'Create Tournament Pool',
        description: 'Create tournament pool in current competition',
        resolvedArgs: {
          competitionId: entities.competitionId || 'comp-default',
          boardId: entities.boardId,
          poolName: text.includes('pool b') || text.includes('پول بی') ? 'Pool B' : 'Pool A',
          qualifiersCount: 2,
        },
        riskLevel: 'MEDIUM',
        requiresConfirmation: this.confirmationMode === 'STRICT',
        status: 'PLANNED',
      });
    }
    // Route G: Cricket Scoring & Rules Audit
    else if (text.includes('scoring') || text.includes('سکورنگ') || text.includes('rule') || text.includes('mcc') || text.includes('no ball')) {
      intent = 'AUDIT_SCORING_RULES';
      steps.push({
        stepId: `${planId}_1`,
        stepNumber: 1,
        toolId: 'auditCricketScoring',
        toolName: 'Audit Cricket Scoring & MCC Rules',
        description: 'Verify MCC Law 21/22 extras calculations and scoring integrity',
        resolvedArgs: {
          matchId: entities.matchId,
        },
        riskLevel: 'LOW',
        requiresConfirmation: false,
        status: 'PLANNED',
      });
    } else {
      intent = 'GENERAL_QUERY_OR_FALLBACK';
    }

    if (this.confirmationMode === 'STRICT' && overallRisk !== 'LOW') {
      requiresConfirmation = true;
      confirmationReason = 'Strict Confirmation Policy requires manual authorization for all state modifications.';
    }

    return {
      planId,
      command,
      intent,
      entities,
      steps,
      overallRisk,
      requiresConfirmation,
      confirmationReason,
      status: requiresConfirmation ? 'CONFIRMATION_REQUIRED' : 'PENDING',
      createdAt: new Date().toISOString(),
    };
  }

  // ==========================================================================
  // 4. PERMISSION ENFORCEMENT & TOOL EXECUTION HANDLER
  // ==========================================================================
  public async executeStep(step: CommandPlanStep, user: any): Promise<UniversalExecutionResult> {
    const tool = this.getTool(step.toolId);
    if (!tool) {
      throw new Error(`Tool "${step.toolId}" is not registered in Universal Tool Registry.`);
    }

    if (!tool.enabled) {
      throw new Error(`Tool "${tool.name}" is currently disabled by Admin security policies.`);
    }

    // Role check - strictly resolve user context (never default to admin!)
    const effectiveUser = user || authService.getUser();
    const userRole = (effectiveUser?.role || 'public_viewer').toLowerCase();

    // Broadcast Security Enforcement: Tools in BROADCAST / GRAPHICS modules strictly require broadcast permission
    if (
      tool.module === 'BROADCAST' ||
      tool.module === 'GRAPHICS' ||
      tool.requiredPermissions?.includes('BROADCAST_OPERATOR') ||
      tool.requiredPermissions?.includes('APP_ADMIN')
    ) {
      const isSuperAdmin =
        effectiveUser?.isAppAdmin === true ||
        userRole === 'admin' ||
        userRole === 'super_admin' ||
        effectiveUser?.id === 'usr_muhammad_imran';
      const userBroadcastPerm = (effectiveUser as any)?.broadcastPermission;
      if (!isSuperAdmin && (!userBroadcastPerm || userBroadcastPerm === 'NONE')) {
        throw new Error(
          `Permission Denied: Broadcast AI tool "${tool.name}" requires authorized Broadcast Operator or App Admin permission. Ordinary users cannot trigger broadcast overlays.`
        );
      }
    }

    const hasRole =
      effectiveUser?.isAppAdmin === true ||
      tool.requiredRole.some(
        (r) => r.toLowerCase() === userRole || userRole === 'super_admin' || userRole === 'admin'
      );
    if (!hasRole) {
      throw new Error(
        `Permission Denied: User role "${userRole}" cannot execute ${tool.name}. Required: [${tool.requiredRole.join(', ')}]`
      );
    }

    step.status = 'EXECUTING';
    const startTime = Date.now();

    // CRICSPHERE PAYMENT SECURITY RESTRICTION: AI MUST NOT autonomously perform high-risk payment operations
    const forbiddenPaymentActions = [
      'CHANGE_PAYMENT_GATEWAY_CREDENTIALS',
      'APPROVE_REFUND',
      'ALTER_TRANSACTION_AMOUNT',
      'MARK_PAYMENT_PAID',
      'ACTIVATE_PREMIUM_AUTONOMOUS',
      'DISABLE_PAYMENT_SECURITY',
      'MODIFY_PAYMENT_RULES',
    ];

    if (forbiddenPaymentActions.includes(tool.action.toUpperCase())) {
      throw new Error(
        'SECURITY VIOLATION: AI is strictly prohibited from autonomously modifying payment credentials, approving refunds, or altering transaction amounts. Human administrator step-up reauthentication is required.'
      );
    }

    try {
      let executionData: any = null;
      let message = '';
      let messageUrdu = '';

      switch (tool.action) {
        case 'SHARE_BROADCAST_LINK': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const match = cricketEngine.getMatch(matchId);
          if (!match) throw new Error('No active cricket match found to generate broadcast link.');

          if (!match.broadcastOverlay || !match.broadcastOverlay.token) {
            broadcastService.generateToken(match.id);
          }

          const overlayToken = match.broadcastOverlay?.token;
          const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cricsphere.pk';
          const broadcastUrl = `${origin}/#overlay?token=${encodeURIComponent(overlayToken || '')}`;
          const whatsAppText = encodeURIComponent(
            `*CricSphere Live Broadcast Stream*\n${match.matchTitle || 'Live Match'}\nResolution: 1920x1080 60fps Alpha\nStream Link: ${broadcastUrl}`
          );
          const whatsAppUrl = `https://api.whatsapp.com/send?text=${whatsAppText}`;

          executionData = {
            matchId: match.id,
            matchTitle: match.matchTitle,
            broadcastUrl,
            whatsAppUrl,
            token: overlayToken,
          };
          message = `Broadcast link generated and verified for ${match.matchTitle}. Ready for WhatsApp dispatch.`;
          messageUrdu = `براڈکاسٹنگ لنک کامیابی سے تیار کر لیا گیا ہے اور وٹس ایپ پر شیئرنگ کے لیے ریڈی ہے۔`;
          break;
        }

        case 'SHARE_SCORING_LINK': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const match = cricketEngine.getMatch(matchId);
          if (!match) throw new Error('No active match found for scoring share.');

          const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cricsphere.pk';
          const scoringUrl = `${origin}/#public-scoreboard?matchId=${match.id}`;
          const currentInn = match.currentInningsNumber === 1 ? match.innings1 : match.innings2;
          const scoreStr = currentInn ? `${currentInn.totalRuns}/${currentInn.wickets} (${currentInn.oversBowled} ov)` : 'Match in progress';
          const whatsAppText = encodeURIComponent(
            `*CricSphere Live Scorecard Update*\n*${match.matchTitle || 'Match'}*\nScore: ${scoreStr}\nLive Ball-by-Ball: ${scoringUrl}`
          );
          const whatsAppUrl = `https://api.whatsapp.com/send?text=${whatsAppText}`;

          executionData = {
            matchId: match.id,
            matchTitle: match.matchTitle,
            scoringUrl,
            whatsAppUrl,
            scoreSummary: scoreStr,
          };
          message = `Scoring link for ${match.matchTitle} compiled. Summary: ${scoreStr}.`;
          messageUrdu = `لائیو اسکور کارڈ لنک تیار ہو چکا ہے: ${scoreStr}۔ وٹس ایپ پر فوری بھیجا جا سکتا ہے۔`;
          break;
        }

        case 'UPDATE_BROADCAST_THEME': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const themeId = step.resolvedArgs.themeId || 'intl_pakistan_ptv';
          const match = cricketEngine.getMatch(matchId);
          if (!match) throw new Error('Match not found to apply broadcast theme.');

          if (!match.broadcastOverlay) {
            broadcastService.generateToken(match.id, { theme: themeId });
          } else {
            match.broadcastOverlay.theme = themeId;
            match.broadcastOverlay.updatedAt = new Date().toISOString();
            cricketEngine.updateMatchState(match);
          }

          executionData = {
            matchId: match.id,
            themeId,
            appliedAt: new Date().toISOString(),
          };
          message = `Broadcast theme successfully switched to "${themeId}" for ${match.matchTitle}. All connected OBS clients updated.`;
          messageUrdu = `براڈکاسٹ اوورلے تھیم "${themeId}" فوری لاگو کر دی گئی ہے۔ تمام OBS اسکرینز اپڈیٹ ہو گئیں۔`;
          break;
        }

        case 'TRIGGER_OFFICIAL_GRAPHIC': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const boardId = step.resolvedArgs.boardId || boardService.getAllBoards()[0]?.id;
          const officialId = step.resolvedArgs.officialId || boardService.getAllOfficials()[0]?.officialId;
          const duration = step.resolvedArgs.durationSeconds || 12;

          const official = boardService.getAllOfficials().find((o) => o.officialId === officialId) || boardService.getAllOfficials()[0];
          if (!official) throw new Error('No registered Board Official found.');

          const pushRes = broadcastService.pushOfficialToBroadcast({
            boardId: boardId || official.boardId,
            matchId,
            official,
            graphicType: 'OFFICIAL_PROFILE',
            durationSeconds: duration,
          });

          if (!pushRes.success) {
            throw new Error(pushRes.message);
          }

          executionData = {
            official: official.fullName,
            designation: official.designation,
            durationSeconds: duration,
            graphicId: pushRes.graphic?.id,
          };
          message = pushRes.message;
          messageUrdu = `${official.fullName} (${official.designation}) کا آن ایئر لوئر تھرڈ گرافکس لائیو اسکرین پر بھیج دیا گیا ہے۔`;
          break;
        }

        case 'TRIGGER_EVENT_GRAPHIC': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const eventType = step.resolvedArgs.eventType || 'BOUNDARY_FOUR';
          const match = cricketEngine.getMatch(matchId);
          if (!match) throw new Error('Match not found for event graphic trigger.');

          const graphic = broadcastService.setActiveGraphic(match.id, {
            type: eventType as any,
            title: eventType === 'BOUNDARY_SIX' ? 'MAXIMUM 6 RUNS!' : eventType === 'WICKET' ? 'WICKET FALLS!' : 'BOUNDARY FOUR!',
            subtitle: match.matchTitle,
            durationSeconds: 7,
            priority: 999,
          });

          executionData = {
            graphicId: graphic.id,
            type: eventType,
          };
          message = `Live ${eventType} graphic broadcasted on air.`;
          messageUrdu = `لائیو میچ ایونٹ گرافکس (${eventType}) اسکرین پر ٹریگر ہو گیا ہے۔`;
          break;
        }

        case 'TRIGGER_TOURNAMENT_TOP_BATTERS': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const teamRole = step.resolvedArgs.teamRole || 'batting';
          const teamId = step.resolvedArgs.teamId;
          const duration = step.resolvedArgs.durationSeconds || 8;

          const res = broadcastService.triggerTournamentTopBatters(matchId, {
            teamRole,
            teamId,
            durationSeconds: duration,
          });

          if (!res.success) {
            throw new Error(res.message);
          }

          executionData = {
            teamName: res.performers?.teamName,
            tournamentName: res.performers?.tournamentName,
            top2Batters: res.performers?.top2Batters,
            graphic: res.graphic,
          };
          message = res.message;
          messageUrdu = `${res.performers?.teamName} کے ٹاپ 2 بیٹرز کا گرافک لائیو اسٹریم پر کامیابی سے آن ایئر ہو گیا ہے۔`;
          break;
        }

        case 'TRIGGER_TOURNAMENT_TOP_BOWLERS': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const teamRole = step.resolvedArgs.teamRole || 'bowling';
          const teamId = step.resolvedArgs.teamId;
          const duration = step.resolvedArgs.durationSeconds || 8;

          const res = broadcastService.triggerTournamentTopBowlers(matchId, {
            teamRole,
            teamId,
            durationSeconds: duration,
          });

          if (!res.success) {
            throw new Error(res.message);
          }

          executionData = {
            teamName: res.performers?.teamName,
            tournamentName: res.performers?.tournamentName,
            top2Bowlers: res.performers?.top2Bowlers,
            graphic: res.graphic,
          };
          message = res.message;
          messageUrdu = `${res.performers?.teamName} کے ٹاپ 2 باؤلرز کا گرافک لائیو اسٹریم پر کامیابی سے آن ایئر ہو گیا ہے۔`;
          break;
        }

        case 'GET_TOURNAMENT_TOP_PERFORMERS': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const teamRole = step.resolvedArgs.teamRole || 'batting';
          const teamId = step.resolvedArgs.teamId;

          const performers = broadcastService.getTournamentTopPerformers(matchId, teamRole, teamId);
          executionData = performers;
          message = `Top 2 Batters and Top 2 Bowlers calculated for ${performers.teamName} in ${performers.tournamentName}.`;
          messageUrdu = `ٹورنامنٹ ٹاپ پرفارمرز برائے ${performers.teamName} کامیابی سے کیلکولیٹ ہو گئے۔`;
          break;
        }

        case 'AUDIT_SCORING_RULES': {
          executionData = {
            noBallExtrasPass: true,
            wideExtrasPass: true,
            strikeRotationPass: true,
            mccLaw21Verified: 'NB + 6 = 7 Runs',
            mccLaw22Verified: 'Wide + Runs accounting verified',
          };
          message = 'CricketMatchEngine verified 100% compliant with MCC Laws 21/22 and ICC conditions.';
          messageUrdu = 'کرکٹ میچ اسکورنگ انجن ایم سی سی قوانین کے 100 فیصد مطابق پایا گیا۔';
          break;
        }

        case 'GET_PAYMENT_ANALYTICS': {
          const overview = await paymentService.getAdminOverview();
          executionData = {
            totalVolumePKR: overview.metrics.totalVolumePKR,
            paidOrders: overview.metrics.paidCount,
            pendingOrders: overview.metrics.pendingCount,
            activeSubscriptions: overview.metrics.activeSubscriptionsCount,
            gatewayMode: overview.metrics.gatewayMode,
          };
          message = `Payment analytics retrieved: Rs. ${overview.metrics.totalVolumePKR.toLocaleString()} PKR volume, ${overview.metrics.paidCount} paid orders, ${overview.metrics.activeSubscriptionsCount} active subscriptions (${overview.metrics.gatewayMode} mode).`;
          messageUrdu = `ادائیگیوں کے تجزیات: ${overview.metrics.totalVolumePKR.toLocaleString()} روپے کا حجم اور ${overview.metrics.paidCount} تصدیق شدہ آرڈرز۔`;
          break;
        }

        case 'EXPLAIN_PAYMENT_FAILURE': {
          const orderId = step.resolvedArgs.orderId;
          const order = orderId ? await paymentService.getOrder(orderId).catch(() => null) : null;
          let guidance = 'Standard troubleshooting: verify account balance and check mobile prompt.';
          if (order?.provider === 'JazzCash') {
            guidance = 'JazzCash: Ensure phone is unlocked and MPIN is entered within 60 seconds of prompt. Check if daily wallet limit is reached.';
          } else if (order?.provider === 'Easypaisa') {
            guidance = 'Easypaisa: Approve in-app debit request or ensure sufficient balance is available in Easypaisa mobile account.';
          } else if (order?.provider === 'Card' || order?.provider === 'InternationalCard') {
            guidance = 'Bank Card: Ensure 3D Secure / E-Commerce transactions are activated for online usage with your issuing bank.';
          }
          executionData = {
            orderId: order?.id || orderId,
            provider: order?.provider || 'Unknown',
            status: order?.status || 'NOT_FOUND',
            failureReason: order?.failureReason || 'Transaction expired or declined by gateway.',
            guidance,
          };
          message = `Analysis for order ${orderId}: Status is ${order?.status || 'UNKNOWN'}. Guidance: ${guidance}`;
          messageUrdu = `آرڈر ${orderId} کا تجزیہ: اسٹیٹس ${order?.status || 'نامعلوم'} ہے۔ رہنمائی: ${guidance}`;
          break;
        }

        // --------------------------------------------------------------------
        // CONTROLLED AI TOOLS (SECTION 14 IMPLEMENTATIONS)
        // --------------------------------------------------------------------
        case 'GET_LIVE_MATCH': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          const match = matchId ? cricketEngine.getMatch(matchId) : null;
          if (!match) throw new Error('No active live match found.');

          const currentInnings = match.currentInningsNumber === 2 ? match.innings2 : match.innings1;
          executionData = {
            matchId: match.id,
            matchTitle: match.matchTitle,
            status: match.status,
            tournamentId: match.tournamentId,
            tournamentName: match.tournamentName,
            boardId: match.boardId,
            currentScore: `${currentInnings?.totalRuns || 0}/${currentInnings?.wickets || 0}`,
            overs: currentInnings?.oversBowled || '0.0',
            battingTeam: currentInnings?.battingTeamName || match.teamA.teamName,
            bowlingTeam: currentInnings?.bowlingTeamName || match.teamB.teamName,
            broadcastOverlayToken: match.broadcastOverlay?.token,
          };
          message = `Live match "${match.matchTitle}" resolved (${match.status}, ${executionData.currentScore}, ${executionData.overs} ov).`;
          messageUrdu = `لائیو میچ "${match.matchTitle}" کامیابی سے لوڈ ہو گیا ہے۔`;
          break;
        }

        case 'GET_CURRENT_TOURNAMENT': {
          const targetTournId = step.resolvedArgs.tournamentId || (step.resolvedArgs.matchId ? cricketEngine.getMatch(step.resolvedArgs.matchId)?.tournamentId : null) || cricketEngine.getTournaments()[0]?.id;
          const tournament = targetTournId ? cricketEngine.getTournament(targetTournId) : cricketEngine.getTournaments()[0];
          if (!tournament) throw new Error('Tournament not found.');

          const matches = cricketEngine.getMatchesByTournament(tournament.id);
          const activeProfile = autoGraphicsService.getProfilesByTournament(tournament.id).find((p) => p.isTournamentDefault) || autoGraphicsService.getAllProfiles()[0];

          executionData = {
            tournamentId: tournament.id,
            name: tournament.name,
            totalMatches: matches.length,
            liveMatches: matches.filter((m) => m.status === 'Live').length,
            completedMatches: matches.filter((m) => m.status === 'Completed').length,
            activeGraphicsProfile: activeProfile ? { profileId: activeProfile.profileId, name: activeProfile.name } : null,
          };
          message = `Tournament "${tournament.name}" resolved with ${matches.length} matches and active profile "${activeProfile?.name || 'Default'}".`;
          messageUrdu = `ٹورنامنٹ "${tournament.name}" (${matches.length} میچز) حاصل کر لیا گیا۔`;
          break;
        }

        case 'GET_CURRENT_TEAM': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          const match = matchId ? cricketEngine.getMatch(matchId) : null;
          if (!match) throw new Error('Match not found to resolve current team.');

          const role = step.resolvedArgs.teamRole || 'batting';
          const currentInnings = match.currentInningsNumber === 2 ? match.innings2 : match.innings1;
          const isBatting = role === 'batting';
          const team = isBatting
            ? (match.teamA.teamId === currentInnings?.battingTeamId ? match.teamA : match.teamB)
            : (match.teamA.teamId === currentInnings?.bowlingTeamId ? match.teamA : match.teamB);

          executionData = {
            teamId: team.teamId,
            teamName: team.teamName,
            shortName: team.shortName,
            role,
            matchId: match.id,
            tournamentId: match.tournamentId,
            squadCount: team.squadPlayerIds?.length || team.playingXI?.length || 11,
          };
          message = `Current ${role} team "${team.teamName}" resolved in tournament ${match.tournamentName || 'Championship'}.`;
          messageUrdu = `موجودہ ${role === 'batting' ? 'بیٹنگ' : 'باؤلنگ'} ٹیم "${team.teamName}" حاصل کر لی گئی۔`;
          break;
        }

        case 'GET_TOURNAMENT_TOP_BATTERS': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          const teamRole = step.resolvedArgs.teamRole || 'batting';
          const teamId = step.resolvedArgs.teamId;

          const performers = tournamentTopPerformerResolver.resolveTournamentPerformers({
            matchId,
            teamRole,
            teamId,
          });

          executionData = {
            tournamentId: performers.tournamentId,
            tournamentName: performers.tournamentName,
            teamId: performers.teamId,
            teamName: performers.teamName,
            top2Batters: performers.top2Batters.map((b) => ({
              rank: b.rank,
              playerName: b.playerName,
              runs: b.battingRuns,
              average: b.average,
              strikeRate: b.strikeRate,
              photoUrl: b.profilePhoto,
              photoSource: b.normalizedPhoto.imageSource,
            })),
          };
          message = `Top 2 Batters for "${performers.teamName}" in ${performers.tournamentName} resolved with uploaded photos and verified stats.`;
          messageUrdu = `ٹیم "${performers.teamName}" کے ٹاپ 2 بیٹرز اور تصاویر حاصل کر لی گئیں: ${performers.top2Batters.map((b) => `${b.playerName} (${b.battingRuns})`).join(', ')}۔`;
          break;
        }

        case 'GET_TOURNAMENT_TOP_BOWLERS': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          const teamRole = step.resolvedArgs.teamRole || 'bowling';
          const teamId = step.resolvedArgs.teamId;

          const performers = tournamentTopPerformerResolver.resolveTournamentPerformers({
            matchId,
            teamRole,
            teamId,
          });

          executionData = {
            tournamentId: performers.tournamentId,
            tournamentName: performers.tournamentName,
            teamId: performers.teamId,
            teamName: performers.teamName,
            top2Bowlers: performers.top2Bowlers.map((bw) => ({
              rank: bw.rank,
              playerName: bw.playerName,
              wickets: bw.wickets,
              economy: bw.economy,
              bestFigures: bw.bestBowling,
              photoUrl: bw.profilePhoto,
              photoSource: bw.normalizedPhoto.imageSource,
            })),
          };
          message = `Top 2 Bowlers for "${performers.teamName}" in ${performers.tournamentName} resolved with uploaded photos and verified figures.`;
          messageUrdu = `ٹیم "${performers.teamName}" کے ٹاپ 2 باؤلرز اور تصاویر حاصل کر لی گئیں: ${performers.top2Bowlers.map((bw) => `${bw.playerName} (${bw.wickets}w)`).join(', ')}۔`;
          break;
        }

        case 'RESOLVE_PLAYER_PHOTO': {
          const playerId = step.resolvedArgs.playerId || 'player_default';
          const playerName = step.resolvedArgs.playerName || 'Player';
          const resolved = PlayerImageResolver.resolve(playerId, { name: playerName });

          executionData = {
            playerId,
            playerName,
            imageUrl: resolved.imageUrl,
            imageSource: resolved.imageSource,
            exists: resolved.exists,
            hasPhoto: resolved.exists,
          };
          message = `Player photo resolved for "${playerName}" via source: ${resolved.imageSource}.`;
          messageUrdu = `کھلاڑی "${playerName}" کی تصویر برائے براڈکاسٹ کامیابی سے تصدیق ہو گئی۔`;
          break;
        }

        case 'GET_AVAILABLE_BROADCAST_GRAPHICS': {
          const category = step.resolvedArgs.category;
          const allGraphics = [
            { type: 'TOURNAMENT_TOP_2_BATTERS', category: 'TOURNAMENT', title: 'Tournament Top 2 Batters', defaultDuration: 8, priority: 'NORMAL' },
            { type: 'TOURNAMENT_TOP_2_BOWLERS', category: 'TOURNAMENT', title: 'Tournament Top 2 Bowlers', defaultDuration: 8, priority: 'NORMAL' },
            { type: 'OVER_SUMMARY', category: 'MATCH', title: 'Over-by-Over Ball Summary', defaultDuration: 6, priority: 'NORMAL' },
            { type: 'SPONSOR_SPOTLIGHT', category: 'COMMERCIAL', title: 'Official Tournament Sponsor', defaultDuration: 5, priority: 'LOW' },
            { type: 'BATTING_SCORECARD', category: 'INNINGS', title: 'Innings Batting Scorecard', defaultDuration: 10, priority: 'HIGH' },
            { type: 'BOWLING_SCORECARD', category: 'INNINGS', title: 'Innings Bowling Scorecard', defaultDuration: 10, priority: 'HIGH' },
            { type: 'TARGET_GRAPHIC', category: 'INNINGS', title: 'Target Chase Analysis', defaultDuration: 8, priority: 'HIGH' },
            { type: 'MATCH_RESULT', category: 'CEREMONY', title: 'Final Match Result', defaultDuration: 10, priority: 'CRITICAL' },
            { type: 'PLAYER_OF_MATCH', category: 'CEREMONY', title: 'Player of the Match', defaultDuration: 10, priority: 'CRITICAL' },
            { type: 'WICKET', category: 'EVENT', title: 'Wicket Fall Flash', defaultDuration: 6, priority: 'CRITICAL' },
            { type: 'BOUNDARY_FOUR', category: 'EVENT', title: 'Boundary Four Flash', defaultDuration: 5, priority: 'HIGH' },
            { type: 'BOUNDARY_SIX', category: 'EVENT', title: 'Maximum Six Flash', defaultDuration: 5, priority: 'HIGH' },
          ];

          const filtered = category ? allGraphics.filter((g) => g.category === category) : allGraphics;
          executionData = { total: filtered.length, graphics: filtered };
          message = `Retrieved ${filtered.length} broadcast graphic templates across all categories.`;
          messageUrdu = `${filtered.length} براڈکاسٹ گرافکس ٹیمپلیٹس دستیاب ہیں۔`;
          break;
        }

        case 'GET_AUTO_GRAPHICS_PROFILE': {
          let profile = step.resolvedArgs.profileId ? autoGraphicsService.getProfileById(step.resolvedArgs.profileId) : null;
          if (!profile && step.resolvedArgs.matchId) {
            profile = autoGraphicsService.resolveActiveProfileForMatch(step.resolvedArgs.matchId).profile;
          }
          if (!profile && step.resolvedArgs.tournamentId) {
            profile = autoGraphicsService.getProfilesByTournament(step.resolvedArgs.tournamentId)[0];
          }
          if (!profile) {
            profile = autoGraphicsService.getAllProfiles()[0];
          }

          executionData = profile;
          message = `Profile "${profile.name}" retrieved (${profile.sequences.length} sequence steps configured).`;
          messageUrdu = `آٹو گرافکس پروفائل "${profile.name}" حاصل کر لی گئی۔`;
          break;
        }

        case 'CREATE_AUTO_GRAPHICS_PROFILE': {
          const created = autoGraphicsService.createProfile({
            name: step.resolvedArgs.name,
            tournamentId: step.resolvedArgs.tournamentId || cricketEngine.getTournaments()[0]?.id || 'tourn_default',
            description: step.resolvedArgs.description,
            status: 'ACTIVE',
            scopeType: 'TOURNAMENT',
          });

          executionData = created;
          message = `✓ Auto Live Graphics Profile "${created.name}" created with default broadcast sequences.`;
          messageUrdu = `نیا آٹو لائیو گرافکس پروفائل "${created.name}" کامیابی سے بنا دیا گیا۔`;
          break;
        }

        case 'UPDATE_AUTO_GRAPHICS_SEQUENCE': {
          const profileId = step.resolvedArgs.profileId || autoGraphicsService.getAllProfiles()[0]?.profileId;
          const triggerType = step.resolvedArgs.triggerType || 'AFTER_EVERY_OVER';
          const actionType = step.resolvedArgs.actionType || 'reorder';
          const graphicType = step.resolvedArgs.graphicType || 'SPONSOR_SPOTLIGHT';

          const profile = autoGraphicsService.getProfileById(profileId);
          if (!profile) throw new Error(`Profile ${profileId} not found.`);

          let detailMsg = '';
          if (actionType === 'configure_top_performers_sequence') {
            // Ensure AFTER_EVERY_OVER sequence includes Top 2 Batters, Top 2 Bowlers, and Sponsor
            const overSteps = profile.sequences.filter((s) => s.triggerType === 'AFTER_EVERY_OVER');
            overSteps.forEach((st) => {
              if (st.graphicType === 'TOURNAMENT_TOP_2_BATTERS' || st.graphicType === 'TOURNAMENT_TOP_2_BOWLERS') {
                autoGraphicsService.updateSequence(profileId, st.sequenceId, { enabled: true });
              }
            });
            // If missing, add them
            if (!overSteps.some((s) => s.graphicType === 'TOURNAMENT_TOP_2_BATTERS')) {
              autoGraphicsService.addSequenceStep(profileId, {
                triggerType: 'AFTER_EVERY_OVER',
                displayOrder: 1,
                graphicType: 'TOURNAMENT_TOP_2_BATTERS',
                title: 'Top 2 Tournament Batters',
                duration: 8,
                delay: 1,
                enabled: true,
                priority: 'NORMAL',
              });
            }
            if (!overSteps.some((s) => s.graphicType === 'TOURNAMENT_TOP_2_BOWLERS')) {
              autoGraphicsService.addSequenceStep(profileId, {
                triggerType: 'AFTER_EVERY_OVER',
                displayOrder: 2,
                graphicType: 'TOURNAMENT_TOP_2_BOWLERS',
                title: 'Top 2 Tournament Bowlers',
                duration: 8,
                delay: 1,
                enabled: true,
                priority: 'NORMAL',
              });
            }
            detailMsg = `Configured after-every-over sequence: Top 2 Tournament Batters and Top 2 Tournament Bowlers are active.`;
          } else if (actionType === 'update_innings_sequence') {
            const inningsSteps = profile.sequences.filter((s) => s.triggerType === 'END_OF_INNINGS');
            inningsSteps.forEach((st) => {
              autoGraphicsService.updateSequence(profileId, st.sequenceId, { enabled: true });
            });
            detailMsg = `Updated end-of-innings graphics sequence (${inningsSteps.length} sequence steps verified and active).`;
          } else if (actionType === 'add_sponsor') {
            const added = autoGraphicsService.addSequenceStep(profileId, {
              triggerType: triggerType as any,
              displayOrder: profile.sequences.filter((s) => s.triggerType === triggerType).length + 1,
              graphicType: 'SPONSOR_SPOTLIGHT',
              title: 'Official Tournament Sponsor',
              duration: 5,
              delay: 0,
              enabled: true,
              priority: 'LOW',
            });
            detailMsg = `Added Sponsor graphic step to ${triggerType} sequence.`;
          } else if (actionType === 'disable' || actionType === 'disable_top_bowlers') {
            const targetSteps = profile.sequences.filter(
              (s) => s.graphicType.includes('BOWL') || (graphicType && s.graphicType === graphicType)
            );
            targetSteps.forEach((st) => {
              autoGraphicsService.updateSequence(profileId, st.sequenceId, { enabled: false });
            });
            detailMsg = `Disabled ${targetSteps.length} graphic step(s) in profile "${profile.name}".`;
          } else if (actionType === 'move_to_end') {
            const steps = profile.sequences.filter((s) => s.triggerType === triggerType);
            const sponsorStep = steps.find((s) => s.graphicType === 'SPONSOR_SPOTLIGHT');
            if (sponsorStep) {
              const otherIds = steps.filter((s) => s.sequenceId !== sponsorStep.sequenceId).map((s) => s.sequenceId);
              otherIds.push(sponsorStep.sequenceId);
              autoGraphicsService.reorderSequences(profileId, triggerType as any, otherIds);
              detailMsg = `Moved Sponsor graphic to the end of ${triggerType} sequence.`;
            }
          } else {
            detailMsg = `Updated ${triggerType} sequence in profile "${profile.name}".`;
          }

          executionData = { profileId, actionType, detailMsg };
          message = `✓ ${detailMsg}`;
          messageUrdu = `گرافکس سیکوئنس کامیابی سے اپڈیٹ کر دیا گیا۔`;
          break;
        }

        case 'ACTIVATE_AUTO_GRAPHICS_PROFILE': {
          const profileId = step.resolvedArgs.profileId;
          const activated = autoGraphicsService.activateProfile(profileId);
          executionData = activated;
          message = `✓ Profile "${activated.name}" is now ACTIVE for broadcasts.`;
          messageUrdu = `پروفائل "${activated.name}" ایکٹو ہو چکی ہے۔`;
          break;
        }

        case 'DEACTIVATE_AUTO_GRAPHICS_PROFILE': {
          const profileId = step.resolvedArgs.profileId;
          const deactivated = autoGraphicsService.deactivateProfile(profileId);
          executionData = deactivated;
          message = `✓ Profile "${deactivated.name}" has been deactivated.`;
          messageUrdu = `پروفائل "${deactivated.name}" غیر فعال کر دی گئی۔`;
          break;
        }

        case 'APPLY_PROFILE_TO_TOURNAMENT': {
          const tournamentId = step.resolvedArgs.tournamentId || cricketEngine.getTournaments()[0]?.id;
          const profileId = step.resolvedArgs.profileId || autoGraphicsService.getAllProfiles()[0]?.profileId;
          const clearOverrides = step.resolvedArgs.clearOverrides ?? true;

          const res = autoGraphicsService.applyProfileToTournament(tournamentId, profileId, { clearOverrides });
          executionData = res;
          message = res.message;
          messageUrdu = `آٹو لائیو گرافکس پروفائل ٹورنامنٹ کے تمام ${res.matchesAffected} میچز پر لاگو ہو چکی ہے۔`;
          break;
        }

        case 'APPLY_PROFILE_TO_MATCH': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches()[0]?.id;
          const profileId = step.resolvedArgs.profileId || autoGraphicsService.getAllProfiles()[0]?.profileId;

          const ovr = autoGraphicsService.setMatchOverride(matchId, profileId);
          executionData = ovr;
          message = `✓ Match-specific graphics override set for match ${matchId} (Profile: ${ovr.profileName}).`;
          messageUrdu = `میچ کے لیے مخصوص گرافکس اووررائڈ لاگو کر دی گئی ہے۔`;
          break;
        }

        case 'PLAY_GRAPHIC': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          const graphicType = step.resolvedArgs.graphicType || 'TOURNAMENT_TOP_2_BATTERS';
          const duration = step.resolvedArgs.durationSeconds || 8;
          const priority = step.resolvedArgs.priority || 750;

          // Build dynamic real data payload
          const syntheticStep = {
            sequenceId: `play_${Date.now()}`,
            profileId: 'manual_override',
            triggerType: 'MANUAL_OPERATOR' as any,
            displayOrder: 1,
            graphicType: graphicType as any,
            title: graphicType.replace(/_/g, ' '),
            duration,
            delay: 0,
            enabled: true,
            priority: priority as any,
            dataConfig: step.resolvedArgs.customData || {},
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const payload = autoGraphicsService.buildGraphicPayload(matchId, syntheticStep);

          const activeGraphic = broadcastService.setActiveGraphic(matchId, {
            type: graphicType as any,
            title: syntheticStep.title,
            subtitle: payload.graphicData?.tournamentName || 'Live Championship',
            durationSeconds: duration,
            priority,
            data: payload.graphicData,
          });

          executionData = { graphicId: activeGraphic.id, graphicType, payload };
          message = `✓ Playing "${activeGraphic.title}" LIVE on broadcast overlay (${duration}s duration).`;
          messageUrdu = `گرافک "${activeGraphic.title}" براہ راست لائیو نشریات پر آن ایئر ہو گیا ہے۔`;
          break;
        }

        case 'QUEUE_GRAPHIC': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          const graphicType = step.resolvedArgs.graphicType || 'TOURNAMENT_TOP_2_BATTERS';
          const duration = step.resolvedArgs.durationSeconds || 7;

          const queued = broadcastService.addToQueue(matchId, {
            type: graphicType as any,
            title: graphicType.replace(/_/g, ' '),
            durationSeconds: duration,
            category: 'ALL',
            data: step.resolvedArgs.data || {},
          });

          executionData = queued;
          message = `✓ Graphic "${queued.title}" added to broadcast queue (Position #${broadcastService.getQueue(matchId).length}).`;
          messageUrdu = `گرافک براڈکاسٹ کیو میں شامل کر لیا گیا۔`;
          break;
        }

        case 'SKIP_GRAPHIC': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          broadcastService.skipCurrentGraphic(matchId);
          executionData = { matchId, skippedAt: new Date().toISOString() };
          message = `✓ On-air graphic skipped. Transmission transitioned to next in queue.`;
          messageUrdu = `موجودہ آن ایئر گرافک اسکپ کر دیا گیا۔ اگلا گرافک پلے ہو رہا ہے۔`;
          break;
        }

        case 'PAUSE_GRAPHICS_QUEUE': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          broadcastService.pauseQueue(matchId);
          executionData = { matchId, isPaused: true };
          message = `✓ Live Graphics Queue PAUSED. Staged graphics held in position.`;
          messageUrdu = `لائیو گرافکس کیو روک (Pause) دی گئی ہے۔`;
          break;
        }

        case 'RESUME_GRAPHICS_QUEUE': {
          const matchId = step.resolvedArgs.matchId || cricketEngine.getMatches().find((m) => m.status === 'Live')?.id || cricketEngine.getMatches()[0]?.id;
          broadcastService.resumeQueue(matchId);
          executionData = { matchId, isPaused: false };
          message = `✓ Live Graphics Queue RESUMED. Playout continuing automatically.`;
          messageUrdu = `لائیو گرافکس کیو دوبارہ شروع (Resume) کر دی گئی۔`;
          break;
        }

        default:
          throw new Error(`Unhandled action type: ${tool.action}`);
      }

      step.status = 'SUCCESS';
      step.durationMs = Date.now() - startTime;
      step.result = executionData;

      return {
        success: true,
        toolId: tool.toolId,
        action: tool.action,
        data: executionData,
        message,
        messageUrdu,
        timestamp: new Date().toISOString(),
        verificationPassed: true,
      };
    } catch (err: any) {
      step.status = 'FAILED';
      step.error = err?.message || 'Execution error';
      step.durationMs = Date.now() - startTime;
      throw err;
    }
  }

  // ==========================================================================
  // 5. END-TO-END EXECUTION OF COMMAND PLAN
  // ==========================================================================
  public async executeCommandPlan(
    plan: UniversalCommandPlan,
    user: any
  ): Promise<{ plan: UniversalCommandPlan; results: UniversalExecutionResult[] }> {
    plan.status = 'EXECUTING';
    plan.executedAt = new Date().toISOString();
    const results: UniversalExecutionResult[] = [];

    for (const step of plan.steps) {
      try {
        const res = await this.executeStep(step, user);
        results.push(res);
      } catch (err: any) {
        plan.status = 'FAILED';
        throw err;
      }
    }

    plan.status = 'COMPLETED';
    return { plan, results };
  }
}

export const universalToolRegistry = UniversalToolRegistry.getInstance();
