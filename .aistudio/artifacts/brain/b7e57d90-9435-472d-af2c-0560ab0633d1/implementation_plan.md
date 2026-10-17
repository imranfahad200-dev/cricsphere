# CricSphere Architectural Specification & Player Registration Overhaul

A comprehensive architectural overhaul and feature specification framework for CricSphere, paired with an immediate resolution to allow players with identical names within the same team or across different registered clubs, uniquely distinguished by system ID and club badge.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following core decisions were confirmed with the user and govern this implementation:

- **Confirmed Priority Order**: Deliver the fix for same-name player registration first, verify it end-to-end, and immediately establish the comprehensive architectural specification framework and documentation in the codebase.
- **Confirmed Player Differentiation**: Players sharing identical names will be cleanly distinguished in user interfaces using their **unique system ID and club badge only** (without requiring father's name/CNIC suffixes or forced nickname constraints).
- **Confirmed Documentation Strategy**: All architectural models, feature specifications, source-of-truth mappings, upgrade backlog, and test plans will be established and maintained in a dedicated `docs/` directory inside the repository.

---

## 1. Overview & Core Concept

CricSphere is a cricket ecosystem management platform covering board administration, club/team management, academy coaching, tournament scheduling, live match scoring, career statistics, and broadcast graphics.

As the platform has expanded, feature accuracy across interconnected modules (e.g., player registries, scorecards, career calculations) requires strict boundaries, authoritative data sources, and isolated upgrade paths.

This plan addresses two immediate requirements:
1. **Immediate Core Fix**: Remove the duplicate player name restriction in `boardService` and registration modals. Multiple players with the exact same name (e.g., "Ali Khan" or "Mohammad Ahmed") can exist in the same team squad and across different clubs. The system enforces identity through immutable unique player IDs (`bply-*` / `ply-*`), system registration numbers, and club affiliation badges.
2. **Architectural Specification Framework**: Establish modular documentation, data contracts, and regression test suites across 8 core domains under `docs/` to guarantee future upgrades do not break dependent features.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Player Registration in Club/Team Squad**:
   - User navigates to **Board Administration** → **Clubs & Teams** → **Squad Management**.
   - User clicks **"Register Player"**.
   - User enters player details with a name already present in the squad or another club.
   - The validation passes without blocking duplicate names. CNIC/B-Form uniqueness remains strictly enforced when present, but same names are fully supported.
   - A unique system ID (e.g., `REG-2026-XXXXX` / `bply-xxx`) is assigned automatically.

2. **Squad & Player Selection Lists**:
   - In squad rosters, selection dropdowns, match lineup pickers, and global command search, players with duplicate names display their name alongside their **unique system ID** and **club badge** (e.g., `Ali Khan · [ID: bply-104] · Lahore Lions`).
   - Clean unboxed metadata with typographic separators (`·`) adheres strictly to zero-pill guidelines.

3. **Player Profile & Career Statistics**:
   - Clicking any player in search or club rosters routes authoritatively to `PlayerDetailView` with validated career statistics, batting/bowling breakdowns, and match logs.

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Identity Model for Duplicate Names
- **Approach**: Identity is strictly decoupled from player display name. `id` (e.g., `bply-xxxx` or UUID) is the primary key and immutable source of truth. Duplicate prevention logic in `duplicatePrevention.ts` and `boardService.ts` is refactored: name matching is removed from blocking validation; uniqueness is validated strictly on government ID / CNIC (when provided) and system-generated unique player ID.
- **Why**: Real cricket squads frequently feature players with the same common name (e.g., two players named "Zeeshan Ahmed"). Restricting by name breaks legitimate club operations.
- **Alternatives Considered**: Forcing nicknames/numbers was rejected as it fabricates or alters official registered player names.

### Decision 2: Source of Truth & Synchronization Architecture
- **Approach**: Define authoritative ownership for every data domain:
  - **Player Identity**: Registered Player Record (`boardService` & `db.state.players`).
  - **Match Events & Statistics**: Ball-by-ball scoring ledger in `cricketEngine`. Match summaries derive reactively from authoritative ball events.
  - **Broadcast Graphics**: Authoritative match state feed, decoupled from UI rendering.
- **Why**: Eliminates stale or desynchronized stats when updates occur in one view.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CricSphere Architecture                         │
└────────────────────────────────────────────────────────────────────────┘

  ┌─────────────────────────┐         ┌─────────────────────────┐
  │   Board Administration  │         │   Academy & Coaching    │
  │   - Board / Club Mgmt   │         │   - Training Sessions   │
  │   - Team Squad Registry │         │   - Biomechanics Video  │
  └───────────┬─────────────┘         └───────────┬─────────────┘
              │                                   │
              ▼                                   ▼
  ┌─────────────────────────────────────────────────────────────┐
  │       Authoritative Player Identity & Registry Core         │
  │  - Primary Key: unique playerId (`bply-*`, `ply-*`)         │
  │  - Identity Display: Name + System ID + Club Badge          │
  │  - Multi-Club & Same-Name Support Enabled                   │
  └──────────────────────────────┬──────────────────────────────┘
                                 │
              ┌──────────────────┴──────────────────┐
              ▼                                     ▼
  ┌───────────────────────────┐         ┌───────────────────────────┐
  │  Matches & Engine Core    │         │  Tournaments & Standings  │
  │  - Ball-by-Ball Ledger    │         │  - Fixtures & Tables      │
  │  - Authoritative Scoring  │         │  - NRR & Points Formulas  │
  └───────────┬───────────────┘         └───────────────────────────┘
              │
              ▼
  ┌───────────────────────────┐
  │  Broadcast Graphics Engine│
  │  - Low-Thirds / Overlays  │
  │  - Live Score Queue       │
  └───────────────────────────┘
```

### Deliverables Roadmap in `docs/`

The specification framework will be established in the repository under `docs/`:
- `docs/architecture/overview.md`: System architecture and module dependency contracts.
- `docs/architecture/source_of_truth.md`: Authoritative data flows and sync rules.
- `docs/features/feature_catalogue.md`: Feature matrix with owners, status, and dependencies.
- `docs/features/player_registry_spec.md`: Complete specification for Club & Player Registry.
- `docs/features/match_scoring_spec.md`: Complete specification for Matches, Scoring & Stats.
- `docs/features/broadcast_graphics_spec.md`: Complete specification for Broadcast Graphics.
- `docs/testing/regression_plan.md`: Test plan and measurable acceptance criteria.
- `docs/changelog.md`: Record of all modifications, validations, and upgrade backlogs.

---

## Step-by-Step Implementation Sequence

1. **Step 1: Fix Same-Name Player Registration**:
   - Refactor `src/utils/duplicatePrevention.ts` to allow duplicate names within teams and clubs while maintaining CNIC uniqueness when present.
   - Refactor `src/services/boardService.ts` (`registerPlayerToTeam` and `updatePlayer`) to remove name-blocking duplicate exceptions.
   - Update `src/components/RegisterBoardPlayerModal.tsx` to handle same-name registrations cleanly.
   - Update squad roster and player pickers to display unique system ID and club badge.
2. **Step 2: Verification of Player Registration**:
   - Register multiple players with the identical name in the same team squad.
   - Register players with the identical name in different clubs.
   - Verify selection and player profiles correctly distinguish between them using their unique ID.
3. **Step 3: Establish Architecture & Specification Framework**:
   - Create the `docs/` directory hierarchy.
   - Write comprehensive specification documents for all 8 core domains.
   - Document source-of-truth mapping, regression test matrices, and the prioritized upgrade backlog.
4. **Step 4: End-to-End Build & Compilation Verification**:
   - Run `compile_applet` and verify zero TypeScript or bundle errors.
