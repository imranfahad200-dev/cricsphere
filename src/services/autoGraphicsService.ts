import {
  AutoGraphicsProfile,
  AutoGraphicsSequence,
  MatchGraphicsOverride,
  AutoGraphicsAuditEntry,
  GraphicTriggerType,
  GraphicPriorityLevel,
  GRAPHIC_PRIORITY_VALUES,
  LiveQueueState,
} from '../types/autoGraphicsTypes';
import { BroadcastGraphicType } from '../types/broadcastTypes';
import { CricketMatch } from '../types';
import { cricketEngine } from './cricketEngine';
import { broadcastService } from './broadcastService';
import { tournamentTopPerformerResolver } from './tournamentTopPerformerResolver';
import { PlayerImageResolver, CRICSPHERE_DEFAULT_PLAYER_SILHOUETTE } from './broadcastPlayerResolver';
import { buildMatchScorecardData } from '../utils/broadcastScorecard';

const STORAGE_KEY_PROFILES = 'cricsphere_auto_graphics_profiles';
const STORAGE_KEY_OVERRIDES = 'cricsphere_match_graphics_overrides';
const STORAGE_KEY_AUDIT = 'cricsphere_auto_graphics_audit';

/**
 * Creates default sequence steps for standard tournament profiles
 */
function createDefaultSequences(profileId: string): AutoGraphicsSequence[] {
  const now = new Date().toISOString();
  return [
    // 1. AFTER EVERY OVER SEQUENCE
    {
      sequenceId: `seq_${profileId}_over_1`,
      profileId,
      triggerType: 'AFTER_EVERY_OVER',
      displayOrder: 1,
      graphicType: 'OVER_SUMMARY',
      title: 'End of Over Summary',
      subtitle: 'Ball-by-Ball Analysis & Economy',
      duration: 6,
      delay: 0,
      enabled: true,
      priority: 'NORMAL',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_over_2`,
      profileId,
      triggerType: 'AFTER_EVERY_OVER',
      displayOrder: 2,
      graphicType: 'FULL_SCORECARD',
      title: 'Live Innings Scorecard',
      subtitle: 'Modern Animated Batting & Bowling Summary',
      duration: 9,
      delay: 0,
      enabled: true,
      priority: 'NORMAL',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_over_4`,
      profileId,
      triggerType: 'AFTER_EVERY_OVER',
      displayOrder: 4,
      graphicType: 'SPONSOR_SPOTLIGHT',
      title: 'Official Tournament Partner',
      subtitle: 'Powered by Tournament Sponsors',
      duration: 5,
      delay: 0,
      enabled: true,
      priority: 'LOW',
      createdAt: now,
      updatedAt: now,
    },

    // 2. END OF INNINGS SEQUENCE
    {
      sequenceId: `seq_${profileId}_inn_1`,
      profileId,
      triggerType: 'END_OF_INNINGS',
      displayOrder: 1,
      graphicType: 'FULL_SCORECARD',
      title: 'Innings Flip Scorecard (10s Bat ⇄ 10s Bowl)',
      subtitle: 'Transparent 3D Flipping Batting & Bowling Card',
      duration: 20,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_inn_4`,
      profileId,
      triggerType: 'END_OF_INNINGS',
      displayOrder: 4,
      graphicType: 'TARGET_GRAPHIC',
      title: 'Innings Target Required',
      subtitle: 'Run Chase Pacing & RRR',
      duration: 8,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },

    // 3. MATCH START SEQUENCE
    {
      sequenceId: `seq_${profileId}_start_1`,
      profileId,
      triggerType: 'MATCH_START',
      displayOrder: 1,
      graphicType: 'MATCH_PREVIEW',
      title: 'Championship Match Preview',
      subtitle: 'Venue, Pitch & Head-to-Head Record',
      duration: 8,
      delay: 0,
      enabled: true,
      priority: 'NORMAL',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_start_2`,
      profileId,
      triggerType: 'MATCH_START',
      displayOrder: 2,
      graphicType: 'TOSS',
      title: 'Official Toss Result',
      subtitle: 'Elected to Bat / Field',
      duration: 7,
      delay: 0,
      enabled: true,
      priority: 'NORMAL',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_start_3`,
      profileId,
      triggerType: 'MATCH_START',
      displayOrder: 3,
      graphicType: 'TEAM_LINEUP',
      title: 'Playing XI & Substitutes',
      subtitle: 'Squad Batting Order',
      duration: 9,
      delay: 0,
      enabled: true,
      priority: 'NORMAL',
      createdAt: now,
      updatedAt: now,
    },

    // 4. MATCH RESULT SEQUENCE
    {
      sequenceId: `seq_${profileId}_res_1`,
      profileId,
      triggerType: 'MATCH_RESULT',
      displayOrder: 1,
      graphicType: 'MATCH_RESULT',
      title: 'Final Match Result',
      subtitle: 'Official Winning Margin',
      duration: 10,
      delay: 0,
      enabled: true,
      priority: 'CRITICAL',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_res_2`,
      profileId,
      triggerType: 'MATCH_RESULT',
      displayOrder: 2,
      graphicType: 'PLAYER_OF_MATCH',
      title: 'Player of the Match',
      subtitle: 'Match Winning Performance Spotlight',
      duration: 10,
      delay: 0,
      enabled: true,
      priority: 'CRITICAL',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_res_3`,
      profileId,
      triggerType: 'MATCH_RESULT',
      displayOrder: 3,
      graphicType: 'TOURNAMENT_POINTS_TABLE',
      title: 'Updated Tournament Points Table',
      subtitle: 'Standings, Points & Net Run Rate',
      duration: 10,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },

    // 5. CRITICAL WICKET TRIGGER
    {
      sequenceId: `seq_${profileId}_wkt_1`,
      profileId,
      triggerType: 'WICKET',
      displayOrder: 1,
      graphicType: 'WICKET',
      title: 'WICKET FALL!',
      subtitle: 'Dismissal Flash & Out Batter',
      duration: 6,
      delay: 0,
      enabled: true,
      priority: 'CRITICAL',
      createdAt: now,
      updatedAt: now,
    },

    // 6. BOUNDARIES
    {
      sequenceId: `seq_${profileId}_b4_1`,
      profileId,
      triggerType: 'BOUNDARY_FOUR',
      displayOrder: 1,
      graphicType: 'BOUNDARY_FOUR',
      title: 'FOUR RUNS!',
      subtitle: 'Boundary Strike',
      duration: 5,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_b6_1`,
      profileId,
      triggerType: 'BOUNDARY_SIX',
      displayOrder: 1,
      graphicType: 'BOUNDARY_SIX',
      title: 'MAXIMUM SIX!',
      subtitle: 'Huge Strike over the ropes',
      duration: 5,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },

    // 7. MILESTONES
    {
      sequenceId: `seq_${profileId}_m50_1`,
      profileId,
      triggerType: 'MILESTONE_FIFTY',
      displayOrder: 1,
      graphicType: 'BATTER_50',
      title: 'HALF-CENTURY!',
      subtitle: '50 Runs Landmark Reached',
      duration: 8,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },
    {
      sequenceId: `seq_${profileId}_m100_1`,
      profileId,
      triggerType: 'MILESTONE_CENTURY',
      displayOrder: 1,
      graphicType: 'BATTER_100',
      title: 'CENTURY MASTERCLASS!',
      subtitle: '100 Runs Landmark Reached',
      duration: 8,
      delay: 0,
      enabled: true,
      priority: 'HIGH',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

class AutoGraphicsService {
  private static instance: AutoGraphicsService;

  private profiles: Map<string, AutoGraphicsProfile> = new Map();
  private matchOverrides: Map<string, MatchGraphicsOverride> = new Map();
  private auditLog: AutoGraphicsAuditEntry[] = [];
  private listeners: Set<() => void> = new Set();
  private isProcessingEvent = false;

  private constructor() {
    this.loadFromStorage();
    this.seedDefaultProfiles();
    this.initEngineListener();
  }

  public static getInstance(): AutoGraphicsService {
    if (!AutoGraphicsService.instance) {
      AutoGraphicsService.instance = new AutoGraphicsService();
    }
    return AutoGraphicsService.instance;
  }

  // ==========================================================================
  // STORAGE & SEEDING
  // ==========================================================================
  private loadFromStorage(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      const rawProfiles = localStorage.getItem(STORAGE_KEY_PROFILES);
      if (rawProfiles) {
        const parsed: AutoGraphicsProfile[] = JSON.parse(rawProfiles);
        let didMigrate = false;
        parsed.forEach((p) => {
          const seqs = Array.isArray(p.sequences) ? p.sequences : [];
          const hasLegacy = seqs.some(
            (s) =>
              s.graphicType === 'TOURNAMENT_TOP_2_BATTERS' ||
              s.graphicType === 'TOURNAMENT_TOP_2_BOWLERS' ||
              (s.graphicType as string) === 'TOURNAMENT_TOP_BATTERS' ||
              (s.graphicType as string) === 'TOURNAMENT_TOP_BOWLERS'
          );
          if (hasLegacy) {
            didMigrate = true;
            const hasFullByTrigger = new Set(
              seqs.filter((s) => s.graphicType === 'FULL_SCORECARD').map((s) => s.triggerType)
            );
            const nextSeqs: AutoGraphicsSequence[] = [];
            for (const s of seqs) {
              const isLegacyTop2 =
                s.graphicType === 'TOURNAMENT_TOP_2_BATTERS' ||
                s.graphicType === 'TOURNAMENT_TOP_2_BOWLERS' ||
                (s.graphicType as string) === 'TOURNAMENT_TOP_BATTERS' ||
                (s.graphicType as string) === 'TOURNAMENT_TOP_BOWLERS';
              if (isLegacyTop2) {
                if (!hasFullByTrigger.has(s.triggerType)) {
                  hasFullByTrigger.add(s.triggerType);
                  nextSeqs.push({
                    ...s,
                    graphicType: 'FULL_SCORECARD',
                    title: 'Live Innings Scorecard',
                    subtitle: 'Modern Animated Batting & Bowling Summary',
                    duration: Math.max(8, s.duration || 9),
                    dataConfig: undefined,
                    updatedAt: new Date().toISOString(),
                  });
                }
              } else {
                nextSeqs.push(s);
              }
            }
            p.sequences = nextSeqs;
            if (p.description && /Top 2 Batters|Top 2 Bowlers/i.test(p.description)) {
              p.description =
                'Comprehensive broadcast automation with Animated Scorecards, Over Summaries & Milestones.';
            }
          }
          // Ensure any END_OF_INNINGS FULL_SCORECARD runs for the full 20s flip cycle (10s Bat + 10s Bowl)
          if (Array.isArray(p.sequences)) {
            p.sequences.forEach((s) => {
              if (s.graphicType === 'FULL_SCORECARD' && s.triggerType === 'END_OF_INNINGS' && (s.duration || 0) < 20) {
                s.duration = 20;
                didMigrate = true;
              }
            });
          }
          this.profiles.set(p.profileId, p);
        });
        if (didMigrate) {
          localStorage.setItem(
            STORAGE_KEY_PROFILES,
            JSON.stringify(Array.from(this.profiles.values()))
          );
        }
      }

      const rawOverrides = localStorage.getItem(STORAGE_KEY_OVERRIDES);
      if (rawOverrides) {
        const parsed: MatchGraphicsOverride[] = JSON.parse(rawOverrides);
        parsed.forEach((o) => this.matchOverrides.set(o.matchId, o));
      }

      const rawAudit = localStorage.getItem(STORAGE_KEY_AUDIT);
      if (rawAudit) {
        this.auditLog = JSON.parse(rawAudit);
      }
    } catch (e) {
      console.warn('AutoGraphicsService storage load error:', e);
    }
  }

  private saveToStorage(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(
        STORAGE_KEY_PROFILES,
        JSON.stringify(Array.from(this.profiles.values()))
      );
      localStorage.setItem(
        STORAGE_KEY_OVERRIDES,
        JSON.stringify(Array.from(this.matchOverrides.values()))
      );
      localStorage.setItem(
        STORAGE_KEY_AUDIT,
        JSON.stringify(this.auditLog.slice(-200)) // Keep latest 200 entries
      );
    } catch (e) {
      console.warn('AutoGraphicsService storage save error:', e);
    }
  }

  private seedDefaultProfiles(): void {
    const existingActive = Array.from(this.profiles.values()).find(
      (p) => !p.isDeleted && p.status === 'ACTIVE'
    );
    if (existingActive) return;

    const tournaments = cricketEngine.getTournaments();
    const primaryTournId = tournaments[0]?.id || 'tourn_default';
    const primaryTournName = tournaments[0]?.name || 'Tournament Championship';

    const defaultProfileId = 'profile_pro_tournament_broadcast';
    const defaultProfile: AutoGraphicsProfile = {
      profileId: defaultProfileId,
      tournamentId: primaryTournId,
      tournamentName: primaryTournName,
      name: 'Professional Tournament Broadcast',
      description: 'Comprehensive broadcast automation with Animated Scorecards, Over Summaries & Milestones.',
      status: 'ACTIVE',
      scopeType: 'TOURNAMENT',
      isTournamentDefault: true,
      sequences: createDefaultSequences(defaultProfileId),
      createdBy: 'System Admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDeleted: false,
    };

    this.profiles.set(defaultProfileId, defaultProfile);
    this.saveToStorage();
  }

  // ==========================================================================
  // PROFILE MANAGEMENT (CRUD, DUPLICATE, ACTIVATE, DEACTIVATE, RESTORE)
  // ==========================================================================
  public getAllProfiles(includeDeleted = false): AutoGraphicsProfile[] {
    const list = Array.from(this.profiles.values());
    return includeDeleted ? list : list.filter((p) => !p.isDeleted);
  }

  public getProfilesByTournament(tournamentId: string): AutoGraphicsProfile[] {
    return this.getAllProfiles(false).filter(
      (p) => p.tournamentId === tournamentId || p.scopeType === 'BOARD'
    );
  }

  public getProfileById(profileId: string): AutoGraphicsProfile | undefined {
    return this.profiles.get(profileId);
  }

  public createProfile(data: {
    name: string;
    tournamentId: string;
    tournamentName?: string;
    boardId?: string;
    competitionId?: string;
    description?: string;
    scopeType?: 'TOURNAMENT' | 'MATCH' | 'BOARD';
    status?: 'ACTIVE' | 'INACTIVE' | 'DRAFT';
    copyFromProfileId?: string;
  }): AutoGraphicsProfile {
    const profileId = `profile_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    let sequences: AutoGraphicsSequence[] = [];
    if (data.copyFromProfileId && this.profiles.has(data.copyFromProfileId)) {
      const source = this.profiles.get(data.copyFromProfileId)!;
      sequences = source.sequences.map((s) => ({
        ...s,
        sequenceId: `seq_${profileId}_${Math.random().toString(36).substring(2, 7)}`,
        profileId,
        createdAt: now,
        updatedAt: now,
      }));
    } else {
      sequences = createDefaultSequences(profileId);
    }

    const newProfile: AutoGraphicsProfile = {
      profileId,
      name: data.name.trim(),
      tournamentId: data.tournamentId,
      tournamentName: data.tournamentName || cricketEngine.getTournament(data.tournamentId)?.name,
      boardId: data.boardId,
      competitionId: data.competitionId,
      description: data.description,
      scopeType: data.scopeType || 'TOURNAMENT',
      status: data.status || 'ACTIVE',
      isTournamentDefault: false,
      sequences,
      createdBy: 'App Admin',
      createdAt: now,
      updatedAt: now,
      isDeleted: false,
    };

    this.profiles.set(profileId, newProfile);
    this.saveToStorage();
    this.notifyListeners();
    return newProfile;
  }

  public updateProfile(
    profileId: string,
    updates: Partial<AutoGraphicsProfile>
  ): AutoGraphicsProfile {
    const existing = this.profiles.get(profileId);
    if (!existing) throw new Error(`Profile with ID "${profileId}" not found.`);

    const updated: AutoGraphicsProfile = {
      ...existing,
      ...updates,
      profileId, // immutable
      updatedAt: new Date().toISOString(),
    };

    this.profiles.set(profileId, updated);
    this.saveToStorage();
    this.notifyListeners();
    return updated;
  }

  public duplicateProfile(profileId: string, newName?: string): AutoGraphicsProfile {
    const source = this.profiles.get(profileId);
    if (!source) throw new Error(`Profile with ID "${profileId}" not found.`);

    return this.createProfile({
      name: newName || `${source.name} (Copy)`,
      tournamentId: source.tournamentId,
      tournamentName: source.tournamentName,
      boardId: source.boardId,
      competitionId: source.competitionId,
      description: source.description,
      scopeType: source.scopeType,
      status: 'DRAFT',
      copyFromProfileId: profileId,
    });
  }

  public deleteProfile(profileId: string, hardDelete = false): boolean {
    const profile = this.profiles.get(profileId);
    if (!profile) return false;

    if (hardDelete) {
      this.profiles.delete(profileId);
    } else {
      profile.isDeleted = true;
      profile.status = 'INACTIVE';
      profile.updatedAt = new Date().toISOString();
      this.profiles.set(profileId, profile);
    }

    this.saveToStorage();
    this.notifyListeners();
    return true;
  }

  public restoreProfile(profileId: string): boolean {
    const profile = this.profiles.get(profileId);
    if (!profile || !profile.isDeleted) return false;

    profile.isDeleted = false;
    profile.status = 'ACTIVE';
    profile.updatedAt = new Date().toISOString();
    this.profiles.set(profileId, profile);
    this.saveToStorage();
    this.notifyListeners();
    return true;
  }

  public activateProfile(profileId: string): AutoGraphicsProfile {
    return this.updateProfile(profileId, { status: 'ACTIVE' });
  }

  public deactivateProfile(profileId: string): AutoGraphicsProfile {
    return this.updateProfile(profileId, { status: 'INACTIVE', isTournamentDefault: false });
  }

  // ==========================================================================
  // 1. APPLY TO ENTIRE TOURNAMENT & MATCH OVERRIDE LOGIC
  // ==========================================================================
  /**
   * Applies one graphics profile to an ENTIRE tournament.
   * Every match in that tournament will automatically use this profile.
   */
  public applyProfileToTournament(
    tournamentId: string,
    profileId: string,
    options?: { clearOverrides?: boolean }
  ): { success: boolean; message: string; matchesAffected: number; tournamentName: string } {
    const profile = this.profiles.get(profileId);
    if (!profile) {
      throw new Error(`Auto Graphics Profile "${profileId}" not found.`);
    }

    const tournament = cricketEngine.getTournament(tournamentId);
    const tournamentName = tournament?.name || profile.tournamentName || 'Tournament';

    // 1. Make this profile the tournament default and mark ACTIVE
    profile.tournamentId = tournamentId;
    profile.tournamentName = tournamentName;
    profile.isTournamentDefault = true;
    profile.status = 'ACTIVE';
    profile.scopeType = 'TOURNAMENT';
    profile.updatedAt = new Date().toISOString();

    // 2. Mark any other profile for this tournament as non-default
    this.profiles.forEach((p) => {
      if (p.profileId !== profileId && p.tournamentId === tournamentId) {
        p.isTournamentDefault = false;
      }
    });

    // 3. Clear match overrides if requested (to force strict tournament compliance)
    if (options?.clearOverrides) {
      const matchIds = cricketEngine
        .getMatchesByTournament(tournamentId)
        .map((m) => m.id);
      matchIds.forEach((mId) => this.matchOverrides.delete(mId));
    }

    const tournamentMatches = cricketEngine.getMatchesByTournament(tournamentId);

    this.saveToStorage();
    this.notifyListeners();

    // Audit log entry
    this.recordAudit({
      event: 'APPLY_TOURNAMENT_PROFILE',
      tournamentId,
      tournamentName,
      matchId: 'ALL_MATCHES',
      matchTitle: `All ${tournamentMatches.length} Matches in ${tournamentName}`,
      graphicType: 'SCOREBUG',
      graphicTitle: `Profile Applied: ${profile.name}`,
      photoStatus: 'NOT_APPLICABLE',
      status: 'PLAYED',
      priority: 1000,
    });

    return {
      success: true,
      message: `✓ Auto Live Graphics Profile "${profile.name}" successfully applied to ALL ${tournamentMatches.length} matches in ${tournamentName}.`,
      matchesAffected: tournamentMatches.length,
      tournamentName,
    };
  }

  /**
   * Sets a match-specific override.
   * Logic: Tournament Default -> Match-Specific Override.
   */
  public setMatchOverride(
    matchId: string,
    profileId: string,
    customNotes?: string
  ): MatchGraphicsOverride {
    const match = cricketEngine.getMatch(matchId);
    if (!match) throw new Error(`Match with ID "${matchId}" not found.`);

    const profile = this.profiles.get(profileId);
    if (!profile) throw new Error(`Profile with ID "${profileId}" not found.`);

    const override: MatchGraphicsOverride = {
      overrideId: `ovr_${matchId}`,
      matchId,
      tournamentId: match.tournamentId || 'tourn_default',
      profileId,
      profileName: profile.name,
      status: 'ACTIVE',
      customNotes,
      createdBy: 'Match Admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.matchOverrides.set(matchId, override);
    this.saveToStorage();
    this.notifyListeners();
    return override;
  }

  public removeMatchOverride(matchId: string): boolean {
    const deleted = this.matchOverrides.delete(matchId);
    if (deleted) {
      this.saveToStorage();
      this.notifyListeners();
    }
    return deleted;
  }

  public getMatchOverride(matchId: string): MatchGraphicsOverride | undefined {
    return this.matchOverrides.get(matchId);
  }

  public getAllOverrides(): MatchGraphicsOverride[] {
    return Array.from(this.matchOverrides.values());
  }

  /**
   * Resolves the active graphics profile for a specific match.
   * Priority:
   * 1. Match-Specific Override (if active)
   * 2. Tournament Default Profile (if active)
   * 3. Global Active Profile
   */
  public resolveActiveProfileForMatch(matchId: string): {
    profile: AutoGraphicsProfile;
    source: 'MATCH_OVERRIDE' | 'TOURNAMENT_DEFAULT' | 'GLOBAL_DEFAULT';
  } {
    // 1. Check Match-Specific Override
    const matchOverride = this.matchOverrides.get(matchId);
    if (matchOverride && matchOverride.status === 'ACTIVE') {
      const ovrProfile = this.profiles.get(matchOverride.profileId);
      if (ovrProfile && !ovrProfile.isDeleted && ovrProfile.status === 'ACTIVE') {
        return { profile: ovrProfile, source: 'MATCH_OVERRIDE' };
      }
    }

    const match = cricketEngine.getMatch(matchId);
    const tournamentId = match?.tournamentId;

    // 2. Check Tournament Default Profile
    if (tournamentId) {
      const tournDefault = Array.from(this.profiles.values()).find(
        (p) =>
          !p.isDeleted &&
          p.status === 'ACTIVE' &&
          p.tournamentId === tournamentId &&
          p.isTournamentDefault
      );
      if (tournDefault) {
        return { profile: tournDefault, source: 'TOURNAMENT_DEFAULT' };
      }

      // Check any active profile matching tournamentId
      const tournAny = Array.from(this.profiles.values()).find(
        (p) => !p.isDeleted && p.status === 'ACTIVE' && p.tournamentId === tournamentId
      );
      if (tournAny) {
        return { profile: tournAny, source: 'TOURNAMENT_DEFAULT' };
      }
    }

    // 3. Fallback: Global active profile
    const globalDefault =
      Array.from(this.profiles.values()).find((p) => !p.isDeleted && p.status === 'ACTIVE') ||
      Array.from(this.profiles.values())[0];

    return { profile: globalDefault, source: 'GLOBAL_DEFAULT' };
  }

  // ==========================================================================
  // SEQUENCE MANAGEMENT INSIDE PROFILES
  // ==========================================================================
  public getSequences(
    profileId: string,
    triggerType?: GraphicTriggerType
  ): AutoGraphicsSequence[] {
    const profile = this.profiles.get(profileId);
    if (!profile) return [];
    let list = profile.sequences || [];
    if (triggerType) {
      list = list.filter((s) => s.triggerType === triggerType);
    }
    return list.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public updateSequence(
    profileId: string,
    sequenceId: string,
    updates: Partial<AutoGraphicsSequence>
  ): AutoGraphicsSequence {
    const profile = this.profiles.get(profileId);
    if (!profile) throw new Error(`Profile "${profileId}" not found.`);

    const idx = profile.sequences.findIndex((s) => s.sequenceId === sequenceId);
    if (idx === -1) throw new Error(`Sequence step "${sequenceId}" not found in profile.`);

    const updatedStep: AutoGraphicsSequence = {
      ...profile.sequences[idx],
      ...updates,
      sequenceId, // immutable
      updatedAt: new Date().toISOString(),
    };

    profile.sequences[idx] = updatedStep;
    profile.updatedAt = new Date().toISOString();

    this.profiles.set(profileId, profile);
    this.saveToStorage();
    this.notifyListeners();
    return updatedStep;
  }

  public addSequenceStep(
    profileId: string,
    step: Omit<AutoGraphicsSequence, 'sequenceId' | 'profileId' | 'createdAt' | 'updatedAt'>
  ): AutoGraphicsSequence {
    const profile = this.profiles.get(profileId);
    if (!profile) throw new Error(`Profile "${profileId}" not found.`);

    const now = new Date().toISOString();
    const newStep: AutoGraphicsSequence = {
      ...step,
      sequenceId: `seq_${profileId}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      profileId,
      createdAt: now,
      updatedAt: now,
    };

    profile.sequences.push(newStep);
    profile.updatedAt = now;

    this.profiles.set(profileId, profile);
    this.saveToStorage();
    this.notifyListeners();
    return newStep;
  }

  public removeSequenceStep(profileId: string, sequenceId: string): boolean {
    const profile = this.profiles.get(profileId);
    if (!profile) return false;

    const beforeLen = profile.sequences.length;
    profile.sequences = profile.sequences.filter((s) => s.sequenceId !== sequenceId);
    if (profile.sequences.length !== beforeLen) {
      profile.updatedAt = new Date().toISOString();
      this.saveToStorage();
      this.notifyListeners();
      return true;
    }
    return false;
  }

  public reorderSequences(
    profileId: string,
    triggerType: GraphicTriggerType,
    orderedSequenceIds: string[]
  ): void {
    const profile = this.profiles.get(profileId);
    if (!profile) return;

    orderedSequenceIds.forEach((id, index) => {
      const step = profile.sequences.find((s) => s.sequenceId === id);
      if (step) {
        step.displayOrder = index + 1;
        step.updatedAt = new Date().toISOString();
      }
    });

    profile.updatedAt = new Date().toISOString();
    this.saveToStorage();
    this.notifyListeners();
  }

  // ==========================================================================
  // REAL-TIME AUTOMATION ENGINE (TRIGGERS, RESOLUTION, & QUEUE PLAY)
  // ==========================================================================
  private initEngineListener(): void {
    cricketEngine.subscribe((event?: any) => {
      if (!event || !event.matchId) return;

      const matchId = event.matchId;

      // Handle triggers based on authoritative engine events
      if (event.type === 'OVER_COMPLETED' || event.isOverComplete) {
        this.triggerSequenceForMatch(matchId, 'AFTER_EVERY_OVER');
      } else if (event.type === 'INNINGS_COMPLETED' || event.isInningsComplete) {
        this.triggerSequenceForMatch(matchId, 'END_OF_INNINGS');
      } else if (event.type === 'MATCH_COMPLETED' || event.isMatchComplete) {
        this.triggerSequenceForMatch(matchId, 'MATCH_RESULT');
      } else if (event.isWicket || event.ball?.isWicket) {
        this.triggerSequenceForMatch(matchId, 'WICKET', {
          wicketDetails: event.wicketDetails || event.ball?.wicketDetails,
          dismissalType: event.dismissalType || event.ball?.wicketDetails?.type || event.ball?.wicketType,
        });
      } else if (
        (event.batterRuns === 6 || event.ball?.batterRuns === 6) &&
        event.extraType !== 'wide' &&
        event.ball?.extraType !== 'wide' &&
        event.extraType !== 'bye' &&
        event.extraType !== 'legbye'
      ) {
        this.triggerSequenceForMatch(matchId, 'BOUNDARY_SIX');
      } else if (
        (event.batterRuns === 4 || event.ball?.batterRuns === 4) &&
        event.extraType !== 'wide' &&
        event.ball?.extraType !== 'wide' &&
        event.extraType !== 'bye' &&
        event.extraType !== 'legbye'
      ) {
        this.triggerSequenceForMatch(matchId, 'BOUNDARY_FOUR');
      } else if (event.milestone === 100 || event.type === 'BATTER_100') {
        this.triggerSequenceForMatch(matchId, 'MILESTONE_CENTURY', event.data);
      } else if (event.milestone === 50 || event.type === 'BATTER_50') {
        this.triggerSequenceForMatch(matchId, 'MILESTONE_FIFTY', event.data);
      }
    });
  }

  /**
   * Trigger a sequence for a live match based on trigger type.
   * Full end-to-end pipeline:
   * Match Event -> Resolve Profile -> Select Sequence -> Dynamic Stats & Photo Resolve -> Priority Check -> Queue / Play
   */
  public triggerSequenceForMatch(
    matchId: string,
    triggerType: GraphicTriggerType,
    extraEventData?: any
  ): { success: boolean; triggeredCount: number; message: string } {
    if (this.isProcessingEvent) return { success: false, triggeredCount: 0, message: 'Processing previous trigger' };

    const match = cricketEngine.getMatch(matchId);
    if (!match) return { success: false, triggeredCount: 0, message: 'Match not found' };

    const { profile, source } = this.resolveActiveProfileForMatch(matchId);
    if (!profile || profile.status !== 'ACTIVE') {
      return { success: false, triggeredCount: 0, message: 'No active profile for match' };
    }

    const steps = this.getSequences(profile.profileId, triggerType).filter((s) => s.enabled);
    if (steps.length === 0) {
      return { success: false, triggeredCount: 0, message: `No enabled steps for ${triggerType}` };
    }

    this.isProcessingEvent = true;

    try {
      steps.forEach((step, idx) => {
        try {
          this.executeSequenceStep(match, profile, step, idx, extraEventData);
        } catch (stepErr: any) {
          console.warn(`[AutoGraphics] Step execution error on ${step.graphicType}:`, stepErr);
          this.recordAudit({
            event: triggerType,
            tournamentId: match.tournamentId || 'unknown',
            tournamentName: match.tournamentName || 'Tournament',
            matchId: match.id,
            matchTitle: match.matchTitle,
            graphicType: step.graphicType,
            graphicTitle: step.title || step.graphicType,
            photoStatus: 'NOT_APPLICABLE',
            status: 'FAILED',
            priority: typeof step.priority === 'number' ? step.priority : GRAPHIC_PRIORITY_VALUES[step.priority] || 500,
            error: stepErr?.message || 'Execution failed',
            recoveryAction: 'Skipped to next sequence item',
          });
        }
      });

      return {
        success: true,
        triggeredCount: steps.length,
        message: `✓ Triggered ${steps.length} auto graphics for ${triggerType} from profile "${profile.name}" (${source})`,
      };
    } finally {
      this.isProcessingEvent = false;
    }
  }

  /**
   * SECTION 9 & SECTION 7: DYNAMIC PAYLOAD RESOLUTION
   * Resolves graphic payload with actual tournament statistics and verified player photos.
   * Scoped strictly: Tournament A ≠ Tournament B, Team A ≠ Team B.
   */
  public buildGraphicPayload(
    matchId: string,
    step: AutoGraphicsSequence,
    extraEventData?: any
  ): {
    graphicData: Record<string, any>;
    resolvedPlayerName?: string;
    resolvedTournamentRuns?: number;
    resolvedTournamentWickets?: number;
    photoStatus: AutoGraphicsAuditEntry['photoStatus'];
    photoUrl?: string;
  } {
    const match = cricketEngine.getMatch(matchId);
    const tournamentId = match?.tournamentId || 'tourn_default';
    const tournamentName = match?.tournamentName || 'Tournament';

    let graphicData: Record<string, any> = {
      tournamentId,
      tournamentName,
      sequenceId: step.sequenceId,
      triggerType: step.triggerType,
      ...step.dataConfig,
      ...extraEventData,
    };

    let resolvedPlayerName: string | undefined;
    let resolvedTournamentRuns: number | undefined;
    let resolvedTournamentWickets: number | undefined;
    let photoStatus: AutoGraphicsAuditEntry['photoStatus'] = 'NOT_APPLICABLE';
    let photoUrl: string | undefined;

    try {
      // 1. TOP 2 BATTERS
      if (
        step.graphicType === 'TOURNAMENT_TOP_2_BATTERS' ||
        (step.graphicType as string) === 'TOURNAMENT_TOP_BATTERS' ||
        step.graphicType === 'TOURNAMENT_TOP_SCORER'
      ) {
        const teamContext = step.dataConfig?.teamContext || 'batting';
        const performers = tournamentTopPerformerResolver.resolveTournamentPerformers({
          matchId,
          teamRole: teamContext,
        });

        const p1 = performers.top2Batters[0];
        resolvedPlayerName = p1?.playerName;
        resolvedTournamentRuns = p1?.battingRuns;
        photoUrl = p1?.profilePhoto;
        photoStatus =
          p1?.normalizedPhoto?.imageSource === 'universal_upload'
            ? 'RESOLVED_UNIVERSAL_UPLOAD'
            : p1?.normalizedPhoto?.imageSource === 'player_profile'
            ? 'RESOLVED_PROFILE'
            : p1?.normalizedPhoto?.imageSource === 'board_registry'
            ? 'RESOLVED_BOARD'
            : 'FALLBACK_SILHOUETTE';

        graphicData = {
          ...graphicData,
          tournamentId: performers.tournamentId,
          tournamentName: performers.tournamentName,
          teamId: performers.teamId,
          teamName: performers.teamName,
          teamLogo: performers.teamLogo,
          batters: performers.top2Batters,
          top2Batters: performers.top2Batters,
          performerType: 'batters',
        };
      }
      // 2. TOP 2 BOWLERS
      else if (
        step.graphicType === 'TOURNAMENT_TOP_2_BOWLERS' ||
        (step.graphicType as string) === 'TOURNAMENT_TOP_BOWLERS' ||
        step.graphicType === 'TOURNAMENT_TOP_WICKET_TAKER'
      ) {
        const teamContext = step.dataConfig?.teamContext || 'bowling';
        const performers = tournamentTopPerformerResolver.resolveTournamentPerformers({
          matchId,
          teamRole: teamContext,
        });

        const b1 = performers.top2Bowlers[0];
        resolvedPlayerName = b1?.playerName;
        resolvedTournamentWickets = b1?.wickets;
        photoUrl = b1?.profilePhoto;
        photoStatus =
          b1?.normalizedPhoto?.imageSource === 'universal_upload'
            ? 'RESOLVED_UNIVERSAL_UPLOAD'
            : b1?.normalizedPhoto?.imageSource === 'player_profile'
            ? 'RESOLVED_PROFILE'
            : b1?.normalizedPhoto?.imageSource === 'board_registry'
            ? 'RESOLVED_BOARD'
            : 'FALLBACK_SILHOUETTE';

        graphicData = {
          ...graphicData,
          tournamentId: performers.tournamentId,
          tournamentName: performers.tournamentName,
          teamId: performers.teamId,
          teamName: performers.teamName,
          teamLogo: performers.teamLogo,
          bowlers: performers.top2Bowlers,
          top2Bowlers: performers.top2Bowlers,
          performerType: 'bowlers',
        };
      }
      // 3. BATTER MILESTONES (50 / 100)
      else if (step.graphicType === 'BATTER_50' || step.graphicType === 'BATTER_100') {
        const matchState = broadcastService.getBroadcastState(matchId);
        const striker = matchState?.striker;
        if (striker) {
          resolvedPlayerName = striker.name;
          const resolvedPhoto = PlayerImageResolver.resolve(striker.id, { name: striker.name });
          photoUrl = resolvedPhoto.imageUrl;
          photoStatus = resolvedPhoto.exists ? 'RESOLVED_PROFILE' : 'FALLBACK_SILHOUETTE';
          graphicData = {
            ...graphicData,
            playerName: striker.name,
            runs: striker.runs,
            balls: striker.balls,
            fours: striker.fours,
            sixes: striker.sixes,
            photoUrl: resolvedPhoto.imageUrl,
          };
        }
      }
      // 4. OVER SUMMARY
      else if (step.graphicType === 'OVER_SUMMARY') {
        const matchState = broadcastService.getBroadcastState(matchId);
        graphicData = {
          ...graphicData,
          overs: matchState?.overs || '0.0',
          runs: matchState?.runs || 0,
          wickets: matchState?.wickets || 0,
          currentRunRate: matchState?.currentRunRate || '0.00',
          recentDeliveries: matchState?.currentOverBalls || [],
        };
      }
      // 5. SCORECARDS (Full Animated, Batting, Bowling, Innings Break)
      else if (
        step.graphicType === 'FULL_SCORECARD' ||
        step.graphicType === 'BATTING_SCORECARD' ||
        step.graphicType === 'BOWLING_SCORECARD' ||
        step.graphicType === 'INNINGS_BREAK' ||
        step.graphicType === 'INNINGS_SUMMARY'
      ) {
        const matchState = broadcastService.getBroadcastState(matchId);
        const scorecard = buildMatchScorecardData(matchId, matchState);
        graphicData = {
          ...graphicData,
          scorecard,
          inningsNumber: scorecard.inningsNumber,
          flipPhaseSeconds: 10,
          striker: matchState?.striker,
          nonStriker: matchState?.nonStriker,
          currentBowler: matchState?.bowler,
          scoreSummary: `${scorecard.battingTeamShort} ${scorecard.totalRuns}/${scorecard.wickets} (${scorecard.overs})`,
        };
      }
    } catch (err) {
      console.warn(`[AutoGraphics] Payload resolution fallback for ${step.graphicType}:`, err);
    }

    return {
      graphicData,
      resolvedPlayerName,
      resolvedTournamentRuns,
      resolvedTournamentWickets,
      photoStatus,
      photoUrl,
    };
  }

  /**
   * SECTION 7: LIVE PREVIEW
   * Previews any sequence step with actual tournament data, actual player photos, and identical payload.
   */
  public previewStep(
    matchId: string,
    step: AutoGraphicsSequence
  ): {
    previewItem: any;
    resolvedPlayerName?: string;
    photoStatus: AutoGraphicsAuditEntry['photoStatus'];
  } {
    const { graphicData, resolvedPlayerName, photoStatus } = this.buildGraphicPayload(matchId, step);
    const match = cricketEngine.getMatch(matchId);
    const tournamentName = match?.tournamentName || 'Championship Tournament';

    const previewItem = {
      id: `preview_${step.sequenceId}`,
      type: step.graphicType,
      title: step.title || step.graphicType.replace(/_/g, ' '),
      subtitle: step.subtitle || tournamentName,
      category: 'ALL' as const,
      durationSeconds: step.duration,
      status: 'QUEUED' as const,
      createdAt: Date.now(),
      data: graphicData,
    };

    broadcastService.setPreviewGraphic(matchId, previewItem);

    return {
      previewItem,
      resolvedPlayerName,
      photoStatus,
    };
  }

  /**
   * Executes a single sequence step, resolving dynamic stats and photos.
   */
  private executeSequenceStep(
    match: CricketMatch,
    profile: AutoGraphicsProfile,
    step: AutoGraphicsSequence,
    orderIndex: number,
    extraEventData?: any
  ): void {
    const matchId = match.id;
    const tournamentId = match.tournamentId || profile.tournamentId;
    const tournamentName = match.tournamentName || profile.tournamentName || 'Tournament';

    const {
      graphicData,
      resolvedPlayerName,
      resolvedTournamentRuns,
      resolvedTournamentWickets,
      photoStatus,
      photoUrl,
    } = this.buildGraphicPayload(matchId, step, extraEventData);

    // SECTION 5: PRIORITY SYSTEM
    const numericPriority =
      typeof step.priority === 'number'
        ? step.priority
        : GRAPHIC_PRIORITY_VALUES[step.priority as GraphicPriorityLevel] || 500;

    const currentActive = broadcastService.getActiveGraphic(matchId);

    // If step is order #1 and has CRITICAL priority or queue is empty, take live immediately!
    const shouldTakeLiveImmediately =
      orderIndex === 0 &&
      (!currentActive || numericPriority > (currentActive.priority || 500) || currentActive.type.startsWith('SCOREBUG'));

    if (shouldTakeLiveImmediately) {
      broadcastService.setActiveGraphic(matchId, {
        type: step.graphicType,
        title: step.title || step.graphicType,
        subtitle: step.subtitle || tournamentName,
        durationSeconds: step.duration,
        priority: numericPriority,
        data: graphicData,
      });

      this.recordAudit({
        event: step.triggerType,
        tournamentId,
        tournamentName,
        matchId,
        matchTitle: match.matchTitle,
        graphicType: step.graphicType,
        graphicTitle: step.title || step.graphicType,
        playerName: resolvedPlayerName,
        tournamentRuns: resolvedTournamentRuns,
        tournamentWickets: resolvedTournamentWickets,
        photoStatus,
        photoUrl,
        status: 'PLAYED',
        priority: numericPriority,
      });
    } else {
      // Add to broadcast staging queue
      broadcastService.addToQueue(matchId, {
        type: step.graphicType,
        title: step.title || step.graphicType,
        subtitle: step.subtitle || tournamentName,
        durationSeconds: step.duration,
        category: 'ALL',
        data: graphicData,
      });

      this.recordAudit({
        event: step.triggerType,
        tournamentId,
        tournamentName,
        matchId,
        matchTitle: match.matchTitle,
        graphicType: step.graphicType,
        graphicTitle: step.title || step.graphicType,
        playerName: resolvedPlayerName,
        tournamentRuns: resolvedTournamentRuns,
        tournamentWickets: resolvedTournamentWickets,
        photoStatus,
        photoUrl,
        status: 'QUEUED',
        priority: numericPriority,
      });
    }
  }

  // ==========================================================================
  // SECTION 12: AUDIT LOG SYSTEM
  // ==========================================================================
  public recordAudit(entry: Omit<AutoGraphicsAuditEntry, 'id' | 'timestamp'>): void {
    const newEntry: AutoGraphicsAuditEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      ...entry,
    };
    this.auditLog.unshift(newEntry);
    if (this.auditLog.length > 300) {
      this.auditLog = this.auditLog.slice(0, 300);
    }
    this.saveToStorage();
    this.notifyListeners();
  }

  public getAuditLog(matchId?: string, tournamentId?: string): AutoGraphicsAuditEntry[] {
    let list = this.auditLog;
    if (matchId) {
      list = list.filter((a) => a.matchId === matchId || a.matchId === 'ALL_MATCHES');
    }
    if (tournamentId) {
      list = list.filter((a) => a.tournamentId === tournamentId);
    }
    return list;
  }

  public clearAuditLog(): void {
    this.auditLog = [];
    this.saveToStorage();
    this.notifyListeners();
  }

  // ==========================================================================
  // LISTENERS & REACT SUBSCRIPTIONS
  // ==========================================================================
  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.warn('Listener error in AutoGraphicsService:', e);
      }
    });
  }
}

export const autoGraphicsService = AutoGraphicsService.getInstance();
