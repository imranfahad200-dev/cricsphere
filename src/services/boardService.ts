import {
  CricketBoard,
  TournamentTeam,
  Player,
  UserAccount,
  PlayerRegistrationStatus,
  TeamRegistrationStatus,
  BoardCompetition,
  BoardSeason,
  CricketMatch,
  MatchFormat,
  BallType,
  CompetitionType,
  CompetitionStatus,
  BoardOfficial,
  BoardPool,
  BoardBoundary,
  BoardBoundaryPoint,
  ClubBoundary,
  BoardKnockoutConfig,
  BoardKnockoutPairingRule,
  BoardKnockoutSlotRef,
  BoardKnockoutStageKey,
} from '../types';
import {
  INITIAL_BOARDS,
  INITIAL_BOARD_TEAMS,
  INITIAL_BOARD_PLAYERS,
  INITIAL_BOARD_COMPETITIONS,
  INITIAL_BOARD_SEASONS,
  INITIAL_BOARD_OFFICIALS,
  INITIAL_BOARD_POOLS,
} from '../data/initialBoardData';
import { cricketEngine } from './cricketEngine';
import { db } from './db';
import {
  isDuplicateBoardName,
  isDuplicateTeamName,
  isDuplicatePlayerInTeam,
  DUPLICATE_ERROR_MESSAGE,
  normalizeName,
} from '../utils/duplicatePrevention';
import { isAppAdmin } from '../utils/rbac';
import {
  BoardPermissionAction,
  BoardRolePermissions,
  hasBoardPermission,
  resolveBoardRolePermissions,
} from '../utils/boardRolePermissions';
import { formatLocationPayload } from '../utils/locationUtils';
import { authService } from './authService';
import { syncService } from './syncService';
import { durableBackupService } from './durableBackupService';
import { cloudPersistenceService } from './cloudPersistenceService';
import {
  restoreBoardGovernanceFromCloudIfNeeded,
  scheduleBoardGovernanceCloudBackup,
} from './platformVaultService';

export interface BoardReachSummary {
  boardId: string;
  totalViews: number;
  uniqueViewers: number;
  loggedInViewers: number;
  guestViewers: number;
  todayViews: number;
  lastViewedAt: string | null;
}

export interface BoardRealViewer {
  viewerKey: string;
  userId?: string;
  isGuest: boolean;
  name: string;
  mobileMasked: string;
  role: string;
  city: string;
  country: string;
  viewCount: number;
  firstViewedAt: string;
  lastViewedAt: string;
}

export interface BoardReachResponse {
  summary: BoardReachSummary;
  recentViewers?: BoardRealViewer[];
}

export function checkBoardAdminAuthorization(
  user: UserAccount | null | undefined,
  entityName: string
): void {
  if (!isAppAdmin(user || null)) {
    throw new Error(
      `Unauthorized: Only authorized App Administrators can manage or modify ${entityName} records.`
    );
  }
}

export function checkOwnerAuthorization(
  _record: { ownerId?: string; createdBy?: string },
  user: UserAccount | null | undefined,
  entityName: string
): void {
  checkBoardAdminAuthorization(user, entityName);
}

const STORAGE_KEY_BOARDS = 'cricsphere_cricket_boards_v1';
const STORAGE_KEY_TEAMS = 'cricsphere_board_teams_v1';
const STORAGE_KEY_PLAYERS = 'cricsphere_board_players_v1';
const STORAGE_KEY_COMPETITIONS = 'cricsphere_board_competitions_v1';
const STORAGE_KEY_SEASONS = 'cricsphere_board_seasons_v1';
const STORAGE_KEY_OFFICIALS = 'cricsphere_board_officials_v1';
const STORAGE_KEY_POOLS = 'cricsphere_board_pools_v1';

export function maskCnic(cnic?: string): string {
  if (!cnic || !cnic.trim()) return 'N/A';
  const trimmed = cnic.trim();
  if (trimmed === 'Protected' || trimmed === 'Hidden') return trimmed;
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-');
    if (parts.length === 3) {
      return `${parts[0]}-*******-${parts[2]}`;
    }
  }
  if (trimmed.length >= 8) {
    return `${trimmed.slice(0, 4)}****${trimmed.slice(-2)}`;
  }
  return '***-SENSITIVE-***';
}

export function sanitizeBoardForPublicDisplay(board: CricketBoard): CricketBoard {
  return {
    ...board,
    mobile: '',
    email: '',
    address: '',
    boundary: board.boundary,
  };
}

export function sanitizeTeamForPublicDisplay(team: TournamentTeam): TournamentTeam {
  return {
    ...team,
    contactNumber: undefined,
    boundary: team.boundary,
  };
}

export function sanitizePlayerForPublicDisplay(player: Player): Player {
  return {
    ...player,
    cnic: 'Protected',
    phone: 'Hidden',
    guardianPhone: undefined,
    emergencyContact: undefined,
    address: player.homeLocationLabel?.trim() || 'Protected',
    homeLocationLabel: player.homeLocationLabel?.trim() || '',
    homeLocationMapUrl: player.homeLocationMapUrl?.trim() || '',
    homeLat: player.homeLat,
    homeLng: player.homeLng,
  };
}

export interface PublicBoardBundle {
  board: CricketBoard;
  teams: TournamentTeam[];
  players: Player[];
  competitions: BoardCompetition[];
  seasons: BoardSeason[];
  officials: BoardOfficial[];
  pools: BoardPool[];
  matches: CricketMatch[];
  deletedMatchIds?: string[];
  deletedCompetitionIds?: string[];
  deletedPoolIds?: string[];
}

class BoardService {
  private boards: CricketBoard[] = [];
  private teams: TournamentTeam[] = [];
  private players: Player[] = [];
  private competitions: BoardCompetition[] = [];
  private seasons: BoardSeason[] = [];
  private officials: BoardOfficial[] = [];
  private pools: BoardPool[] = [];
  private listeners: Set<() => void> = new Set();
  private serverSyncTimer: ReturnType<typeof setTimeout> | null = null;
  private isHydratingFromServer = false;
  private lastBoundaryMutationAt = new Map<string, number>();
  private lastTeamBoundaryMutationAt = new Map<string, number>();

  constructor() {
    this.boards = this.loadBoards();
    this.teams = this.loadTeams();
    this.players = this.loadPlayers();
    this.competitions = this.loadCompetitions();
    this.seasons = this.loadSeasons();
    this.officials = this.loadOfficials();
    this.pools = this.loadPools();
    this.syncInitialToEngine();
    if (typeof window !== 'undefined') {
      void this.hydrateFromDurableVault();
      cloudPersistenceService.onCloudRestore(({ boards }) => {
        const restoredBoards = boards
          .filter((r) => r.recordType === 'board' && r.payload?.id && r.payload?.name)
          .map((r) => r.payload as CricketBoard);
        if (restoredBoards.length > 0) {
          this.mergeRemoteCollections({ boards: restoredBoards });
        }
        if (isAppAdmin(authService.getUser())) {
          void restoreBoardGovernanceFromCloudIfNeeded().then((ok) => {
            if (ok) void this.fetchMyAppointments();
          });
        }
      });
    }
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      setTimeout(() => {
        void this.syncWithServer();
      }, 250);
    }
  }

  private async hydrateFromDurableVault(): Promise<void> {
    try {
      const [
        deletedEntityIds,
        vaultBoards,
        vaultTeams,
        vaultPlayers,
        vaultOfficials,
        vaultCompetitions,
        vaultSeasons,
        vaultPools,
      ] = await Promise.all([
        durableBackupService.hydrateDeletedBoardEntityIds(),
        durableBackupService.load<CricketBoard[]>('boards'),
        durableBackupService.load<TournamentTeam[]>('board_teams'),
        durableBackupService.load<Player[]>('board_players'),
        durableBackupService.load<BoardOfficial[]>('board_officials'),
        durableBackupService.load<BoardCompetition[]>('board_competitions'),
        durableBackupService.load<BoardSeason[]>('board_seasons'),
        durableBackupService.load<BoardPool[]>('board_pools'),
      ]);
      const filteredVaultBoards = Array.isArray(vaultBoards)
        ? vaultBoards.filter((b) => b?.id && !deletedEntityIds.boards.has(b.id))
        : undefined;
      const filteredVaultTeams = Array.isArray(vaultTeams)
        ? vaultTeams.filter((t) => t?.id && !deletedEntityIds.teams.has(t.id))
        : undefined;
      const filteredVaultPlayers = Array.isArray(vaultPlayers)
        ? vaultPlayers.filter((p) => p?.id && !deletedEntityIds.players.has(p.id))
        : undefined;
      const filteredVaultOfficials = Array.isArray(vaultOfficials)
        ? vaultOfficials.filter((o) => o?.officialId && !deletedEntityIds.officials.has(o.officialId))
        : undefined;
      const filteredVaultComps = Array.isArray(vaultCompetitions)
        ? vaultCompetitions.filter((c) => c?.id && !deletedEntityIds.competitions.has(c.id))
        : undefined;
      const filteredVaultPools = Array.isArray(vaultPools)
        ? vaultPools.filter(
            (p) =>
              p?.id &&
              !deletedEntityIds.pools.has(p.id) &&
              (!p.competitionId || !deletedEntityIds.competitions.has(p.competitionId))
          )
        : undefined;
      this.mergeRemoteCollections({
        boards: filteredVaultBoards,
        teams: filteredVaultTeams,
        players: filteredVaultPlayers,
        officials: filteredVaultOfficials,
        competitions: filteredVaultComps,
        seasons: Array.isArray(vaultSeasons) ? vaultSeasons : undefined,
        pools: filteredVaultPools,
      });
    } catch {
      // Non-fatal IndexedDB fallback
    }
  }

  private loadBoards(): CricketBoard[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_BOARDS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load local boards', e);
    }
    return INITIAL_BOARDS;
  }

  private loadTeams(): TournamentTeam[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_TEAMS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load board teams', e);
    }
    return INITIAL_BOARD_TEAMS;
  }

  private loadPlayers(): Player[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_PLAYERS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((p: Player) => {
              const init = (INITIAL_BOARD_PLAYERS as Player[]).find((ib) => ib.id === p.id);
              if (init && (!p.careerStats || (p.careerStats.batting?.matches === 0 && (init.careerStats?.batting?.matches || 0) > 0))) {
                return { ...p, careerStats: init.careerStats };
              }
              return p;
            });
          }
        }
      }
    } catch (e) {
      console.warn('Failed to load board players', e);
    }
    return INITIAL_BOARD_PLAYERS as Player[];
  }

  private loadCompetitions(): BoardCompetition[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_COMPETITIONS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load board competitions', e);
    }
    return INITIAL_BOARD_COMPETITIONS;
  }

  private loadSeasons(): BoardSeason[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_SEASONS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load board seasons', e);
    }
    return INITIAL_BOARD_SEASONS;
  }

  private loadOfficials(): BoardOfficial[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_OFFICIALS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load board officials', e);
    }
    return INITIAL_BOARD_OFFICIALS;
  }

  private loadPools(): BoardPool[] {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_POOLS);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load board pools', e);
    }
    return INITIAL_BOARD_POOLS;
  }

  private persist() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      this.notify();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY_BOARDS, JSON.stringify(this.boards));
      localStorage.setItem(STORAGE_KEY_TEAMS, JSON.stringify(this.teams));
      localStorage.setItem(STORAGE_KEY_PLAYERS, JSON.stringify(this.players));
      localStorage.setItem(STORAGE_KEY_COMPETITIONS, JSON.stringify(this.competitions));
      localStorage.setItem(STORAGE_KEY_SEASONS, JSON.stringify(this.seasons));
      localStorage.setItem(STORAGE_KEY_OFFICIALS, JSON.stringify(this.officials));
      localStorage.setItem(STORAGE_KEY_POOLS, JSON.stringify(this.pools));
    } catch (e) {
      console.warn('Failed to persist board service state', e);
    }
    void durableBackupService.save('boards', this.boards);
    void durableBackupService.save('board_teams', this.teams);
    void durableBackupService.save('board_players', this.players);
    void durableBackupService.save('board_officials', this.officials);
    void durableBackupService.save('board_competitions', this.competitions);
    void durableBackupService.save('board_seasons', this.seasons);
    void durableBackupService.save('board_pools', this.pools);
    cloudPersistenceService.scheduleBackup({ boards: this.boards });
    this.notify();
    if (!this.isHydratingFromServer) {
      this.scheduleServerSync();
    }
  }

  private scheduleServerSync() {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    const currentUser = authService.getUser();
    if (!isAppAdmin(currentUser)) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueBoardsSync({
        boards: this.boards,
        teams: this.teams,
        players: this.players,
        competitions: this.competitions,
        seasons: this.seasons,
        officials: this.officials,
        pools: this.pools,
      });
      return;
    }
    if (this.serverSyncTimer) {
      clearTimeout(this.serverSyncTimer);
    }
    this.serverSyncTimer = setTimeout(() => {
      this.serverSyncTimer = null;
      void this.pushBoardsAndTeamsToServer();
    }, 300);
  }

  public async pushBoardsAndTeamsToServer(): Promise<boolean> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
    const currentUser = authService.getUser();
    if (!isAppAdmin(currentUser)) return false;
    const payload = {
      boards: this.boards,
      teams: this.teams,
      players: this.players,
      competitions: this.competitions,
      seasons: this.seasons,
      officials: this.officials,
      pools: this.pools,
    };
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueBoardsSync(payload);
      return false;
    }
    try {
      const res = await fetch('/api/boards/sync', {
        method: 'POST',
        credentials: 'include',
        headers: authService.getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      if (!res.ok && (res.status >= 500 || res.status === 401)) {
        syncService.queueBoardsSync(payload);
      }
      return res.ok;
    } catch {
      syncService.queueBoardsSync(payload);
      return false;
    }
  }

  private queueOrPostBoardMutation(
    method: 'POST' | 'PUT' | 'DELETE',
    url: string,
    body: unknown,
    dedupeKey: string,
    onSuccess?: (json: any) => void
  ): void {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueApiMutation({
        method,
        url,
        ...(method !== 'DELETE' && body !== undefined ? { body } : {}),
        dedupeKey,
      });
      return;
    }
    void fetch(url, {
      method,
      credentials: 'include',
      headers: authService.getAuthHeaders(method !== 'DELETE'),
      ...(method !== 'DELETE' && body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
      .then(async (res) => {
        if (res.ok) {
          if (onSuccess) {
            const json = await res.json().catch(() => null);
            onSuccess(json);
          }
        } else if (res.status >= 500 || res.status === 401) {
          syncService.queueApiMutation({
            method,
            url,
            ...(method !== 'DELETE' && body !== undefined ? { body } : {}),
            dedupeKey,
          });
        }
      })
      .catch(() => {
        syncService.queueApiMutation({
          method,
          url,
          ...(method !== 'DELETE' && body !== undefined ? { body } : {}),
          dedupeKey,
        });
      });
  }

  private recordServerTombstones(payload: any): void {
    if (!payload || typeof payload !== 'object') return;
    if (Array.isArray(payload.deletedBoardIds) && payload.deletedBoardIds.length > 0) {
      durableBackupService.markBoardsDeleted(payload.deletedBoardIds);
    }
    if (Array.isArray(payload.deletedTeamIds) && payload.deletedTeamIds.length > 0) {
      durableBackupService.markTeamsDeleted(payload.deletedTeamIds);
    }
    if (Array.isArray(payload.deletedPlayerIds) && payload.deletedPlayerIds.length > 0) {
      durableBackupService.markPlayersDeleted(payload.deletedPlayerIds);
    }
    if (Array.isArray(payload.deletedCompetitionIds) && payload.deletedCompetitionIds.length > 0) {
      durableBackupService.markCompetitionsDeleted(payload.deletedCompetitionIds);
    }
    if (Array.isArray(payload.deletedPoolIds) && payload.deletedPoolIds.length > 0) {
      durableBackupService.markPoolsDeleted(payload.deletedPoolIds);
    }
    if (Array.isArray(payload.revokedOfficialIds) && payload.revokedOfficialIds.length > 0) {
      durableBackupService.markOfficialsRevoked(payload.revokedOfficialIds);
    }
  }

  public async syncWithServer(): Promise<void> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    try {
      const currentUser = authService.getUser();
      if (isAppAdmin(currentUser)) {
        // Restore any missing appointed officials/boards from Firestore first (never resurrects revokedOfficialIds)
        await restoreBoardGovernanceFromCloudIfNeeded().catch(() => false);
        const pushRes = await fetch('/api/boards/sync', {
          method: 'POST',
          credentials: 'include',
          headers: authService.getAuthHeaders(true),
          body: JSON.stringify({
            boards: this.boards,
            teams: this.teams,
            players: this.players,
            competitions: this.competitions,
            seasons: this.seasons,
            officials: this.officials,
            pools: this.pools,
          }),
        });
        if (pushRes.ok) {
          const pushed = await pushRes.json();
          this.recordServerTombstones(pushed);
          if (Array.isArray(pushed?.deletedMatchIds) || Array.isArray(pushed?.deletedCompetitionIds)) {
            cricketEngine.pruneDeletedMatches(
              Array.isArray(pushed?.deletedMatchIds) ? pushed.deletedMatchIds : [],
              {
                deletedCompetitionIds: Array.isArray(pushed?.deletedCompetitionIds)
                  ? pushed.deletedCompetitionIds
                  : undefined,
              }
            );
          }
          this.pruneDeletedLocalCompetitionsAndPools();
          this.mergeRemoteCollections({
            boards: pushed?.boards,
            teams: pushed?.teams,
            players: pushed?.players,
            officials: pushed?.officials,
            competitions: pushed?.competitions,
            pools: pushed?.pools,
            seasons: pushed?.seasons,
          });
          return;
        }
      }

      const showcaseRes = await fetch('/api/boards/home-showcase', {
        credentials: 'include',
        cache: 'no-store',
      }).catch(() => null);
      if (showcaseRes?.ok) {
        const showcaseJson = await showcaseRes.json();
        const data = showcaseJson?.data;
        if (data) {
          this.recordServerTombstones(data);
          cricketEngine.pruneDeletedMatches(
            Array.isArray(data.deletedMatchIds) ? data.deletedMatchIds : [],
            {
              deletedCompetitionIds: Array.isArray(data.deletedCompetitionIds)
                ? data.deletedCompetitionIds
                : undefined,
            }
          );
          if (showcaseJson?.authoritative && !isAppAdmin(currentUser) && Array.isArray(data.boards)) {
            this.reconcileAuthoritativeBoardsForNonAdmin(
              data.boards,
              Array.isArray(data.competitions) ? data.competitions : undefined
            );
          }
          this.pruneDeletedLocalCompetitionsAndPools();
          this.mergeRemoteCollections({
            boards: data.boards,
            teams: data.teams,
            players: data.players,
            officials: data.officials,
            competitions: data.competitions,
            pools: data.pools,
            seasons: data.seasons,
          });
        }
      } else {
        const [boardsRes, teamsRes] = await Promise.all([
          fetch('/api/boards', { credentials: 'include', cache: 'no-store' }).catch(() => null),
          fetch('/api/teams', { credentials: 'include', cache: 'no-store' }).catch(() => null),
        ]);
        const boardsJson = boardsRes?.ok ? await boardsRes.json() : null;
        const teamsJson = teamsRes?.ok ? await teamsRes.json() : null;
        this.mergeRemoteCollections({
          boards: boardsJson?.data,
          teams: teamsJson?.data,
        });
      }

      await this.fetchMyAppointments();
    } catch {
      // Non-fatal offline fallback
    }
  }

  public async fetchMyAppointments(): Promise<BoardOfficial[]> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return [];
    const currentUser = authService.getUser();
    if (!currentUser) return [];
    try {
      const res = await fetch('/api/boards/my-appointments', {
        method: 'GET',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const data = await res.json();
      if (!data?.authenticated) return [];
      const appointments: BoardOfficial[] = Array.isArray(data.appointments) ? data.appointments : [];
      const boards: CricketBoard[] = Array.isArray(data.boards) ? data.boards : [];
      if (appointments.length > 0 || boards.length > 0) {
        this.mergeRemoteCollections({
          boards: boards.length > 0 ? boards : undefined,
          officials: appointments.length > 0 ? appointments : undefined,
        });
      }
      return appointments;
    } catch {
      return [];
    }
  }

  private pruneDeletedLocalCompetitionsAndPools(): boolean {
    const deletedBoardIds = durableBackupService.getDeletedBoardIds();
    const deletedTeamIds = durableBackupService.getDeletedTeamIds();
    const deletedPlayerIds = durableBackupService.getDeletedPlayerIds();
    const deletedCompIds = durableBackupService.getDeletedCompetitionIds();
    const deletedPoolIds = durableBackupService.getDeletedPoolIds();
    const revokedOfficialIds = durableBackupService.getRevokedOfficialIds();
    if (
      deletedBoardIds.size === 0 &&
      deletedTeamIds.size === 0 &&
      deletedPlayerIds.size === 0 &&
      deletedCompIds.size === 0 &&
      deletedPoolIds.size === 0 &&
      revokedOfficialIds.size === 0
    ) {
      return false;
    }
    const prevBoards = this.boards.length;
    const prevTeams = this.teams.length;
    const prevPlayers = this.players.length;
    const prevComps = this.competitions.length;
    const prevPools = this.pools.length;
    const prevOfficials = this.officials.length;

    if (deletedBoardIds.size > 0) {
      this.boards = this.boards.filter((b) => b?.id && !deletedBoardIds.has(b.id));
    }
    if (deletedTeamIds.size > 0 || deletedBoardIds.size > 0) {
      this.teams = this.teams.filter(
        (t) => t?.id && !deletedTeamIds.has(t.id) && (!t.boardId || !deletedBoardIds.has(t.boardId))
      );
    }
    if (deletedPlayerIds.size > 0 || deletedBoardIds.size > 0) {
      this.players = this.players.filter(
        (p) => p?.id && !deletedPlayerIds.has(p.id) && (!p.boardId || !deletedBoardIds.has(p.boardId))
      );
    }
    this.competitions = this.competitions.filter(
      (c) => c?.id && !deletedCompIds.has(c.id) && (!c.boardId || !deletedBoardIds.has(c.boardId))
    );
    this.pools = this.pools.filter(
      (p) =>
        p?.id &&
        !deletedPoolIds.has(p.id) &&
        (!p.competitionId || !deletedCompIds.has(p.competitionId)) &&
        (!p.boardId || !deletedBoardIds.has(p.boardId))
    );
    if (revokedOfficialIds.size > 0 || deletedBoardIds.size > 0) {
      this.officials = this.officials.filter(
        (o) =>
          o?.officialId &&
          !revokedOfficialIds.has(o.officialId) &&
          (!o.boardId || !deletedBoardIds.has(o.boardId))
      );
    }

    const changed =
      this.boards.length !== prevBoards ||
      this.teams.length !== prevTeams ||
      this.players.length !== prevPlayers ||
      this.competitions.length !== prevComps ||
      this.pools.length !== prevPools ||
      this.officials.length !== prevOfficials;
    if (changed) {
      this.isHydratingFromServer = true;
      try {
        this.persist();
      } finally {
        this.isHydratingFromServer = false;
      }
      this.notify();
    }
    return changed;
  }

  private reconcileAuthoritativeBoardsForNonAdmin(_remoteBoards: any[], _remoteCompetitions?: any[]) {
    // Only remove records explicitly deleted by App Admin (tombstones).
    // Never wipe valid local or pending-sync records simply because a remote snapshot is temporarily empty or partial.
    this.pruneDeletedLocalCompetitionsAndPools();
  }

  private mergeRemoteCollections(remote: {
    boards?: any[];
    teams?: any[];
    players?: any[];
    officials?: any[];
    competitions?: any[];
    seasons?: any[];
    pools?: any[];
  }) {
    let changed = false;

    if (Array.isArray(remote.boards) && remote.boards.length > 0) {
      const deletedBoardIds = durableBackupService.getDeletedBoardIds();
      const map = new Map<string, CricketBoard>(this.boards.map((b) => [b.id, b]));
      for (const rb of remote.boards) {
        if (!rb?.id || !rb?.name || deletedBoardIds.has(rb.id)) continue;
        const local = map.get(rb.id);
        if (!local || String(rb.updatedAt || '') > String(local.updatedAt || '')) {
          const keepLocalBoundary =
            local?.boundary?.updatedAt &&
            (!rb.boundary?.updatedAt || String(local.boundary.updatedAt) > String(rb.boundary.updatedAt));
          map.set(rb.id, {
            ...rb,
            boundary: keepLocalBoundary ? local!.boundary : rb.boundary ?? local?.boundary,
          });
          changed = true;
        } else if (
          rb.boundary?.updatedAt &&
          (!local.boundary?.updatedAt || String(rb.boundary.updatedAt) > String(local.boundary.updatedAt))
        ) {
          map.set(rb.id, { ...local, boundary: rb.boundary });
          changed = true;
        }
      }
      if (changed) {
        this.boards = Array.from(map.values());
      }
    }

    if (Array.isArray(remote.teams) && remote.teams.length > 0) {
      const deletedTeamIds = durableBackupService.getDeletedTeamIds();
      const map = new Map<string, TournamentTeam>(this.teams.map((t) => [t.id, t]));
      let teamChanged = false;
      for (const rt of remote.teams) {
        if (!rt?.id || !rt?.name || deletedTeamIds.has(rt.id)) continue;
        const local = map.get(rt.id);
        if (!local || String(rt.updatedAt || '') > String(local.updatedAt || '')) {
          const keepLocalBoundary =
            local?.boundary?.updatedAt &&
            (!rt.boundary?.updatedAt || String(local.boundary.updatedAt) > String(rt.boundary.updatedAt));
          map.set(rt.id, {
            ...rt,
            boundary: keepLocalBoundary ? local!.boundary : rt.boundary ?? local?.boundary,
          });
          teamChanged = true;
        } else if (
          rt.boundary?.updatedAt &&
          (!local.boundary?.updatedAt || String(rt.boundary.updatedAt) > String(local.boundary.updatedAt))
        ) {
          map.set(rt.id, { ...local, boundary: rt.boundary });
          teamChanged = true;
        }
      }
      if (teamChanged) {
        this.teams = Array.from(map.values());
        changed = true;
      }
    }

    if (Array.isArray(remote.players) && remote.players.length > 0) {
      const deletedPlayerIds = durableBackupService.getDeletedPlayerIds();
      const map = new Map<string, Player>(this.players.map((p) => [p.id, p]));
      let playerChanged = false;
      for (const rp of remote.players) {
        if (!rp?.id || !rp?.name || deletedPlayerIds.has(rp.id)) continue;
        const local = map.get(rp.id);
        if (!local || String(rp.updatedAt || '') >= String(local.updatedAt || '')) {
          map.set(rp.id, {
            ...(local || {}),
            ...rp,
            photoUrl: rp.photoUrl !== undefined && String(rp.photoUrl).trim() !== ''
              ? rp.photoUrl
              : (local?.photoUrl || rp.photoUrl || ''),
          });
          playerChanged = true;
        }
      }
      if (playerChanged) {
        this.players = Array.from(map.values());
        changed = true;
      }
    }

    if (Array.isArray(remote.officials) && remote.officials.length > 0) {
      const revokedOfficialIds = durableBackupService.getRevokedOfficialIds();
      const map = new Map<string, BoardOfficial>(this.officials.map((o) => [o.officialId, o]));
      let offChanged = false;
      for (const ro of remote.officials) {
        if (!ro?.officialId || !ro?.fullName || revokedOfficialIds.has(ro.officialId)) continue;
        const local = map.get(ro.officialId);
        const remoteAddsLink = Boolean(
          (!local?.linkedUserId && ro.linkedUserId) ||
          (!local?.linkedUserEmail && ro.linkedUserEmail) ||
          (!local?.isAppointedAccount && ro.isAppointedAccount)
        );
        const remoteIsNewer = !local || String(ro.updatedAt || '') > String(local.updatedAt || '');
        if (remoteIsNewer || remoteAddsLink) {
          const base = remoteIsNewer ? { ...(local || {}), ...ro } : { ...ro, ...(local || {}) };
          // Never drop local or remote appointment link fields when merging with a sanitized public copy
          if (ro.linkedUserId || local?.linkedUserId) {
            base.linkedUserId = ro.linkedUserId || local?.linkedUserId;
          }
          if (ro.linkedUserEmail || local?.linkedUserEmail) {
            base.linkedUserEmail = ro.linkedUserEmail || local?.linkedUserEmail;
          }
          if (ro.isAppointedAccount || local?.isAppointedAccount || base.linkedUserId || base.linkedUserEmail) {
            base.isAppointedAccount = true;
          }
          if (typeof ro.canManageBoundary !== 'boolean' && typeof local?.canManageBoundary === 'boolean') {
            base.canManageBoundary = local.canManageBoundary;
          }
          if (!base.appointedByUserId && local?.appointedByUserId) base.appointedByUserId = local.appointedByUserId;
          if (!base.appointedAt && local?.appointedAt) base.appointedAt = local.appointedAt;
          map.set(ro.officialId, base as BoardOfficial);
          offChanged = true;
        }
      }
      if (offChanged) {
        this.officials = Array.from(map.values());
        changed = true;
      }
    }

    if (Array.isArray(remote.competitions) && remote.competitions.length > 0) {
      const deletedCompIds = durableBackupService.getDeletedCompetitionIds();
      const map = new Map<string, BoardCompetition>(
        this.competitions.filter((c) => c?.id && !deletedCompIds.has(c.id)).map((c) => [c.id, c])
      );
      let compChanged = map.size !== this.competitions.length;
      for (const rc of remote.competitions) {
        if (!rc?.id || !rc?.name || deletedCompIds.has(rc.id)) continue;
        const local = map.get(rc.id);
        if (!local || String(rc.updatedAt || '') > String(local.updatedAt || '')) {
          map.set(rc.id, rc);
          compChanged = true;
        }
      }
      if (compChanged) {
        this.competitions = Array.from(map.values());
        changed = true;
      }
    }

    if (Array.isArray(remote.seasons) && remote.seasons.length > 0) {
      const map = new Map<string, BoardSeason>(this.seasons.map((s) => [s.id, s]));
      let seasonChanged = false;
      for (const rs of remote.seasons) {
        if (!rs?.id || !rs?.name) continue;
        const local = map.get(rs.id);
        const localTs = String((local as any)?.updatedAt || (local as any)?.createdAt || '');
        const remoteTs = String(rs.updatedAt || rs.createdAt || '');
        if (!local || remoteTs > localTs) {
          map.set(rs.id, rs);
          seasonChanged = true;
        }
      }
      if (seasonChanged) {
        this.seasons = Array.from(map.values());
        changed = true;
      }
    }

    if (Array.isArray(remote.pools) && remote.pools.length > 0) {
      const deletedPoolIds = durableBackupService.getDeletedPoolIds();
      const deletedCompIds = durableBackupService.getDeletedCompetitionIds();
      const map = new Map<string, BoardPool>(
        this.pools
          .filter(
            (p) =>
              p?.id &&
              !deletedPoolIds.has(p.id) &&
              (!p.competitionId || !deletedCompIds.has(p.competitionId))
          )
          .map((p) => [p.id, p])
      );
      let poolChanged = map.size !== this.pools.length;
      for (const rp of remote.pools) {
        if (!rp?.id || !(rp?.poolName || rp?.name) || deletedPoolIds.has(rp.id)) continue;
        if (rp.competitionId && deletedCompIds.has(rp.competitionId)) continue;
        const local = map.get(rp.id);
        if (!local || String(rp.updatedAt || '') > String(local.updatedAt || '')) {
          const displayName = rp.poolName || rp.name;
          map.set(rp.id, { ...rp, poolName: displayName, name: displayName });
          poolChanged = true;
        }
      }
      if (poolChanged) {
        this.pools = Array.from(map.values());
        changed = true;
      }
    }

    if (changed) {
      this.isHydratingFromServer = true;
      try {
        this.persist();
      } finally {
        this.isHydratingFromServer = false;
      }
    }
  }

  private syncInitialToEngine() {
    try {
      this.teams.forEach((t) => {
        const existing = cricketEngine.getTeam(t.id);
        if (!existing) {
          cricketEngine.registerTeam(t);
        }
      });
    } catch (e) {
      console.warn('Initial sync to cricketEngine complete', e);
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify() {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (e) {
        console.error('Error in board subscriber', e);
      }
    });
  }

  // ======================== CRICKET BOARDS ========================
  public getAllBoards(): CricketBoard[] {
    return [...this.boards];
  }

  public getUserBoards(user?: UserAccount | null): CricketBoard[] {
    if (isAppAdmin(user || null)) {
      return [...this.boards];
    }
    return [];
  }

  public getBoardById(id: string): CricketBoard | undefined {
    return this.boards.find((b) => b.id === id);
  }

  public createBoard(data: Partial<CricketBoard>, user: UserAccount): CricketBoard {
    checkBoardAdminAuthorization(user, 'Cricket Board');
    const candidateName = data.name?.trim() || 'New Cricket Board';
    if (isDuplicateBoardName(candidateName, this.boards)) {
      throw new Error(DUPLICATE_ERROR_MESSAGE);
    }

    const newBoard: CricketBoard = {
      id: `board-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: candidateName,
      logo: data.logo?.trim() || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200&auto=format&fit=crop&q=80',
      country: data.country?.trim() || 'Pakistan',
      region: data.region?.trim() || 'Punjab',
      city: data.city?.trim() || 'Rawalpindi',
      registrationNumber: data.registrationNumber?.trim() || `CB-REG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      contactPerson: data.contactPerson?.trim() || user.name,
      mobile: data.mobile?.trim() || user.phone || '+92 300 1234567',
      email: data.email?.trim() || user.email,
      address: data.address?.trim() || 'Cricket Board Headquarters, Sports Complex',
      description: data.description?.trim() || 'Official cricket governing board managing clubs, daylight tournaments, and grassroots player pathways.',
      status: data.status || 'ACTIVE',
      createdBy: user.id,
      ownerId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      teamIds: [],
    };

    this.boards.unshift(newBoard);
    this.persist();
    this.queueOrPostBoardMutation('POST', '/api/boards', newBoard, `create_board_${newBoard.id}`);
    return newBoard;
  }

  public updateBoard(id: string, data: Partial<CricketBoard>, user: UserAccount): CricketBoard {
    const idx = this.boards.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('Board not found');

    const current = this.boards[idx];
    this.checkBoardActionAuthority(id, user, 'editBoardProfile', 'Cricket Board profile');

    if (data.name) {
      const candidateName = data.name.trim();
      if (isDuplicateBoardName(candidateName, this.boards, id)) {
        throw new Error(DUPLICATE_ERROR_MESSAGE);
      }
    }

    const updated: CricketBoard = {
      ...current,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.boards[idx] = updated;
    this.persist();
    if (isAppAdmin(user)) {
      this.queueOrPostBoardMutation('PUT', `/api/boards/${encodeURIComponent(id)}`, updated, `update_board_${id}`);
    }
    return updated;
  }

  public deleteBoard(id: string, user: UserAccount): boolean {
    const current = this.boards.find((b) => b.id === id);
    if (!current) return false;
    checkOwnerAuthorization(current, user, 'Cricket Board');

    // Safe Archive / Delete check
    const hasTeams = this.teams.some((t) => t.boardId === id);
    const hasCompetitions = this.competitions.some((c) => c.boardId === id);
    const hasMatches = cricketEngine.getMatchesByBoardId(id).length > 0;

    if (hasTeams || hasCompetitions || hasMatches) {
      // Safe Archive instead of permanently destroying historical data
      current.status = 'INACTIVE';
      current.updatedAt = new Date().toISOString();
      this.persist();
      this.queueOrPostBoardMutation('PUT', `/api/boards/${encodeURIComponent(id)}`, current, `update_board_${id}`);
      return true;
    }

    this.boards = this.boards.filter((b) => b.id !== id);
    durableBackupService.markBoardsDeleted([id]);
    this.persist();
    this.queueOrPostBoardMutation('DELETE', `/api/boards/${encodeURIComponent(id)}`, undefined, `delete_board_${id}`, (json) => {
      if (Array.isArray(json?.deletedBoardIds)) durableBackupService.markBoardsDeleted(json.deletedBoardIds);
    });
    return true;
  }

  // ======================== REGISTERED TEAMS ========================
  public getTeamsByBoardId(boardId: string): TournamentTeam[] {
    return this.teams.filter((t) => t.boardId === boardId);
  }

  public getAllTeams(): TournamentTeam[] {
    return [...this.teams];
  }

  public getTeamById(id: string): TournamentTeam | undefined {
    return this.teams.find((t) => t.id === id) || cricketEngine.getTeam(id);
  }

  public registerTeamToBoard(
    boardId: string,
    teamData: Partial<TournamentTeam>,
    user: UserAccount
  ): TournamentTeam {
    this.checkBoardActionAuthority(boardId, user, 'manageTeams', 'board teams');
    const board = this.getBoardById(boardId);
    if (!board) throw new Error('Board not found');

    const candidateName = teamData.name?.trim() || 'New Registered Team';
    if (isDuplicateTeamName(candidateName, this.teams, { boardId })) {
      throw new Error(DUPLICATE_ERROR_MESSAGE);
    }

    const newTeamId = `team-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const team: TournamentTeam = {
      id: newTeamId,
      boardId,
      name: candidateName,
      shortName: teamData.shortName?.trim() || teamData.name?.substring(0, 4).toUpperCase() || 'NRT',
      logo: teamData.logo?.trim() || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80',
      clubName: teamData.clubName?.trim() || candidateName,
      captainName: teamData.captainName?.trim() || undefined,
      captainMobile: teamData.captainMobile?.trim() || teamData.contactNumber?.trim() || undefined,
      managerName: teamData.managerName?.trim() || undefined,
      coachName: teamData.coachName?.trim() || undefined,
      contactNumber: teamData.captainMobile?.trim() || teamData.contactNumber?.trim() || '',
      location: teamData.location?.trim() || `${board.city}, ${board.country}`,
      registrationNumber: teamData.registrationNumber?.trim() || `TM-REG-${Math.floor(100 + Math.random() * 900)}`,
      registrationDate: teamData.registrationDate || new Date().toISOString().split('T')[0],
      registrationExpiry: teamData.registrationExpiry || undefined,
      status: (teamData.status as TeamRegistrationStatus) || 'ACTIVE',
      captainId: teamData.captainId,
      viceCaptainId: teamData.viceCaptainId,
      squadPlayerIds: teamData.squadPlayerIds || [],
      createdBy: user.id,
      ownerId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stats: {
        matchesPlayed: 0,
        matchesWon: 0,
        matchesLost: 0,
        matchesTied: 0,
        noResult: 0,
        points: 0,
        netRunRate: 0,
        runsScored: 0,
        oversFaced: 0,
        runsConceded: 0,
        oversBowled: 0,
      },
    };

    this.teams.unshift(team);

    // Also link team to board's teamIds
    if (!board.teamIds) board.teamIds = [];
    if (!board.teamIds.includes(newTeamId)) {
      board.teamIds.push(newTeamId);
      const bIdx = this.boards.findIndex((b) => b.id === boardId);
      if (bIdx !== -1) {
        this.boards[bIdx] = { ...board, updatedAt: new Date().toISOString() };
      }
    }

    this.persist();
    this.queueOrPostBoardMutation(
      'POST',
      `/api/boards/${encodeURIComponent(boardId)}/teams`,
      team,
      `create_board_team_${team.id}`
    );

    // Synchronize to CricketMatchEngine so it can immediately be scheduled in tournaments
    try {
      cricketEngine.registerTeam(team);
    } catch (e) {
      console.warn('Synced team to cricket engine', e);
    }

    return team;
  }

  public updateTeam(teamId: string, data: Partial<TournamentTeam>, user: UserAccount): TournamentTeam {
    const idx = this.teams.findIndex((t) => t.id === teamId);
    if (idx === -1) throw new Error('Team not found');

    const current = this.teams[idx];
    this.checkBoardActionAuthority(current.boardId, user, 'manageTeams', 'board teams');

    if (data.name) {
      const candidateName = data.name.trim();
      if (isDuplicateTeamName(candidateName, this.teams, { boardId: current.boardId }, teamId)) {
        throw new Error(DUPLICATE_ERROR_MESSAGE);
      }
    }

    const updated: TournamentTeam = {
      ...this.teams[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.teams[idx] = updated;
    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(current.boardId)}/teams/${encodeURIComponent(teamId)}`,
      updated,
      `update_board_team_${teamId}`
    );

    try {
      cricketEngine.registerTeam(updated);
    } catch (e) {
      console.warn('Synced team update to cricket engine', e);
    }

    return updated;
  }

  public deleteTeam(teamId: string, user: UserAccount): boolean {
    const current = this.teams.find((t) => t.id === teamId);
    if (!current) return false;
    checkOwnerAuthorization(current, user, 'Team');

    // Safe Archive: Check if team has played matches or has players
    const matches = cricketEngine.getMatches().filter(
      (m) => m.teamA?.teamId === teamId || m.teamB?.teamId === teamId
    );
    const teamPlayers = this.players.filter((p) => p.teamId === teamId);

    if (matches.length > 0 || teamPlayers.length > 0) {
      // Safe Archive / Deactivate
      current.status = 'DEACTIVE';
      current.updatedAt = new Date().toISOString();
      this.persist();
      this.queueOrPostBoardMutation(
        'PUT',
        `/api/boards/${encodeURIComponent(current.boardId)}/teams/${encodeURIComponent(teamId)}`,
        current,
        `update_board_team_${teamId}`
      );
      return true;
    }

    this.teams = this.teams.filter((t) => t.id !== teamId);
    durableBackupService.markTeamsDeleted([teamId]);
    this.persist();
    this.queueOrPostBoardMutation(
      'DELETE',
      `/api/boards/${encodeURIComponent(current.boardId)}/teams/${encodeURIComponent(teamId)}`,
      undefined,
      `delete_board_team_${teamId}`,
      (json) => {
        if (Array.isArray(json?.deletedTeamIds)) durableBackupService.markTeamsDeleted(json.deletedTeamIds);
      }
    );
    return true;
  }

  public toggleTeamStatus(teamId: string, user: UserAccount): TournamentTeam {
    const team = this.getTeamById(teamId);
    if (!team) throw new Error('Team not found');
    this.checkBoardActionAuthority(team.boardId, user, 'manageTeams', 'board teams');

    const newStatus: TeamRegistrationStatus = team.status === 'ACTIVE' ? 'DEACTIVE' : 'ACTIVE';
    return this.updateTeam(teamId, { status: newStatus }, user);
  }

  /**
   * Atomically CUT & MOVE selected teams/clubs (preserving logos, details, stats, and linked players)
   * from sourceBoardId to targetBoardId without creating duplicate copies.
   * Strictly restricted to App Administrators.
   */
  public moveTeamsToBoard(
    params: {
      teamIds: string[];
      sourceBoardId: string;
      targetBoardId: string;
    },
    user: UserAccount
  ): { movedTeams: TournamentTeam[]; playersMoved: number; sourceBoard: CricketBoard; targetBoard: CricketBoard } {
    checkBoardAdminAuthorization(user, 'Team Transfer');

    const { sourceBoardId, targetBoardId } = params;
    const uniqueTeamIds = Array.from(new Set((params.teamIds || []).map((id) => id?.trim()).filter(Boolean)));
    if (!sourceBoardId || !targetBoardId || uniqueTeamIds.length === 0) {
      throw new Error('Select a source board, target board, and at least one club to move.');
    }
    if (sourceBoardId === targetBoardId) {
      throw new Error('Source and target Cricket Boards must be different.');
    }

    const sourceIdx = this.boards.findIndex((b) => b.id === sourceBoardId);
    const targetIdx = this.boards.findIndex((b) => b.id === targetBoardId);
    if (sourceIdx === -1 || targetIdx === -1) {
      throw new Error('Source or target Cricket Board was not found.');
    }

    const moveIdSet = new Set(uniqueTeamIds);
    const teamsToMove = this.teams.filter((t) => moveIdSet.has(t.id) && t.boardId === sourceBoardId);
    if (teamsToMove.length === 0) {
      throw new Error('No matching clubs found in the selected source Cricket Board.');
    }

    // Prevent name collisions inside target board BEFORE mutating state
    const targetExistingNames = new Set(
      this.teams
        .filter((t) => t.boardId === targetBoardId)
        .map((t) => normalizeName(t.name))
    );
    const conflicting = teamsToMove.filter((t) => targetExistingNames.has(normalizeName(t.name)));
    if (conflicting.length > 0) {
      throw new Error(
        `These clubs already exist in the target board: ${conflicting.map((c) => c.name).slice(0, 5).join(', ')}`
      );
    }

    const now = new Date().toISOString();
    const movedIds = new Set(teamsToMove.map((t) => t.id));
    const movedTeams: TournamentTeam[] = [];

    // 1. Cut & paste teams in place (zero copies created; logos & metadata preserved verbatim)
    this.teams = this.teams.map((t) => {
      if (!movedIds.has(t.id)) return t;
      const updated: TournamentTeam = {
        ...t,
        boardId: targetBoardId,
        updatedAt: now,
      };
      movedTeams.push(updated);
      return updated;
    });

    // 2. Update teamIds arrays on both boards cleanly
    const sourceBoard: CricketBoard = {
      ...this.boards[sourceIdx],
      teamIds: (this.boards[sourceIdx].teamIds || []).filter((id) => !movedIds.has(id)),
      updatedAt: now,
    };
    const targetSet = new Set(this.boards[targetIdx].teamIds || []);
    movedIds.forEach((id) => targetSet.add(id));
    const targetBoard: CricketBoard = {
      ...this.boards[targetIdx],
      teamIds: Array.from(targetSet),
      updatedAt: now,
    };
    this.boards[sourceIdx] = sourceBoard;
    this.boards[targetIdx] = targetBoard;

    // 3. Move linked players belonging to moved teams into targetBoardId
    let playersMoved = 0;
    this.players = this.players.map((p) => {
      if (p.teamId && movedIds.has(p.teamId)) {
        playersMoved++;
        return { ...p, boardId: targetBoardId };
      }
      return p;
    });

    // 4. Clean up dangling references in source board competitions & pools
    this.competitions = this.competitions.map((comp) => {
      if (comp.boardId !== sourceBoardId || !Array.isArray(comp.participatingTeamIds)) return comp;
      const filtered = comp.participatingTeamIds.filter((id) => !movedIds.has(id));
      if (filtered.length === comp.participatingTeamIds.length) return comp;
      return { ...comp, participatingTeamIds: filtered, updatedAt: now };
    });

    this.pools = this.pools.map((pool) => {
      if (pool.boardId !== sourceBoardId || !Array.isArray(pool.teamIds)) return pool;
      const filtered = pool.teamIds.filter((id) => !movedIds.has(id));
      if (filtered.length === pool.teamIds.length) return pool;
      return { ...pool, teamIds: filtered, updatedAt: now };
    });

    // 5. Update cricketEngine in-place without duplicating
    for (const movedTeam of movedTeams) {
      try {
        if (cricketEngine.getTeam(movedTeam.id)) {
          cricketEngine.updateTeam(movedTeam.id, { boardId: targetBoardId });
        } else {
          cricketEngine.registerTeam(movedTeam);
        }
      } catch (e) {
        console.warn('Synced transferred team to cricket engine', e);
      }
    }

    this.persist();

    // Sync atomic transfer to server if running in browser, or queue when offline
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      const transferBody = {
        sourceBoardId,
        targetBoardId,
        teamIds: Array.from(movedIds),
      };
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        syncService.queueApiMutation({
          method: 'POST',
          url: '/api/boards/transfer-teams',
          body: transferBody,
          dedupeKey: `board_transfer_${sourceBoardId}_${targetBoardId}`,
        });
      } else {
        void fetch('/api/boards/transfer-teams', {
          method: 'POST',
          credentials: 'include',
          headers: authService.getAuthHeaders(true),
          body: JSON.stringify(transferBody),
        })
          .then((res) => {
            if (!res.ok && res.status >= 500) {
              syncService.queueApiMutation({
                method: 'POST',
                url: '/api/boards/transfer-teams',
                body: transferBody,
                dedupeKey: `board_transfer_${sourceBoardId}_${targetBoardId}`,
              });
            }
          })
          .catch(() => {
            syncService.queueApiMutation({
              method: 'POST',
              url: '/api/boards/transfer-teams',
              body: transferBody,
              dedupeKey: `board_transfer_${sourceBoardId}_${targetBoardId}`,
            });
          });
      }
    }

    return {
      movedTeams,
      playersMoved,
      sourceBoard,
      targetBoard,
    };
  }

  // ======================== REGISTERED PLAYERS ========================
  public getPlayersByTeamId(teamId: string): Player[] {
    return this.players.filter((p) => p.teamId === teamId);
  }

  public getPlayersByBoardId(boardId: string): Player[] {
    return this.players.filter((p) => p.boardId === boardId);
  }

  public getAllPlayers(): Player[] {
    return [...this.players];
  }

  public getPlayerById(id: string): Player | undefined {
    return this.players.find((p) => p.id === id) || db.getPlayer(id);
  }

  public registerPlayerToTeam(
    teamId: string,
    boardId: string,
    playerData: Partial<Player>,
    user: UserAccount
  ): Player {
    this.checkBoardActionAuthority(boardId, user, 'managePlayers', 'board players');
    const team = this.getTeamById(teamId);
    if (!team) throw new Error('Team not found');

    // Validation of essential required fields (simplified registration)
    if (!playerData.name?.trim()) throw new Error("Full Name is required.");
    if (!playerData.phone?.trim()) throw new Error("Mobile number is required.");

    const loc = formatLocationPayload({
      label: playerData.homeLocationLabel || playerData.address,
      mapUrl: playerData.homeLocationMapUrl,
      lat: playerData.homeLat,
      lng: playerData.homeLng,
    });
    if (!loc.homeLocationLabel && !loc.homeLocationMapUrl) {
      throw new Error("Home Location or Google Maps / WhatsApp pin link is required.");
    }

    const candidateName = playerData.name.trim();

    // Check duplicate CNIC within this board only if CNIC was provided
    if (playerData.cnic?.trim()) {
      const normCnic = playerData.cnic.trim().replace(/-/g, '');
      const cnicDuplicate = this.players.find(
        (p) => p.boardId === boardId && p.cnic && p.cnic.replace(/-/g, '') === normCnic
      );
      if (cnicDuplicate) {
        throw new Error('A player with this CNIC / B-Form is already registered in this Cricket Board.');
      }
    }

    const newPlayerId = `bply-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    // Generate guaranteed unique registration number
    const boardCode = (this.getBoardById(boardId)?.name || 'PCB').substring(0, 4).toUpperCase().replace(/[^A-Z]/g, '') || 'REG';
    let regNumber = playerData.registrationNumber?.trim();
    if (!regNumber) {
      regNumber = `${boardCode}-PLY-${Math.floor(10000 + Math.random() * 90000)}`;
    }
    while (this.players.some((p) => p.registrationNumber?.toLowerCase() === regNumber?.toLowerCase())) {
      regNumber = `${boardCode}-PLY-${Math.floor(10000 + Math.random() * 90000)}`;
    }

    const canUploadPhoto = isAppAdmin(user);

    const newPlayer: Player = {
      id: newPlayerId,
      name: candidateName,
      fatherName: playerData.fatherName?.trim() || '',
      cnic: playerData.cnic?.trim() || '',
      registrationNumber: regNumber,
      teamId,
      boardId,
      photoUrl: canUploadPhoto ? playerData.photoUrl?.trim() || '' : '',
      guardianName: playerData.fatherName?.trim() || playerData.guardianName?.trim() || '',
      dob: playerData.dob || '2004-01-01',
      age: playerData.dob ? Math.max(12, new Date().getFullYear() - new Date(playerData.dob).getFullYear()) : 20,
      gender: playerData.gender || 'Male',
      phone: playerData.phone.trim(),
      guardianPhone: playerData.guardianPhone || playerData.phone.trim(),
      address: loc.address || `${team.location || ''}`,
      homeLocationLabel: loc.homeLocationLabel,
      homeLocationMapUrl: loc.homeLocationMapUrl,
      homeLat: loc.homeLat,
      homeLng: loc.homeLng,
      joiningDate: playerData.joiningDate || new Date().toISOString().split('T')[0],
      emergencyContact: playerData.emergencyContact || playerData.phone.trim(),
      battingStyle: playerData.battingStyle || 'Right-hand bat',
      bowlingStyle: playerData.bowlingStyle || 'Right-arm medium',
      primaryRole: playerData.primaryRole || 'Top-order Batter',
      secondaryRole: playerData.secondaryRole,
      isWicketkeeper: !!playerData.isWicketkeeper,
      status: (playerData.status as PlayerRegistrationStatus) || 'ACTIVE',
      group: 'Performance',
      heightCm: playerData.heightCm || 178,
      weightKg: playerData.weightKg || 70,
      fitnessLevel: 'Very Good',
      overallRating: 82,
      battingRating: 80,
      bowlingRating: 75,
      fieldingRating: 80,
      fitnessRating: 85,
      mentalRating: 80,
      matchRating: 80,
      attendanceRating: 90,
      strengths: ['Solid technique', 'Disciplined preparation'],
      weaknesses: ['Late order pressure management'],
      careerStats: {
        batting: {
          matches: 0,
          innings: 0,
          runs: 0,
          balls: 0,
          highestScore: 0,
          notOuts: 0,
          average: 0,
          strikeRate: 0,
          hundreds: 0,
          fifties: 0,
          fours: 0,
          sixes: 0,
          ducks: 0,
        },
        bowling: {
          matches: 0,
          innings: 0,
          overs: 0,
          maidens: 0,
          runs: 0,
          wickets: 0,
          bestBowling: '0/0',
          economy: 0,
          average: 0,
          strikeRate: 0,
          fourWickets: 0,
          fiveWickets: 0,
        },
        fielding: {
          catches: 0,
          runOuts: 0,
          stumpings: 0,
        },
      },
      createdBy: user.id,
      ownerId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.players.unshift(newPlayer);

    // Also add to team squad
    if (!team.squadPlayerIds) team.squadPlayerIds = [];
    if (!team.squadPlayerIds.includes(newPlayerId)) {
      team.squadPlayerIds.push(newPlayerId);
      this.updateTeam(teamId, { squadPlayerIds: team.squadPlayerIds }, user);
    }

    this.persist();
    this.queueOrPostBoardMutation(
      'POST',
      `/api/boards/${encodeURIComponent(boardId)}/players`,
      newPlayer,
      `create_board_player_${newPlayer.id}`
    );

    try {
      db.addPlayer(JSON.parse(JSON.stringify(newPlayer)));
    } catch (e) {
      console.warn('Synced new board player to db', e);
    }

    return newPlayer;
  }

  public updatePlayer(playerId: string, data: Partial<Player>, user: UserAccount): Player {
    const idx = this.players.findIndex((p) => p.id === playerId);
    if (idx === -1) throw new Error('Player not found');

    const current = this.players[idx];
    this.checkBoardActionAuthority(current.boardId, user, 'managePlayers', 'board players');

    let normalizedLocation: Partial<Player> = {};
    if (
      data.homeLocationLabel !== undefined ||
      data.homeLocationMapUrl !== undefined ||
      data.homeLat !== undefined ||
      data.homeLng !== undefined ||
      data.address !== undefined
    ) {
      const loc = formatLocationPayload({
        label: data.homeLocationLabel ?? data.address ?? current.homeLocationLabel ?? current.address,
        mapUrl: data.homeLocationMapUrl ?? current.homeLocationMapUrl,
        lat: data.homeLat ?? current.homeLat,
        lng: data.homeLng ?? current.homeLng,
      });
      normalizedLocation = {
        address: loc.address,
        homeLocationLabel: loc.homeLocationLabel,
        homeLocationMapUrl: loc.homeLocationMapUrl,
        homeLat: loc.homeLat,
        homeLng: loc.homeLng,
      };
    }

    const canUploadPhoto = isAppAdmin(user);
    const { photoUrl: incomingPhotoUrl, ...restData } = data;
    const safePhotoUrl = canUploadPhoto && incomingPhotoUrl !== undefined
      ? incomingPhotoUrl.trim()
      : current.photoUrl;
    const photoChanged = canUploadPhoto && incomingPhotoUrl !== undefined && safePhotoUrl !== current.photoUrl;

    const updated: Player = {
      ...this.players[idx],
      ...restData,
      ...normalizedLocation,
      photoUrl: safePhotoUrl,
      updatedAt: new Date().toISOString(),
    };

    this.players[idx] = updated;

    // Keep club squad rosters synchronized when a player is moved between teams
    if (data.teamId && data.teamId !== current.teamId) {
      const oldTeam = this.teams.find((t) => t.id === current.teamId);
      if (oldTeam && Array.isArray(oldTeam.squadPlayerIds)) {
        oldTeam.squadPlayerIds = oldTeam.squadPlayerIds.filter((id) => id !== updated.id);
      }
      const nextTeam = this.teams.find((t) => t.id === data.teamId);
      if (nextTeam) {
        if (!Array.isArray(nextTeam.squadPlayerIds)) nextTeam.squadPlayerIds = [];
        if (!nextTeam.squadPlayerIds.includes(updated.id)) {
          nextTeam.squadPlayerIds.push(updated.id);
        }
      }
    }

    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(updated.boardId || current.boardId || '')}/players/${encodeURIComponent(updated.id)}`,
      updated,
      `update_board_player_${updated.id}`
    );

    try {
      db.updatePlayer(updated.id, updated);
    } catch (e) {
      console.warn('Synced player update to db', e);
    }

    if (photoChanged && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cs-player-photo-updated', { detail: { playerId: updated.id } }));
    }

    return updated;
  }

  public deletePlayer(playerId: string, user: UserAccount): boolean {
    const current = this.players.find((p) => p.id === playerId);
    if (!current) return false;
    checkOwnerAuthorization(current, user, 'Player');

    // Safe Archive: Check if player has career stats or match appearances
    const hasStats = current.careerStats && ((current.careerStats as any).matches > 0 || current.careerStats.batting?.matches > 0 || current.careerStats.bowling?.matches > 0);
    if (hasStats) {
      current.status = 'RETIRED';
      current.updatedAt = new Date().toISOString();
      this.persist();
      this.queueOrPostBoardMutation(
        'PUT',
        `/api/boards/${encodeURIComponent(current.boardId || '')}/players/${encodeURIComponent(playerId)}`,
        current,
        `update_board_player_${playerId}`
      );
      return true;
    }

    this.players = this.players.filter((p) => p.id !== playerId);
    durableBackupService.markPlayersDeleted([playerId]);
    this.persist();
    this.queueOrPostBoardMutation(
      'DELETE',
      `/api/boards/${encodeURIComponent(current.boardId || '')}/players/${encodeURIComponent(playerId)}`,
      undefined,
      `delete_board_player_${playerId}`,
      (json) => {
        if (Array.isArray(json?.deletedPlayerIds)) durableBackupService.markPlayersDeleted(json.deletedPlayerIds);
      }
    );

    try {
      db.deletePlayer(playerId);
    } catch (e) {}

    return true;
  }

  public updatePlayerStatus(playerId: string, status: PlayerRegistrationStatus, user: UserAccount): Player {
    return this.updatePlayer(playerId, { status }, user);
  }

  public canSelectInPlayingXI(player: Player): boolean {
    return player.status === 'ACTIVE';
  }

  public canTeamParticipate(team: TournamentTeam): boolean {
    return team.status === 'ACTIVE';
  }

  // ======================== COMPETITIONS ========================
  public getAllCompetitions(): BoardCompetition[] {
    return [...this.competitions];
  }

  public getCompetitionsByBoardId(boardId: string): BoardCompetition[] {
    return this.competitions.filter((c) => c.boardId === boardId);
  }

  public getCompetitionById(id: string): BoardCompetition | undefined {
    return this.competitions.find((c) => c.id === id);
  }

  public createCompetition(
    boardId: string,
    data: {
      name: string;
      season: string;
      type: CompetitionType;
      format: MatchFormat;
      ballType: BallType;
      totalOvers: number;
      maxOversPerBowler: number;
      venueCity: string;
      participatingTeamIds: string[];
      startDate?: string;
      endDate?: string;
      pointsForWin?: number;
      pointsForTie?: number;
      pointsForNoResult?: number;
      description?: string;
    },
    user: UserAccount
  ): BoardCompetition {
    this.checkBoardActionAuthority(boardId, user, 'createTournaments', 'board tournaments');
    const board = this.getBoardById(boardId);
    if (!board) throw new Error('Board not found');

    const compName = data.name.trim();
    const existing = this.getCompetitionsByBoardId(boardId);
    if (existing.some((c) => normalizeName(c.name) === normalizeName(compName))) {
      throw new Error(DUPLICATE_ERROR_MESSAGE);
    }

    const id = `comp-${Date.now()}`;
    const newComp: BoardCompetition = {
      id,
      boardId,
      boardName: board.name,
      name: compName,
      season: data.season || '2026-2027',
      type: data.type || 'Tournament',
      format: data.format || 'T20',
      ballType: data.ballType || 'Leather White',
      totalOvers: Number(data.totalOvers) || 20,
      maxOversPerBowler: Number(data.maxOversPerBowler) || 4,
      venueCity: data.venueCity?.trim() || board.city,
      status: 'Active',
      participatingTeamIds: data.participatingTeamIds || [],
      startDate: data.startDate || new Date().toISOString().split('T')[0],
      endDate: data.endDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      pointsForWin: data.pointsForWin ?? 2,
      pointsForTie: data.pointsForTie ?? 1,
      pointsForNoResult: data.pointsForNoResult ?? 1,
      description: data.description?.trim(),
      createdBy: user.id,
      ownerId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.competitions.unshift(newComp);
    this.persist();

    // Immediately push via lightweight dedicated endpoint so new tournaments always appear to Officials
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      const url = `/api/boards/${encodeURIComponent(boardId)}/competitions`;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        syncService.queueApiMutation({
          method: 'POST',
          url,
          body: newComp,
          dedupeKey: `create_comp_${newComp.id}`,
        });
      } else {
        void fetch(url, {
          method: 'POST',
          credentials: 'include',
          headers: authService.getAuthHeaders(true),
          body: JSON.stringify(newComp),
        })
          .then((res) => {
            if (!res.ok && (res.status >= 500 || res.status === 401)) {
              syncService.queueApiMutation({
                method: 'POST',
                url,
                body: newComp,
                dedupeKey: `create_comp_${newComp.id}`,
              });
            }
          })
          .catch(() => {
            syncService.queueApiMutation({
              method: 'POST',
              url,
              body: newComp,
              dedupeKey: `create_comp_${newComp.id}`,
            });
          });
      }
    }
    return newComp;
  }

  public updateCompetition(
    id: string,
    data: Partial<BoardCompetition>,
    user: UserAccount
  ): BoardCompetition {
    const idx = this.competitions.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Competition not found');

    const current = this.competitions[idx];
    this.checkBoardActionAuthority(current.boardId, user, 'createTournaments', 'board tournaments');

    if (data.name) {
      const compName = data.name.trim();
      const existing = this.getCompetitionsByBoardId(current.boardId);
      if (existing.some((c) => c.id !== id && normalizeName(c.name) === normalizeName(compName))) {
        throw new Error(DUPLICATE_ERROR_MESSAGE);
      }
    }

    const updated: BoardCompetition = {
      ...this.competitions[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.competitions[idx] = updated;
    this.persist();

    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      const url = `/api/boards/competitions/${encodeURIComponent(id)}`;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        syncService.queueApiMutation({
          method: 'PUT',
          url,
          body: updated,
          dedupeKey: `update_comp_${id}`,
        });
      } else {
        void fetch(url, {
          method: 'PUT',
          credentials: 'include',
          headers: authService.getAuthHeaders(true),
          body: JSON.stringify(updated),
        })
          .then((res) => {
            if (!res.ok && (res.status >= 500 || res.status === 401)) {
              syncService.queueApiMutation({
                method: 'PUT',
                url,
                body: updated,
                dedupeKey: `update_comp_${id}`,
              });
            }
          })
          .catch(() => {
            syncService.queueApiMutation({
              method: 'PUT',
              url,
              body: updated,
              dedupeKey: `update_comp_${id}`,
            });
          });
      }
    }
    return updated;
  }

  public deleteCompetition(id: string, user: UserAccount): void {
    checkBoardAdminAuthorization(user, 'Tournament');
    const idx = this.competitions.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Tournament not found');

    // Permanently tombstone tournament, its pools, and cascade-delete its matches locally + on server
    durableBackupService.markCompetitionDeleted(id);
    const removedPoolIds = this.pools
      .filter((p) => p.competitionId === id && p.id)
      .map((p) => p.id);
    if (removedPoolIds.length > 0) {
      durableBackupService.markPoolsDeleted(removedPoolIds);
    }
    cricketEngine.pruneMatchesByCompetitionId(id);

    this.competitions.splice(idx, 1);
    this.pools = this.pools.filter((p) => p.competitionId !== id);
    this.persist();

    // Propagate deletion & tombstones to server so it never reappears for Admin, Officials, or Users
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      const url = `/api/boards/competitions/${encodeURIComponent(id)}`;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        syncService.queueApiMutation({
          method: 'DELETE',
          url,
          dedupeKey: `delete_comp_${id}`,
        });
      } else {
        void fetch(url, {
          method: 'DELETE',
          credentials: 'include',
          headers: authService.getAuthHeaders(false),
        })
          .then(async (res) => {
            if (res.ok) {
              const json = await res.json().catch(() => null);
              if (Array.isArray(json?.deletedCompetitionIds)) {
                durableBackupService.markCompetitionsDeleted(json.deletedCompetitionIds);
              }
              if (Array.isArray(json?.deletedPoolIds)) {
                durableBackupService.markPoolsDeleted(json.deletedPoolIds);
              }
              if (Array.isArray(json?.deletedMatchIds) || Array.isArray(json?.removedMatchIds)) {
                cricketEngine.pruneDeletedMatches([
                  ...(Array.isArray(json?.deletedMatchIds) ? json.deletedMatchIds : []),
                  ...(Array.isArray(json?.removedMatchIds) ? json.removedMatchIds : []),
                ]);
              }
            } else if (res.status >= 500 || res.status === 401) {
              syncService.queueApiMutation({
                method: 'DELETE',
                url,
                dedupeKey: `delete_comp_${id}`,
              });
            }
          })
          .catch(() => {
            syncService.queueApiMutation({
              method: 'DELETE',
              url,
              dedupeKey: `delete_comp_${id}`,
            });
          });
      }
    }
  }

  // ======================== POOLS / GROUPS MANAGEMENT ========================
  public getPoolsByBoardId(boardId: string, includeDeleted = false): BoardPool[] {
    return this.pools
      .filter((p) => p.boardId === boardId && (includeDeleted || p.status === 'ACTIVE'))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getPoolsByCompetitionId(competitionId: string, includeDeleted = false): BoardPool[] {
    return this.pools
      .filter((p) => p.competitionId === competitionId && (includeDeleted || p.status === 'ACTIVE'))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getPoolById(poolId: string): BoardPool | undefined {
    return this.pools.find((p) => p.id === poolId || p.poolId === poolId);
  }

  private checkPoolAuthority(
    boardId: string,
    user: UserAccount | null | undefined,
    entityName: string
  ): void {
    this.checkBoardActionAuthority(boardId, user, 'managePools', entityName);
  }

  public createPool(
    boardId: string,
    competitionId: string,
    poolName: string,
    displayOrder?: number,
    user?: UserAccount,
    qualifiersCount: number = 2
  ): BoardPool {
    const board = this.getBoardById(boardId);
    if (!board) throw new Error('Cricket Board not found');
    this.checkPoolAuthority(boardId, user, 'tournament pools');

    const comp = this.getCompetitionById(competitionId);
    if (!comp) throw new Error('Tournament not found');
    if (comp.boardId !== boardId) {
      throw new Error('Data integrity error: Tournament does not belong to this Cricket Board.');
    }

    const trimmedName = poolName.trim();
    if (!trimmedName) throw new Error('Pool name is required');

    // Duplicate prevention: No duplicate active pool names within the same competition
    const existingActive = this.getPoolsByCompetitionId(competitionId, false);
    if (existingActive.some((p) => normalizeName(p.poolName) === normalizeName(trimmedName))) {
      throw new Error(`A Pool named "${trimmedName}" already exists in this competition.`);
    }

    const calculatedOrder = displayOrder ?? (existingActive.length + 1);
    const id = `pool-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newPool: BoardPool = {
      id,
      poolId: id,
      boardId,
      competitionId,
      poolName: trimmedName,
      name: trimmedName,
      displayOrder: calculatedOrder,
      status: 'ACTIVE',
      teamIds: [],
      qualifiersCount,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.pools.push(newPool);
    this.persist();
    this.queueOrPostBoardMutation(
      'POST',
      `/api/boards/${encodeURIComponent(boardId)}/pools`,
      newPool,
      `create_pool_${newPool.id}`
    );
    return newPool;
  }

  public updatePool(
    poolId: string,
    data: { poolName?: string; displayOrder?: number; qualifiersCount?: number },
    user?: UserAccount
  ): BoardPool {
    const idx = this.pools.findIndex((p) => p.id === poolId || p.poolId === poolId);
    if (idx === -1) throw new Error('Pool not found');
    const current = this.pools[idx];
    const board = this.getBoardById(current.boardId);
    if (board) this.checkPoolAuthority(current.boardId, user, 'tournament pools');

    if (data.poolName) {
      const trimmed = data.poolName.trim();
      if (!trimmed) throw new Error('Pool name cannot be empty');
      const siblings = this.getPoolsByCompetitionId(current.competitionId, false);
      if (
        siblings.some(
          (p) =>
            (p.id !== current.id && p.poolId !== current.poolId) &&
            normalizeName(p.poolName) === normalizeName(trimmed)
        )
      ) {
        throw new Error(`A Pool named "${trimmed}" already exists in this competition.`);
      }
      current.poolName = trimmed;
      current.name = trimmed;
    }

    if (data.displayOrder !== undefined) {
      current.displayOrder = Number(data.displayOrder) || 1;
    }

    if (data.qualifiersCount !== undefined) {
      current.qualifiersCount = Number(data.qualifiersCount) || 2;
    }

    current.updatedAt = new Date().toISOString();
    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(current.boardId)}/pools/${encodeURIComponent(current.id)}`,
      current,
      `update_pool_${current.id}`
    );
    return current;
  }

  public getExpectedPoolMatchCount(teamCount: number): number {
    const n = Math.max(0, Math.floor(teamCount));
    return (n * (n - 1)) / 2;
  }

  /**
   * Ensures every unique unordered pair of ACTIVE teams in a pool has exactly one match
   * (single round-robin). Never duplicates an existing pair (Fixture, Live, or Completed).
   */
  public syncPoolRoundRobinFixtures(
    poolId: string,
    user?: UserAccount
  ): { created: CricketMatch[]; skippedExisting: number } {
    const pool = this.pools.find((p) => p.id === poolId || p.poolId === poolId);
    if (!pool || pool.status !== 'ACTIVE') {
      return { created: [], skippedExisting: 0 };
    }
    const board = this.getBoardById(pool.boardId);
    const comp = this.getCompetitionById(pool.competitionId);
    if (!board || !comp) {
      return { created: [], skippedExisting: 0 };
    }

    const activeUser = user || authService.getUser();
    if (activeUser) {
      this.checkPoolAuthority(pool.boardId, activeUser, 'pool fixtures');
    }

    const activeTeamIds = Array.from(new Set(pool.teamIds || [])).filter((id) => {
      const t = this.getTeamById(id) || cricketEngine.getTeam(id);
      return Boolean(t && t.status === 'ACTIVE');
    });

    if (activeTeamIds.length < 2) {
      return { created: [], skippedExisting: 0 };
    }

    const existingPoolMatches = cricketEngine.getPoolMatches(pool.competitionId, pool.id, pool.teamIds);
    let nextOrder =
      existingPoolMatches.reduce(
        (max, m) => Math.max(max, Number(m.matchOrder || m.matchNumber || 0)),
        0
      ) + 1;

    const compFormat: CricketMatch['format'] =
      comp.format === 'T20' || comp.format === 'ODI' || comp.format === 'Test'
        ? comp.format
        : 'Custom';
    const totalOvers = comp.totalOvers || (compFormat === 'ODI' ? 50 : compFormat === 'Test' ? 90 : 20);
    const maxOversPerBowler =
      comp.maxOversPerBowler || (compFormat === 'ODI' ? 10 : compFormat === 'Test' ? 99 : Math.max(1, Math.ceil(totalOvers / 5)));
    const ballType: CricketMatch['ballType'] = (comp.ballType as CricketMatch['ballType']) || 'Leather White';
    const defaultDate =
      comp.startDate && /^\d{4}-\d{2}-\d{2}$/.test(comp.startDate)
        ? comp.startDate
        : new Date().toISOString().split('T')[0];
    const defaultVenue = comp.venueCity
      ? `${comp.venueCity} Cricket Complex`
      : board.city
      ? `${board.city} Cricket Stadium`
      : 'National Cricket Ground';

    // Ensure every team in pool exists in cricketEngine's team registry so createBoardMatch can find it
    const created: CricketMatch[] = [];
    let skippedExisting = 0;

    for (let i = 0; i < activeTeamIds.length; i++) {
      for (let j = i + 1; j < activeTeamIds.length; j++) {
        const teamAId = activeTeamIds[i];
        const teamBId = activeTeamIds[j];

        const existing = cricketEngine.hasPoolPairMatch(
          pool.competitionId,
          pool.id,
          teamAId,
          teamBId,
          { poolTeamIds: pool.teamIds }
        );
        if (existing) {
          skippedExisting += 1;
          continue;
        }

        const teamA = this.getTeamById(teamAId);
        const teamB = this.getTeamById(teamBId);
        if (!teamA || !teamB) continue;

        if (!cricketEngine.getTeam(teamA.id)) {
          cricketEngine.registerTeam(teamA);
        }
        if (!cricketEngine.getTeam(teamB.id)) {
          cricketEngine.registerTeam(teamB);
        }

        try {
          const match = cricketEngine.createBoardMatch({
            boardId: board.id,
            boardName: board.name,
            competitionId: comp.id,
            competitionName: comp.name,
            competitionType: comp.type || 'Tournament',
            poolId: pool.id,
            poolName: pool.poolName,
            poolTeamIds: pool.teamIds,
            stage: 'Pool Stage',
            matchOrder: nextOrder,
            matchNumber: nextOrder,
            autoGeneratedFromPool: true,
            season: comp.season,
            teamAId: teamA.id,
            teamBId: teamB.id,
            matchTitle: `${pool.poolName}: ${teamA.shortName || teamA.name} vs ${teamB.shortName || teamB.name}`,
            venue: defaultVenue,
            date: defaultDate,
            time: '14:30 PKT',
            format: compFormat,
            totalOvers,
            maxOversPerBowler,
            ballType,
          });
          nextOrder += 1;
          created.push(match);
        } catch (err) {
          // Skip duplicates or invalid team status safely
          skippedExisting += 1;
        }
      }
    }

    return { created, skippedExisting };
  }

  public addTeamToPoolWithFixtures(
    poolId: string,
    teamId: string,
    user?: UserAccount
  ): { pool: BoardPool; createdMatches: CricketMatch[] } {
    const idx = this.pools.findIndex((p) => p.id === poolId || p.poolId === poolId);
    if (idx === -1) throw new Error('Pool not found');
    const pool = this.pools[idx];
    const board = this.getBoardById(pool.boardId);
    if (board) this.checkPoolAuthority(pool.boardId, user, 'pool team assignments');

    const team = this.getTeamById(teamId);
    if (!team) throw new Error('Team not found');

    // Rule: BOARD-SPECIFIC TEAMS (Must belong to current board)
    if (team.boardId !== pool.boardId) {
      throw new Error(
        `Cross-board team mixing prohibited: Team "${team.name}" does not belong to this Cricket Board.`
      );
    }

    // Rule: TEAM ALLOCATION RULE (Cannot belong to more than one pool within the same tournament)
    const activePoolsInComp = this.getPoolsByCompetitionId(pool.competitionId, false);
    for (const otherPool of activePoolsInComp) {
      if (otherPool.teamIds.includes(teamId)) {
        throw new Error(
          `Team "${team.name}" is already in "${otherPool.poolName}" in this tournament. A team cannot be added to multiple pools in the same tournament.`
        );
      }
    }

    if (!pool.teamIds.includes(teamId)) {
      pool.teamIds.push(teamId);
      pool.updatedAt = new Date().toISOString();
    }

    // Ensure team is also present in competition participatingTeamIds
    const comp = this.getCompetitionById(pool.competitionId);
    if (comp && !comp.participatingTeamIds.includes(teamId)) {
      comp.participatingTeamIds.push(teamId);
      comp.updatedAt = new Date().toISOString();
    }

    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(pool.boardId)}/pools/${encodeURIComponent(pool.id)}`,
      pool,
      `update_pool_${pool.id}`
    );

    // Automatically generate single round-robin fixtures for this pool
    const { created } = this.syncPoolRoundRobinFixtures(pool.id, user);
    return { pool, createdMatches: created };
  }

  public addTeamToPool(poolId: string, teamId: string, user?: UserAccount): BoardPool {
    return this.addTeamToPoolWithFixtures(poolId, teamId, user).pool;
  }

  public removeTeamFromPool(poolId: string, teamId: string, user?: UserAccount): BoardPool {
    const idx = this.pools.findIndex((p) => p.id === poolId || p.poolId === poolId);
    if (idx === -1) throw new Error('Pool not found');
    const pool = this.pools[idx];
    const board = this.getBoardById(pool.boardId);
    if (board) this.checkPoolAuthority(pool.boardId, user, 'pool team assignments');

    pool.teamIds = pool.teamIds.filter((id) => id !== teamId);
    pool.updatedAt = new Date().toISOString();

    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(pool.boardId)}/pools/${encodeURIComponent(pool.id)}`,
      pool,
      `update_pool_${pool.id}`
    );

    // App Admin only: safely delete unplayed Fixture matches in this pool involving the removed team.
    // Never delete Live, Innings Break, Completed, or scored matches.
    const actingUser = user || authService.getUser();
    if (actingUser && isAppAdmin(actingUser)) {
      const poolMatches = cricketEngine.getPoolMatches(pool.competitionId, pool.id);
      poolMatches.forEach((m) => {
        const involvesRemovedTeam = m.teamA?.teamId === teamId || m.teamB?.teamId === teamId;
        const isUnplayedFixture =
          m.status === 'Fixture' &&
          Number(m.innings1?.balls?.length || 0) === 0 &&
          !m.innings2;
        if (involvesRemovedTeam && isUnplayedFixture) {
          try {
            cricketEngine.deleteMatch(m.id, actingUser);
          } catch {
            // Keep safe if already deleted or locked
          }
        }
      });
    }

    return pool;
  }

  public deletePool(poolId: string, user?: UserAccount): BoardPool {
    const idx = this.pools.findIndex((p) => p.id === poolId || p.poolId === poolId);
    if (idx === -1) throw new Error('Pool not found');
    const pool = this.pools[idx];
    const board = this.getBoardById(pool.boardId);
    if (board) this.checkPoolAuthority(pool.boardId, user, 'tournament pools');

    // SAFE SOFT DELETE
    pool.status = 'DELETED';
    pool.deletedAt = new Date().toISOString();
    pool.updatedAt = new Date().toISOString();

    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(pool.boardId)}/pools/${encodeURIComponent(pool.id)}`,
      pool,
      `update_pool_${pool.id}`
    );
    return pool;
  }

  public restorePool(
    poolId: string,
    user?: UserAccount
  ): { pool: BoardPool; conflictingTeamNames: string[] } {
    const idx = this.pools.findIndex((p) => p.id === poolId || p.poolId === poolId);
    if (idx === -1) throw new Error('Pool not found');
    const pool = this.pools[idx];
    const board = this.getBoardById(pool.boardId);
    if (board) this.checkPoolAuthority(pool.boardId, user, 'tournament pools');

    // Check if duplicate active pool name exists
    const activeSiblings = this.getPoolsByCompetitionId(pool.competitionId, false);
    if (activeSiblings.some((p) => normalizeName(p.poolName) === normalizeName(pool.poolName))) {
      pool.poolName = `${pool.poolName} (Restored)`;
      pool.name = pool.poolName;
    }

    // Team reconciliation: preserve valid assignments, filter out teams allocated to another pool
    const activeTeamAssignments = new Set<string>();
    activeSiblings.forEach((p) => p.teamIds.forEach((tId) => activeTeamAssignments.add(tId)));

    const conflictingTeamNames: string[] = [];
    const validTeamIds: string[] = [];

    for (const tId of pool.teamIds) {
      if (activeTeamAssignments.has(tId)) {
        const t = this.getTeamById(tId);
        conflictingTeamNames.push(t?.name || tId);
      } else {
        const t = this.getTeamById(tId);
        if (t && t.boardId === pool.boardId) {
          validTeamIds.push(tId);
        }
      }
    }

    pool.teamIds = validTeamIds;
    pool.status = 'ACTIVE';
    pool.deletedAt = null;
    pool.updatedAt = new Date().toISOString();

    this.persist();
    this.queueOrPostBoardMutation(
      'PUT',
      `/api/boards/${encodeURIComponent(pool.boardId)}/pools/${encodeURIComponent(pool.id)}`,
      pool,
      `update_pool_${pool.id}`
    );

    // Ensure restored pool's missing single round-robin fixtures exist
    this.syncPoolRoundRobinFixtures(pool.id, user);
    return { pool, conflictingTeamNames };
  }

  public getAvailableTeamsForCompetitionPool(
    boardId: string,
    competitionId: string,
    _currentPoolId?: string
  ): TournamentTeam[] {
    // 1. Filter ONLY teams registered under the currently selected boardId
    const boardTeams = this.getTeamsByBoardId(boardId);

    // 2. Find all teams allocated to ANY active pool in this same competition
    const activePools = this.getPoolsByCompetitionId(competitionId, false);
    const assignedTeamIdsInComp = new Set<string>();
    activePools.forEach((p) => {
      p.teamIds.forEach((tId) => assignedTeamIdsInComp.add(tId));
    });

    // 3. Return only board teams that are ACTIVE and NOT already in any pool of this competition
    return boardTeams.filter(
      (t) => t.status === 'ACTIVE' && t.boardId === boardId && !assignedTeamIdsInComp.has(t.id)
    );
  }

  public getPoolStandings(boardId: string, competitionId: string, poolId: string) {
    const pool = this.getPoolById(poolId);
    if (!pool) return [];
    return this.getCompetitionStandings(boardId, competitionId, {
      poolId: pool.id,
      teamIds: pool.teamIds || [],
    });
  }

  // ======================== KNOCKOUT RULES & AUTO-PROGRESSION ========================

  public formatKnockoutSlotLabel(
    slot: BoardKnockoutSlotRef,
    pools: BoardPool[],
    rules: BoardKnockoutPairingRule[]
  ): string {
    if (slot.kind === 'POOL_POS') {
      const pool = pools.find((p) => p.id === slot.poolId);
      const poolLabel = pool?.poolName || 'Pool';
      const pos = Number(slot.position || 1);
      const posLabel = pos === 1 ? 'Winner (1st)' : pos === 2 ? 'Runner-up (2nd)' : `#${pos}`;
      return `${poolLabel} ${posLabel}`;
    }
    const src = rules.find((r) => r.id === slot.sourceRuleId);
    return src ? `Winner of ${src.label}` : 'Match Winner';
  }

  public generateDefaultKnockoutConfig(competitionId: string): BoardKnockoutConfig {
    const pools = this.getPoolsByCompetitionId(competitionId, false).sort(
      (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
    );
    const rules: BoardKnockoutPairingRule[] = [];
    const now = new Date().toISOString();

    const poolRef = (index: number, position: number): BoardKnockoutSlotRef => ({
      kind: 'POOL_POS',
      poolId: pools[index]?.id || pools[0]?.id,
      position,
    });
    const winnerRef = (sourceRuleId: string): BoardKnockoutSlotRef => ({
      kind: 'MATCH_WINNER',
      sourceRuleId,
    });

    if (pools.length === 2) {
      rules.push(
        {
          id: 'SF1',
          label: 'Semi Final 1',
          stageKey: 'SF',
          stageName: 'Semi Final',
          slotA: poolRef(0, 1),
          slotB: poolRef(1, 2),
        },
        {
          id: 'SF2',
          label: 'Semi Final 2',
          stageKey: 'SF',
          stageName: 'Semi Final',
          slotA: poolRef(1, 1),
          slotB: poolRef(0, 2),
        },
        {
          id: 'FINAL',
          label: 'Final',
          stageKey: 'FINAL',
          stageName: 'Final',
          slotA: winnerRef('SF1'),
          slotB: winnerRef('SF2'),
        }
      );
    } else if (pools.length === 4) {
      // 4 Pools: Quarter Finals (e.g., Pool A Winner vs Pool C Runner-up) -> Semi Finals -> Final
      rules.push(
        {
          id: 'QF1',
          label: 'Quarter Final 1',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: poolRef(0, 1),
          slotB: poolRef(2, 2),
        },
        {
          id: 'QF2',
          label: 'Quarter Final 2',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: poolRef(1, 1),
          slotB: poolRef(3, 2),
        },
        {
          id: 'QF3',
          label: 'Quarter Final 3',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: poolRef(2, 1),
          slotB: poolRef(0, 2),
        },
        {
          id: 'QF4',
          label: 'Quarter Final 4',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: poolRef(3, 1),
          slotB: poolRef(1, 2),
        },
        {
          id: 'SF1',
          label: 'Semi Final 1',
          stageKey: 'SF',
          stageName: 'Semi Final',
          slotA: winnerRef('QF1'),
          slotB: winnerRef('QF2'),
        },
        {
          id: 'SF2',
          label: 'Semi Final 2',
          stageKey: 'SF',
          stageName: 'Semi Final',
          slotA: winnerRef('QF3'),
          slotB: winnerRef('QF4'),
        },
        {
          id: 'FINAL',
          label: 'Final',
          stageKey: 'FINAL',
          stageName: 'Final',
          slotA: winnerRef('SF1'),
          slotB: winnerRef('SF2'),
        }
      );
    } else if (pools.length >= 8) {
      // 8 Pools: Pre-Quarter Finals -> Quarter Finals -> Semi Finals -> Final
      for (let i = 0; i < 8; i++) {
        const oppIndex = (i + 4) % pools.length;
        rules.push({
          id: `PRE_QF${i + 1}`,
          label: `Pre-Quarter Final ${i + 1}`,
          stageKey: 'PRE_QF',
          stageName: 'Pre-Quarter Final',
          slotA: poolRef(i, 1),
          slotB: poolRef(oppIndex, 2),
        });
      }
      rules.push(
        {
          id: 'QF1',
          label: 'Quarter Final 1',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: winnerRef('PRE_QF1'),
          slotB: winnerRef('PRE_QF2'),
        },
        {
          id: 'QF2',
          label: 'Quarter Final 2',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: winnerRef('PRE_QF3'),
          slotB: winnerRef('PRE_QF4'),
        },
        {
          id: 'QF3',
          label: 'Quarter Final 3',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: winnerRef('PRE_QF5'),
          slotB: winnerRef('PRE_QF6'),
        },
        {
          id: 'QF4',
          label: 'Quarter Final 4',
          stageKey: 'QF',
          stageName: 'Quarter Final',
          slotA: winnerRef('PRE_QF7'),
          slotB: winnerRef('PRE_QF8'),
        },
        {
          id: 'SF1',
          label: 'Semi Final 1',
          stageKey: 'SF',
          stageName: 'Semi Final',
          slotA: winnerRef('QF1'),
          slotB: winnerRef('QF2'),
        },
        {
          id: 'SF2',
          label: 'Semi Final 2',
          stageKey: 'SF',
          stageName: 'Semi Final',
          slotA: winnerRef('QF3'),
          slotB: winnerRef('QF4'),
        },
        {
          id: 'FINAL',
          label: 'Final',
          stageKey: 'FINAL',
          stageName: 'Final',
          slotA: winnerRef('SF1'),
          slotB: winnerRef('SF2'),
        }
      );
    } else if (pools.length === 1) {
      rules.push({
        id: 'FINAL',
        label: 'Final',
        stageKey: 'FINAL',
        stageName: 'Final',
        slotA: poolRef(0, 1),
        slotB: poolRef(0, 2),
      });
    } else if (pools.length > 0) {
      // Other pool counts (3, 5, 6, 7): clean QF -> SF -> Final or SF -> Final
      const openStageKey: BoardKnockoutStageKey = pools.length >= 3 ? 'QF' : 'SF';
      const openStageName = openStageKey === 'QF' ? 'Quarter Final' : 'Semi Final';
      const openCount = openStageKey === 'QF' ? 4 : 2;
      for (let i = 0; i < openCount; i++) {
        const aIdx = i % pools.length;
        const bIdx = (i + 1) % pools.length;
        rules.push({
          id: `${openStageKey}${i + 1}`,
          label: `${openStageName} ${i + 1}`,
          stageKey: openStageKey,
          stageName: openStageName,
          slotA: poolRef(aIdx, 1),
          slotB: poolRef(bIdx, i < pools.length ? 2 : 1),
        });
      }
      if (openStageKey === 'QF') {
        rules.push(
          {
            id: 'SF1',
            label: 'Semi Final 1',
            stageKey: 'SF',
            stageName: 'Semi Final',
            slotA: winnerRef('QF1'),
            slotB: winnerRef('QF2'),
          },
          {
            id: 'SF2',
            label: 'Semi Final 2',
            stageKey: 'SF',
            stageName: 'Semi Final',
            slotA: winnerRef('QF3'),
            slotB: winnerRef('QF4'),
          }
        );
      }
      rules.push({
        id: 'FINAL',
        label: 'Final',
        stageKey: 'FINAL',
        stageName: 'Final',
        slotA: winnerRef('SF1'),
        slotB: winnerRef('SF2'),
      });
    }

    return {
      poolCountSnapshot: pools.length,
      rulesApproved: false,
      rules,
      updatedAt: now,
    };
  }

  public getKnockoutStatus(competitionId: string) {
    const comp = this.getCompetitionById(competitionId);
    const activePools = this.getPoolsByCompetitionId(competitionId, false).sort(
      (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
    );
    const poolSummaries = activePools.map((pool) => {
      const teamCount = (pool.teamIds || []).length;
      const totalExpected = this.getExpectedPoolMatchCount(teamCount);
      const poolMatches = cricketEngine.getPoolMatches(competitionId, pool.id, pool.teamIds);
      const completedCount = poolMatches.filter(
        (m) => m.status === 'Completed' || m.status === 'Abandoned'
      ).length;
      const isCleared = totalExpected > 0 && completedCount >= totalExpected;
      const standings = comp ? this.getPoolStandings(comp.boardId, competitionId, pool.id) : [];
      return {
        pool,
        teamCount,
        totalExpected,
        scheduledCount: poolMatches.length,
        completedCount,
        isCleared,
        standings,
      };
    });

    const allPoolsCleared =
      poolSummaries.length >= 1 && poolSummaries.every((ps) => ps.isCleared);

    const savedConfig = comp?.knockoutConfig;
    const config =
      savedConfig &&
      Array.isArray(savedConfig.rules) &&
      savedConfig.rules.length > 0
        ? savedConfig
        : this.generateDefaultKnockoutConfig(competitionId);

    const compMatches = this.getMatchesByCompetitionId(competitionId);
    const matchesByRuleId: Record<string, CricketMatch> = {};
    config.rules.forEach((rule) => {
      const linked = compMatches.find(
        (m) => (rule.matchId && m.id === rule.matchId) || m.pairingId === rule.id
      );
      if (linked) {
        matchesByRuleId[rule.id] = linked;
      }
    });

    const stageChain: string[] = [];
    config.rules.forEach((r) => {
      if (!stageChain.includes(r.stageName)) {
        stageChain.push(r.stageName);
      }
    });

    return {
      competition: comp,
      pools: poolSummaries,
      clearedPoolsCount: poolSummaries.filter((p) => p.isCleared).length,
      allPoolsCleared,
      config,
      rulesApproved: Boolean(savedConfig?.rulesApproved),
      matchesByRuleId,
      stageChain,
    };
  }

  private checkKnockoutAuthority(boardId: string, user?: UserAccount) {
    if (!user) throw new Error('Authentication required to manage knockout rules.');
    if (isAppAdmin(user)) return;
    const perms = this.getUserBoardPermissions(boardId, user);
    if (perms.canCreateTournaments || perms.canManagePools || perms.canScheduleMatches) return;
    throw new Error('Unauthorized: Only App Admin or authorized Board Officials can manage knockout rules.');
  }

  public saveKnockoutRules(
    competitionId: string,
    config: BoardKnockoutConfig,
    user: UserAccount
  ): { competition: BoardCompetition; createdMatches: CricketMatch[] } {
    const idx = this.competitions.findIndex((c) => c.id === competitionId);
    if (idx === -1) throw new Error('Tournament not found');
    const current = this.competitions[idx];
    this.checkKnockoutAuthority(current.boardId, user);

    const now = new Date().toISOString();
    const approvedConfig: BoardKnockoutConfig = {
      ...config,
      rulesApproved: true,
      approvedBy: user.name || user.id,
      approvedAt: now,
      updatedAt: now,
    };

    const updated: BoardCompetition = {
      ...current,
      knockoutConfig: approvedConfig,
      updatedAt: now,
    };
    this.competitions[idx] = updated;
    this.persist();
    this.persistCompetitionToServer(updated);

    const { createdMatches } = this.progressKnockoutBracket(competitionId, user);
    return { competition: this.competitions[idx], createdMatches };
  }

  private persistCompetitionToServer(comp: BoardCompetition) {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    const url = `/api/boards/competitions/${encodeURIComponent(comp.id)}`;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueApiMutation({
        method: 'PUT',
        url,
        body: comp,
        dedupeKey: `update_comp_${comp.id}`,
      });
    } else {
      void fetch(url, {
        method: 'PUT',
        credentials: 'include',
        headers: authService.getAuthHeaders(true),
        body: JSON.stringify(comp),
      })
        .then((res) => {
          if (!res.ok && (res.status >= 500 || res.status === 401)) {
            syncService.queueApiMutation({
              method: 'PUT',
              url,
              body: comp,
              dedupeKey: `update_comp_${comp.id}`,
            });
          }
        })
        .catch(() => {
          syncService.queueApiMutation({
            method: 'PUT',
            url,
            body: comp,
            dedupeKey: `update_comp_${comp.id}`,
          });
        });
    }
  }

  /**
   * Automatically creates next-stage knockout matches once the tournament's pairing rules
   * are approved by Admin/Officials AND prerequisite pools (or prior knockout matches) finish.
   */
  public progressKnockoutBracket(
    competitionId: string,
    user?: UserAccount
  ): { createdMatches: CricketMatch[] } {
    const idx = this.competitions.findIndex((c) => c.id === competitionId);
    if (idx === -1) return { createdMatches: [] };
    const comp = this.competitions[idx];
    const board = this.getBoardById(comp.boardId);
    if (!board || !comp.knockoutConfig?.rulesApproved) {
      return { createdMatches: [] };
    }

    const activeUser = user || authService.getUser();
    if (!activeUser) return { createdMatches: [] };
    try {
      this.checkKnockoutAuthority(comp.boardId, activeUser);
    } catch {
      return { createdMatches: [] };
    }

    const status = this.getKnockoutStatus(competitionId);
    const poolSummaryById = new Map(status.pools.map((p) => [p.pool.id, p]));
    const matchesByRuleId: Record<string, CricketMatch> = { ...status.matchesByRuleId };
    const activePools = status.pools.map((p) => p.pool);

    const compMatches = this.getMatchesByCompetitionId(competitionId);
    let nextOrder =
      compMatches.reduce((max, m) => Math.max(max, Number(m.matchOrder || m.matchNumber || 0)), 0) + 1;

    const compFormat: CricketMatch['format'] =
      comp.format === 'T20' || comp.format === 'ODI' || comp.format === 'Test'
        ? comp.format
        : 'Custom';
    const totalOvers =
      comp.totalOvers || (compFormat === 'ODI' ? 50 : compFormat === 'Test' ? 90 : 20);
    const maxOversPerBowler =
      comp.maxOversPerBowler ||
      (compFormat === 'ODI' ? 10 : compFormat === 'Test' ? 99 : Math.max(1, Math.ceil(totalOvers / 5)));
    const ballType: CricketMatch['ballType'] =
      (comp.ballType as CricketMatch['ballType']) || 'Leather White';
    const defaultDate = new Date().toISOString().split('T')[0];
    const defaultVenue = comp.venueCity
      ? `${comp.venueCity} Cricket Complex`
      : board.city
      ? `${board.city} Cricket Stadium`
      : 'National Cricket Ground';

    const resolveSlotTeamId = (slot: BoardKnockoutSlotRef): string | undefined => {
      if (slot.kind === 'POOL_POS') {
        if (!status.allPoolsCleared) return undefined;
        const ps = slot.poolId ? poolSummaryById.get(slot.poolId) : undefined;
        if (!ps || !ps.isCleared) return undefined;
        const posIdx = Math.max(0, Number(slot.position || 1) - 1);
        return ps.standings[posIdx]?.teamId;
      }
      if (slot.kind === 'MATCH_WINNER' && slot.sourceRuleId) {
        const srcMatch = matchesByRuleId[slot.sourceRuleId];
        if (!srcMatch || srcMatch.status !== 'Completed') return undefined;
        return srcMatch.result?.winnerTeamId;
      }
      return undefined;
    };

    const stageOrder: Record<BoardKnockoutStageKey, number> = {
      PRE_QF: 1,
      QF: 2,
      SF: 3,
      FINAL: 4,
    };
    const orderedRules = [...comp.knockoutConfig.rules].sort(
      (a, b) => (stageOrder[a.stageKey] || 9) - (stageOrder[b.stageKey] || 9)
    );

    const createdMatches: CricketMatch[] = [];
    let configDirty = false;

    orderedRules.forEach((rule) => {
      if (matchesByRuleId[rule.id]) {
        if (rule.matchId !== matchesByRuleId[rule.id].id) {
          rule.matchId = matchesByRuleId[rule.id].id;
          configDirty = true;
        }
        return;
      }

      const teamAId = resolveSlotTeamId(rule.slotA);
      const teamBId = resolveSlotTeamId(rule.slotB);
      if (!teamAId || !teamBId || teamAId === teamBId) return;

      const teamA = this.getTeamById(teamAId);
      const teamB = this.getTeamById(teamBId);
      if (!teamA || !teamB) return;

      if (!cricketEngine.getTeam(teamA.id)) {
        cricketEngine.registerTeam(teamA);
      }
      if (!cricketEngine.getTeam(teamB.id)) {
        cricketEngine.registerTeam(teamB);
      }

      try {
        const match = cricketEngine.createBoardMatch({
          boardId: board.id,
          boardName: board.name,
          competitionId: comp.id,
          competitionName: comp.name,
          competitionType: comp.type || 'Tournament',
          stage: rule.stageName,
          knockoutRound: rule.stageKey,
          pairingId: rule.id,
          slotACode: this.formatKnockoutSlotLabel(rule.slotA, activePools, orderedRules),
          slotBCode: this.formatKnockoutSlotLabel(rule.slotB, activePools, orderedRules),
          matchOrder: nextOrder,
          matchNumber: nextOrder,
          season: comp.season,
          teamAId: teamA.id,
          teamBId: teamB.id,
          matchTitle: `${rule.label}: ${teamA.shortName || teamA.name} vs ${teamB.shortName || teamB.name}`,
          venue: defaultVenue,
          date: defaultDate,
          time: '15:00 PKT',
          format: compFormat,
          totalOvers,
          maxOversPerBowler,
          ballType,
        });
        nextOrder += 1;
        matchesByRuleId[rule.id] = match;
        rule.matchId = match.id;
        configDirty = true;
        createdMatches.push(match);
      } catch {
        // Skip safely if team status invalid
      }
    });

    if (configDirty) {
      comp.knockoutConfig.updatedAt = new Date().toISOString();
      comp.updatedAt = comp.knockoutConfig.updatedAt;
      this.competitions[idx] = comp;
      this.persist();
      this.persistCompetitionToServer(comp);
    }

    return { createdMatches };
  }

  // ======================== SEASONS ========================
  public getSeasonsByBoardId(boardId: string): BoardSeason[] {
    return this.seasons.filter((s) => s.boardId === boardId);
  }

  public createSeason(
    boardId: string,
    data: {
      name: string;
      year: string;
      startDate: string;
      endDate: string;
      description?: string;
    },
    user: UserAccount
  ): BoardSeason {
    this.checkBoardActionAuthority(boardId, user, 'manageSeasons', 'board seasons');
    const id = `season-${Date.now()}`;
    const now = new Date().toISOString();
    const newSeason: BoardSeason & { createdAt?: string; updatedAt?: string } = {
      id,
      boardId,
      name: data.name.trim(),
      year: data.year.trim(),
      startDate: data.startDate,
      endDate: data.endDate,
      status: 'Active',
      competitionIds: [],
      description: data.description?.trim(),
      createdAt: now,
      updatedAt: now,
    };

    this.seasons.unshift(newSeason);
    this.persist();
    this.queueOrPostBoardMutation(
      'POST',
      `/api/boards/${encodeURIComponent(boardId)}/seasons`,
      newSeason,
      `create_season_${newSeason.id}`
    );
    return newSeason;
  }

  // ======================== ELIGIBILITY HELPERS ========================
  public getEligibleTeamsForBoard(boardId: string): TournamentTeam[] {
    return this.teams.filter((t) => t.boardId === boardId && t.status === 'ACTIVE');
  }

  public getIneligibleTeamsForBoard(boardId: string): TournamentTeam[] {
    return this.teams.filter((t) => t.boardId === boardId && t.status !== 'ACTIVE');
  }

  public getEligiblePlayersForTeam(teamId: string): Player[] {
    return this.players.filter((p) => p.teamId === teamId && p.status === 'ACTIVE');
  }

  public getIneligiblePlayersForTeam(teamId: string): Player[] {
    return this.players.filter((p) => p.teamId === teamId && p.status !== 'ACTIVE');
  }

  // ======================== MATCH & STANDINGS LINKAGE ========================
  public getMatchesByBoardId(boardId: string): CricketMatch[] {
    const allMatches = cricketEngine.getAllMatches();
    const compIds = new Set(this.getCompetitionsByBoardId(boardId).map((c) => c.id));
    return allMatches.filter((m) => m.boardId === boardId || (m.competitionId && compIds.has(m.competitionId)));
  }

  public getBoardIdForMatch(match: CricketMatch): string | undefined {
    if (match.boardId) return match.boardId;
    if (match.competitionId) {
      const comp = this.getCompetitionById(match.competitionId);
      if (comp?.boardId) return comp.boardId;
    }
    return undefined;
  }

  public ensureDemoOrLiveMatchForBoard(boardId: string): CricketMatch | undefined {
    const existing = this.getMatchesByBoardId(boardId);
    if (existing.length > 0) {
      const live = existing.find((m) => m.status === 'Live');
      return live || existing[0];
    }
    return undefined;
  }

  public getMatchesByCompetitionId(competitionId: string): CricketMatch[] {
    const allMatches = cricketEngine.getAllMatches();
    return allMatches.filter((m) => m.competitionId === competitionId);
  }

  public getCompetitionStandings(
    boardId: string,
    competitionId: string,
    poolFilter?: { poolId: string; teamIds: string[] }
  ) {
    const comp = this.getCompetitionById(competitionId);
    const teams = this.getTeamsByBoardId(boardId);
    const allCompMatches = this.getMatchesByCompetitionId(competitionId);
    const poolTeamSet = poolFilter ? new Set(poolFilter.teamIds) : null;

    const matches = poolFilter
      ? allCompMatches.filter((m) => {
          if (m.knockoutRound || (m.stage && m.stage !== 'Pool Stage')) return false;
          if (m.poolId) return m.poolId === poolFilter.poolId;
          // Legacy fallback: only include untagged matches when both teams are in this pool
          return (
            poolTeamSet!.has(m.teamA.teamId) &&
            poolTeamSet!.has(m.teamB.teamId)
          );
        })
      : allCompMatches;

    const relevantTeams = poolFilter
      ? teams.filter((t) => poolTeamSet!.has(t.id))
      : comp?.participatingTeamIds?.length
      ? teams.filter((t) => comp.participatingTeamIds.includes(t.id))
      : teams.filter((t) => t.status === 'ACTIVE');

    const sortedCompleted = [...matches]
      .filter((m) => m.status === 'Completed' || m.status === 'Abandoned')
      .sort((a, b) => {
        const da = new Date(a.date || a.lastUpdated || 0).getTime();
        const db = new Date(b.date || b.lastUpdated || 0).getTime();
        return da - db;
      });

    const table = relevantTeams.map((team) => {
      let played = 0;
      let won = 0;
      let lost = 0;
      let tied = 0;
      let noResult = 0;
      let totalRunsScored = 0;
      let totalOversFaced = 0;
      let totalRunsConceded = 0;
      let totalOversBowled = 0;
      const form: ('W' | 'L' | 'T' | 'NR')[] = [];

      for (const m of sortedCompleted) {
        const isTeamA = m.teamA.teamId === team.id;
        const isTeamB = m.teamB.teamId === team.id;
        if (!isTeamA && !isTeamB) continue;

        played++;

        if (m.result?.isTie) {
          tied++;
          form.push('T');
        } else if (m.result?.isNoResult || m.status === 'Abandoned') {
          noResult++;
          form.push('NR');
        } else if (m.result?.winnerTeamId === team.id) {
          won++;
          form.push('W');
        } else if (m.result?.winnerTeamId) {
          lost++;
          form.push('L');
        }

        // Calculate runs/overs for NRR
        const battingInnings =
          m.innings1.battingTeamId === team.id
            ? m.innings1
            : m.innings2?.battingTeamId === team.id
            ? m.innings2
            : null;
        const bowlingInnings =
          m.innings1.bowlingTeamId === team.id
            ? m.innings1
            : m.innings2?.bowlingTeamId === team.id
            ? m.innings2
            : null;

        if (battingInnings) {
          totalRunsScored += battingInnings.totalRuns;
          totalOversFaced += battingInnings.legalBallsBowled / 6;
        }
        if (bowlingInnings) {
          totalRunsConceded += bowlingInnings.totalRuns;
          totalOversBowled += bowlingInnings.legalBallsBowled / 6;
        }
      }

      const winPts = comp?.pointsForWin ?? 2;
      const tiePts = comp?.pointsForTie ?? 1;
      const nrPts = comp?.pointsForNoResult ?? 1;
      const points = won * winPts + tied * tiePts + noResult * nrPts;

      const forRR = totalOversFaced > 0 ? totalRunsScored / totalOversFaced : 0;
      const againstRR = totalOversBowled > 0 ? totalRunsConceded / totalOversBowled : 0;
      const netRunRate = Number((forRR - againstRR).toFixed(3));

      return {
        teamId: team.id,
        teamName: team.name,
        shortName: team.shortName,
        logo: team.logo,
        status: team.status,
        played,
        won,
        lost,
        tied,
        noResult,
        points,
        netRunRate,
        runsScored: totalRunsScored,
        oversFaced: Number(totalOversFaced.toFixed(1)),
        runsConceded: totalRunsConceded,
        oversBowled: Number(totalOversBowled.toFixed(1)),
        form: form.slice(-5),
      };
    });

    // Sort by points DESC, then netRunRate DESC
    return table.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.netRunRate - a.netRunRate;
    });
  }

  public getCompetitionPointsTable(competitionId: string) {
    const comp = this.getCompetitionById(competitionId);
    if (!comp) return [];
    const standings = this.getCompetitionStandings(comp.boardId, competitionId);
    return standings.map((s, idx) => ({
      ...s,
      position: idx + 1,
      teamLogo: s.logo,
    }));
  }

  public getCompetitionPoolPointsTables(competitionId: string) {
    const comp = this.getCompetitionById(competitionId);
    if (!comp) return { pools: [], unassignedMatches: [] as CricketMatch[] };

    const activePools = this.getPoolsByCompetitionId(competitionId, false);
    const allMatches = this.getMatchesByCompetitionId(competitionId);
    const assignedMatchIds = new Set<string>();

    const pools = activePools.map((pool) => {
      const teamSet = new Set(pool.teamIds || []);
      const poolMatches = allMatches.filter((m) => {
        if (m.poolId) {
          if (m.poolId === pool.id) {
            assignedMatchIds.add(m.id);
            return true;
          }
          return false;
        }
        if (teamSet.has(m.teamA.teamId) && teamSet.has(m.teamB.teamId)) {
          assignedMatchIds.add(m.id);
          return true;
        }
        return false;
      });

      const standings = this.getCompetitionStandings(comp.boardId, competitionId, {
        poolId: pool.id,
        teamIds: pool.teamIds || [],
      }).map((s, idx) => ({
        ...s,
        position: idx + 1,
        teamLogo: s.logo,
      }));

      return {
        pool,
        rows: standings,
        matches: poolMatches,
        completedMatches: poolMatches.filter(
          (m) => m.status === 'Completed' || m.status === 'Abandoned'
        ),
        liveMatches: poolMatches.filter(
          (m) => m.status === 'Live' || m.status === 'Innings Break'
        ),
        upcomingMatches: poolMatches.filter((m) => m.status === 'Fixture'),
      };
    });

    const unassignedMatches = allMatches.filter((m) => !assignedMatchIds.has(m.id));
    return { pools, unassignedMatches };
  }

  // ======================== BOARD OFFICIALS (PART 1 MANDATORY MODULE) ========================
  public getOfficialsByBoardId(boardId: string): BoardOfficial[] {
    return this.officials
      .filter((o) => o.boardId === boardId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getOfficialById(officialId: string): BoardOfficial | undefined {
    return this.officials.find((o) => o.officialId === officialId);
  }

  public getAllOfficials(): BoardOfficial[] {
    return [...this.officials];
  }

  public saveOfficial(
    officialData: Partial<BoardOfficial> & { fullName: string; boardId: string; officialRole: string },
    user: UserAccount
  ): BoardOfficial {
    const board = this.getBoardById(officialData.boardId);
    if (!board) throw new Error('Target Board not found.');
    checkOwnerAuthorization(board, user, 'Board Official');

    const now = new Date().toISOString();
    const existingIndex = this.officials.findIndex((o) => o.officialId === officialData.officialId);

    if (existingIndex >= 0) {
      const updated: BoardOfficial = {
        ...this.officials[existingIndex],
        ...officialData,
        updatedAt: now,
      };
      this.officials[existingIndex] = updated;
      durableBackupService.unmarkOfficialRevoked(updated.officialId);
      this.persist();
      this.queueOrPostBoardMutation(
        'POST',
        `/api/boards/${encodeURIComponent(updated.boardId)}/officials`,
        updated,
        `save_official_${updated.officialId}`
      );
      if (isAppAdmin(user)) scheduleBoardGovernanceCloudBackup();
      return updated;
    } else {
      const newOfficial: BoardOfficial = {
        officialId: officialData.officialId || `off-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        boardId: officialData.boardId,
        fullName: officialData.fullName.trim(),
        photo: officialData.photo,
        designation: officialData.designation?.trim() || officialData.officialRole,
        officialRole: officialData.officialRole,
        employeeId: officialData.employeeId?.trim(),
        status: officialData.status || 'ACTIVE',
        startDate: officialData.startDate || now.split('T')[0],
        endDate: officialData.endDate,
        displayOrder: officialData.displayOrder ?? (this.getOfficialsByBoardId(officialData.boardId).length + 1),
        bio: officialData.bio?.trim(),
        broadcastPublic: officialData.broadcastPublic !== false,
        linkedUserId: officialData.linkedUserId,
        linkedUserEmail: officialData.linkedUserEmail,
        isAppointedAccount: officialData.isAppointedAccount || Boolean(officialData.linkedUserId || officialData.linkedUserEmail),
        canManageBoundary: officialData.canManageBoundary,
        appointedByUserId: officialData.appointedByUserId,
        appointedAt: officialData.appointedAt,
        createdAt: now,
        updatedAt: now,
      };
      this.officials.push(newOfficial);
      durableBackupService.unmarkOfficialRevoked(newOfficial.officialId);
      this.persist();
      this.queueOrPostBoardMutation(
        'POST',
        `/api/boards/${encodeURIComponent(newOfficial.boardId)}/officials`,
        newOfficial,
        `save_official_${newOfficial.officialId}`
      );
      if (isAppAdmin(user)) scheduleBoardGovernanceCloudBackup();
      return newOfficial;
    }
  }

  public deleteOfficial(officialId: string, user: UserAccount): boolean {
    const official = this.getOfficialById(officialId);
    if (!official) return false;
    const board = this.getBoardById(official.boardId);
    if (board) checkOwnerAuthorization(board, user, 'Board Official');

    this.officials = this.officials.filter((o) => o.officialId !== officialId);
    durableBackupService.markOfficialsRevoked([officialId]);
    this.persist();
    this.queueOrPostBoardMutation(
      'DELETE',
      `/api/boards/${encodeURIComponent(official.boardId)}/officials/${encodeURIComponent(officialId)}`,
      undefined,
      `delete_official_${officialId}`,
      (json) => {
        if (Array.isArray(json?.revokedOfficialIds)) durableBackupService.markOfficialsRevoked(json.revokedOfficialIds);
      }
    );
    if (isAppAdmin(user)) {
      scheduleBoardGovernanceCloudBackup();
    }
    return true;
  }

  public updateOfficialStatus(officialId: string, status: 'ACTIVE' | 'INACTIVE', user: UserAccount): BoardOfficial {
    const official = this.getOfficialById(officialId);
    if (!official) throw new Error('Official not found');
    const board = this.getBoardById(official.boardId);
    if (board) checkOwnerAuthorization(board, user, 'Board Official');

    official.status = status;
    official.updatedAt = new Date().toISOString();
    this.persist();
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined' && isAppAdmin(user)) {
      void fetch(
        `/api/boards/${encodeURIComponent(official.boardId)}/officials/${encodeURIComponent(officialId)}/status`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: authService.getAuthHeaders(true),
          body: JSON.stringify({ status }),
        }
      )
        .catch(() => null)
        .finally(() => {
          scheduleBoardGovernanceCloudBackup();
        });
    }
    return official;
  }

  public reorderOfficials(boardId: string, orderedOfficialIds: string[], user: UserAccount): void {
    const board = this.getBoardById(boardId);
    if (board) checkOwnerAuthorization(board, user, 'Board Officials Order');

    orderedOfficialIds.forEach((id, index) => {
      const off = this.officials.find((o) => o.officialId === id && o.boardId === boardId);
      if (off) {
        off.displayOrder = index + 1;
        off.updatedAt = new Date().toISOString();
      }
    });
    this.persist();
  }

  // ======================== REAL BOARD VIEW & REACH TELEMETRY ========================
  public async recordBoardView(boardId: string): Promise<BoardReachSummary | null> {
    if (!boardId || typeof fetch === 'undefined') return null;
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/view`, {
        method: 'POST',
        credentials: 'include',
        headers: authService.getAuthHeaders(true),
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.summary || null;
    } catch {
      return null;
    }
  }

  public async fetchBoardReach(boardId: string): Promise<BoardReachResponse | null> {
    if (!boardId || typeof fetch === 'undefined') return null;
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/reach`, {
        method: 'GET',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.summary) return null;
      return {
        summary: data.summary,
        recentViewers: Array.isArray(data.recentViewers) ? data.recentViewers : undefined,
      };
    } catch {
      return null;
    }
  }

  public async fetchAllBoardsReachSummary(): Promise<Record<string, BoardReachSummary>> {
    if (typeof fetch === 'undefined') return {};
    try {
      const res = await fetch('/api/boards/reach/summary', {
        method: 'GET',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
        cache: 'no-store',
      });
      if (!res.ok) return {};
      const data = await res.json();
      return data?.summaries && typeof data.summaries === 'object' ? data.summaries : {};
    } catch {
      return {};
    }
  }

  public async fetchPublicBoardBundle(boardId: string): Promise<PublicBoardBundle | null> {
    if (!boardId || typeof fetch === 'undefined') return null;
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/public`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      const data = json?.data;
      if (!data?.board) return null;

      const bundle: PublicBoardBundle = {
        board: sanitizeBoardForPublicDisplay(data.board),
        teams: Array.isArray(data.teams) ? data.teams.map(sanitizeTeamForPublicDisplay) : [],
        players: Array.isArray(data.players) ? data.players.map(sanitizePlayerForPublicDisplay) : [],
        competitions: Array.isArray(data.competitions) ? data.competitions : [],
        seasons: Array.isArray(data.seasons) ? data.seasons : [],
        officials: Array.isArray(data.officials) ? data.officials : [],
        pools: Array.isArray(data.pools) ? data.pools : [],
        matches: Array.isArray(data.matches) ? data.matches : [],
        deletedMatchIds: Array.isArray(data.deletedMatchIds) ? data.deletedMatchIds : [],
        deletedCompetitionIds: Array.isArray(data.deletedCompetitionIds) ? data.deletedCompetitionIds : [],
        deletedPoolIds: Array.isArray(data.deletedPoolIds) ? data.deletedPoolIds : [],
      };

      if (bundle.deletedCompetitionIds && bundle.deletedCompetitionIds.length > 0) {
        durableBackupService.markCompetitionsDeleted(bundle.deletedCompetitionIds);
      }
      if (bundle.deletedPoolIds && bundle.deletedPoolIds.length > 0) {
        durableBackupService.markPoolsDeleted(bundle.deletedPoolIds);
      }
      this.pruneDeletedLocalCompetitionsAndPools();

      // Sync deleted match tombstones, deleted tournaments, and stale board matches into cricketEngine immediately
      cricketEngine.pruneDeletedMatches(bundle.deletedMatchIds || [], {
        boardId: bundle.board.id,
        authoritativeBoardMatchIds: bundle.matches.map((m) => m.id).filter(Boolean),
        deletedCompetitionIds: bundle.deletedCompetitionIds,
      });

      const currentUser = authService.getUser();
      const isAdminCaller = isAppAdmin(currentUser);

      // Update local board cache cleanly; for non-admins, replace this board's child lists authoritatively
      if (!this.boards.some((b) => b.id === bundle.board.id)) {
        this.boards = [...this.boards, bundle.board];
        const existingTeamIds = new Set(this.teams.map((t) => t.id));
        const newTeams = bundle.teams.filter((t) => !existingTeamIds.has(t.id));
        if (newTeams.length > 0) this.teams = [...this.teams, ...newTeams];

        const existingPlayerIds = new Set(this.players.map((p) => p.id));
        const newPlayers = bundle.players.filter((p) => !existingPlayerIds.has(p.id));
        if (newPlayers.length > 0) this.players = [...this.players, ...newPlayers];

        const existingCompIds = new Set(this.competitions.map((c) => c.id));
        const newComps = bundle.competitions.filter((c) => !existingCompIds.has(c.id));
        if (newComps.length > 0) this.competitions = [...this.competitions, ...newComps];

        const existingSeasonIds = new Set(this.seasons.map((s) => s.id));
        const newSeasons = bundle.seasons.filter((s) => !existingSeasonIds.has(s.id));
        if (newSeasons.length > 0) this.seasons = [...this.seasons, ...newSeasons];

        const existingOfficialIds = new Set(this.officials.map((o) => o.officialId));
        const newOfficials = bundle.officials.filter((o) => !existingOfficialIds.has(o.officialId));
        if (newOfficials.length > 0) this.officials = [...this.officials, ...newOfficials];

        const existingPoolIds = new Set(this.pools.map((p) => p.id));
        const newPools = bundle.pools.filter((p) => !existingPoolIds.has(p.id));
        if (newPools.length > 0) this.pools = [...this.pools, ...newPools];

        this.notify();
      } else if (!isAdminCaller) {
        const bid = bundle.board.id;
        const localOffMap = new Map(
          this.officials.filter((o) => o.boardId === bid).map((o) => [o.officialId, o])
        );
        const mergedOfficials = bundle.officials.map((ro) => {
          const loc = localOffMap.get(ro.officialId);
          if (!loc) return ro;
          return {
            ...ro,
            linkedUserId: ro.linkedUserId || loc.linkedUserId,
            linkedUserEmail: ro.linkedUserEmail || loc.linkedUserEmail,
            isAppointedAccount: Boolean(
              ro.isAppointedAccount || loc.isAppointedAccount || loc.linkedUserId || loc.linkedUserEmail
            ),
          };
        });
        this.boards = this.boards.map((b) =>
          b.id === bid ? { ...bundle.board, boundary: bundle.board.boundary ?? b.boundary } : b
        );
        this.teams = [...this.teams.filter((t) => t.boardId !== bid), ...bundle.teams];
        this.players = [...this.players.filter((p) => p.boardId !== bid), ...bundle.players];
        this.competitions = [...this.competitions.filter((c) => c.boardId !== bid), ...bundle.competitions];
        this.seasons = [...this.seasons.filter((s) => s.boardId !== bid), ...bundle.seasons];
        this.officials = [...this.officials.filter((o) => o.boardId !== bid), ...mergedOfficials];
        this.pools = [...this.pools.filter((p) => p.boardId !== bid), ...bundle.pools];
        this.isHydratingFromServer = true;
        try {
          this.persist();
        } finally {
          this.isHydratingFromServer = false;
        }
        this.notify();
      } else if (bundle.board.boundary) {
        const idx = this.boards.findIndex((b) => b.id === bundle.board.id);
        if (idx >= 0) {
          const localUpdated = this.boards[idx].boundary?.updatedAt || '';
          if (!localUpdated || bundle.board.boundary.updatedAt > localUpdated) {
            this.boards[idx] = { ...this.boards[idx], boundary: bundle.board.boundary };
            this.notify();
          }
        }
      }

      return bundle;
    } catch {
      return null;
    }
  }

  // ======================== BOARD BOUNDARY & APPOINTED OFFICIALS ========================
  public getUserBoardPermissions(
    boardId: string,
    user: UserAccount | null | undefined
  ): BoardRolePermissions {
    return resolveBoardRolePermissions(user || null, this.officials, boardId);
  }

  private checkBoardActionAuthority(
    boardId: string,
    user: UserAccount | null | undefined,
    action: BoardPermissionAction,
    entityName: string
  ): void {
    const perms = this.getUserBoardPermissions(boardId, user);
    if (hasBoardPermission(perms, action)) return;
    const roleHint = perms.isActiveOfficial
      ? `Your role (${perms.roleLabel})`
      : 'Your account';
    throw new Error(
      `Unauthorized: ${roleHint} does not have permission to manage ${entityName} in this board.`
    );
  }

  public isUserAnyActiveOfficial(boardId: string, user: UserAccount | null): boolean {
    if (!user) return false;
    const uEmail = (user.email || '').trim().toLowerCase();
    return this.officials.some((o) => {
      if (o.boardId !== boardId || o.status !== 'ACTIVE') return false;
      if (o.linkedUserId && o.linkedUserId === user.id) return true;
      if (uEmail && o.linkedUserEmail && o.linkedUserEmail.trim().toLowerCase() === uEmail) return true;
      return false;
    });
  }

  public getUserOfficialAppointments(user: UserAccount | null): Array<{
    official: BoardOfficial;
    board: CricketBoard | undefined;
    boardId: string;
    boardName: string;
    boardLogo?: string;
    roleLabel: string;
  }> {
    if (!user) return [];
    const uEmail = (user.email || '').trim().toLowerCase();
    const formatRole = (role?: string): string => {
      if (!role) return 'Board Official';
      return role
        .replace(/^BOARD_/, '')
        .toLowerCase()
        .split('_')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    };
    return this.officials
      .filter((o) => {
        if (o.status !== 'ACTIVE') return false;
        if (o.linkedUserId && o.linkedUserId === user.id) return true;
        if (uEmail && o.linkedUserEmail && o.linkedUserEmail.trim().toLowerCase() === uEmail) return true;
        return false;
      })
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
      .map((official) => {
        const board = this.getBoardById(official.boardId);
        return {
          official,
          board,
          boardId: official.boardId,
          boardName: board?.name || 'Cricket Board',
          boardLogo: board?.logo,
          roleLabel: (official.designation || '').trim() || formatRole(official.officialRole),
        };
      });
  }

  public isUserDesignatedOfficial(boardId: string, user: UserAccount | null): boolean {
    if (!user) return false;
    const uEmail = (user.email || '').trim().toLowerCase();
    return this.officials.some((o) => {
      if (o.boardId !== boardId || o.status !== 'ACTIVE' || o.canManageBoundary === false) return false;
      if (o.linkedUserId && o.linkedUserId === user.id) return true;
      if (uEmail && o.linkedUserEmail && o.linkedUserEmail.trim().toLowerCase() === uEmail) return true;
      return false;
    });
  }

  public async fetchBoardBoundaryStatus(boardId: string): Promise<{
    boundary: BoardBoundary | null;
    canEditBoundary: boolean;
    canManageMatches: boolean;
    isBoardOfficial: boolean;
    editRole: 'APP_ADMIN' | 'BOARD_OFFICIAL' | null;
    officialRole: string | null;
  } | null> {
    if (!boardId || typeof fetch === 'undefined') return null;
    const reqStartedAt = Date.now();
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/boundary`, {
        method: 'GET',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json();
      const serverBoundary: BoardBoundary | null = data?.boundary || null;

      // Ignore stale GET if a save/clear occurred after this request began
      const lastMutation = this.lastBoundaryMutationAt.get(boardId) || 0;
      const idx = this.boards.findIndex((b) => b.id === boardId);
      let effectiveBoundary = serverBoundary;

      if (idx >= 0) {
        const current = this.boards[idx];
        if (lastMutation >= reqStartedAt) {
          effectiveBoundary = current.boundary || null;
        } else if (serverBoundary) {
          const localUpdated = current.boundary?.updatedAt || '';
          if (!localUpdated || serverBoundary.updatedAt >= localUpdated) {
            if (localUpdated !== serverBoundary.updatedAt) {
              this.boards[idx] = { ...current, boundary: serverBoundary };
              this.persist();
            }
          } else {
            effectiveBoundary = current.boundary || serverBoundary;
          }
        } else if (current.boundary) {
          // Keep existing local boundary rather than wiping it on an empty server response
          effectiveBoundary = current.boundary;
        }
      }

      if (data?.myOfficial && data.myOfficial.officialId) {
        this.mergeRemoteCollections({ officials: [data.myOfficial] });
      }

      return {
        boundary: effectiveBoundary,
        canEditBoundary: Boolean(data?.canEditBoundary),
        canManageMatches: Boolean(data?.canManageMatches),
        isBoardOfficial: Boolean(data?.isBoardOfficial),
        editRole: data?.editRole || null,
        officialRole: data?.officialRole || null,
      };
    } catch {
      return null;
    }
  }

  public async saveBoardBoundary(
    boardId: string,
    payload: { points: BoardBoundaryPoint[]; label?: string; color?: string }
  ): Promise<{ boundary?: BoardBoundary; error?: string }> {
    try {
      const localBoard = this.boards.find((b) => b.id === boardId);
      const boardSnapshot = localBoard
        ? {
            id: localBoard.id,
            name: localBoard.name,
            registrationNumber: localBoard.registrationNumber,
            country: localBoard.country,
            region: localBoard.region,
            city: localBoard.city,
            status: localBoard.status,
            createdAt: localBoard.createdAt,
          }
        : undefined;

      const sendSave = async () =>
        fetch(`/api/boards/${encodeURIComponent(boardId)}/boundary`, {
          method: 'PUT',
          credentials: 'include',
          headers: authService.getAuthHeaders(true),
          body: JSON.stringify({ ...payload, boardSnapshot }),
        });

      let res = await sendSave();
      if (res.status === 404 && isAppAdmin(authService.getUser())) {
        await this.pushBoardsAndTeamsToServer();
        res = await sendSave();
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.boundary) {
        return { error: data?.error || `Failed to save board boundary (HTTP ${res.status}).` };
      }

      this.lastBoundaryMutationAt.set(boardId, Date.now());
      const idx = this.boards.findIndex((b) => b.id === boardId);
      if (idx >= 0) {
        this.boards[idx] = {
          ...this.boards[idx],
          boundary: data.boundary,
          updatedAt: data.boundary.updatedAt || new Date().toISOString(),
        };
        this.persist();
      } else if (data?.board?.id) {
        this.boards = [...this.boards, data.board];
        this.persist();
      }
      return { boundary: data.boundary };
    } catch (err: any) {
      return { error: err?.message || 'Network error while saving boundary.' };
    }
  }

  public async clearBoardBoundary(boardId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/boundary`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || 'Failed to clear boundary.' };
      }
      this.lastBoundaryMutationAt.set(boardId, Date.now());
      const idx = this.boards.findIndex((b) => b.id === boardId);
      if (idx >= 0) {
        const next = { ...this.boards[idx], updatedAt: new Date().toISOString() };
        delete next.boundary;
        this.boards[idx] = next;
        this.persist();
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error while clearing boundary.' };
    }
  }

  public async saveClubBoundary(
    boardId: string,
    teamId: string,
    payload: {
      mode: 'polygon' | 'circle';
      points: BoardBoundaryPoint[];
      center?: BoardBoundaryPoint;
      radiusKm?: number;
      label?: string;
      color: string;
    }
  ): Promise<{ boundary?: ClubBoundary; error?: string }> {
    try {
      const localTeam = this.teams.find((t) => t.id === teamId);
      const teamSnapshot = localTeam
        ? {
            id: localTeam.id,
            boardId,
            name: localTeam.name,
            shortName: localTeam.shortName,
            logo: localTeam.logo,
            status: localTeam.status,
            location: localTeam.location,
            locationLat: localTeam.locationLat,
            locationLng: localTeam.locationLng,
            createdAt: localTeam.createdAt,
          }
        : undefined;

      const sendSave = async () =>
        fetch(
          `/api/boards/${encodeURIComponent(boardId)}/teams/${encodeURIComponent(teamId)}/boundary`,
          {
            method: 'PUT',
            credentials: 'include',
            headers: authService.getAuthHeaders(true),
            body: JSON.stringify({ ...payload, teamSnapshot }),
          }
        );

      let res = await sendSave();
      if (res.status === 404 && isAppAdmin(authService.getUser())) {
        await this.pushBoardsAndTeamsToServer();
        res = await sendSave();
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.boundary) {
        return { error: data?.error || `Failed to save club boundary (HTTP ${res.status}).` };
      }

      this.lastTeamBoundaryMutationAt.set(teamId, Date.now());
      const idx = this.teams.findIndex((t) => t.id === teamId);
      if (idx >= 0) {
        this.teams[idx] = {
          ...this.teams[idx],
          boundary: data.boundary,
          updatedAt: data.boundary.updatedAt || new Date().toISOString(),
        };
        this.persist();
      } else if (data?.team?.id) {
        this.teams = [...this.teams, data.team];
        this.persist();
      }
      return { boundary: data.boundary };
    } catch (err: any) {
      return { error: err?.message || 'Network error while saving club boundary.' };
    }
  }

  public async clearClubBoundary(
    boardId: string,
    teamId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(
        `/api/boards/${encodeURIComponent(boardId)}/teams/${encodeURIComponent(teamId)}/boundary`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: authService.getAuthHeaders(false),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || 'Failed to clear club boundary.' };
      }
      this.lastTeamBoundaryMutationAt.set(teamId, Date.now());
      const idx = this.teams.findIndex((t) => t.id === teamId);
      if (idx >= 0) {
        const next = { ...this.teams[idx], updatedAt: new Date().toISOString() };
        delete next.boundary;
        this.teams[idx] = next;
        this.persist();
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error while clearing club boundary.' };
    }
  }

  public async fetchOfficialCandidates(boardId: string): Promise<{
    candidates: {
      id: string;
      name: string;
      email: string;
      mobile: string;
      role: string;
      accountStatus?: string;
      isAppAdmin?: boolean;
      photoUrl?: string;
      isOnline: boolean;
      activeSessions?: number;
      lastSeenAt?: string | null;
      isAlreadyOfficial: boolean;
      officialId?: string;
      officialRole?: string;
      officialStatus?: 'ACTIVE' | 'INACTIVE' | null;
      canManageBoundary: boolean;
    }[];
    stats?: {
      total: number;
      online: number;
      offline: number;
      appointed: number;
    };
    error?: string;
  }> {
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/officials/candidates`, {
        method: 'GET',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { candidates: [], error: data?.error || 'Unable to load registered users.' };
      }
      return {
        candidates: Array.isArray(data?.candidates) ? data.candidates : [],
        stats: data?.stats,
      };
    } catch (err: any) {
      return { candidates: [], error: err?.message || 'Network error while loading users.' };
    }
  }

  public async appointUserAsBoardOfficial(
    boardId: string,
    payload: {
      userId: string;
      officialRole: string;
      designation?: string;
      canManageBoundary?: boolean;
    }
  ): Promise<{ official?: BoardOfficial; error?: string }> {
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/officials/appoint`, {
        method: 'POST',
        credentials: 'include',
        headers: authService.getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.official) {
        return { error: data?.error || 'Failed to appoint user as board official.' };
      }
      const saved: BoardOfficial = data.official;
      const existingIdx = this.officials.findIndex((o) => o.officialId === saved.officialId);
      if (existingIdx >= 0) {
        this.officials[existingIdx] = saved;
      } else {
        this.officials.push(saved);
      }
      const boardIdx = this.boards.findIndex((b) => b.id === boardId);
      if (boardIdx >= 0) {
        const ids = Array.isArray(this.boards[boardIdx].officialIds) ? this.boards[boardIdx].officialIds! : [];
        if (!ids.includes(saved.officialId)) {
          this.boards[boardIdx] = { ...this.boards[boardIdx], officialIds: [...ids, saved.officialId] };
        }
      }
      this.persist();
      scheduleBoardGovernanceCloudBackup();
      return { official: saved };
    } catch (err: any) {
      return { error: err?.message || 'Network error while appointing official.' };
    }
  }

  public async revokeBoardOfficialAppointment(
    boardId: string,
    officialId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch(
        `/api/boards/${encodeURIComponent(boardId)}/officials/${encodeURIComponent(officialId)}/appointment`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: authService.getAuthHeaders(false),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data?.error || 'Failed to remove appointed official.' };
      }
      this.officials = this.officials.filter((o) => o.officialId !== officialId);
      const boardIdx = this.boards.findIndex((b) => b.id === boardId);
      if (boardIdx >= 0 && Array.isArray(this.boards[boardIdx].officialIds)) {
        this.boards[boardIdx] = {
          ...this.boards[boardIdx],
          officialIds: this.boards[boardIdx].officialIds!.filter((id) => id !== officialId),
        };
      }
      this.persist();
      scheduleBoardGovernanceCloudBackup();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error while removing official.' };
    }
  }
}

export const boardService = new BoardService();
