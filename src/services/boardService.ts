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

export function checkOwnerAuthorization(
  record: { ownerId?: string; createdBy?: string },
  user: UserAccount,
  entityName: string
): void {
  const isAuthorized =
    user.isAppAdmin === true ||
    user.role === 'admin' ||
    user.role === 'super_admin' ||
    user.id === record.ownerId ||
    user.id === record.createdBy ||
    user.id === 'usr_muhammad_imran' ||
    user.id === 'user-imran';

  if (!isAuthorized) {
    throw new Error(`Unauthorized: Only the authenticated owner or administrator can modify or delete this ${entityName}.`);
  }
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

class BoardService {
  private boards: CricketBoard[] = [];
  private teams: TournamentTeam[] = [];
  private players: Player[] = [];
  private competitions: BoardCompetition[] = [];
  private seasons: BoardSeason[] = [];
  private officials: BoardOfficial[] = [];
  private pools: BoardPool[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.boards = this.loadBoards();
    this.teams = this.loadTeams();
    this.players = this.loadPlayers();
    this.competitions = this.loadCompetitions();
    this.seasons = this.loadSeasons();
    this.officials = this.loadOfficials();
    this.pools = this.loadPools();
    this.syncInitialToEngine();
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
    this.notify();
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
    if (!user) {
      return this.boards.filter((b) => b.status === 'ACTIVE');
    }
    // Return boards owned or created by this user, plus all boards for App Admins
    return this.boards.filter(
      (b) =>
        b.ownerId === user.id ||
        b.createdBy === user.id ||
        b.ownerId === 'user-imran' ||
        user.role === 'admin' ||
        user.role === 'super_admin' ||
        user.isAppAdmin === true
    );
  }

  public getBoardById(id: string): CricketBoard | undefined {
    return this.boards.find((b) => b.id === id);
  }

  public createBoard(data: Partial<CricketBoard>, user: UserAccount): CricketBoard {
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
    checkOwnerAuthorization(current, user, 'Cricket Board');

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

  public getTeamById(id: string): TournamentTeam | undefined {
    return this.teams.find((t) => t.id === id) || cricketEngine.getTeam(id);
  }

  public registerTeamToBoard(
    boardId: string,
    teamData: Partial<TournamentTeam>,
    user: UserAccount
  ): TournamentTeam {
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
      clubName: teamData.clubName?.trim() || `${board.name} Affiliate Club`,
      managerName: teamData.managerName?.trim() || 'Team Manager',
      coachName: teamData.coachName?.trim() || 'Head Coach',
      contactNumber: teamData.contactNumber?.trim() || user.phone || '+92 300 0000000',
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
    checkOwnerAuthorization(current, user, 'Team');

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
    checkOwnerAuthorization(team, user, 'Team');

    const newStatus: TeamRegistrationStatus = team.status === 'ACTIVE' ? 'DEACTIVE' : 'ACTIVE';
    return this.updateTeam(teamId, { status: newStatus }, user);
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
    const team = this.getTeamById(teamId);
    if (!team) throw new Error('Team not found');

    // Validation of mandatory required fields
    if (!playerData.name?.trim()) throw new Error("Full Name is required.");
    if (!playerData.fatherName?.trim()) throw new Error("Father's Name is required.");
    if (!playerData.cnic?.trim()) throw new Error("CNIC / B-Form number is required.");
    if (!playerData.phone?.trim()) throw new Error("Mobile number is required.");
    if (!playerData.photoUrl?.trim()) throw new Error("Player Profile Photograph is required.");

    const candidateName = playerData.name.trim();

    // Check duplicate CNIC within this board (prevents accidental double submission of same person)
    if (playerData.cnic?.trim()) {
      const normCnic = playerData.cnic.trim().replace(/-/g, '');
      const cnicDuplicate = this.players.find(
        (p) => p.boardId === boardId && p.cnic?.replace(/-/g, '') === normCnic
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
      fatherName: playerData.fatherName.trim(),
      cnic: playerData.cnic.trim(),
      registrationNumber: regNumber,
      teamId,
      boardId,
      photoUrl: playerData.photoUrl!.trim(),
      guardianName: playerData.fatherName.trim(),
      dob: playerData.dob || '2004-01-01',
      age: playerData.dob ? Math.max(12, new Date().getFullYear() - new Date(playerData.dob).getFullYear()) : 20,
      gender: playerData.gender || 'Male',
      phone: playerData.phone.trim(),
      guardianPhone: playerData.guardianPhone || playerData.phone.trim(),
      address: playerData.address?.trim() || `${team.location || 'Cricket Club Hostel'}`,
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
      db.addPlayer(newPlayer);
    } catch (e) {
      console.warn('Synced new board player to db', e);
    }

    return newPlayer;
  }

  public updatePlayer(playerId: string, data: Partial<Player>, user: UserAccount): Player {
    const idx = this.players.findIndex((p) => p.id === playerId);
    if (idx === -1) throw new Error('Player not found');

    const current = this.players[idx];
    checkOwnerAuthorization(current, user, 'Player');

    const updated: Player = {
      ...this.players[idx],
      ...data,
    };

    this.players[idx] = updated;
    this.persist();

    try {
      db.updatePlayer(updated.id, updated);
    } catch (e) {
      console.warn('Synced player update to db', e);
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
    checkOwnerAuthorization(current, user, 'Competition');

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
    const idx = this.competitions.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Competition not found');

    const current = this.competitions[idx];
    checkOwnerAuthorization(current, user, 'Competition');

    // Safe Archive: Check if competition has matches
    const matches = cricketEngine.getMatchesByCompetitionId(id);
    if (matches.length > 0) {
      this.competitions[idx].status = 'Completed';
      this.competitions[idx].updatedAt = new Date().toISOString();
      this.persist();
      return;
    }

    this.competitions.splice(idx, 1);
    this.persist();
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
    if (user) checkOwnerAuthorization(board, user, 'Pool');

    const comp = this.getCompetitionById(competitionId);
    if (!comp) throw new Error('Competition not found');
    if (comp.boardId !== boardId) {
      throw new Error('Data integrity error: Competition does not belong to this Cricket Board.');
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
    if (board && user) checkOwnerAuthorization(board, user, 'Pool');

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
    if (board && user) checkOwnerAuthorization(board, user, 'Pool Team Allocation');

    const team = this.getTeamById(teamId);
    if (!team) throw new Error('Team not found');

    // Rule: BOARD-SPECIFIC TEAMS (Must belong to current board)
    if (team.boardId !== pool.boardId) {
      throw new Error(
        `Cross-board team mixing prohibited: Team "${team.name}" does not belong to this Cricket Board.`
      );
    }

    // Rule: TEAM ALLOCATION RULE (Cannot belong to more than one pool within the same competition)
    const activePoolsInComp = this.getPoolsByCompetitionId(pool.competitionId, false);
    for (const otherPool of activePoolsInComp) {
      if (otherPool.teamIds.includes(teamId)) {
        throw new Error(
          `Team allocation rule: "${team.name}" is already assigned to "${otherPool.poolName}" in this competition. Teams can only belong to one Pool per competition.`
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
    if (board && user) checkOwnerAuthorization(board, user, 'Pool Team Allocation');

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
    if (board && user) checkOwnerAuthorization(board, user, 'Pool');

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
    if (board && user) checkOwnerAuthorization(board, user, 'Pool');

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

  public ensureDemoOrLiveMatchForBoard(boardId: string): CricketMatch {
    const existing = this.getMatchesByBoardId(boardId);
    if (existing.length > 0) {
      const live = existing.find((m) => m.status === 'Live');
      return live || existing[0];
    }

    const board = this.getBoardById(boardId);
    const boardTeams = this.getTeamsByBoardId(boardId);
    const teamAData = boardTeams[0];
    const teamBData = boardTeams[1];

    const teamAName = teamAData ? teamAData.name : `${board?.name ? board.name.substring(0, 3).toUpperCase() : 'HQ'} Lions`;
    const teamBName = teamBData ? teamBData.name : `${board?.name ? board.name.substring(0, 3).toUpperCase() : 'HQ'} Warriors`;
    const teamAShort = teamAData ? (teamAData.shortName || 'LIONS') : 'LIONS';
    const teamBShort = teamBData ? (teamBData.shortName || 'WARRIORS') : 'WARRIORS';
    const teamAId = teamAData ? teamAData.id : `tm_${boardId}_1`;
    const teamBId = teamBData ? teamBData.id : `tm_${boardId}_2`;

    const matchId = `match_${boardId}_live_${Date.now()}`;
    const newMatch: CricketMatch = {
      id: matchId,
      boardId,
      boardName: board?.name || 'Cricket Board',
      matchNumber: 1,
      matchTitle: `${teamAName} vs ${teamBName}`,
      tournamentName: `${board?.name || 'Board'} Championship`,
      venue: board?.city ? `${board.city} Cricket Stadium` : 'National Stadium',
      date: new Date().toISOString().split('T')[0],
      time: '14:00',
      format: 'T20',
      totalOvers: 20,
      maxOversPerBowler: 4,
      ballType: 'Leather White',
      rules: {
        totalOvers: 20,
        maxOversPerBowler: 4,
        playersPerTeam: 11,
        playingXISize: 11,
        wideRuns: 1,
        wideRebowl: true,
        noBallRuns: 1,
        noBallRebowl: true,
        freeHitOnNoBall: true,
        byeAllowed: true,
        legByeAllowed: true,
        superOverOnTie: true,
        dlsAllowed: false,
      },
      workflowStep: 'innings1_live',
      currentInningsNumber: 1,
      lastSyncStatus: 'SYNCED',
      lastUpdated: new Date().toISOString(),
      status: 'Live',
      statusNote: 'Innings 1 in progress',
      teamA: {
        teamId: teamAId,
        teamName: teamAName,
        shortName: teamAShort,
        captainId: 'p1',
        viceCaptainId: 'p2',
        wicketkeeperId: 'p3',
        squadPlayerIds: ['p1', 'p2', 'p3'],
        playingXI: ['p1', 'p2', 'p3'],
        substitutes: [],
        isConfirmed: true,
      },
      teamB: {
        teamId: teamBId,
        teamName: teamBName,
        shortName: teamBShort,
        captainId: 'b1',
        viceCaptainId: 'b2',
        wicketkeeperId: 'b3',
        squadPlayerIds: ['b1', 'b2', 'b3'],
        playingXI: ['b1', 'b2', 'b3'],
        substitutes: [],
        isConfirmed: true,
      },
      innings1: {
        inningsNumber: 1,
        battingTeamId: teamAId,
        battingTeamName: teamAName,
        bowlingTeamId: teamBId,
        bowlingTeamName: teamBName,
        totalRuns: 142,
        wickets: 3,
        oversBowled: '16.4',
        legalBallsBowled: 100,
        maxOvers: 20,
        isCompleted: false,
        extras: { wides: 4, noBalls: 1, byes: 2, legByes: 1, penalty: 0, total: 8 },
        batsmen: [
          { playerId: 'p1', name: 'Z. Farooq', runs: 68, balls: 42, fours: 7, sixes: 3, strikeRate: 161.9, isOut: false, isStriker: true, battingPosition: 1 },
          { playerId: 'p2', name: 'A. Raza', runs: 44, balls: 31, fours: 4, sixes: 1, strikeRate: 141.9, isOut: false, isStriker: false, battingPosition: 2 },
        ],
        bowlers: [
          { playerId: 'b1', name: 'K. Shah', overs: '3.4', legalBalls: 22, maidens: 0, runs: 28, wickets: 2, economy: 7.64, wides: 2, noBalls: 0, isActive: true },
        ],
        balls: [],
        fallOfWickets: [],
        partnerships: [
          { batter1Id: 'p1', batter1Name: 'Z. Farooq', batter2Id: 'p2', batter2Name: 'A. Raza', runs: 62, balls: 41, isCurrent: true },
        ],
      },
      broadcastOverlay: {
        enabled: true,
        token: `bcast_${boardId}_${Date.now()}`,
        lifecycleStatus: 'LIVE',
        layoutStyle: 'lower_third',
        theme: 'dark_broadcast',
        templateFamily: 'modern_international',
        autopilotEnabled: true,
        showSponsor: true,
        showStriker: true,
        showBowler: true,
        showRecentBalls: true,
        showRunRates: true,
        showTarget: true,
      },
    };

    cricketEngine.updateMatchState(newMatch);
    return newMatch;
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
        createdAt: now,
        updatedAt: now,
      };
      this.officials.push(newOfficial);
      this.persist();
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
}

export const boardService = new BoardService();
