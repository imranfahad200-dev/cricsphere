import {
  Tournament,
  TournamentFormulaId,
  KnockoutStageName,
  TournamentPool,
  CrossPoolPairing,
  TournamentAuditLog,
  PoolQualifierRule,
  CricketMatch,
  TournamentTeam,
  UserAccount,
} from '../types';

export interface FormulaDefinition {
  id: TournamentFormulaId;
  name: string;
  shortTitle: string;
  description: string;
  stages: KnockoutStageName[];
  firstKnockoutStage: KnockoutStageName;
  recommendedPools: string;
  totalKnockoutTeams: number;
}

export const TOURNAMENT_FORMULAS: Record<TournamentFormulaId, FormulaDefinition> = {
  FORMULA_1_PRE_QF: {
    id: 'FORMULA_1_PRE_QF',
    name: 'Formula 1: Pre-Quarter Finals Pathway',
    shortTitle: 'Pool → Pre-QF → QF → SF → Final',
    description: 'Pool Stage → Pre-Quarter Finals (Round of 16) → Quarter Finals → Semi Finals → Grand Final',
    stages: ['Pre-Quarter Final', 'Quarter Final', 'Semi Final', 'Final'],
    firstKnockoutStage: 'Pre-Quarter Final',
    recommendedPools: 'Recommended for 16–32 teams (e.g. 4 pools × 6-8 teams or 6-8 pools × 4 teams)',
    totalKnockoutTeams: 16,
  },
  FORMULA_2_QF: {
    id: 'FORMULA_2_QF',
    name: 'Formula 2: Quarter Finals Pathway',
    shortTitle: 'Pool → QF → SF → Final',
    description: 'Pool Stage → Quarter Finals (Top 8) → Semi Finals → Grand Final',
    stages: ['Quarter Final', 'Semi Final', 'Final'],
    firstKnockoutStage: 'Quarter Final',
    recommendedPools: 'Recommended for 8–24 teams (e.g. 4 pools × 3-6 teams, top 2 advance)',
    totalKnockoutTeams: 8,
  },
  FORMULA_3_SF: {
    id: 'FORMULA_3_SF',
    name: 'Formula 3: Semi Finals Pathway',
    shortTitle: 'Pool → SF → Final',
    description: 'Pool Stage → Semi Finals (Top 4) → Grand Final',
    stages: ['Semi Final', 'Final'],
    firstKnockoutStage: 'Semi Final',
    recommendedPools: 'Recommended for 6–12 teams (e.g. 2 pools × 4-6 teams, top 2 advance)',
    totalKnockoutTeams: 4,
  },
};

export class TournamentFormulaService {
  /**
   * Get all formula definitions
   */
  public getAllFormulas(): FormulaDefinition[] {
    return Object.values(TOURNAMENT_FORMULAS);
  }

  /**
   * Quick pool structure validation
   */
  public validatePoolStructure(pools: TournamentPool[], allTeamIds?: string[]): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!pools || pools.length < 2) {
      errors.push('At least 2 pools are required for pool and knockout competition.');
      return { isValid: false, errors };
    }
    const names = new Set<string>();
    pools.forEach((p, idx) => {
      const pName = p.name?.trim();
      if (!pName) {
        errors.push(`Pool #${idx + 1} has an empty name.`);
      } else if (names.has(pName.toLowerCase())) {
        errors.push(`Duplicate pool name "${pName}". Each pool must have a unique identifier.`);
      } else {
        names.add(pName.toLowerCase());
      }
      if (!p.teamIds || p.teamIds.length < 2) {
        errors.push(`Pool "${pName || `#${idx + 1}`}" requires at least 2 teams to play pool matches.`);
      }
    });

    if (allTeamIds && allTeamIds.length > 0) {
      const poolAssigned = new Set<string>();
      pools.forEach((p) => {
        p.teamIds.forEach((tId) => {
          if (poolAssigned.has(tId)) {
            errors.push(`Team ID "${tId}" is assigned to multiple pools.`);
          }
          poolAssigned.add(tId);
        });
      });
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validate qualification rules against target formula bracket size
   */
  public validateQualificationRules(
    pools: TournamentPool[],
    formulaId: TournamentFormulaId
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const formula = this.getFormula(formulaId);
    let totalQualifiers = 0;
    pools.forEach((p) => {
      totalQualifiers += (p.qualifiersCount || p.qualifierRules?.length || p.qualificationRule?.qualifyingSpots || 2);
    });

    if (totalQualifiers !== formula.totalKnockoutTeams) {
      errors.push(
        `Total qualifying teams (${totalQualifiers}) does not match the bracket requirement for ${formula.name} (${formula.totalKnockoutTeams} teams needed).`
      );
    }
    return { isValid: errors.length === 0, errors };
  }
  /**
   * Get formula definition
   */
  public getFormula(formulaId?: TournamentFormulaId): FormulaDefinition {
    if (formulaId && TOURNAMENT_FORMULAS[formulaId]) {
      return TOURNAMENT_FORMULAS[formulaId];
    }
    return TOURNAMENT_FORMULAS.FORMULA_2_QF;
  }

  /**
   * Generates default pool names and distribution for N teams
   */
  public generateDefaultPools(
    teams: (TournamentTeam | string)[],
    arg2?: number | TournamentFormulaId,
    arg3?: number
  ): TournamentPool[] {
    let poolCount = 4;
    let formulaId: TournamentFormulaId | undefined;

    if (typeof arg2 === 'number') {
      poolCount = arg2;
    } else if (typeof arg2 === 'string') {
      formulaId = arg2 as TournamentFormulaId;
      if (typeof arg3 === 'number') {
        poolCount = arg3;
      }
    }

    const poolLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
    const count = Math.max(2, Math.min(poolCount, poolLetters.length));
    const pools: TournamentPool[] = [];

    for (let i = 0; i < count; i++) {
      pools.push({
        id: `pool-${poolLetters[i].toLowerCase()}-${Date.now() + i}`,
        name: `Pool ${poolLetters[i]}`,
        teamIds: [],
        qualifiersCount: 2,
        qualificationRule: { qualifyingSpots: 2 },
      });
    }

    // Distribute teams snake-draft or round-robin style
    teams.forEach((t, idx) => {
      const teamId = typeof t === 'string' ? t : t.id;
      const poolIndex = idx % count;
      pools[poolIndex].teamIds.push(teamId);
    });

    if (formulaId) {
      return this.generateDefaultQualifierRules(pools, formulaId);
    }
    return pools;
  }

  /**
   * Generate default qualification rules for pools based on formula and pool count
   */
  public generateDefaultQualifierRules(
    pools: TournamentPool[],
    formulaId: TournamentFormulaId
  ): TournamentPool[] {
    const formula = this.getFormula(formulaId);
    const destStage = formula.firstKnockoutStage;

    return pools.map((pool, pIdx) => {
      const poolLetter = pool.name.replace(/[^A-Za-z0-9]/g, '').slice(-1).toUpperCase() || String.fromCharCode(65 + pIdx);
      const count = pool.qualifiersCount || 2;
      const rules: PoolQualifierRule[] = [];

      for (let r = 1; r <= count; r++) {
        rules.push({
          rank: r,
          destinationStage: destStage,
          slotCode: `${poolLetter}${r}`, // e.g. A1, A2
        });
      }

      return {
        ...pool,
        qualifierRules: rules,
      };
    });
  }

  /**
   * Generate default Cross-Pool Pairings based on pools and formula
   * Example for 4 pools (Formula 2 QF):
   * QF1: A1 vs C2 -> SF1 Slot A
   * QF2: B1 vs D2 -> SF1 Slot B
   * QF3: C1 vs A2 -> SF2 Slot A
   * QF4: D1 vs B2 -> SF2 Slot B
   * SF1: Winner QF1 vs Winner QF2 -> Final Slot A
   * SF2: Winner QF3 vs Winner QF4 -> Final Slot B
   * Final: Winner SF1 vs Winner SF2
   */
  public generateDefaultCrossPoolPairings(
    pools: TournamentPool[],
    formulaId: TournamentFormulaId
  ): CrossPoolPairing[] {
    const formula = this.getFormula(formulaId);
    const pairings: CrossPoolPairing[] = [];

    // Ensure qualifier rules are present
    const poolsWithRules = this.generateDefaultQualifierRules(pools, formulaId);
    const allSlots: { poolId: string; poolName: string; rank: number; code: string }[] = [];

    poolsWithRules.forEach((p) => {
      (p.qualifierRules || []).forEach((r) => {
        allSlots.push({
          poolId: p.id,
          poolName: p.name,
          rank: r.rank,
          code: r.slotCode,
        });
      });
    });

    if (formulaId === 'FORMULA_3_SF') {
      // 2 Semi-Finals -> 1 Final
      // SF 1: Slot 1 vs Slot 4 (e.g. A1 vs B2)
      // SF 2: Slot 3 vs Slot 2 (e.g. B1 vs A2)
      const slotA1 = allSlots.find((s) => s.code === 'A1') || allSlots[0] || { poolId: 'p1', poolName: 'Pool A', rank: 1, code: 'A1' };
      const slotB2 = allSlots.find((s) => s.code === 'B2') || allSlots[3] || { poolId: 'p2', poolName: 'Pool B', rank: 2, code: 'B2' };
      const slotB1 = allSlots.find((s) => s.code === 'B1') || allSlots[2] || { poolId: 'p2', poolName: 'Pool B', rank: 1, code: 'B1' };
      const slotA2 = allSlots.find((s) => s.code === 'A2') || allSlots[1] || { poolId: 'p1', poolName: 'Pool A', rank: 2, code: 'A2' };

      pairings.push({
        id: `pairing-sf-1-${Date.now()}`,
        stage: 'Semi Final',
        matchNumber: 1,
        matchTitle: 'Semi-Final 1',
        slotA: { type: 'pool_rank', ...slotA1 },
        slotB: { type: 'pool_rank', ...slotB2 },
        winnerAdvancesTo: { stage: 'Final', matchNumber: 1, slot: 'teamA' },
      });

      pairings.push({
        id: `pairing-sf-2-${Date.now() + 1}`,
        stage: 'Semi Final',
        matchNumber: 2,
        matchTitle: 'Semi-Final 2',
        slotA: { type: 'pool_rank', ...slotB1 },
        slotB: { type: 'pool_rank', ...slotA2 },
        winnerAdvancesTo: { stage: 'Final', matchNumber: 1, slot: 'teamB' },
      });

      pairings.push({
        id: `pairing-final-${Date.now() + 2}`,
        stage: 'Final',
        matchNumber: 1,
        matchTitle: 'Grand Final',
        slotA: { type: 'knockout_winner', code: 'Winner SF 1' },
        slotB: { type: 'knockout_winner', code: 'Winner SF 2' },
      });

      return pairings;
    }

    if (formulaId === 'FORMULA_2_QF') {
      // 4 Quarter Finals -> 2 Semi Finals -> 1 Final
      // Standard cross pairings:
      // QF1: A1 vs C2 (or B2 if only 2 pools)
      // QF2: B1 vs D2 (or A2)
      // QF3: C1 vs A2
      // QF4: D1 vs B2
      const poolLetters = pools.map((p, idx) => p.name.replace(/[^A-Za-z0-9]/g, '').slice(-1).toUpperCase() || String.fromCharCode(65 + idx));
      const getSlot = (code: string, fallbackIdx: number) => {
        return allSlots.find((s) => s.code === code) || allSlots[fallbackIdx] || { poolId: `p-${fallbackIdx}`, poolName: 'Pool', rank: 1, code };
      };

      const qfConfigs = [
        { num: 1, a: `${poolLetters[0] || 'A'}1`, b: `${poolLetters[2] || poolLetters[1] || 'B'}2`, advSf: 1, advSlot: 'teamA' as const },
        { num: 2, a: `${poolLetters[1] || 'B'}1`, b: `${poolLetters[3] || poolLetters[0] || 'A'}2`, advSf: 1, advSlot: 'teamB' as const },
        { num: 3, a: `${poolLetters[2] || poolLetters[0] || 'A'}1`, b: `${poolLetters[0] || 'A'}2`, advSf: 2, advSlot: 'teamA' as const },
        { num: 4, a: `${poolLetters[3] || poolLetters[1] || 'B'}1`, b: `${poolLetters[1] || 'B'}2`, advSf: 2, advSlot: 'teamB' as const },
      ];

      qfConfigs.forEach((cfg, idx) => {
        pairings.push({
          id: `pairing-qf-${cfg.num}-${Date.now() + idx}`,
          stage: 'Quarter Final',
          matchNumber: cfg.num,
          matchTitle: `Quarter-Final ${cfg.num}`,
          slotA: { type: 'pool_rank', ...getSlot(cfg.a, idx * 2) },
          slotB: { type: 'pool_rank', ...getSlot(cfg.b, idx * 2 + 1) },
          winnerAdvancesTo: { stage: 'Semi Final', matchNumber: cfg.advSf, slot: cfg.advSlot },
        });
      });

      // SFs
      pairings.push({
        id: `pairing-sf-1-${Date.now() + 10}`,
        stage: 'Semi Final',
        matchNumber: 1,
        matchTitle: 'Semi-Final 1',
        slotA: { type: 'knockout_winner', code: 'Winner QF 1' },
        slotB: { type: 'knockout_winner', code: 'Winner QF 2' },
        winnerAdvancesTo: { stage: 'Final', matchNumber: 1, slot: 'teamA' },
      });

      pairings.push({
        id: `pairing-sf-2-${Date.now() + 11}`,
        stage: 'Semi Final',
        matchNumber: 2,
        matchTitle: 'Semi-Final 2',
        slotA: { type: 'knockout_winner', code: 'Winner QF 3' },
        slotB: { type: 'knockout_winner', code: 'Winner QF 4' },
        winnerAdvancesTo: { stage: 'Final', matchNumber: 1, slot: 'teamB' },
      });

      // Final
      pairings.push({
        id: `pairing-final-${Date.now() + 12}`,
        stage: 'Final',
        matchNumber: 1,
        matchTitle: 'Grand Final',
        slotA: { type: 'knockout_winner', code: 'Winner SF 1' },
        slotB: { type: 'knockout_winner', code: 'Winner SF 2' },
      });

      return pairings;
    }

    if (formulaId === 'FORMULA_1_PRE_QF') {
      // 8 Pre-QFs -> 4 QFs -> 2 SFs -> 1 Final
      for (let i = 1; i <= 8; i++) {
        const slotA = allSlots[i - 1] || { poolId: `p-${i}`, poolName: `Pool ${i}`, rank: 1, code: `PQ-A${i}` };
        const slotB = allSlots[16 - i] || { poolId: `p-${16 - i}`, poolName: `Pool ${16 - i}`, rank: 2, code: `PQ-B${i}` };
        const qfNum = Math.ceil(i / 2);
        const qfSlot = i % 2 === 1 ? ('teamA' as const) : ('teamB' as const);

        pairings.push({
          id: `pairing-pqf-${i}-${Date.now() + i}`,
          stage: 'Pre-Quarter Final',
          matchNumber: i,
          matchTitle: `Pre-Quarter Final ${i}`,
          slotA: { type: 'pool_rank', ...slotA },
          slotB: { type: 'pool_rank', ...slotB },
          winnerAdvancesTo: { stage: 'Quarter Final', matchNumber: qfNum, slot: qfSlot },
        });
      }

      // 4 QFs
      for (let q = 1; q <= 4; q++) {
        const sfNum = Math.ceil(q / 2);
        const sfSlot = q % 2 === 1 ? ('teamA' as const) : ('teamB' as const);
        pairings.push({
          id: `pairing-qf-${q}-${Date.now() + 20 + q}`,
          stage: 'Quarter Final',
          matchNumber: q,
          matchTitle: `Quarter-Final ${q}`,
          slotA: { type: 'knockout_winner', code: `Winner Pre-QF ${q * 2 - 1}` },
          slotB: { type: 'knockout_winner', code: `Winner Pre-QF ${q * 2}` },
          winnerAdvancesTo: { stage: 'Semi Final', matchNumber: sfNum, slot: sfSlot },
        });
      }

      // 2 SFs
      pairings.push({
        id: `pairing-sf-1-${Date.now() + 30}`,
        stage: 'Semi Final',
        matchNumber: 1,
        matchTitle: 'Semi-Final 1',
        slotA: { type: 'knockout_winner', code: 'Winner QF 1' },
        slotB: { type: 'knockout_winner', code: 'Winner QF 2' },
        winnerAdvancesTo: { stage: 'Final', matchNumber: 1, slot: 'teamA' },
      });

      pairings.push({
        id: `pairing-sf-2-${Date.now() + 31}`,
        stage: 'Semi Final',
        matchNumber: 2,
        matchTitle: 'Semi-Final 2',
        slotA: { type: 'knockout_winner', code: 'Winner QF 3' },
        slotB: { type: 'knockout_winner', code: 'Winner QF 4' },
        winnerAdvancesTo: { stage: 'Final', matchNumber: 1, slot: 'teamB' },
      });

      // Final
      pairings.push({
        id: `pairing-final-${Date.now() + 32}`,
        stage: 'Final',
        matchNumber: 1,
        matchTitle: 'Grand Final',
        slotA: { type: 'knockout_winner', code: 'Winner SF 1' },
        slotB: { type: 'knockout_winner', code: 'Winner SF 2' },
      });

      return pairings;
    }

    return pairings;
  }

  /**
   * Validate entire tournament pool and formula structure
   */
  public validateTournamentStructure(
    tournament: Partial<Tournament>,
    registeredTeams: TournamentTeam[]
  ): { isValid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. Formula is required
    if (!tournament.formulaId || !TOURNAMENT_FORMULAS[tournament.formulaId]) {
      errors.push('Tournament competition formula is required. You must choose Formula 1, 2, or 3 before proceeding.');
    }

    const pools = tournament.pools || [];
    if (pools.length < 2) {
      errors.push('At least 2 pools are required for pool and knockout competition.');
    }

    // Check pool names & team counts
    const assignedTeamIds = new Set<string>();
    const poolNames = new Set<string>();

    pools.forEach((p, idx) => {
      const pName = p.name.trim();
      if (!pName) {
        errors.push(`Pool #${idx + 1} has an empty name.`);
      } else if (poolNames.has(pName.toLowerCase())) {
        errors.push(`Duplicate pool name "${pName}". Each pool must have a unique identifier.`);
      } else {
        poolNames.add(pName.toLowerCase());
      }

      if (!p.teamIds || p.teamIds.length === 0) {
        errors.push(`Pool "${p.name || `#${idx + 1}`}" has no assigned teams. Each pool must have at least 2 teams.`);
      } else if (p.teamIds.length === 1) {
        warnings.push(`Pool "${p.name}" has only 1 team. Meaningful pool matches require at least 2 teams.`);
      }

      // Check for duplicates across pools
      p.teamIds.forEach((tId) => {
        if (assignedTeamIds.has(tId)) {
          const team = registeredTeams.find((t) => t.id === tId);
          errors.push(`Team "${team?.name || tId}" is assigned to multiple pools! A team can only belong to one pool.`);
        }
        assignedTeamIds.add(tId);
      });
    });

    // Check if any registered tournament teams are unassigned
    const registeredIds = tournament.teamIds || [];
    const unassignedCount = registeredIds.filter((id) => !assignedTeamIds.has(id)).length;
    if (unassignedCount > 0) {
      warnings.push(`${unassignedCount} registered team(s) have not yet been assigned to any pool.`);
    }

    // Check cross-pool pairings
    const pairings = tournament.crossPoolPairings || [];
    if (pairings.length === 0) {
      warnings.push('Cross-pool knockout pairings have not been built yet. You can auto-generate or customize pairings.');
    } else {
      // Validate pairings for empty slots
      pairings.forEach((pairing) => {
        if (!pairing.slotA?.code) {
          errors.push(`${pairing.matchTitle}: Slot A is missing a qualified pool code or winner link.`);
        }
        if (!pairing.slotB?.code) {
          errors.push(`${pairing.matchTitle}: Slot B is missing a qualified pool code or winner link.`);
        }
        if (pairing.slotA?.code && pairing.slotB?.code && pairing.slotA.code === pairing.slotB.code) {
          errors.push(`${pairing.matchTitle}: Slot A and Slot B both point to the same code (${pairing.slotA.code}).`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Checks whether the tournament competition structure is locked
   */
  public checkLockStatus(
    tournament: Tournament,
    matches: CricketMatch[],
    currentUser?: UserAccount | null
  ): {
    isLocked: boolean;
    hasFixtures: boolean;
    lockReason?: string;
    canAdminOverride: boolean;
    stageStatus: 'pre_fixtures' | 'fixtures_scheduled' | 'tournament_in_progress' | 'completed';
  } {
    const tournMatches = matches.filter((m) => m.tournamentId === tournament.id);
    const hasFixtures = tournMatches.length > 0;
    const hasStarted = tournMatches.some(
      (m) => m.status === 'Live' || m.status === 'Innings Break' || m.status === 'Completed'
    );
    const allCompleted = hasFixtures && tournMatches.every((m) => m.status === 'Completed' || m.status === 'Abandoned');

    const canAdminOverride = currentUser
      ? currentUser.isAppAdmin === true || currentUser.role === 'admin' || currentUser.role === 'super_admin'
      : false;

    if (allCompleted) {
      return {
        isLocked: true,
        hasFixtures,
        lockReason: 'Tournament is completed. Competition structure is permanently archived.',
        canAdminOverride,
        stageStatus: 'completed',
      };
    }

    if (hasStarted || tournament.isFormulaLocked) {
      return {
        isLocked: true,
        hasFixtures,
        lockReason:
          tournament.lockReason ||
          'Matches have already commenced. The competition formula, pool allocation, and qualification rules are locked to protect tournament integrity.',
        canAdminOverride,
        stageStatus: 'tournament_in_progress',
      };
    }

    if (hasFixtures) {
      return {
        isLocked: false,
        hasFixtures,
        lockReason:
          'Fixtures have already been generated. Altering pools or formulas will invalidate existing schedule links.',
        canAdminOverride: true,
        stageStatus: 'fixtures_scheduled',
      };
    }

    return {
      isLocked: false,
      hasFixtures: false,
      canAdminOverride: true,
      stageStatus: 'pre_fixtures',
    };
  }

  /**
   * Create an audit log entry for manual overrides or admin changes
   */
  public createAuditLogEntry(params: {
    tournamentId: string;
    action: TournamentAuditLog['action'];
    user: UserAccount;
    reason: string;
    details?: Record<string, any>;
  }): TournamentAuditLog {
    return {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      tournamentId: params.tournamentId,
      action: params.action,
      userId: params.user.id,
      userName: params.user.name,
      userRole: params.user.role,
      timestamp: new Date().toISOString(),
      reason: params.reason.trim(),
      details: params.details,
    };
  }
}

export const tournamentFormulaService = new TournamentFormulaService();
