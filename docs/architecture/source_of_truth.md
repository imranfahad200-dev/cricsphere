# Authoritative Source-of-Truth & Data-Flow Map

## 1. Principles of Data Authority
In distributed or multi-view state architectures, data corruption occurs when multiple stores attempt to own the same state or when derived metrics are stored as independent primary values.
CricSphere enforces clear single-origin authority for every critical data facet.

---

## 2. Source-of-Truth Registry

| Data Entity | Authoritative Owner | Secondary / Derived Replicas | Sync Direction | Consistency Model |
| :--- | :--- | :--- | :--- | :--- |
| **Player Identity & Master Record** | `boardService.players` (Board Registry) | `db.state.players` (Academy), `cricketEngine` (Rosters) | `BoardService` ➔ `db` / `CricketEngine` | Authoritative write on BoardService; downstream stores updated via upsert. |
| **Team / Club Master Record** | `boardService.teams` | `cricketEngine.teams` | `BoardService` ➔ `CricketEngine` | Idempotent upsert by `team.id`. |
| **Match Scoring & Event Ledger** | `cricketEngine.matches` (`currentInning.overs`) | Scorecard views, Broadcast overlay, Match highlights | `CricketEngine` ➔ UI Subscribers | Pure event sourcing. Every score, run, wicket, and maiden derives from the ball log. |
| **Player Career Statistics** | Calculated dynamically in `cricketEngine.getPlayerCareerStats` + Board Historical Baseline | `PlayerDetailView`, Player Profile Dossier | Dynamic computation from sanctioned match records + verified initial baseline | Never manually edited; derived on request. |
| **Tournament Standings & NRR** | `cricketEngine.calculateStandings(tournamentId)` | Standings tables, Team cards | Dynamic computation from completed match scorecards | Recalculated reactively upon match finalization. |
| **Broadcast Graphics Overlay State** | `cricketEngine.broadcastQueue` / Active Graphic State | OBS Browser Source, Video Producer View | Engine Event ➔ Auto-Graphics Trigger | Authoritative queue. Graphics trigger on authoritative ball events. |

---

## 3. Data Flow & Synchronization Sequences

### A. Player Registration & Identity Synchronization
```
[User Form in RegisterBoardPlayerModal]
                 │
                 ▼ Validates: Father Name, DOB, Photo, Phone, Masked CNIC
                 │ (Permits duplicate names; auto-assigns unique system ID & Reg No)
                 │
[BoardService.registerPlayerToTeam]
                 │
                 ├──► 1. Pushes to `boardService.players` with immutable `bply-*` ID
                 ├──► 2. Links `newPlayerId` into `team.squadPlayerIds`
                 ├──► 3. Persists to Board Registry Storage
                 ├──► 4. Idempotent sync: `db.addPlayer(newPlayer)`
                 └──► 5. Idempotent sync: `cricketEngine.registerTeam(updatedTeam)`
```

### B. Live Match Ball Scoring to Statistics & Broadcast
```
[Scorer Input: Normal Run / Extra / Wicket]
                 │
                 ▼
[cricketEngine.addBall(matchId, ballEvent)]
                 │
                 ├──► 1. Appends ball to current Over in `match.innings`
                 ├──► 2. Recalculates Striker Runs/Balls, Bowler Overs/Runs/Wickets
                 ├──► 3. Evaluates Inning Completion / Target Chased
                 ├──► 4. Fires Auto-Graphics Rules (e.g. 50s, 100s, Wicket Fall)
                 ├──► 5. Writes to Match Ledger & Notifies Engine Subscribers
                 │
                 ├───► [Scorecard & Live UI View] (0ms latency render)
                 ├───► [Broadcast Lower-Third Engine] (Triggers graphic overlay)
                 └───► [Tournament Standings Engine] (Updates NRR & Points on match finish)
```

### C. Resolution of Player Across Views
When a user searches for or clicks on a player anywhere in the application (Global Search Bar, Squad Table, Scorecard, Standings Top Performers):
1. The view passes the immutable `playerId`.
2. Resolution precedence:
   - Primary: `boardService.getPlayerById(playerId)`
   - Secondary: `db.getPlayer(playerId)` (Academy)
   - Tertiary: `cricketEngine.getAuthoritativePlayer(playerId)`
   - Fallback: Case-insensitive registration number match
3. In all rendered results, players with duplicate names are cleanly differentiated by:
   - **System ID** (e.g. `RAWA-PLY-30104` / `bply-104`)
   - **Club Badge** (e.g. `Lahore Lions`)
