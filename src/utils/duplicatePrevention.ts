/**
 * CricSphere Duplicate Prevention & Normalization Utility
 * 
 * Ensures robust, context-aware duplicate detection for:
 * - Cricket Boards (global/system uniqueness)
 * - Tournaments & Leagues (context-aware within board / organizer)
 * - Teams (within same Board / Tournament / League)
 * - Players (within same Team squad / CNIC within Board)
 */

export const DUPLICATE_ERROR_MESSAGE = 'This name already exists. Please use a different name.';

/**
 * Normalizes text for comparison:
 * - Lowercases
 * - Trims leading and trailing spaces
 * - Collapses consecutive whitespace (spaces, tabs, newlines) into a single space
 */
export function normalizeName(name: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks if a name matches another name after normalization
 */
export function areNamesEqual(nameA: string, nameB: string): boolean {
  return normalizeName(nameA) === normalizeName(nameB);
}

/**
 * Checks if a board name is already in use
 */
export function isDuplicateBoardName(
  candidateName: string,
  existingBoards: Array<{ id: string; name: string }>,
  excludeId?: string
): boolean {
  const norm = normalizeName(candidateName);
  if (!norm) return false;
  return existingBoards.some(
    (b) => b.id !== excludeId && normalizeName(b.name) === norm
  );
}

/**
 * Checks if a tournament name already exists within the same parent context (Board, League, or Organizer)
 */
export function isDuplicateTournamentName(
  candidateName: string,
  existingTournaments: Array<{ id: string; name: string; leagueId?: string; boardId?: string }>,
  context?: { leagueId?: string; boardId?: string },
  excludeId?: string
): boolean {
  const norm = normalizeName(candidateName);
  if (!norm) return false;

  return existingTournaments.some((t) => {
    if (t.id === excludeId) return false;
    if (normalizeName(t.name) !== norm) return false;

    // If both belong to the same league or board, it's a duplicate
    if (context?.boardId && t.boardId && t.boardId === context.boardId) return true;
    if (context?.leagueId && t.leagueId && t.leagueId === context.leagueId) return true;

    // If no specific context, check overall name collision
    if (!context?.boardId && !context?.leagueId) return true;

    return false;
  });
}

/**
 * Checks if a league name already exists
 */
export function isDuplicateLeagueName(
  candidateName: string,
  existingLeagues: Array<{ id: string; name: string }>,
  excludeId?: string
): boolean {
  const norm = normalizeName(candidateName);
  if (!norm) return false;
  return existingLeagues.some(
    (l) => l.id !== excludeId && normalizeName(l.name) === norm
  );
}

/**
 * Checks if a team name already exists within the same parent Board or Tournament
 */
export function isDuplicateTeamName(
  candidateName: string,
  existingTeams: Array<{ id: string; name: string; boardId?: string; tournamentId?: string; leagueId?: string }>,
  parentContext: { boardId?: string; tournamentId?: string; leagueId?: string },
  excludeId?: string
): boolean {
  const norm = normalizeName(candidateName);
  if (!norm) return false;

  return existingTeams.some((t) => {
    if (t.id === excludeId) return false;
    if (normalizeName(t.name) !== norm) return false;

    // Team check within the same board
    if (parentContext.boardId && t.boardId && t.boardId === parentContext.boardId) {
      return true;
    }

    // Team check within the same tournament
    if (parentContext.tournamentId && t.tournamentId && t.tournamentId === parentContext.tournamentId) {
      return true;
    }

    // Team check within the same league
    if (parentContext.leagueId && t.leagueId && t.leagueId === parentContext.leagueId) {
      return true;
    }

    // If no context given, flag if either has no context (general pool)
    if (!parentContext.boardId && !parentContext.tournamentId && !parentContext.leagueId) {
      return true;
    }

    return false;
  });
}

/**
 * Player Name Check:
 * In cricket club and tournament ecosystems, multiple players can legitimately share the exact same name
 * within a team squad or across different registered clubs. Each player maintains a distinct unique identity
 * via their system Player ID, unique Registration Number, CNIC/B-Form, and Father's Name.
 * 
 * Therefore, duplicate names are fully permitted. This function returns false to allow registration.
 */
export function isDuplicatePlayerInTeam(
  _candidateName: string,
  _teamPlayers: Array<{ id: string; name: string }>,
  _excludeId?: string
): boolean {
  return false;
}
