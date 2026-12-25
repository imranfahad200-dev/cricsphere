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
        vaultBoards,
        vaultTeams,
        vaultPlayers,
        vaultOfficials,
        vaultCompetitions,
        vaultSeasons,
        vaultPools,
      ] = await Promise.all([
        durableBackupService.load<CricketBoard[]>('boards'),
        durableBackupService.load<TournamentTeam[]>('board_teams'),
        durableBackupService.load<Player[]>('board_players'),
        durableBackupService.load<BoardOfficial[]>('board_officials'),
        durableBackupService.load<BoardCompetition[]>('board_competitions'),
        durableBackupService.load<BoardSeason[]>('board_seasons'),
        durableBackupService.load<BoardPool[]>('board_pools'),
      ]);
      this.mergeRemoteCollections({
        boards: Array.isArray(vaultBoards) ? vaultBoards : undefined,
        teams: Array.isArray(vaultTeams) ? vaultTeams : undefined,
        players: Array.isArray(vaultPlayers) ? vaultPlayers : undefined,
        officials: Array.isArray(vaultOfficials) ? vaultOfficials : undefined,
        competitions: Array.isArray(vaultCompetitions) ? vaultCompetitions : undefined,
        seasons: Array.isArray(vaultSeasons) ? vaultSeasons : undefined,
        pools: Array.isArray(vaultPools) ? vaultPools : undefined,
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
          this.mergeRemoteCollections({
            boards: pushed?.boards,
            teams: pushed?.teams,
            officials: pushed?.officials,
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
          this.mergeRemoteCollections({
            boards: data.boards,
            teams: data.teams,
            players: data.players,
            officials: data.officials,
            competitions: data.competitions,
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
      const map = new Map<string, CricketBoard>(this.boards.map((b) => [b.id, b]));
      for (const rb of remote.boards) {
        if (!rb?.id || !rb?.name) continue;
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
      const map = new Map<string, TournamentTeam>(this.teams.map((t) => [t.id, t]));
      let teamChanged = false;
      for (const rt of remote.teams) {
        if (!rt?.id || !rt?.name) continue;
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
      const map = new Map<string, Player>(this.players.map((p) => [p.id, p]));
      let playerChanged = false;
      for (const rp of remote.players) {
        if (!rp?.id || !rp?.name) continue;
        const local = map.get(rp.id);
        if (!local || String(rp.updatedAt || '') > String(local.updatedAt || '')) {
          map.set(rp.id, rp);
          playerChanged = true;
        }
      }
      if (playerChanged) {
        this.players = Array.from(map.values());
        changed = true;
      }
    }

    if (Array.isArray(remote.officials) && remote.officials.length > 0) {
      const map = new Map<string, BoardOfficial>(this.officials.map((o) => [o.officialId, o]));
      let offChanged = false;
      for (const ro of remote.officials) {
        if (!ro?.officialId || !ro?.fullName) continue;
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
      const map = new Map<string, BoardCompetition>(this.competitions.map((c) => [c.id, c]));
      let compChanged = false;
      for (const rc of remote.competitions) {
        if (!rc?.id || !rc?.name) continue;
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
      const map = new Map<string, BoardPool>(this.pools.map((p) => [p.id, p]));
      let poolChanged = false;
      for (const rp of remote.pools) {
        if (!rp?.id || !rp?.name) continue;
        const local = map.get(rp.id);
        if (!local || String(rp.updatedAt || '') > String(local.updatedAt || '')) {
          map.set(rp.id, rp);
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
      return true;
    }

    this.boards = this.boards.filter((b) => b.id !== id);
    this.persist();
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
      return true;
    }

    this.teams = this.teams.filter((t) => t.id !== teamId);
    this.persist();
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

    const newPlayer: Player = {
      id: newPlayerId,
      name: candidateName,
      fatherName: playerData.fatherName?.trim() || '',
      cnic: playerData.cnic?.trim() || '',
      registrationNumber: regNumber,
      teamId,
      boardId,
      photoUrl: playerData.photoUrl?.trim() || '',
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
    };

    this.players.unshift(newPlayer);

    // Also add to team squad
    if (!team.squadPlayerIds) team.squadPlayerIds = [];
    if (!team.squadPlayerIds.includes(newPlayerId)) {
      team.squadPlayerIds.push(newPlayerId);
      this.updateTeam(teamId, { squadPlayerIds: team.squadPlayerIds }, user);
    }

    this.persist();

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

    const updated: Player = {
      ...this.players[idx],
      ...data,
      ...normalizedLocation,
    };

    this.players[idx] = updated;
    this.persist();

    try {
      db.updatePlayer(updated.id, updated);
    } catch (e) {
      console.warn('Synced player update to db', e);
    }

    if (typeof window !== 'undefined') {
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
      this.persist();
      return true;
    }

    this.players = this.players.filter((p) => p.id !== playerId);
    this.persist();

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
    return updated;
  }

  public deleteCompetition(id: string, user: UserAccount): void {
    checkBoardAdminAuthorization(user, 'Tournament');
    const idx = this.competitions.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Tournament not found');

    // Permanently remove tournament and its associated pools (historical match scorecards remain intact)
    this.competitions.splice(idx, 1);
    this.pools = this.pools.filter((p) => p.competitionId !== id);
    this.persist();

    // Propagate deletion to server so it does not reappear after sync/reload
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      void fetch(`/api/boards/competitions/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authService.getAuthHeaders(false),
      }).catch(() => {});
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
    return current;
  }

  public addTeamToPool(poolId: string, teamId: string, user?: UserAccount): BoardPool {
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
    return pool;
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
    const compStandings = this.getCompetitionStandings(boardId, competitionId);
    return compStandings.filter((row) => pool.teamIds.includes(row.teamId));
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
    const newSeason: BoardSeason = {
      id,
      boardId,
      name: data.name.trim(),
      year: data.year.trim(),
      startDate: data.startDate,
      endDate: data.endDate,
      status: 'Active',
      competitionIds: [],
      description: data.description?.trim(),
    };

    this.seasons.unshift(newSeason);
    this.persist();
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

  public getCompetitionStandings(boardId: string, competitionId: string) {
    const comp = this.getCompetitionById(competitionId);
    const teams = this.getTeamsByBoardId(boardId);
    const matches = this.getMatchesByCompetitionId(competitionId);

    const relevantTeams = comp?.participatingTeamIds?.length
      ? teams.filter((t) => comp.participatingTeamIds.includes(t.id))
      : teams.filter((t) => t.status === 'ACTIVE');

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

      for (const m of matches) {
        if (m.status !== 'Completed' && m.status !== 'Abandoned') continue;

        const isTeamA = m.teamA.teamId === team.id;
        const isTeamB = m.teamB.teamId === team.id;
        if (!isTeamA && !isTeamB) continue;

        played++;

        if (m.result?.isTie) {
          tied++;
        } else if (m.result?.isNoResult || m.status === 'Abandoned') {
          noResult++;
        } else if (m.result?.winnerTeamId === team.id) {
          won++;
        } else if (m.result?.winnerTeamId) {
          lost++;
        }

        // Calculate runs/overs for NRR
        const battingInnings = m.innings1.battingTeamId === team.id ? m.innings1 : (m.innings2?.battingTeamId === team.id ? m.innings2 : null);
        const bowlingInnings = m.innings1.bowlingTeamId === team.id ? m.innings1 : (m.innings2?.bowlingTeamId === team.id ? m.innings2 : null);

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
      form: [] as ('W' | 'L' | 'T' | 'NR')[],
    }));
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
      this.persist();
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
      this.persist();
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
    this.persist();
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
      };

      // In-memory hydration ONLY when this device doesn't already hold local records for the board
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
