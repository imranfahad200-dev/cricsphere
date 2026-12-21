import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './firebaseClient';
import type {
  CricketBoard,
  CricketMatch,
  League,
  Tournament,
  TournamentTeam,
  UserAccount,
} from '../types';

export type CloudBackupStatus = {
  authReady: boolean;
  firebaseUser: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    emailVerified: boolean;
  } | null;
  syncing: boolean;
  lastBackupAt: string | null;
  lastRestoreAt: string | null;
  backedUpMatchesCount: number;
  lastError: string | null;
};

type StatusListener = (status: CloudBackupStatus) => void;

const ALLOWED_MATCH_STATUSES = new Set([
  'Upcoming',
  'Scheduled',
  'Live',
  'InProgress',
  'InningsBreak',
  'Completed',
  'Abandoned',
  'Draft',
]);

const SCHEMA_VERSION = 1;
const DEBOUNCE_MS = 1800;
const MAX_INLINE_DATA_URL_LEN = 4096;
const MAX_CLOUD_DOC_BYTES = 750_000;

function sanitizeDocId(raw: string, fallbackPrefix = 'rec'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
  return s.slice(0, maxLen);
}

function normalizeMatchStatus(raw: unknown): string {
  if (typeof raw === 'string' && ALLOWED_MATCH_STATUSES.has(raw)) {
    return raw;
  }
  const lower = String(raw || '').toLowerCase();
  if (lower.includes('live')) return 'Live';
  if (lower.includes('progress')) return 'InProgress';
  if (lower.includes('break')) return 'InningsBreak';
  if (lower.includes('complet') || lower.includes('finish')) return 'Completed';
  if (lower.includes('abandon') || lower.includes('cancel')) return 'Abandoned';
  if (lower.includes('sched')) return 'Scheduled';
  if (lower.includes('draft')) return 'Draft';
  return 'Upcoming';
}

function buildMatchTitle(match: CricketMatch): string {
  const teamA = match.teamA?.teamName || match.teamA?.shortName || 'Team A';
  const teamB = match.teamB?.teamName || match.teamB?.shortName || 'Team B';
  const rawTitle = (match as any)?.title || `${teamA} vs ${teamB}`;
  return clampStr(rawTitle, 200, 'Cricket Match');
}

function stripLargeBlobsAndUndefined(value: unknown, depth = 0): unknown {
  if (depth > 16) return null;
  if (value === undefined) return null;
  if (value === null || typeof value === 'boolean' || typeof value === 'number') {
    return typeof value === 'number' && !Number.isFinite(value) ? 0 : value;
  }
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > MAX_INLINE_DATA_URL_LEN) {
      return '';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripLargeBlobsAndUndefined(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (typeof v === 'function') continue;
      out[k] = stripLargeBlobsAndUndefined(v, depth + 1);
    }
    return out;
  }
  return null;
}

function prepareMatchPayload(match: CricketMatch): Record<string, unknown> {
  const cleaned = stripLargeBlobsAndUndefined(match) as Record<string, unknown>;
  try {
    const size = JSON.stringify(cleaned).length;
    if (size <= MAX_CLOUD_DOC_BYTES) {
      return cleaned;
    }
    // Trim ball-by-ball logs only if a match document approaches Firestore's 1MB cap
    const compact = { ...cleaned };
    if (compact.innings1 && typeof compact.innings1 === 'object') {
      const i1 = { ...(compact.innings1 as Record<string, unknown>) };
      if (Array.isArray(i1.balls)) i1.balls = i1.balls.slice(-120);
      compact.innings1 = i1;
    }
    if (compact.innings2 && typeof compact.innings2 === 'object') {
      const i2 = { ...(compact.innings2 as Record<string, unknown>) };
      if (Array.isArray(i2.balls)) i2.balls = i2.balls.slice(-120);
      compact.innings2 = i2;
    }
    return compact;
  } catch {
    return {
      id: match.id,
      status: normalizeMatchStatus(match.status),
      teamA: { teamName: match.teamA?.teamName || 'Team A', shortName: match.teamA?.shortName || 'TMA' },
      teamB: { teamName: match.teamB?.teamName || 'Team B', shortName: match.teamB?.shortName || 'TMB' },
    };
  }
}

class CloudPersistenceService {
  private listeners: Set<StatusListener> = new Set();
  private knownMatchDocIds: Set<string> = new Set();
  private knownBoardDocIds: Set<string> = new Set();
  private knownProfileUid: string | null = null;
  private backupTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingMatches: CricketMatch[] | null = null;
  private pendingMeta: {
    tournaments?: Tournament[];
    leagues?: League[];
    teams?: TournamentTeam[];
    boards?: CricketBoard[];
  } | null = null;
  private onRestoreHandlers: Set<
    (restored: {
      matches: CricketMatch[];
      boards: Array<{ recordType: string; payload: any }>;
    }) => void
  > = new Set();
  private authInitialized = false;
  private lastBackupKeyMap: Map<string, string> = new Map();

  private status: CloudBackupStatus = {
    authReady: false,
    firebaseUser: null,
    syncing: false,
    lastBackupAt: null,
    lastRestoreAt: null,
    backedUpMatchesCount: 0,
    lastError: null,
  };

  constructor() {
    if (typeof window !== 'undefined') {
      this.initAuthListener();
    }
  }

  private initAuthListener() {
    if (this.authInitialized) return;
    this.authInitialized = true;
    onAuthStateChanged(auth, (fbUser: User | null) => {
      const prevUid = this.status.firebaseUser?.uid || null;
      const nextUid = fbUser?.uid || null;
      if (prevUid !== nextUid) {
        this.knownMatchDocIds.clear();
        this.knownBoardDocIds.clear();
        this.lastBackupKeyMap.clear();
        this.knownProfileUid = null;
      }
      this.updateStatus({
        authReady: true,
        firebaseUser: fbUser
          ? {
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName,
              photoURL: fbUser.photoURL,
              emailVerified: fbUser.emailVerified,
            }
          : null,
        lastError: null,
      });

      if (fbUser && fbUser.emailVerified) {
        void testConnection();
        void this.upsertUserProfile(fbUser).catch(() => {});
        void this.restoreFromCloud()
          .then((restored) => {
            if (restored.matches.length > 0 || restored.boards.length > 0) {
              this.onRestoreHandlers.forEach((fn) => fn(restored));
            }
          })
          .catch(() => {});
      }
    });
  }

  private updateStatus(partial: Partial<CloudBackupStatus>) {
    this.status = { ...this.status, ...partial };
    const snapshot = this.getStatus();
    this.listeners.forEach((cb) => cb(snapshot));
  }

  public getStatus(): CloudBackupStatus {
    return { ...this.status };
  }

  public subscribe(cb: StatusListener): () => void {
    this.listeners.add(cb);
    cb(this.getStatus());
    return () => {
      this.listeners.delete(cb);
    };
  }

  public onCloudRestore(
    handler: (restored: {
      matches: CricketMatch[];
      boards: Array<{ recordType: string; payload: any }>;
    }) => void
  ): () => void {
    this.onRestoreHandlers.add(handler);
    return () => {
      this.onRestoreHandlers.delete(handler);
    };
  }

  public isSignedInVerified(): boolean {
    const u = auth.currentUser;
    return Boolean(u && u.emailVerified);
  }

  public async connectGoogleBackup(appUser?: UserAccount | null): Promise<boolean> {
    try {
      this.updateStatus({ syncing: true, lastError: null });
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      if (fbUser && fbUser.emailVerified) {
        await this.upsertUserProfile(fbUser, appUser);
      }
      this.updateStatus({ syncing: false });
      return Boolean(fbUser);
    } catch (error: any) {
      const msg = error?.code === 'auth/popup-closed-by-user'
        ? null
        : error instanceof Error
        ? error.message
        : 'Google sign-in failed.';
      this.updateStatus({ syncing: false, lastError: msg });
      return false;
    }
  }

  public async disconnectGoogleBackup(): Promise<void> {
    try {
      await firebaseSignOut(auth);
      this.knownMatchDocIds.clear();
      this.knownBoardDocIds.clear();
      this.lastBackupKeyMap.clear();
      this.knownProfileUid = null;
      this.updateStatus({
        firebaseUser: null,
        backedUpMatchesCount: 0,
        lastError: null,
      });
    } catch (error) {
      this.updateStatus({
        lastError: error instanceof Error ? error.message : 'Sign-out failed.',
      });
    }
  }

  public async upsertUserProfile(fbUser: User, appUser?: UserAccount | null): Promise<void> {
    if (!fbUser.emailVerified) return;
    const uid = sanitizeDocId(fbUser.uid, 'user');
    const path = `users/${uid}`;
    const ref = doc(db, 'users', uid);
    const displayName = clampStr(
      fbUser.displayName || appUser?.name || fbUser.email || 'CricSphere User',
      120,
      'CricSphere User'
    );
    const email = fbUser.email ? clampStr(fbUser.email, 180) : undefined;
    const appUserId = appUser?.id ? clampStr(appUser.id, 128) : undefined;

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const updatePayload: Record<string, unknown> = {
          displayName,
          updatedAt: serverTimestamp(),
        };
        if (email !== undefined) updatePayload.email = email;
        if (appUserId !== undefined) updatePayload.appUserId = appUserId;
        await updateDoc(ref, updatePayload);
      } else {
        const createPayload: Record<string, unknown> = {
          ownerId: fbUser.uid,
          displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (email !== undefined) createPayload.email = email;
        if (appUserId !== undefined) createPayload.appUserId = appUserId;
        await setDoc(ref, createPayload);
      }
      this.knownProfileUid = fbUser.uid;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public scheduleBackup(data: {
    matches?: CricketMatch[];
    tournaments?: Tournament[];
    leagues?: League[];
    teams?: TournamentTeam[];
    boards?: CricketBoard[];
  }): void {
    if (!this.isSignedInVerified()) return;
    if (data.matches) {
      this.pendingMatches = data.matches;
    }
    if (data.tournaments || data.leagues || data.teams || data.boards) {
      this.pendingMeta = {
        ...(this.pendingMeta || {}),
        ...(data.tournaments ? { tournaments: data.tournaments } : {}),
        ...(data.leagues ? { leagues: data.leagues } : {}),
        ...(data.teams ? { teams: data.teams } : {}),
        ...(data.boards ? { boards: data.boards } : {}),
      };
    }

    if (this.backupTimer) {
      clearTimeout(this.backupTimer);
    }
    this.backupTimer = setTimeout(() => {
      this.backupTimer = null;
      const matchesToPush = this.pendingMatches;
      const metaToPush = this.pendingMeta;
      this.pendingMatches = null;
      this.pendingMeta = null;
      void this.flushBackupNow(matchesToPush || undefined, metaToPush || undefined);
    }, DEBOUNCE_MS);
  }

  public async flushBackupNow(
    matches?: CricketMatch[],
    meta?: {
      tournaments?: Tournament[];
      leagues?: League[];
      teams?: TournamentTeam[];
      boards?: CricketBoard[];
    }
  ): Promise<void> {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) return;
    const uid = sanitizeDocId(fbUser.uid, 'user');
    this.updateStatus({ syncing: true, lastError: null });

    try {
      if (this.knownProfileUid !== fbUser.uid) {
        await this.upsertUserProfile(fbUser);
      }

      if (Array.isArray(matches) && matches.length > 0) {
        let backedUpCount = 0;
        for (const m of matches.slice(0, 60)) {
          if (!m?.id) continue;
          const matchId = sanitizeDocId(m.id, 'match');
          const sig = `${m.status}:${m.syncSeq || 0}:${m.lastUpdated || ''}:${m.innings1?.totalRuns || 0}/${m.innings1?.wickets || 0}:${m.innings1?.balls?.length || 0}:${m.innings2?.totalRuns || 0}/${m.innings2?.wickets || 0}:${m.innings2?.balls?.length || 0}`;
          if (this.lastBackupKeyMap.get(matchId) === sig) {
            backedUpCount++;
            continue;
          }
          await this.saveMatchRecord(uid, fbUser.uid, matchId, m);
          this.lastBackupKeyMap.set(matchId, sig);
          backedUpCount++;
        }
        this.updateStatus({
          backedUpMatchesCount: backedUpCount,
          lastBackupAt: new Date().toISOString(),
        });
      }

      if (meta) {
        const items: Array<{ type: 'board' | 'team' | 'player' | 'tournament' | 'league'; id: string; name: string; payload: any }> = [];
        for (const b of (meta.boards || []).slice(0, 40)) {
          if (b?.id && b?.name) items.push({ type: 'board', id: b.id, name: b.name, payload: b });
        }
        for (const t of (meta.tournaments || []).slice(0, 40)) {
          if (t?.id && t?.name) items.push({ type: 'tournament', id: t.id, name: t.name, payload: t });
        }
        for (const l of (meta.leagues || []).slice(0, 40)) {
          if (l?.id && l?.name) items.push({ type: 'league', id: l.id, name: l.name, payload: l });
        }
        for (const tm of (meta.teams || []).slice(0, 60)) {
          if (tm?.id && tm?.name) items.push({ type: 'team', id: tm.id, name: tm.name, payload: tm });
        }
        for (const item of items) {
          const recordId = sanitizeDocId(`${item.type}_${item.id}`, item.type);
          const sig = `${item.name}:${String(item.payload?.updatedAt || item.payload?.createdAt || '')}`;
          const cacheKey = `meta:${recordId}`;
          if (this.lastBackupKeyMap.get(cacheKey) === sig) continue;
          await this.saveBoardRecord(uid, fbUser.uid, recordId, item.type, item.name, item.payload);
          this.lastBackupKeyMap.set(cacheKey, sig);
        }
        if (items.length > 0) {
          this.updateStatus({ lastBackupAt: new Date().toISOString() });
        }
      }
    } catch (error) {
      this.updateStatus({
        lastError: error instanceof Error ? error.message : 'Cloud backup failed.',
      });
    } finally {
      this.updateStatus({ syncing: false });
    }
  }

  private async saveMatchRecord(
    uid: string,
    ownerUid: string,
    matchId: string,
    match: CricketMatch
  ): Promise<void> {
    const path = `users/${uid}/matches/${matchId}`;
    const ref = doc(db, 'users', uid, 'matches', matchId);
    const title = buildMatchTitle(match);
    const status = normalizeMatchStatus(match.status);
    const syncSeq = typeof match.syncSeq === 'number' && Number.isFinite(match.syncSeq) ? match.syncSeq : 0;
    const payload = prepareMatchPayload(match);

    try {
      let exists = this.knownMatchDocIds.has(matchId);
      if (!exists) {
        const snap = await getDoc(ref);
        exists = snap.exists();
      }
      if (exists) {
        await updateDoc(ref, {
          title,
          status,
          syncSeq,
          schemaVersion: SCHEMA_VERSION,
          payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: ownerUid,
          matchId,
          title,
          status,
          syncSeq,
          schemaVersion: SCHEMA_VERSION,
          payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      this.knownMatchDocIds.add(matchId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  private async saveBoardRecord(
    uid: string,
    ownerUid: string,
    recordId: string,
    recordType: 'board' | 'team' | 'player' | 'tournament' | 'league',
    name: string,
    rawPayload: unknown
  ): Promise<void> {
    const path = `users/${uid}/boards/${recordId}`;
    const ref = doc(db, 'users', uid, 'boards', recordId);
    const safeName = clampStr(name, 180, 'Record');
    const payload = stripLargeBlobsAndUndefined(rawPayload) as Record<string, unknown>;

    try {
      let exists = this.knownBoardDocIds.has(recordId);
      if (!exists) {
        const snap = await getDoc(ref);
        exists = snap.exists();
      }
      if (exists) {
        await updateDoc(ref, {
          name: safeName,
          schemaVersion: SCHEMA_VERSION,
          payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: ownerUid,
          recordType,
          recordId,
          name: safeName,
          schemaVersion: SCHEMA_VERSION,
          payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      this.knownBoardDocIds.add(recordId);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async deleteMatchFromCloud(matchIdRaw: string): Promise<void> {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified || !matchIdRaw) return;
    const uid = sanitizeDocId(fbUser.uid, 'user');
    const matchId = sanitizeDocId(matchIdRaw, 'match');
    const path = `users/${uid}/matches/${matchId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'matches', matchId));
      this.knownMatchDocIds.delete(matchId);
      this.lastBackupKeyMap.delete(matchId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  public async restoreFromCloud(): Promise<{
    matches: CricketMatch[];
    boards: Array<{ recordType: string; payload: any }>;
  }> {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      return { matches: [], boards: [] };
    }
    const uid = sanitizeDocId(fbUser.uid, 'user');
    this.updateStatus({ syncing: true, lastError: null });

    const matches: CricketMatch[] = [];
    const boards: Array<{ recordType: string; payload: any }> = [];

    const matchesPath = `users/${uid}/matches`;
    try {
      const qMatches = query(
        collection(db, 'users', uid, 'matches'),
        where('ownerId', '==', fbUser.uid),
        limit(100)
      );
      const snap = await getDocs(qMatches);
      snap.forEach((d) => {
        this.knownMatchDocIds.add(d.id);
        const data = d.data();
        if (data?.payload && typeof data.payload === 'object' && data.payload.id) {
          matches.push(data.payload as CricketMatch);
        }
      });
    } catch (error) {
      this.updateStatus({ syncing: false });
      handleFirestoreError(error, OperationType.LIST, matchesPath);
    }

    const boardsPath = `users/${uid}/boards`;
    try {
      const qBoards = query(
        collection(db, 'users', uid, 'boards'),
        where('ownerId', '==', fbUser.uid),
        limit(200)
      );
      const snap = await getDocs(qBoards);
      snap.forEach((d) => {
        this.knownBoardDocIds.add(d.id);
        const data = d.data();
        if (data?.payload && data?.recordType) {
          boards.push({ recordType: String(data.recordType), payload: data.payload });
        }
      });
    } catch (error) {
      this.updateStatus({ syncing: false });
      handleFirestoreError(error, OperationType.LIST, boardsPath);
    }

    this.updateStatus({
      syncing: false,
      backedUpMatchesCount: matches.length,
      lastRestoreAt: new Date().toISOString(),
    });
    return { matches, boards };
  }
}

export const cloudPersistenceService = new CloudPersistenceService();
