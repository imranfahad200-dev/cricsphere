import {
  AcademyState,
  Player,
  SmartTarget,
  TrainingSession,
  BowlingCorrectionPlan,
  BattingAssessment,
  BowlingAssessment,
  FieldingAssessment,
  WicketkeepingAssessment,
  FitnessRecord,
  DisciplineRecord,
  MatchRecord,
  Drill,
  MediaItem,
  NotificationItem,
  EvaluationWeights,
  LiveMatch,
  LiveBall,
  LiveBatsman,
} from '../types';
import { INITIAL_STATE } from '../data/initialData';
import { INITIAL_LIVE_MATCH } from '../data/initialLiveMatch';
import { authService } from './authService';
import { syncService } from './syncService';

const STORAGE_KEY = 'imran_fahad_cric_coach_state_v1';
const LIVE_MATCH_STORAGE_KEY = 'imran_fahad_cric_coach_live_match_v1';

class AcademyDatabase {
  private state: AcademyState;
  private listeners: Set<(state: AcademyState) => void> = new Set();
  private isSyncing: boolean = false;
  private liveMatch: LiveMatch;
  private liveMatchListeners: Set<(match: LiveMatch) => void> = new Set();
  private liveMatchHistory: LiveMatch[] = [];

  constructor() {
    this.state = this.loadLocalState();
    this.liveMatch = this.loadLocalLiveMatch();
    this.initSync();
    this.fetchRemoteLiveMatch();
  }

  private loadLocalLiveMatch(): LiveMatch {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(LIVE_MATCH_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.id && parsed.teamA && parsed.teamB) {
            return parsed;
          }
        }
      }
    } catch (e) {
      console.warn('Failed to parse local live match:', e);
    }
    return INITIAL_LIVE_MATCH;
  }

  private loadLocalState(): AcademyState {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === 'object') {
            const deletedDemos: string[] = Array.isArray(parsed.deletedDemoPlayerIds)
              ? parsed.deletedDemoPlayerIds
              : [];
            let activePlayers: Player[] = Array.isArray(parsed.players) ? parsed.players : [];

            // Sanitize: filter out any tombstones, deleted sample players, or unauthorized auto-match players
            activePlayers = activePlayers.filter((p) => {
              if (!p || !p.id) return false;
              if (
                deletedDemos.includes(p.id) ||
                (p.samplePlayerId && deletedDemos.includes(p.samplePlayerId)) ||
                (p.id === 'player-1' && deletedDemos.includes('ACADEMY-DEMO-PLAYER-001')) ||
                (p.id === 'player-2' && deletedDemos.includes('ACADEMY-DEMO-PLAYER-002')) ||
                (p.id === 'player-3' && deletedDemos.includes('ACADEMY-DEMO-PLAYER-003'))
              ) {
                return false;
              }
              // Prevent old accumulated phantom auto-created players that are not demo and not explicitly user-added
              if (p.id.startsWith('ply_a_') || p.id.startsWith('ply_b_') || p.id.startsWith('ply_team_')) {
                return false;
              }
              return true;
            });

            // If state was never initialized before and no explicit players exist and no deletions occurred, seed initial 3 sample players
            if (!parsed.seedInitialized && activePlayers.length === 0 && deletedDemos.length === 0) {
              activePlayers = INITIAL_STATE.players;
            }

            return {
              ...INITIAL_STATE,
              ...parsed,
              players: activePlayers,
              deletedDemoPlayerIds: deletedDemos,
              seedInitialized: true,
            };
          }
        }
      }
    } catch (e) {
      console.warn('Failed to parse local storage state:', e);
    }
    return INITIAL_STATE;
  }

  public getState(): AcademyState {
    return this.state;
  }

  public subscribe(listener: (state: AcademyState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener(this.state));
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch (e) {
      console.error('LocalStorage write failed:', e);
    }
    this.syncWithServer();
  }

  public async syncWithServer() {
    if (this.isSyncing) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueAcademyStateSync(this.state);
      return;
    }

    this.isSyncing = true;
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify({
          clientTimestamp: this.state.lastSyncTimestamp,
          state: this.state,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        if (result.success && result.data && result.action === 'client_updated') {
          const serverData = result.data;
          const mergedDeleted = Array.from(
            new Set([
              ...(this.state.deletedDemoPlayerIds || []),
              ...(serverData.deletedDemoPlayerIds || []),
            ])
          );
          const sanitizedServerPlayers = Array.isArray(serverData.players)
            ? serverData.players.filter(
                (p: Player) =>
                  p &&
                  p.id &&
                  !mergedDeleted.includes(p.id) &&
                  (!p.samplePlayerId || !mergedDeleted.includes(p.samplePlayerId)) &&
                  (p.id !== 'player-1' || !mergedDeleted.includes('ACADEMY-DEMO-PLAYER-001')) &&
                  (p.id !== 'player-2' || !mergedDeleted.includes('ACADEMY-DEMO-PLAYER-002')) &&
                  (p.id !== 'player-3' || !mergedDeleted.includes('ACADEMY-DEMO-PLAYER-003')) &&
                  !p.id.startsWith('ply_a_') &&
                  !p.id.startsWith('ply_b_') &&
                  !p.id.startsWith('ply_team_')
              )
            : this.state.players;

          this.state = {
            ...this.state,
            ...serverData,
            players: sanitizedServerPlayers,
            deletedDemoPlayerIds: mergedDeleted,
            seedInitialized: true,
            lastSyncTimestamp: Date.now(),
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
          this.listeners.forEach((l) => l(this.state));
        }
      } else if (res.status >= 500 || res.status === 401) {
        syncService.queueAcademyStateSync(this.state);
      }
    } catch (e) {
      // Queue for auto-upload as soon as connection returns
      syncService.queueAcademyStateSync(this.state);
    } finally {
      this.isSyncing = false;
    }
  }

  private initSync() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.syncWithServer();
      });
      // Initial background sync check
      setTimeout(() => {
        this.syncWithServer();
      }, 1000);
    }
  }

  // ================= Mutations =================

  public addPlayer(
    player: Omit<
      Player,
      | 'id'
      | 'overallRating'
      | 'battingRating'
      | 'bowlingRating'
      | 'fieldingRating'
      | 'fitnessRating'
      | 'mentalRating'
      | 'matchRating'
      | 'attendanceRating'
    > &
      Partial<Player>
  ) {
    const id = player.id || `player-${Date.now()}`;
    const newPlayer: Player = {
      overallRating: 70,
      battingRating: 70,
      bowlingRating: 70,
      fieldingRating: 70,
      fitnessRating: 70,
      mentalRating: 70,
      matchRating: 70,
      attendanceRating: 100,
      strengths: [],
      weaknesses: [],
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...player,
      id,
    };

    this.state = {
      ...this.state,
      players: [newPlayer, ...this.state.players],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newPlayer;
  }

  public updatePlayer(id: string, updates: Partial<Player>) {
    this.state = {
      ...this.state,
      players: this.state.players.map((p) => {
        if (p.id === id || (p.samplePlayerId && p.samplePlayerId === id)) {
          return {
            ...p,
            ...updates,
            id: p.id, // preserve immutable ID
            samplePlayerId: p.samplePlayerId, // preserve immutable sample ID
            isDemo: p.isDemo,
            updatedAt: new Date().toISOString(),
          };
        }
        return p;
      }),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    if (typeof window !== 'undefined' && updates.photoUrl !== undefined) {
      window.dispatchEvent(new CustomEvent('cs-player-photo-updated', { detail: { playerId: id } }));
    }
  }

  public getPlayer(id: string): Player | undefined {
    if (!id) return undefined;
    const inState = this.state.players.find(
      (p) =>
        p.id === id ||
        p.samplePlayerId === id ||
        (id === 'player-1' && (p.id === 'ACADEMY-DEMO-PLAYER-001' || p.samplePlayerId === 'ACADEMY-DEMO-PLAYER-001')) ||
        (id === 'player-2' && (p.id === 'ACADEMY-DEMO-PLAYER-002' || p.samplePlayerId === 'ACADEMY-DEMO-PLAYER-002')) ||
        (id === 'player-3' && (p.id === 'ACADEMY-DEMO-PLAYER-003' || p.samplePlayerId === 'ACADEMY-DEMO-PLAYER-003')) ||
        (id === 'ACADEMY-DEMO-PLAYER-001' && p.id === 'player-1') ||
        (id === 'ACADEMY-DEMO-PLAYER-002' && p.id === 'player-2') ||
        (id === 'ACADEMY-DEMO-PLAYER-003' && p.id === 'player-3')
    );
    if (inState) return inState;

    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem('cricsphere_board_players_v1');
        if (raw) {
          const bp: Player[] = JSON.parse(raw);
          const found = bp.find((p) => p.id === id || p.registrationNumber?.toLowerCase() === id.toLowerCase() || p.name?.toLowerCase() === id.toLowerCase());
          if (found) return found;
        }
      } catch (e) {}
    }

    return undefined;
  }

  public createPlayer(player: any): Player {
    return this.addPlayer(player);
  }

  public deletePlayer(id: string) {
    const targetPlayer = this.getPlayer(id);
    const tombstonesToAdd: string[] = [id];

    if (targetPlayer) {
      tombstonesToAdd.push(targetPlayer.id);
      if (targetPlayer.samplePlayerId) {
        tombstonesToAdd.push(targetPlayer.samplePlayerId);
      }
    }
    // Also include legacy alias mapping
    if (id === 'player-1' || id === 'ACADEMY-DEMO-PLAYER-001') {
      tombstonesToAdd.push('player-1', 'ACADEMY-DEMO-PLAYER-001');
    } else if (id === 'player-2' || id === 'ACADEMY-DEMO-PLAYER-002') {
      tombstonesToAdd.push('player-2', 'ACADEMY-DEMO-PLAYER-002');
    } else if (id === 'player-3' || id === 'ACADEMY-DEMO-PLAYER-003') {
      tombstonesToAdd.push('player-3', 'ACADEMY-DEMO-PLAYER-003');
    }

    const currentTombstones = this.state.deletedDemoPlayerIds || [];
    const updatedTombstones = Array.from(new Set([...currentTombstones, ...tombstonesToAdd]));

    this.state = {
      ...this.state,
      players: this.state.players.filter(
        (p) =>
          p.id !== id &&
          (!targetPlayer || p.id !== targetPlayer.id) &&
          (!targetPlayer?.samplePlayerId || p.samplePlayerId !== targetPlayer.samplePlayerId) &&
          !tombstonesToAdd.includes(p.id)
      ),
      deletedDemoPlayerIds: updatedTombstones,
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public addTrainingSession(session: Omit<TrainingSession, 'id'>) {
    const newSession: TrainingSession = {
      ...session,
      id: `session-${Date.now()}`,
    };
    this.state = {
      ...this.state,
      sessions: [newSession, ...this.state.sessions],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newSession;
  }

  public addSession(session: Omit<TrainingSession, 'id'>) {
    return this.addTrainingSession(session);
  }

  public updateSession(id: string, updates: Partial<TrainingSession>) {
    this.state = {
      ...this.state,
      sessions: this.state.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public addTarget(target: Omit<SmartTarget, 'id' | 'createdAt'>) {
    const newTarget: SmartTarget = {
      ...target,
      id: `target-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.state = {
      ...this.state,
      targets: [newTarget, ...this.state.targets],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newTarget;
  }

  public updateTarget(id: string, updates: Partial<SmartTarget>) {
    this.state = {
      ...this.state,
      targets: this.state.targets.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public deleteTarget(id: string) {
    this.state = {
      ...this.state,
      targets: this.state.targets.filter((t) => t.id !== id),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public addBowlingPlan(plan: Omit<BowlingCorrectionPlan, 'id' | 'createdAt'>) {
    const newPlan: BowlingCorrectionPlan = {
      ...plan,
      id: `plan-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.state = {
      ...this.state,
      bowlingPlans: [newPlan, ...this.state.bowlingPlans],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newPlan;
  }

  public updateBowlingPlan(id: string, updates: Partial<BowlingCorrectionPlan>) {
    this.state = {
      ...this.state,
      bowlingPlans: this.state.bowlingPlans.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public deleteBowlingPlan(id: string) {
    this.state = {
      ...this.state,
      bowlingPlans: this.state.bowlingPlans.filter((p) => p.id !== id),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public addBattingAssessment(assessment: Omit<BattingAssessment, 'id'>) {
    const newAssessment: BattingAssessment = {
      ...assessment,
      id: `bat-assess-${Date.now()}`,
    };
    // update player batting rating
    const player = (this.state.players || []).find((p) => p.id === assessment.playerId);
    const updatedPlayers = (this.state.players || []).map((p) => {
      if (p.id === assessment.playerId) {
        const newOverall = Math.round(
          (assessment.overallBattingScore * 0.35) +
          (p.bowlingRating * 0.25) +
          (p.fitnessRating * 0.2) +
          (p.fieldingRating * 0.2)
        );
        return {
          ...p,
          battingRating: assessment.overallBattingScore,
          previousRating: p.overallRating,
          overallRating: newOverall,
        };
      }
      return p;
    });

    this.state = {
      ...this.state,
      players: updatedPlayers,
      battingAssessments: [newAssessment, ...this.state.battingAssessments],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newAssessment;
  }

  public addBowlingAssessment(assessment: Omit<BowlingAssessment, 'id'>) {
    const newAssessment: BowlingAssessment = {
      ...assessment,
      id: `bowl-assess-${Date.now()}`,
    };
    const updatedPlayers = this.state.players.map((p) => {
      if (p.id === assessment.playerId) {
        const newOverall = Math.round(
          (p.battingRating * 0.25) +
          (assessment.overallBowlingScore * 0.35) +
          (p.fitnessRating * 0.2) +
          (p.fieldingRating * 0.2)
        );
        return {
          ...p,
          bowlingRating: assessment.overallBowlingScore,
          previousRating: p.overallRating,
          overallRating: newOverall,
        };
      }
      return p;
    });

    this.state = {
      ...this.state,
      players: updatedPlayers,
      bowlingAssessments: [newAssessment, ...this.state.bowlingAssessments],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newAssessment;
  }

  public addFieldingAssessment(assessment: Omit<FieldingAssessment, 'id'>) {
    const newAssessment: FieldingAssessment = {
      ...assessment,
      id: `field-assess-${Date.now()}`,
    };
    const updatedPlayers = this.state.players.map((p) => {
      if (p.id === assessment.playerId) {
        return {
          ...p,
          fieldingRating: assessment.overallFieldingScore,
        };
      }
      return p;
    });

    this.state = {
      ...this.state,
      players: updatedPlayers,
      fieldingAssessments: [newAssessment, ...this.state.fieldingAssessments],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newAssessment;
  }

  public addWicketkeepingAssessment(assessment: Omit<WicketkeepingAssessment, 'id'>) {
    const newAssessment: WicketkeepingAssessment = {
      ...assessment,
      id: `wk-assess-${Date.now()}`,
    };
    this.state = {
      ...this.state,
      wicketkeepingAssessments: [newAssessment, ...this.state.wicketkeepingAssessments],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newAssessment;
  }

  public addFitnessRecord(record: Omit<FitnessRecord, 'id'>) {
    const newRecord: FitnessRecord = {
      ...record,
      id: `fit-${Date.now()}`,
    };
    const updatedPlayers = this.state.players.map((p) => {
      if (p.id === record.playerId) {
        return {
          ...p,
          weightKg: record.weightKg,
          heightCm: record.heightCm,
          fitnessRating: record.overallFitnessScore,
        };
      }
      return p;
    });

    this.state = {
      ...this.state,
      players: updatedPlayers,
      fitnessRecords: [newRecord, ...this.state.fitnessRecords],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newRecord;
  }

  public addDisciplineRecord(record: Omit<DisciplineRecord, 'id'>) {
    const newRecord: DisciplineRecord = {
      ...record,
      id: `disc-${Date.now()}`,
    };
    const updatedPlayers = this.state.players.map((p) => {
      if (p.id === record.playerId) {
        return {
          ...p,
          mentalRating: record.overallDisciplineScore,
        };
      }
      return p;
    });

    this.state = {
      ...this.state,
      players: updatedPlayers,
      disciplineRecords: [newRecord, ...this.state.disciplineRecords],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newRecord;
  }

  public addMatchRecord(record: Omit<MatchRecord, 'id'>) {
    const newRecord: MatchRecord = {
      ...record,
      id: `match-${Date.now()}`,
    };
    this.state = {
      ...this.state,
      matches: [newRecord, ...this.state.matches],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newRecord;
  }

  public addDrill(drill: Omit<Drill, 'id'>) {
    const newDrill: Drill = {
      ...drill,
      id: `drill-custom-${Date.now()}`,
      isCustom: true,
    };
    this.state = {
      ...this.state,
      drills: [newDrill, ...this.state.drills],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newDrill;
  }

  public addMedia(media: Omit<MediaItem, 'id'>) {
    const newMedia: MediaItem = {
      ...media,
      id: `med-${Date.now()}`,
    };
    this.state = {
      ...this.state,
      media: [newMedia, ...this.state.media],
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
    return newMedia;
  }

  public deleteMedia(id: string) {
    this.state = {
      ...this.state,
      media: this.state.media.filter((m) => m.id !== id),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public updateEvaluationWeights(weights: EvaluationWeights) {
    this.state = {
      ...this.state,
      evaluationWeights: weights,
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public markNotificationAsRead(id: string) {
    this.state = {
      ...this.state,
      notifications: this.state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public markNotificationRead(id: string) {
    this.markNotificationAsRead(id);
  }

  public markAllNotificationsRead() {
    this.state = {
      ...this.state,
      notifications: this.state.notifications.map((n) => ({ ...n, isRead: true })),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public upsertNotification(item: {
    id: string;
    title: string;
    message: string;
    date: string;
    type: NotificationItem['type'];
    isRead?: boolean;
    playerId?: string;
    targetView?: string;
    matchId?: string;
    ctaLabel?: string;
  }) {
    const existing = this.state.notifications.find((n) => n.id === item.id);
    if (existing) return;
    const nextItem: NotificationItem = {
      id: item.id,
      title: item.title,
      message: item.message,
      date: item.date,
      type: item.type,
      isRead: Boolean(item.isRead),
      priority: 'normal',
      playerId: item.playerId,
      targetView: item.targetView,
      matchId: item.matchId,
      ctaLabel: item.ctaLabel,
    };

    this.state = {
      ...this.state,
      notifications: [nextItem, ...this.state.notifications].slice(0, 40),
      lastSyncTimestamp: Date.now(),
    };
    this.notify();
  }

  public resetToDefault() {
    this.state = INITIAL_STATE;
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {}
    this.notify();
  }

  // ================= Calculation Utilities =================

  public calculatePlayer100PointScore(playerId: string): {
    totalScore: number;
    breakdown: {
      attendance: { score: number; weight: number; actualPercentage: number };
      warmupFitness: { score: number; weight: number; actualRating: number };
      matchPerformance: { score: number; weight: number; actualRating: number };
      fieldingAttitude: { score: number; weight: number; actualRating: number };
      disciplineConduct: { score: number; weight: number; actualRating: number };
      academyResponsibilities: { score: number; weight: number; actualRating: number };
    };
    level: 'Elite' | 'Performance' | 'Development' | 'Beginner';
  } {
    const player = (this.state.players || []).find((p) => p.id === playerId) || this.getPlayer(playerId);
    const weights = this.state.evaluationWeights;

    if (!player) {
      return {
        totalScore: 0,
        breakdown: {
          attendance: { score: 0, weight: weights.attendance, actualPercentage: 0 },
          warmupFitness: { score: 0, weight: weights.warmupFitness, actualRating: 0 },
          matchPerformance: { score: 0, weight: weights.matchPerformance, actualRating: 0 },
          fieldingAttitude: { score: 0, weight: weights.fieldingAttitude, actualRating: 0 },
          disciplineConduct: { score: 0, weight: weights.disciplineConduct, actualRating: 0 },
          academyResponsibilities: { score: 0, weight: weights.academyResponsibilities, actualRating: 0 },
        },
        level: 'Beginner',
      };
    }

    // Attendance % from sessions
    const playerSessions = (this.state.sessions || []).filter((s) => (s.records || []).some((r) => r.playerId === playerId));
    let attendancePercent = player.attendanceRating;
    if (playerSessions.length > 0) {
      const presentCount = playerSessions.filter((s) => {
        const rec = (s.records || []).find((r) => r.playerId === playerId);
        return rec?.status === 'Present' || rec?.status === 'Late';
      }).length;
      attendancePercent = Math.round((presentCount / playerSessions.length) * 100);
    }

    const attendanceScore = (attendancePercent / 100) * weights.attendance;
    const fitnessScore = (player.fitnessRating / 100) * weights.warmupFitness;
    const matchScore = (player.matchRating / 100) * weights.matchPerformance;
    const fieldingScore = (player.fieldingRating / 100) * weights.fieldingAttitude;
    const disciplineScore = (player.mentalRating / 100) * weights.disciplineConduct;
    // Academy responsibilities based on discipline & effort
    const academyRespActual = Math.min(100, Math.round((player.mentalRating + player.attendanceRating) / 2));
    const academyRespScore = (academyRespActual / 100) * weights.academyResponsibilities;

    const totalScore = Math.round(attendanceScore + fitnessScore + matchScore + fieldingScore + disciplineScore + academyRespScore);

    let level: 'Elite' | 'Performance' | 'Development' | 'Beginner' = 'Beginner';
    if (totalScore >= 90) level = 'Elite';
    else if (totalScore >= 80) level = 'Performance';
    else if (totalScore >= 70) level = 'Development';

    return {
      totalScore,
      breakdown: {
        attendance: { score: Math.round(attendanceScore * 10) / 10, weight: weights.attendance, actualPercentage: attendancePercent },
        warmupFitness: { score: Math.round(fitnessScore * 10) / 10, weight: weights.warmupFitness, actualRating: player.fitnessRating },
        matchPerformance: { score: Math.round(matchScore * 10) / 10, weight: weights.matchPerformance, actualRating: player.matchRating },
        fieldingAttitude: { score: Math.round(fieldingScore * 10) / 10, weight: weights.fieldingAttitude, actualRating: player.fieldingRating },
        disciplineConduct: { score: Math.round(disciplineScore * 10) / 10, weight: weights.disciplineConduct, actualRating: player.mentalRating },
        academyResponsibilities: { score: Math.round(academyRespScore * 10) / 10, weight: weights.academyResponsibilities, actualRating: academyRespActual },
      },
      level,
    };
  }

  // =================== LIVE MATCH BROADCAST & SCORING ===================

  public getLiveMatch(): LiveMatch {
    return this.liveMatch;
  }

  public subscribeLiveMatch(listener: (match: LiveMatch) => void): () => void {
    this.liveMatchListeners.add(listener);
    listener(this.liveMatch);
    return () => {
      this.liveMatchListeners.delete(listener);
    };
  }

  private notifyLiveMatch() {
    this.liveMatchListeners.forEach((listener) => listener(this.liveMatch));
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(LIVE_MATCH_STORAGE_KEY, JSON.stringify(this.liveMatch));
      }
    } catch (e) {
      console.warn('Failed to persist live match locally:', e);
    }
    this.syncLiveMatchToRemote(this.liveMatch);
  }

  public updateLiveMatch(updated: LiveMatch, skipHistory = false) {
    if (!skipHistory) {
      this.liveMatchHistory.push(JSON.parse(JSON.stringify(this.liveMatch)));
      if (this.liveMatchHistory.length > 30) this.liveMatchHistory.shift();
    }
    this.liveMatch = {
      ...updated,
      lastUpdated: new Date().toISOString(),
    };
    this.notifyLiveMatch();
  }

  public resetLiveMatch(match?: LiveMatch) {
    this.liveMatchHistory = [];
    this.liveMatch = match ? { ...match, lastUpdated: new Date().toISOString() } : { ...INITIAL_LIVE_MATCH, lastUpdated: new Date().toISOString() };
    this.notifyLiveMatch();
  }

  public undoLastLiveBall(): boolean {
    if (this.liveMatchHistory.length === 0) return false;
    const prev = this.liveMatchHistory.pop();
    if (prev) {
      this.liveMatch = { ...prev, lastUpdated: new Date().toISOString() };
      this.notifyLiveMatch();
      return true;
    }
    return false;
  }

  public recordLiveBall(input: {
    runs: number;
    isWicket?: boolean;
    wicketType?: 'Bowled' | 'Caught' | 'LBW' | 'Run Out' | 'Stumped' | 'Hit Wicket';
    outPlayerName?: string;
    newBatsmanName?: string;
    isWide?: boolean;
    isNoBall?: boolean;
    isBye?: boolean;
    isLegBye?: boolean;
    commentary?: string;
  }) {
    // Save history for undo
    this.liveMatchHistory.push(JSON.parse(JSON.stringify(this.liveMatch)));
    if (this.liveMatchHistory.length > 30) this.liveMatchHistory.shift();

    const m = JSON.parse(JSON.stringify(this.liveMatch)) as LiveMatch;
    const battingTeam = m.teamA.isBatting ? m.teamA : m.teamB;

    // Parse current overs e.g. "16.4"
    const [overStr, ballStr] = battingTeam.overs.split('.');
    let overNum = parseInt(overStr || '0', 10);
    let ballNum = parseInt(ballStr || '0', 10);

    const isExtra = Boolean(input.isWide || input.isNoBall);
    const validBall = !isExtra;

    // Increment balls if legal delivery
    if (validBall) {
      ballNum += 1;
      if (ballNum >= 6) {
        overNum += 1;
        ballNum = 0;
      }
    }

    battingTeam.overs = `${overNum}.${ballNum}`;

    // Calculate runs added
    const extraRuns = (input.isWide || input.isNoBall) ? 1 : 0;
    const totalRunsAdded = input.runs + extraRuns;
    battingTeam.score += totalRunsAdded;

    // Identify active striker & non-striker
    const strikerIdx = m.batsmen.findIndex((b) => b.isStriker && !b.isOut);
    const nonStrikerIdx = m.batsmen.findIndex((b) => !b.isStriker && !b.isOut);

    const striker = strikerIdx !== -1 ? m.batsmen[strikerIdx] : null;
    const nonStriker = nonStrikerIdx !== -1 ? m.batsmen[nonStrikerIdx] : null;

    // Bowler updates
    const bowler = m.currentBowler;
    bowler.runs += totalRunsAdded;
    if (validBall) {
      // parse bowler overs
      const [bOverStr, bBallStr] = bowler.overs.split('.');
      let bOver = parseInt(bOverStr || '0', 10);
      let bBall = parseInt(bBallStr || '0', 10);
      bBall += 1;
      if (bBall >= 6) {
        bOver += 1;
        bBall = 0;
      }
      bowler.overs = `${bOver}.${bBall}`;
      const totalBowlerBalls = (bOver * 6) + bBall;
      if (totalBowlerBalls > 0) {
        bowler.economy = Math.round((bowler.runs / (totalBowlerBalls / 6)) * 10) / 10;
      }
    }

    // Batsman scoring (extras like wide don't count to batsman, no ball runs do if off bat)
    if (striker && !input.isWide && !input.isBye && !input.isLegBye) {
      striker.runs += input.runs;
      if (input.runs === 4) striker.fours += 1;
      if (input.runs === 6) striker.sixes += 1;
    }
    if (striker && validBall) {
      striker.balls += 1;
      striker.strikeRate = Math.round((striker.runs / striker.balls) * 100 * 10) / 10;
    }

    // Wicket handling
    if (input.isWicket) {
      battingTeam.wickets += 1;
      bowler.wickets += (input.wicketType !== 'Run Out' ? 1 : 0);

      const outPlayer = striker;
      if (outPlayer) {
        outPlayer.isOut = true;
        outPlayer.dismissalInfo =
          input.wicketType === 'Bowled'
            ? `b ${bowler.name}`
            : input.wicketType === 'LBW'
            ? `lbw b ${bowler.name}`
            : input.wicketType === 'Run Out'
            ? 'run out'
            : `${(input.wicketType || 'out').toLowerCase()} b ${bowler.name}`;
        m.fallOfWickets.push({
          wicket: battingTeam.wickets,
          score: battingTeam.score,
          over: battingTeam.overs,
          player: outPlayer.name,
        });

        // Add new batsman
        const newName = input.newBatsmanName || `Batsman #${m.batsmen.length + 1}`;
        m.batsmen.push({
          id: `bat-${Date.now()}`,
          name: newName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isStriker: true,
          isOut: false,
        });
      }
      // Reset partnership
      m.partnership = { runs: 0, balls: 0 };
    } else {
      // Increment partnership
      m.partnership.runs += totalRunsAdded;
      if (validBall) m.partnership.balls += 1;
    }

    // Strike rotation logic:
    // If odd runs on a non-extra or legal ball, rotate strike
    const rotateOnRuns = (input.runs % 2 === 1);
    const endOfOver = validBall && ballNum === 0;

    if (rotateOnRuns && !endOfOver) {
      // swap strike
      m.batsmen.forEach((b) => {
        if (!b.isOut) b.isStriker = !b.isStriker;
      });
    } else if (!rotateOnRuns && endOfOver) {
      // end of over: strike rotates
      m.batsmen.forEach((b) => {
        if (!b.isOut) b.isStriker = !b.isStriker;
      });
    } else if (rotateOnRuns && endOfOver) {
      // 1 run on last ball: batsmen cross, and then end of over switches them back => net no change
      // leave as is
    }

    // Create Ball Record
    const currentOverLabel = overNum;
    const currentBallNum = validBall ? (ballNum === 0 ? 6 : ballNum) : ballNum;
    const newBallRecord: LiveBall = {
      id: `ball-${Date.now()}`,
      over: currentOverLabel,
      ballNumber: currentBallNum,
      bowlerName: bowler.name.split(' ')[0],
      batsmanName: (striker?.name || 'Batsman').split(' ')[0],
      runs: input.runs,
      isWicket: Boolean(input.isWicket),
      wicketType: input.wicketType,
      outPlayerName: input.isWicket ? striker?.name : undefined,
      isWide: input.isWide,
      isNoBall: input.isNoBall,
      isBye: input.isBye,
      isLegBye: input.isLegBye,
      commentary: input.commentary || this.generateDefaultCommentary(input, striker?.name, bowler.name),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    m.recentBalls = [newBallRecord, ...m.recentBalls.slice(0, 19)];

    // Target status calculation
    if (m.target) {
      const totalLegalBalls = (battingTeam.totalOvers * 6) - ((overNum * 6) + ballNum);
      const runsRemaining = m.target - battingTeam.score;

      if (runsRemaining <= 0) {
        m.status = 'Match Over';
        m.statusNote = `${battingTeam.name} won by ${10 - battingTeam.wickets} wickets!`;
      } else if (totalLegalBalls <= 0 || battingTeam.wickets >= 10) {
        m.status = 'Match Over';
        const opponent = m.teamA.isBatting ? m.teamB : m.teamA;
        m.statusNote = `${opponent.name} won by ${runsRemaining - 1} runs!`;
      } else {
        m.status = 'Live';
        m.statusNote = `${battingTeam.shortName} need ${runsRemaining} runs in ${totalLegalBalls} balls (RRR: ${(runsRemaining / (totalLegalBalls / 6)).toFixed(1)})`;
      }
    }

    m.lastUpdated = new Date().toISOString();
    this.liveMatch = m;
    this.notifyLiveMatch();
    return this.liveMatch;
  }

  private generateDefaultCommentary(input: any, batName?: string, bowlName?: string): string {
    const bName = batName ? batName.split(' ')[0] : 'The batsman';
    if (input.isWicket) {
      return `OUT! ${bName} is ${input.wicketType || 'dismissed'}! Huge breakthrough for ${bowlName?.split(' ')[0] || 'the bowling side'}!`;
    }
    if (input.runs === 6) {
      return `SIX! Magnificent hit into the stands by ${bName}! Clean timing and maximum elevation.`;
    }
    if (input.runs === 4) {
      return `FOUR! Beautifully placed along the carpet by ${bName} through the gap to the boundary rope.`;
    }
    if (input.isWide) {
      return `Wide called! Strays down leg side, extra added to the total.`;
    }
    if (input.isNoBall) {
      return `No ball signaled! Overstepping the crease, Free Hit upcoming!`;
    }
    if (input.runs === 0) {
      return `Dot ball. Good tight line and length, solid defensive push back to the bowler.`;
    }
    return `${input.runs} run${input.runs > 1 ? 's' : ''} worked safely into the outfield.`;
  }

  public async fetchRemoteLiveMatch(): Promise<LiveMatch | null> {
    try {
      const res = await fetch('/api/live-match');
      if (res.ok) {
        const json = await res.json();
        if (json && json.success && json.data && json.data.id) {
          const serverUpdated = new Date(json.data.lastUpdated || 0).getTime();
          const localUpdated = new Date(this.liveMatch.lastUpdated || 0).getTime();
          if (serverUpdated > localUpdated) {
            this.liveMatch = json.data;
            this.liveMatchListeners.forEach((l) => l(this.liveMatch));
            try {
              if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
                localStorage.setItem(LIVE_MATCH_STORAGE_KEY, JSON.stringify(this.liveMatch));
              }
            } catch {}
          }
          return json.data;
        }
      }
    } catch (e) {
      // Offline fallback is natural and expected
    }
    return null;
  }

  public async syncLiveMatchToRemote(match: LiveMatch): Promise<void> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      syncService.queueLiveMatchSync(match);
      return;
    }
    try {
      const res = await fetch('/api/live-match', {
        method: 'POST',
        headers: authService.getAuthHeaders(true),
        credentials: 'same-origin',
        body: JSON.stringify(match),
      });
      if (!res.ok && res.status >= 500) {
        syncService.queueLiveMatchSync(match);
      }
    } catch (e) {
      syncService.queueLiveMatchSync(match);
    }
  }
}

export const db = new AcademyDatabase();
