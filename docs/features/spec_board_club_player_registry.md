# Feature Design Specification: Board, Club, Team & Player Registry

## 1. Feature Purpose, Scope, and Exclusions
- **Purpose**: Manage the authoritative hierarchy of Cricket Boards, affiliated Clubs/Teams, and official Player Squads, ensuring complete identity integrity while allowing common cricket real-world scenarios (such as players with identical names).
- **Scope**:
  - Cricket Board creation and governance.
  - Club and team registration within boards or tournaments.
  - Player registration into team squads with duplicate-name tolerance.
  - Player disambiguation using unique system IDs and club affiliation badges.
  - National identity (CNIC / B-Form) masking and authorized unmasking.
- **Exclusions**: Live match ball scoring (owned by Matches & Scoring domain), video coaching analysis (owned by AI Coaching domain).

## 2. User Roles and Permission Rules
- `super_admin`: Global administrative rights across all boards, teams, and player records.
- `board_admin`: Creation, update, status toggling, and player unmasking for the specific board.
- `club_admin` / `team_manager`: Registration and roster management for their affiliated team squad.
- `scorer` / `public_viewer`: Read-only access to squad rosters, masked CNIC, and public player identities.

## 3. Screens, Layouts, Components, Controls, States, and User Journeys
- **Screens & Components**:
  - `BoardDashboardView.tsx`: Main board portal with tabs for Clubs/Teams, Players, Competitions, Seasons, Officials, Pools, Standings.
  - `RegisterBoardPlayerModal.tsx`: Official player intake modal with photo upload, national ID, parentage, contact info, and playing style.
  - `RegisterBoardTeamModal.tsx`: Club/team registration modal with logo, captain/manager assignments, and home venue.
- **User Journey**:
  1. Board admin navigates to "Clubs & Teams" tab.
  2. Selects a team and clicks "View Squad" or "Register Player".
  3. Enters player details. If player shares a name with another squad member (e.g. "Mohammad Ali"), the form submits successfully.
  4. The player list displays the player with name, unique system ID (`REG-XXXXX`), and club badge.

## 4. Inputs, Outputs, Validation, Error States, Empty States, and Loading States
- **Inputs**: Player Full Name (mandatory), Father's Name (mandatory), DOB (mandatory), CNIC/B-Form (mandatory, validated format), Photo URL (mandatory), Phone (mandatory), Batting Style, Bowling Style, Primary Role.
- **Validation**:
  - Duplicate names are **permitted** both within the same squad and across clubs.
  - CNIC/B-Form must be unique within the same board to prevent double-registration of the exact same person.
- **Empty States**: If no players are registered in a squad, displays an actionable empty card with "Register First Squad Player" CTA.
- **Error States**: Inline field validation alerts with high contrast error messaging.

## 5. Data Models, Ownership, Persistence, and Migration Requirements
- **Data Model**: `Player` entity in `src/types.ts`:
  - `id`: string (immutable, `bply-[timestamp]-[rand]`)
  - `name`: string
  - `fatherName`: string
  - `cnic`: string (format: `XXXXX-XXXXXXX-X`)
  - `registrationNumber`: string (format: `[BOARD]-PLY-[NUM]`)
  - `teamId`: string
  - `boardId`: string
  - `photoUrl`: string
  - `status`: `'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'RETIRED'`
- **Ownership**: `boardService` owns the master player array.
- **Persistence**: Persisted to `localStorage` under `cricsphere_board_players_v1` and synced into Academy DB `db.state.players`.

## 6. Business Rules and Calculation Formulas
- **Age Calculation**: `Math.max(12, currentYear - birthYear)` based on verified DOB.
- **National ID Masking Formula**:
  - If formatted `12345-1234567-1`, masks to `12345-*******-1`.
  - Unmasking requires `user.role === 'admin' || user.role === 'super_admin'`.

## 7. APIs, Events, Dependencies, and Integration Contracts
- `boardService.registerPlayerToTeam(teamId, boardId, playerData, user)`: Registers player and synchronizes to `db.addPlayer` and `cricketEngine.registerTeam`.
- `boardService.getPlayerById(playerId)`: Primary authoritative player lookup.
- `boardService.getPlayersByTeamId(teamId)`: Retrieves all registered squad players.

## 8. Accuracy Requirements and Measurable Acceptance Criteria
- **Criterion 1**: When registering two players with the exact name "Ali Raza" in the same team squad, both registrations succeed with 100% reliability.
- **Criterion 2**: Both players receive distinct `id` and `registrationNumber` values with zero collision.
- **Criterion 3**: In squad rosters and global search, both players are distinguishable via their unique ID and club badge.

## 9. Unit, Integration, Regression, and End-to-End Test Cases
- Automated suite: `tests/player_registration_test.ts`
  - Case 1: Utility check `isDuplicatePlayerInTeam` returns false.
  - Case 2: Register Player 1 ("Ali Raza") in Team A.
  - Case 3: Register Player 2 ("Ali Raza") in Team A (same squad).
  - Case 4: Register Player 3 ("Ali Raza") in Team B (different club).
  - Case 5: Verify all 3 records can be fetched independently and possess distinct IDs.

## 10. Performance, Security, Accessibility, and Failure Handling
- **Performance**: Squad roster loads in < 50ms with memoized filtering.
- **Security**: Sensitive national ID is masked on the server/service boundary; unauthorized roles never view plain-text CNIC.
- **Accessibility**: All modal inputs include explicit `label` elements, ARIA attributes, and keyboard navigation.

## 11. Upgrade Strategy, Compatibility Requirements, Versioning, and Rollback
- **Versioning**: Schema `v1`. Backward-compatible fallback for legacy players without `registrationNumber` (auto-generates standard board prefix format).
- **Rollback**: If migration fails, player records fall back to `INITIAL_BOARD_PLAYERS` baseline.
