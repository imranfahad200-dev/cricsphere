const VAULT_DB_NAME = 'cricsphere_durable_vault_v1';
const VAULT_DB_VERSION = 1;
const STORE_RECORDS = 'records';
const DELETED_MATCH_IDS_KEY = 'cricsphere_deleted_match_ids_v1';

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
  | 'deleted_match_ids';

interface VaultEnvelope<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

function readDeletedIdsFromLocalStorage(): string[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DELETED_MATCH_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && id.length > 0) : [];
  } catch {
    return [];
  }
}

function writeDeletedIdsToLocalStorage(ids: string[]): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DELETED_MATCH_IDS_KEY, JSON.stringify(ids.slice(-1000)));
  } catch {
    // Ignore storage quota errors
  }
}

class DurableBackupService {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private deletedMatchIds: Set<string> = new Set(readDeletedIdsFromLocalStorage());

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
    this.deletedMatchIds.add(matchId);
    const list = Array.from(this.deletedMatchIds);
    writeDeletedIdsToLocalStorage(list);
    void this.save('deleted_match_ids', list);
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
}

export const durableBackupService = new DurableBackupService();
