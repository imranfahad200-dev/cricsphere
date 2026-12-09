/**
 * Client-side Cryptographic Trusted Device Vault
 *
 * Uses WebCrypto ECDSA P-256 non-exportable private keys stored in IndexedDB.
 * No session tokens, passwords, or exportable secrets are saved in localStorage
 * or sessionStorage.
 */

export interface TrustedDeviceVaultRecord {
  id: 'primary';
  deviceId: string;
  boundUserId?: string;
  publicKeyJwk: JsonWebKey;
  privateKey: CryptoKey;
  deviceLabel: string;
  createdAt: string;
}

const DB_NAME = 'cricsphere_device_vault_v1';
const DB_VERSION = 1;
const STORE_NAME = 'device_keys';
const RECORD_KEY = 'primary';

export function isTrustedDeviceSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.indexedDB !== 'undefined' &&
    typeof window.crypto !== 'undefined' &&
    typeof window.crypto.subtle !== 'undefined'
  );
}

export function describeClientDevice(): string {
  if (typeof navigator === 'undefined') return 'Mobile Device';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Mobile Device';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Mobile Device';
  if (/Windows/i.test(ua)) return 'Windows Browser';
  if (/Macintosh/i.test(ua)) return 'Mac Browser';
  if (/Linux/i.test(ua)) return 'Linux Browser';
  return 'Web Device';
}

function generateDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `dev_${hex}`;
  }
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

function openVaultDb(): Promise<IDBDatabase | null> {
  if (!isTrustedDeviceSupported()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getExistingTrustedDevice(): Promise<TrustedDeviceVaultRecord | null> {
  const db = await openVaultDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => {
        const rec = req.result as TrustedDeviceVaultRecord | undefined;
        db.close();
        if (rec && rec.deviceId && rec.privateKey && rec.publicKeyJwk) {
          resolve(rec);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function saveVaultRecord(record: TrustedDeviceVaultRecord): Promise<boolean> {
  const db = await openVaultDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function getOrCreateTrustedDevice(userId?: string): Promise<TrustedDeviceVaultRecord | null> {
  if (!isTrustedDeviceSupported()) return null;
  try {
    const existing = await getExistingTrustedDevice();
    if (existing && (!userId || !existing.boundUserId || existing.boundUserId === userId)) {
      if (userId && !existing.boundUserId) {
        const updated = { ...existing, boundUserId: userId };
        await saveVaultRecord(updated);
        return updated;
      }
      return existing;
    }

    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256',
      },
      false, // Non-exportable private key
      ['sign', 'verify']
    );

    const publicKeyJwk = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
    const record: TrustedDeviceVaultRecord = {
      id: RECORD_KEY,
      deviceId: generateDeviceId(),
      boundUserId: userId,
      publicKeyJwk,
      privateKey: keyPair.privateKey,
      deviceLabel: describeClientDevice(),
      createdAt: new Date().toISOString(),
    };

    const ok = await saveVaultRecord(record);
    return ok ? record : null;
  } catch {
    return null;
  }
}

export async function markTrustedDeviceBoundUser(record: TrustedDeviceVaultRecord, userId: string): Promise<void> {
  if (!record || record.boundUserId === userId) return;
  await saveVaultRecord({ ...record, boundUserId: userId });
}

export async function signDeviceChallengeNonce(privateKey: CryptoKey, nonce: string): Promise<string | null> {
  if (!isTrustedDeviceSupported()) return null;
  try {
    const encoded = new TextEncoder().encode(nonce);
    const sigBuffer = await window.crypto.subtle.sign(
      {
        name: 'ECDSA',
        hash: 'SHA-256',
      },
      privateKey,
      encoded
    );
    const bytes = new Uint8Array(sigBuffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  } catch {
    return null;
  }
}

export async function clearTrustedDeviceIdentity(): Promise<void> {
  const db = await openVaultDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
