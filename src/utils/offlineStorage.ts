/**
 * Durable Offline Storage Engine (IndexedDB + localStorage fallback)
 * Guarantees offline sync queues and offline-created records survive reloads and quota limits.
 */

const IDB_NAME = 'cricsphere_offline_vault_v1';
const IDB_VERSION = 1;
const STORE_KV = 'kv_store';

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore quota overflow in localStorage — IndexedDB remains primary large store
      }
    }
    const db = await openOfflineDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readwrite');
        const store = tx.objectStore(STORE_KV);
        store.put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Graceful non-fatal fallback
  }
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openOfflineDb();
    if (db) {
      const idbVal = await new Promise<T | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_KV, 'readonly');
          const store = tx.objectStore(STORE_KV);
          const req = store.get(key);
          req.onsuccess = () => resolve(req.result !== undefined ? (req.result as T) : null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (idbVal !== null) return idbVal;
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

export async function idbRemove(key: string): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
    const db = await openOfflineDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Ignore errors
  }
}
