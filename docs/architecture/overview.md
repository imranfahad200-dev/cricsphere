# CricSphere Architecture & Module Dependency Specification

## 1. System Vision & Modularity Philosophy
CricSphere is an end-to-end cricket management, scoring, coaching, and broadcasting platform.
To guarantee that enhancements, migrations, and bug fixes can be executed safely without cascading failures, CricSphere enforces a strict domain-driven modularity model.

### Non-Negotiable Architectural Invariants
1. **Unidirectional Dependency Flow**: Presentation views consume feature services; services interact with state stores and authoritative engines. Views never bypass services to mutate raw state stores directly.
2. **Authoritative Ownership**: Every business entity (Player, Team, Match, Tournament, Broadcast State) has exactly one designated source of truth.
3. **Decoupled Identity**: Entity identities are strictly governed by immutable system identifiers (`id`), never display names or mutable labels.
4. **Idempotent Synchronization**: Cross-module synchronizations (e.g. Board player to Academy DB, Team to Engine) are idempotent upsert operations that never throw false-duplicate errors.

---

## 2. High-Level Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                      Presentation Layer (React 19)                     │
│  ┌───────────────┐ ┌────────────────┐ ┌───────────────┐ ┌────────────┐ │
│  │Board Dashboard│ │Scoring & Matches│ │Broadcast View│ │AI Diagnosis│ │
│  └───────┬───────┘ └────────┬───────┘ └───────┬───────┘ └─────┬──────┘ │
└──────────┼──────────────────┼─────────────────┼───────────────┼────────┘
           │                  │                 │               │
           ▼                  ▼                 ▼               ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       Domain Services & Contracts                      │
│  ┌───────────────────────┐          ┌────────────────────────┐         │
│  │     Board Service     │          │ Cricket Scoring Engine │         │
│  │ (Boards, Clubs, Squads│◄─────────┤ (Ball-by-Ball Ledger,  │         │
│  │  & Official Rosters)  │          │  Scorecard, Results)   │         │
│  └───────────┬───────────┘          └────────────┬───────────┘         │
│              │                                   │                     │
│              ▼                                   ▼                     │
│  ┌───────────────────────┐          ┌────────────────────────┐         │
│  │     Academy State     │          │ Broadcast Graphics Eng │         │
│  │ (Training, Biometrics,│          │ (Overlays, Queue,      │         │
│  │  Player Dossiers)     │          │  Live Match Events)    │         │
│  └───────────────────────┘          └────────────────────────┘         │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Core Platform & Storage                         │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Auth & RBAC Security (`authService`, `rbac.ts`, `crypto.ts`)      │  │
│  ├──────────────────────────────────────────────────────────────────┤  │
│  │ Persistence Adapter (localStorage, Memory Cache, DB Engine)      │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Domains & Responsibilities

| Domain | Primary Files | Single Responsibility | Upstream Dependencies | Downstream Consumers |
| :--- | :--- | :--- | :--- | :--- |
| **1. Core Platform & RBAC** | `src/types.ts`<br>`src/services/auth.ts`<br>`src/utils/rbac.ts` | Identity, role-based access control, cryptographic utilities, session tokens | None | All domains |
| **2. Board, Club & Player Registry** | `src/services/boardService.ts`<br>`src/components/BoardDashboardView.tsx`<br>`src/components/RegisterBoardPlayerModal.tsx` | Sanctioned boards, registered clubs, team squads, player registration with duplicate-name tolerance | Core Platform | Matches, Tournaments, Broadcast |
| **3. Matches, Scoring & Statistics** | `src/services/cricketEngine.ts`<br>`src/components/ScorecardView.tsx`<br>`src/components/MatchView.tsx` | Ball-by-ball match ledger, live overs, wickets, strike-rate/economy calculations, career records | Registry, Core Platform | Broadcast, Standings, Player Details |
| **4. Tournaments & Standings** | `src/services/cricketEngine.ts`<br>`src/components/TournamentDetailModal.tsx` | Fixture scheduling, group pools, tournament brackets, Net Run Rate (NRR), points tables | Matches, Registry | Broadcast, Public Views |
| **5. Broadcast Graphics Engine** | `src/types/broadcastTypes.ts`<br>`src/types/autoGraphicsTypes.ts`<br>`src/components/broadcast/*` | Real-time lower thirds, bug overlays, scorecard popups, graphics automation queue | Matches, Core Platform | OBS / Live Stream Operators |
| **6. Academy & Player Development** | `src/services/db.ts`<br>`src/components/AcademyDashboard.tsx`<br>`src/components/PlayerDetailView.tsx` | Training plans, attendance, biometric assessments, skill evaluation dossiers | Registry, Core Platform | Coaches, Scouts |
| **7. AI Coaching & Video Diagnosis** | `src/types/aiCoachTypes.ts`<br>`src/components/AiBowlingCoachModal.tsx` | Biomechanical video analysis, bowling release angle, run-up velocity, injury risk | Academy, Core Platform | Coaches, Players |
| **8. Admin & Integrations** | `src/services/adCampaignEngine.ts`<br>`src/components/AdCampaignManagerModal.tsx` | Sponsorships, banner placements, audit logs, data export | Core Platform | Advertisers, Board Admins |

---

## 4. Inter-Module Dependency Contracts

```
[Core Platform (Auth & RBAC)]
   ▲              ▲                ▲
   │              │                │
[Board Service]   │                │
   │              │                │
   ├──► [Cricket Engine (Scoring)] │
   │          ▲                    │
   │          ├────────────────────┤
   ▼          ▼                    │
[Academy DB] [Tournaments]         │
   │                               │
   ▼                               ▼
[AI Coaching Engine]      [Broadcast Graphics]
```

### Invariant Rules
- **Contract 1 (Board Service to Cricket Engine)**: When a squad player is registered or edited in `BoardService`, `cricketEngine.registerTeam` is called with idempotency. The team record in `CricketEngine` merges changes based on `team.id`.
- **Contract 2 (Cricket Engine to Broadcast)**: The broadcast layer never calculates match scores or run rates independently. It subscribes to `cricketEngine.subscribe` and renders purely authoritative match state snapshots.
- **Contract 3 (Player Identity Across All Views)**: In all views (squad lists, search bars, scorecards, team sheets), players are queried and referenced strictly by `id`. Multiple players sharing identical names are disambiguated in listings by their **unique system ID and club badge**.
