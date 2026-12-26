const VAULT_DB_NAME = 'cricsphere_durable_vault_v1';
const VAULT_DB_VERSION = 1;
const STORE_RECORDS = 'records';
const DELETED_MATCH_IDS_KEY = 'cricsphere_deleted_match_ids_v1';
const DELETED_COMPETITION_IDS_KEY = 'cricsphere_deleted_competition_ids_v1';
const DELETED_POOL_IDS_KEY = 'cricsphere_deleted_pool_ids_v1';
const DELETED_BOARD_IDS_KEY = 'cricsphere_deleted_board_ids_v1';
const DELETED_TEAM_IDS_KEY = 'cricsphere_deleted_team_ids_v1';
const DELETED_PLAYER_IDS_KEY = 'cricsphere_deleted_player_ids_v1';
const REVOKED_OFFICIAL_IDS_KEY = 'cricsphere_revoked_official_ids_v1';

export type VaultRecordKey =
  | 'matches'
  | 'tournaments'
  | 'leagues'
  | 'teams'
  | 'boards'
  | 'board_teams'
  | 'board_players'
  | 'board_officials'
  | 'board_competitions'
  | 'board_seasons'
  | 'board_pools'
  | 'deleted_match_ids'
  | 'deleted_competition_ids'
  | 'deleted_pool_ids'
  | 'deleted_board_ids'
  | 'deleted_team_ids'
  | 'deleted_player_ids'
  | 'revoked_official_ids';

interface VaultEnvelope<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

function readIdsByKey(storageKey: string): string[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && id.length > 0) : [];
  } catch {
    return [];
  }
}

function writeIdsByKey(storageKey: string, ids: string[]): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(ids.slice(-1000)));
  } catch {
    // Ignore storage quota errors
  }
}

function readDeletedIdsFromLocalStorage(): string[] {
  return readIdsByKey(DELETED_MATCH_IDS_KEY);
}

function writeDeletedIdsToLocalStorage(ids: string[]): void {
  writeIdsByKey(DELETED_MATCH_IDS_KEY, ids);
}

class DurableBackupService {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private deletedMatchIds: Set<string> = new Set(readDeletedIdsFromLocalStorage());
  private deletedCompetitionIds: Set<string> = new Set(readIdsByKey(DELETED_COMPETITION_IDS_KEY));
  private deletedPoolIds: Set<string> = new Set(readIdsByKey(DELETED_POOL_IDS_KEY));
  private deletedBoardIds: Set<string> = new Set(readIdsByKey(DELETED_BOARD_IDS_KEY));
  private deletedTeamIds: Set<string> = new Set(readIdsByKey(DELETED_TEAM_IDS_KEY));
  private deletedPlayerIds: Set<string> = new Set(readIdsByKey(DELETED_PLAYER_IDS_KEY));
  private revokedOfficialIds: Set<string> = new Set(readIdsByKey(REVOKED_OFFICIAL_IDS_KEY));

  private getScopedKey(baseKey: VaultRecordKey, scope?: string | null): string {
    return scope ? `${baseKey}__user_${scope}` : baseKey;
  }

  private openDb(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
      return Promise.resolve(null);
    }
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_RECORDS)) {
            db.createObjectStore(STORE_RECORDS, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  public async save<T>(baseKey: VaultRecordKey, value: T, scope?: string | null): Promise<void> {
    const db = await this.openDb();
    if (!db) return;
    const key = this.getScopedKey(baseKey, scope);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_RECORDS, 'readwrite');
        const store = tx.objectStore(STORE_RECORDS);
        const envelope: VaultEnvelope<T> = { key, value, updatedAt: Date.now() };
        store.put(envelope);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async load<T>(baseKey: VaultRecordKey, scope?: string | null): Promise<T | null> {
    const db = await this.openDb();
    if (!db) return null;
    const key = this.getScopedKey(baseKey, scope);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_RECORDS, 'readonly');
        const store = tx.objectStore(STORE_RECORDS);
        const req = store.get(key);
        req.onsuccess = () => {
          const result = req.result as VaultEnvelope<T> | undefined;
          resolve(result ? result.value : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  public isMatchDeleted(matchId: string): boolean {
    return this.deletedMatchIds.has(matchId);
  }

  public getDeletedMatchIds(): Set<string> {
    return new Set(this.deletedMatchIds);
  }

  public markMatchDeleted(matchId: string): void {
    if (!matchId) return;
    this.markMatchesDeleted([matchId]);
  }

  public markMatchesDeleted(matchIds: string[]): boolean {
    if (!Array.isArray(matchIds) || matchIds.length === 0) return false;
    let changed = false;
    for (const rawId of matchIds) {
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      if (id && !this.deletedMatchIds.has(id)) {
        this.deletedMatchIds.add(id);
        changed = true;
      }
    }
    if (changed) {
      const list = Array.from(this.deletedMatchIds);
      writeDeletedIdsToLocalStorage(list);
      void this.save('deleted_match_ids', list);
    }
    return changed;
  }

  public unmarkMatchDeleted(matchId: string): void {
    if (!matchId || !this.deletedMatchIds.has(matchId)) return;
    this.deletedMatchIds.delete(matchId);
    const list = Array.from(this.deletedMatchIds);
    writeDeletedIdsToLocalStorage(list);
    void this.save('deleted_match_ids', list);
  }

  public async hydrateDeletedMatchIds(): Promise<Set<string>> {
    const stored = await this.load<string[]>('deleted_match_ids');
    if (Array.isArray(stored)) {
      let changed = false;
      for (const id of stored) {
        if (typeof id === 'string' && id && !this.deletedMatchIds.has(id)) {
          this.deletedMatchIds.add(id);
          changed = true;
        }
      }
      if (changed) {
        writeDeletedIdsToLocalStorage(Array.from(this.deletedMatchIds));
      }
    }
    return this.getDeletedMatchIds();
  }

  public isCompetitionDeleted(compId: string): boolean {
    return this.deletedCompetitionIds.has(compId);
  }

  public getDeletedCompetitionIds(): Set<string> {
    return new Set(this.deletedCompetitionIds);
  }

  public markCompetitionDeleted(compId: string): void {
    if (!compId) return;
    this.markCompetitionsDeleted([compId]);
  }

  public markCompetitionsDeleted(compIds: string[]): boolean {
    if (!Array.isArray(compIds) || compIds.length === 0) return false;
    let changed = false;
    for (const rawId of compIds) {
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      if (id && !this.deletedCompetitionIds.has(id)) {
        this.deletedCompetitionIds.add(id);
        changed = true;
      }
    }
    if (changed) {
      const list = Array.from(this.deletedCompetitionIds);
      writeIdsByKey(DELETED_COMPETITION_IDS_KEY, list);
      void this.save('deleted_competition_ids', list);
    }
    return changed;
  }

  public isPoolDeleted(poolId: string): boolean {
    return this.deletedPoolIds.has(poolId);
  }

  public getDeletedPoolIds(): Set<string> {
    return new Set(this.deletedPoolIds);
  }

  public markPoolsDeleted(poolIds: string[]): boolean {
    if (!Array.isArray(poolIds) || poolIds.length === 0) return false;
    let changed = false;
    for (const rawId of poolIds) {
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      if (id && !this.deletedPoolIds.has(id)) {
        this.deletedPoolIds.add(id);
        changed = true;
      }
    }
    if (changed) {
      const list = Array.from(this.deletedPoolIds);
      writeIdsByKey(DELETED_POOL_IDS_KEY, list);
      void this.save('deleted_pool_ids', list);
    }
    return changed;
  }

  private markSetIds(
    target: Set<string>,
    storageKey: string,
    vaultKey: VaultRecordKey,
    ids: string[]
  ): boolean {
    if (!Array.isArray(ids) || ids.length === 0) return false;
    let changed = false;
    for (const rawId of ids) {
      const id = typeof rawId === 'string' ? rawId.trim() : '';
      if (id && !target.has(id)) {
        target.add(id);
        changed = true;
      }
    }
    if (changed) {
      const list = Array.from(target);
      writeIdsByKey(storageKey, list);
      void this.save(vaultKey, list);
    }
    return changed;
  }

  public getDeletedBoardIds(): Set<string> {
    return new Set(this.deletedBoardIds);
  }
  public markBoardsDeleted(ids: string[]): boolean {
    return this.markSetIds(this.deletedBoardIds, DELETED_BOARD_IDS_KEY, 'deleted_board_ids', ids);
  }

  public getDeletedTeamIds(): Set<string> {
    return new Set(this.deletedTeamIds);
  }
  public markTeamsDeleted(ids: string[]): boolean {
    return this.markSetIds(this.deletedTeamIds, DELETED_TEAM_IDS_KEY, 'deleted_team_ids', ids);
  }

  public getDeletedPlayerIds(): Set<string> {
    return new Set(this.deletedPlayerIds);
  }
  public markPlayersDeleted(ids: string[]): boolean {
    return this.markSetIds(this.deletedPlayerIds, DELETED_PLAYER_IDS_KEY, 'deleted_player_ids', ids);
  }

  public getRevokedOfficialIds(): Set<string> {
    return new Set(this.revokedOfficialIds);
  }
  public markOfficialsRevoked(ids: string[]): boolean {
    return this.markSetIds(this.revokedOfficialIds, REVOKED_OFFICIAL_IDS_KEY, 'revoked_official_ids', ids);
  }
  public unmarkOfficialRevoked(officialId: string): void {
    if (!officialId || !this.revokedOfficialIds.has(officialId)) return;
    this.revokedOfficialIds.delete(officialId);
    const list = Array.from(this.revokedOfficialIds);
    writeIdsByKey(REVOKED_OFFICIAL_IDS_KEY, list);
    void this.save('revoked_official_ids', list);
  }

  public async hydrateDeletedBoardEntityIds(): Promise<{
    competitions: Set<string>;
    pools: Set<string>;
    boards: Set<string>;
    teams: Set<string>;
    players: Set<string>;
    officials: Set<string>;
  }> {
    const [storedComps, storedPools, storedBoards, storedTeams, storedPlayers, storedRevoked] = await Promise.all([
      this.load<string[]>('deleted_competition_ids'),
      this.load<string[]>('deleted_pool_ids'),
      this.load<string[]>('deleted_board_ids'),
      this.load<string[]>('deleted_team_ids'),
      this.load<string[]>('deleted_player_ids'),
      this.load<string[]>('revoked_official_ids'),
    ]);
    if (Array.isArray(storedComps) && storedComps.length > 0) this.markCompetitionsDeleted(storedComps);
    if (Array.isArray(storedPools) && storedPools.length > 0) this.markPoolsDeleted(storedPools);
    if (Array.isArray(storedBoards) && storedBoards.length > 0) this.markBoardsDeleted(storedBoards);
    if (Array.isArray(storedTeams) && storedTeams.length > 0) this.markTeamsDeleted(storedTeams);
    if (Array.isArray(storedPlayers) && storedPlayers.length > 0) this.markPlayersDeleted(storedPlayers);
    if (Array.isArray(storedRevoked) && storedRevoked.length > 0) this.markOfficialsRevoked(storedRevoked);
    return {
      competitions: this.getDeletedCompetitionIds(),
      pools: this.getDeletedPoolIds(),
      boards: this.getDeletedBoardIds(),
      teams: this.getDeletedTeamIds(),
      players: this.getDeletedPlayerIds(),
      officials: this.getRevokedOfficialIds(),
    };
  }
}

export const durableBackupService = new DurableBackupService();
