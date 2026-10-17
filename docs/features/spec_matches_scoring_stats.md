# Feature Design Specification: Matches, Scoring, Scorecards & Player Statistics

## 1. Feature Purpose, Scope, and Exclusions
- **Purpose**: Provide the authoritative, event-sourced cricket scoring engine that computes runs, extras, dismissals, overs, strike rates, economy rates, match outcomes, and career records in real time with 100% mathematical precision.
- **Scope**:
  - Live ball-by-ball recording (normal runs, leg-byes, byes, wides, no-balls, penalty runs).
  - Wicket dismissals (bowled, caught, lbw, run-out, stumped, hit-wicket, retired).
  - Automatic strike rotation and bowler rotation at over completion.
  - Target tracking, DLS calculation parameters, and match status transitions (SCHEDULED, IN_PROGRESS, COMPLETED, ABANDONED).
  - Dynamic generation of authoritative scorecards and cumulative career statistics.
- **Exclusions**: Broadcast rendering graphics (delegated to Broadcast Graphics Engine).

## 2. User Roles and Permission Rules
- `scorer`: Authorized to record balls, edit historical balls within the active over, retire batters, and finalize match results.
- `board_admin` / `super_admin`: Create and schedule sanctioned matches, assign official scorers and umpires, approve official match reports.
- `public_viewer` / `player`: Real-time read-only consumption of scorecards and statistics.

## 3. Screens, Layouts, Components, Controls, States, and User Journeys
- **Screens & Components**:
  - `MatchView.tsx`: Live scoring console with ball outcome pad (0, 1, 2, 3, 4, 6, Wd, Nb, Wicket), batter/bowler cards, and wagon wheel / pitch map tracking.
  - `ScorecardView.tsx`: Full standard cricket scorecard (Batting, Extras, Total, Yet to Bat, Bowling, Fall of Wickets, Match Info).
  - `PlayerDetailView.tsx`: Career overview displaying matches, innings, runs, average, strike rate, fifties, hundreds, wickets, economy, and best bowling.
- **User Journey**:
  1. Scorer opens match from tournament/board fixture list.
  2. Selects Striker, Non-Striker, and Opening Bowler.
  3. Records ball events. After 6 legal deliveries, over automatically completes and strike switches.
  4. On second innings completion, the match finalizes, declares winner, and updates tournament points table.

## 4. Inputs, Outputs, Validation, Error States, Empty States, and Loading States
- **Inputs**: Ball outcome type, runs scored, extra type, dismissal details, fielder involved, boundary flag.
- **Validation**:
  - Wides and No-balls do not count toward the 6 legal balls of the over.
  - A bowler cannot bowl consecutive overs from both ends.
  - Dismissed batters cannot continue facing deliveries without an official undo action.
- **Error States**: Toast notification on invalid operations (e.g., attempting to bowl an over without selecting a bowler).

## 5. Data Models, Ownership, Persistence, and Migration Requirements
- **Data Model**: `CricketMatch` in `src/types.ts`:
  - `id`: string (`match_[timestamp]`)
  - `innings`: `[Inning, Inning]` containing `overs: Over[]`, each containing `balls: Ball[]`.
  - `status`: `'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'`
  - `result`: `{ winnerTeamId, margin, type }`
- **Ownership**: `cricketEngine` owns the authoritative match state.
- **Persistence**: Persisted to `localStorage` under `cricsphere_matches_v1`.

## 6. Business Rules and Calculation Formulas
- **Batting Average**:
  $$\text{Average} = \frac{\text{Total Runs}}{\text{Dismissals}} \quad (\text{if Dismissals} = 0 \text{, Average} = \text{Total Runs})$$
- **Batting Strike Rate**:
  $$\text{Strike Rate} = \frac{\text{Runs}}{\text{Balls Faced}} \times 100$$
- **Bowling Economy Rate**:
  $$\text{Economy} = \frac{\text{Runs Conceded}}{\text{Legal Overs Bowled}}$$
- **Bowling Average & Strike Rate**:
  $$\text{Bowl Average} = \frac{\text{Runs Conceded}}{\text{Wickets}}, \quad \text{Bowl SR} = \frac{\text{Legal Balls Bowled}}{\text{Wickets}}$$

## 7. APIs, Events, Dependencies, and Integration Contracts
- `cricketEngine.addBall(matchId, ballData)`: Authoritative ball recording.
- `cricketEngine.getPlayerCareerStats(playerId)`: Derives cumulative career stats.
- `cricketEngine.subscribe(listener)`: Broadcasts real-time state changes to all listening UI components.

## 8. Accuracy Requirements and Measurable Acceptance Criteria
- 100% mathematical reconciliation: The sum of individual batter runs + extras must exactly equal the team innings total.
- Legal over count reconciliation: Total balls divided by 6 (excluding wides/noballs) must exactly equal displayed completed overs.

## 9. Unit, Integration, Regression, and End-to-End Test Cases
- Case 1: Legal deliveries count up to 6 balls per over; wide/no-ball adds penalty run without incrementing legal ball index.
- Case 2: Wicket increments fall of wickets and updates bowler wickets (except run-outs which do not credit the bowler).
- Case 3: Career stats calculation returns safe numerical defaults when a player has 0 dismissals or 0 matches.

## 10. Performance, Security, Accessibility, and Failure Handling
- **Performance**: Ball logging UI response time < 10ms. Instant reactive update to scorecards.
- **Security**: Match editing restricted strictly to authenticated scorers and authorized board admins.
- **Failure Handling**: State is persisted synchronously after every ball to prevent data loss on network drops.

## 11. Upgrade Strategy, Compatibility Requirements, Versioning, and Rollback
- Event-sourced model allows replaying ball events from scratch to reconstruct match states if calculation formulas are upgraded in the future.
