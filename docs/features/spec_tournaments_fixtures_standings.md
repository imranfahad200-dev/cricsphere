# Feature Design Specification: Tournaments, Leagues, Fixtures & Standings

## 1. Feature Purpose, Scope, and Exclusions
- **Purpose**: Manage the multi-tiered tournament lifecycle, group/pool stage draws, automatic fixture scheduling, and real-time standings tables with official ICC Net Run Rate (NRR) computation.
- **Scope**:
  - Sanctioned Board Tournaments, Open Leagues, and knockout/round-robin competitions.
  - Multi-pool division (Pool A, Pool B, etc.) and cross-pool qualification rules.
  - Fixture scheduling with venue allocation and referee/umpire rosters.
  - Standings table calculations: Played, Won, Lost, Tied, No-Result, Points, and Net Run Rate (NRR).
- **Exclusions**: Live ball scoring execution (delegated to Scoring Engine).

## 2. User Roles and Permission Rules
- `super_admin` / `board_admin` / `organizer`: Full rights to create competitions, generate fixtures, configure points systems, and declare champions.
- `team_manager`: View sanctioned fixtures and squad reporting deadlines.
- `public_viewer`: Real-time viewing of tournament brackets and league standings.

## 3. Screens, Layouts, Components, Controls, States, and User Journeys
- **Screens & Components**:
  - `BoardCompetitionsTab.tsx`: Tournament list and competition management view.
  - `BoardStandingsTable.tsx`: Full league table with columns: Pos, Team, P, W, L, T, NR, Pts, NRR.
  - `BoardPoolsManager.tsx`: Interactive group pool assignment interface.
  - `TournamentDetailModal.tsx`: Comprehensive tournament dossier with fixtures, results, and top performers.
- **User Journey**:
  1. Organizer creates a Tournament and selects participating teams.
  2. Generates automated round-robin or knockout fixture schedules.
  3. As matches complete, points and NRR update reactively on the standings table.

## 4. Inputs, Outputs, Validation, Error States, Empty States, and Loading States
- **Inputs**: Tournament Name, Format (T20, One Day, Multi-Day, T10), Start/End Dates, Participating Teams, Points for Win (default 2), Points for Tie/NR (default 1).
- **Validation**:
  - Teams assigned to a pool must belong to the tournament roster.
  - Pool names must be unique within the same competition.
- **Empty States**: "No Competitions Created Yet" card with 1-click template setup.

## 5. Data Models, Ownership, Persistence, and Migration Requirements
- **Data Model**: `BoardCompetition`, `TournamentTeam`, `BoardPool` in `src/types.ts`.
- **Ownership**: `cricketEngine` and `boardService` maintain synchronized competition records.
- **Persistence**: Persisted to `localStorage` under `cricsphere_board_competitions_v1` and `cricsphere_board_pools_v1`.

## 6. Business Rules and Calculation Formulas
- **Net Run Rate (NRR) Formula (ICC Standard)**:
  $$\text{NRR} = \left(\frac{\text{Total Runs Scored}}{\text{Total Overs Faced}}\right) - \left(\frac{\text{Total Runs Conceded}}{\text{Total Overs Bowled}}\right)$$
  - *All-Out Rule*: If a team is bowled out before completing their allotted overs, the full maximum quota of overs (e.g. 20.0 for T20) is charged for the calculation.
  - *No-Result / Abandoned*: Excluded from NRR calculation.

## 7. APIs, Events, Dependencies, and Integration Contracts
- `cricketEngine.calculateStandings(tournamentId)`: Computes authoritative points and NRR for the tournament.
- `boardService.getCompetitionsByBoardId(boardId)`: Retrieves all board competitions.
- `boardService.createPool(competitionId, poolName, teamIds, user)`: Creates pool division.

## 8. Accuracy Requirements and Measurable Acceptance Criteria
- NRR precision must match ICC official tables to three decimal places (e.g. `+0.425`).
- Points table sorting precedence: Points (descending) ➔ Net Run Rate (descending) ➔ Head-to-Head ➔ Wins.

## 9. Unit, Integration, Regression, and End-to-End Test Cases
- Case 1: All-out team charged full 20.0 overs instead of partial overs.
- Case 2: Abandoned match awards 1 point to each team with zero change to NRR overs.
- Case 3: Win margin correctly calculates points addition.

## 10. Performance, Security, Accessibility, and Failure Handling
- **Performance**: Standings recalculation runs in < 5ms even for large 16-team tournaments.
- **Accessibility**: Semantic table headers (`<th scope="col">`), responsive horizontal scroll for small viewports.

## 11. Upgrade Strategy, Compatibility Requirements, Versioning, and Rollback
- Point schemas allow customization for bonus point formats (e.g., batting/bowling bonus points) without schema changes.
