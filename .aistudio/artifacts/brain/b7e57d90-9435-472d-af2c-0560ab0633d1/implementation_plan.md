# CricSphere Phase 8: Autonomous Product Evolution & Production Readiness Implementation Plan

## 1. Executive Summary & Core Objective

CricSphere Phase 8 elevates the platform from an autonomous intelligence engine (Phase 7) into a **competitor-aware, continuously evolving, production-ready cricket platform**. The platform will autonomously research tier-1 cricket applications, detect verified empirical feature gaps, plan prioritized engineering tasks (P0–P3), implement changes in isolated Git worktrees, verify correctness through end-to-end regression test suites, and present immutable, staged change requests for Super Admin Level 2 authorization.

### Fundamental Governance & Invariant Rules (Strictly Inherited from Phase 6 & 7)
1. **Root Workspace Protection**: Autonomous coding operations must **never** mutate source code directly in the root workspace (`/app/applet`). All code edits occur exclusively inside task-specific, isolated Git worktrees (`/tmp/cricsphere_wt_<taskId>`).
2. **Immutable Historical ChangeRequests**: `CR-PHASE6-VERIFICATION-PROOF` and `CR-PHASE6-REMEDIATION-VERIFIED` remain permanently preserved in `status: AWAITING_APPROVAL`, `adminDecision: PENDING`, and `deliveryStatus: STAGED_ONLY`.
3. **Canonical Diff Hash Binding**: All staged patches are cryptographically bound to their deterministic SHA-256 diff hash and exact target base commit.
4. **Mandatory Human Approval Gate**: Zero auto-approval, zero auto-merge, zero auto-push, and zero auto-deployment. Changes remain `STAGED_ONLY` until an authenticated Super Admin approves the exact patch.
5. **Persistent User Data Protection**: Never delete, wipe, or overwrite `data/academy_db.json`, `data/users.json`, `data/ai_approvals.json`, or tournament records.
6. **Bounded Execution & Retry Guards**: All automated tasks have $maxRetries = 2$. Tasks encountering repeat errors transition to `BLOCKED` and trigger security audit events.

---

## 2. Architecture & Visual Design Strategy (SaaS Dashboard & Cricket Platform)

Following the `frontend-design` constitution and `references/3_saas_dashboard.md`:
- **Visual Discipline**: High-density cricket operations console with clean 1px borders (`border-neutral-200 dark:border-neutral-800`), neutral surface elevation (`bg-slate-900/40`), and zero-pill typography. Metadata (statuses, categories, overs, run rates) are rendered as crisp, unboxed text.
- **Tabular Numerals**: All scores, net run rates (NRR), ball counts, strike rates, economy rates, diff hashes, timestamps, and durations use `font-mono tabular-nums` to eliminate layout jitter.
- **Production Readiness Radar**: The Phase 8 Production Readiness Console will present:
  - Overall readiness score ($0\text{--}100\%$) and health classification (`READY`, `STAGED_ONLY`, `ATTENTION_REQUIRED`).
  - Module-by-module status indicators across 8 core operational areas (Scoring, Tournaments, Registry, Sync/Offline, Vision/AI, Security/RBAC, Scheduler, Worktree Isolation).
  - Real-time audit log stream and immutable change request review curtain with inline diff viewer.

---

## 3. Module-by-Module Architecture & Execution Plan

### Module A: Autonomous Competitor Intelligence
- **Scope**: Continuously benchmarks global and regional cricket platforms:
  - **CricHeroes**: Grassroots scoring, wagon wheels, worms, Manhattan charts, mobile live streaming, player ranking.
  - **CricHQ**: ICC-certified DLS target calculator, umpire delegation, official competition structures.
  - **NV Play**: International broadcast integration, video ball clipping, live graphics overlays.
  - **Pitchero**: Club membership subscriptions, squad availability, team dues, fixture scheduling.
  - **Chauka**: Real-time commentary generation, striker swap recovery, undo ball state mechanics.
- **Factual Grounding**: Every competitor record persists `officialUrl`, `observationDate`, `sourceType` (`OFFICIAL_STORE_LISTING`, `DEVELOPER_DOCS`), `capabilities`, `cricsphereParityPercentage`, and `confidenceLevel` (`98% / HIGH`). Fabricated or hypothetical features are strictly forbidden.

### Module B: Feature Gap Engine
- **Scope**: Analyzes CricSphere codebase against competitor capabilities to identify actionable gaps:
  - **Classification**:
    - **P0 (Critical Match Play & Core Integrity)**: DLS weather interruptions, duplicate player registration prevention, live scoring undo mechanics, sync conflict resolution.
    - **P1 (Tournament & Club Operations)**: Scorer device handover, multi-pool round robin standings, tie-breaker net run rates, player transfer clearances.
    - **P2 (Analytics & Engagement)**: Wagon wheel spray charts, partnership run progression, bowling heatmaps, sponsor badge overlays.
    - **P3 (Backlog Enhancements)**: Multi-camera RTMP streaming integration, automated AI highlight clips.
- **Storage**: Updates `data/feature_parity_matrix.json` and feeds candidate tasks to the planner.

### Module C: Autonomous Product Planner
- **Scope**: Enhances `serverSelfImprovementEngine.ts` to convert natural language (English, Urdu Script, and Roman Urdu) and identified competitor gaps into structured engineering tasks.
- **Task Schema**:
  - `taskId`: Deterministic `TASK-P8-<hash>`
  - `featureId`: Cross-referenced to `feature_parity_matrix.json`
  - `priority`: `P0` | `P1` | `P2` | `P3`
  - `cricsphereModule`: Permitted allowlisted file path (e.g. `src/utils/dlsCalculator.ts`, `src/utils/duplicatePrevention.ts`)
  - `acceptanceCriteria`: Minimum 3 concrete, verifiable criteria
  - `testPlan`: Explicit test file command and required assertion scenarios
  - `selectionScore`: Empirical weighted score based on priority ($+100$), allowlist readiness ($+40$), and competitor pressure ($+15$).

### Module D: Autonomous Code Engineering & Worktree Isolation
- **Scope**: Upgrades `serverControlledCodingExecutor.ts` to enforce hermetic worktree execution:
  - Validates repository root baseline before any coding operation.
  - Generates isolated worktree at `/tmp/cricsphere_wt_<taskId>` using `git worktree add`.
  - Applies targeted unified diffs strictly within the worktree boundary.
  - Recomputes canonical SHA-256 diff hash.
  - Prevents path traversal (`..`), absolute path escapes, and symbolic link redirect attacks.
  - Verifies that `/app/applet` working tree maintains a **0-byte git diff**.

### Module E: End-to-End Cricket Workflow Testing
- **Scope**: Develops a comprehensive regression suite (`tests/phase8_cricket_workflows_test.ts`) validating end-to-end match mechanics:
  1. **Player Registration & Club Links**: Unique player ID generation, CNIC/B-Form format validation, same-name distinct player handling.
  2. **Academy & Squad Management**: Coach assignment, subscription payment records, attendance logging.
  3. **Live Match Ball-by-Ball Scoring**: Dot balls, 1–6 runs, wides, no-balls with free hit state, leg-byes, byes, penalty runs, strike rotation.
  4. **Wicket Scenarios**: Bowled, caught, run-out (striker/non-striker), stumped, LBW, hit wicket, retired hurt.
  5. **Undo Ball Mechanics**: Complete state reversal of batsman runs, bowler economy, over ball counter, and partnership record.
  6. **Tournament Standing & NRR**: Multi-team league points table calculation with ICC Net Run Rate formula ($\text{NRR} = \frac{\text{Runs Scored}}{\text{Overs Faced}} - \frac{\text{Runs Conceded}}{\text{Overs Bowled}}$).
  7. **Duckworth-Lewis-Stern Revision**: Revised targets based on standard limited-overs resource tables.

### Module F: Offline-First Synchronization & Reliability
- **Scope**: Validates offline match continuity:
  - Delivery events cached locally in browser `IndexedDB` / local state during network outages.
  - Automatic reconnection replay with idempotent delivery event IDs to prevent double-counting.
  - Scorer session conflict resolution: active scorer device heartbeat with graceful handover.

### Module G: AI Cricket Development & Coaching Insights
- **Scope**: Integrates simulated and analytical AI coaching utilities:
  - **Bowling Vision Analysis**: Pitch map heatmap calculation (good length, short pitch, full toss, yorker zones), release trajectory estimation.
  - **Batting Efficiency Index**: Boundary percentage, dot ball percentage, strike rate progression per phase (powerplay, middle, death overs).
  - **Coaching Recommendations**: Rule-based coaching tips generated from player match data (e.g. death overs economy drills, footwork adjustments against spin).

### Module H: Security, RBAC & Performance Hardening
- **Scope**:
  - Validates `requireAiAdmin` and `requireSuperAdmin` across all `/api/ai/*` endpoints.
  - Rejects role spoofing, invalid session tokens, and expired JWTs.
  - Enforces API rate limiting and audit logging in `data/security_audit_events.json`.
  - Memory leak and subprocess timeout guards (max 60 seconds per test subprocess).

### Module I: Production Readiness Console & Dashboard
- **Scope**: Implements `src/components/ai/ProductionReadinessTab.tsx` inside `AiCommandCenterView.tsx`:
  - Visual summary card for overall system readiness ($0\text{--}100\%$).
  - Module checklist grid displaying live test status, exit codes, and coverage metrics.
  - Persistent Level 2 Approval queue indicator with quick-action review modal.
  - Rollback and backup verification status indicator.

### Module J: Continuous Evolution Engine & Autonomous Scheduler
- **Scope**: Refines `serverAutonomousScheduler.ts` to orchestrate recurring background cycles:
  - Scheduled run every 15 minutes (or on-demand admin trigger via POST `/api/ai/scheduler/trigger`).
  - Strict concurrency locking (`isExecuting: true`) to prevent overlapping cycles.
  - Auto-recovery of stale locks (>10 minutes).
  - Persists full execution telemetry to `data/daily_improvement_runs.json` and updates `data/persistent_ai_knowledge.json`.

---

## 4. Technical Dependencies & File Impact Analysis

| File Path | Role in Phase 8 | Modification Nature | Governance Constraint |
| :--- | :--- | :--- | :--- |
| `serverSelfImprovementEngine.ts` | Multi-Agent Coordination & Module G AI Insights | Add Phase 8 gap heuristics, AI bowling insights | Strictly preserve existing agent methods |
| `serverControlledCodingExecutor.ts` | Isolated Worktree Execution | Maintain worktree validation, symlink guards | Root workspace writes strictly blocked |
| `serverAutonomousScheduler.ts` | Continuous Evolution Scheduler | Verify cycle execution and recovery | Max 2 retries, 409 conflict on overlap |
| `server.ts` | Backend API & Endpoints | Mount Phase 8 production readiness & AI endpoints | Protected by `requireAiAdmin` |
| `src/components/ai/ProductionReadinessTab.tsx` | Production Readiness UI Component | **New File** | Clean dashboard, WCAG AA, monospace metrics |
| `src/components/ai/AiCommandCenterView.tsx` | AI Command Center Navigation | Mount `'PROD_READINESS'` tab | Preserve existing Phase 6/7 tabs |
| `tests/phase8_cricket_workflows_test.ts` | End-to-End Cricket Regression Suite | **New File** | 10+ real scenarios with duration tracking |
| `data/ai_approvals.json` | Authoritative ChangeRequest Storage | Record new staged ChangeRequests | **Never modify historical Phase 6 records** |
| `data/scheduler_state.json` | Scheduler Runtime State | Record cycle telemetry | Preserved across restarts |

---

## 5. Risk Assessment & Mitigation Matrix

| Risk Identified | Severity | Probability | Mitigation Strategy |
| :--- | :---: | :---: | :--- |
| **Accidental Root Workspace Mutation** | **CRITICAL** | Low | `validateWorktreeIsolation()` actively asserts `resolvedPath` is inside `/tmp/cricsphere_wt_*` and rejects any path containing `/app/applet`. |
| **Historical ChangeRequest Overwrite** | **CRITICAL** | Low | Test assertions verify `CR-PHASE6-VERIFICATION-PROOF` and `CR-PHASE6-REMEDIATION-VERIFIED` exist with `AWAITING_APPROVAL` / `STAGED_ONLY` before and after every cycle. |
| **Subprocess or Test Timeout** | **HIGH** | Medium | All test executions have hard 60s timeouts with `signal: SIGTERM` cleanup. |
| **Scheduler Lock Contention** | **MEDIUM** | Low | Auto-recovery releases stale locks older than 10 minutes; overlapping triggers cleanly return HTTP 409 Conflict. |
| **Data Store Corruption** | **HIGH** | Low | Atomic read/write pattern using temporary file swap (`.tmp` -> rename) for all JSON stores. |

---

## 6. Phased Implementation Roadmap & Approval Gates

Execution will proceed in small, independently verifiable stages:

1. **Stage 8.1**: Backend & AI Intelligence Extensions (`serverSelfImprovementEngine.ts`, `server.ts` readiness endpoints).
2. **Stage 8.2**: Production Readiness Console Frontend (`ProductionReadinessTab.tsx` mounted in `AiCommandCenterView.tsx`).
3. **Stage 8.3**: End-to-End Cricket Testing Suite (`tests/phase8_cricket_workflows_test.ts` covering 10+ core cricket scenarios).
4. **Stage 8.4**: Full Regression Verification across all 10 suites, TypeScript strict compilation, and Vite production build.
5. **Stage 8.5**: Mandatory Human Approval Gate — Super Admin Level 2 authorization review.

---

## 7. Acceptance Criteria

- [x] All 7 specialist agents operational with live execution metrics in `data/phase7_agent_statuses.json`.
- [x] End-to-end cricket testing suite (`tests/phase8_cricket_workflows_test.ts`) passes with exit code 0.
- [x] Production Readiness Dashboard renders overall system score, module breakdown, and live test telemetry.
- [x] Stage 8.7.2 Unified AI Control Room established in `AiCommandCenterView.tsx`:
  - Section A: Mission Control Header (Master Director + 7 Specialist Agents live fleet strip).
  - Section B: Large Command Console (Reasoning Mode & Research Depth selectors, EN/UR voice recognition, preset buttons).
  - Section C: Live Execution Timeline (4-stage pipeline visualization, real-time log feed, error banners).
  - Section D: Automatic Results Workspace (auto-scroll via ref, sub-tabs: Summary, Plan, Inspection, Diff Viewer, Tests, Security, CR, Audio TTS Read Aloud).
  - Section E: Interactive Approvals Desk (Level 2 Admin Gate with inline diff preview and Approve/Reject buttons).
  - Section F: Execution History & Persisted Reports Drawer (persisted ledger records from `data/ai_tasks.json` with "Load & Inspect Report" inspection).
- [x] Historical change requests `CR-PHASE6-VERIFICATION-PROOF` and `CR-PHASE6-REMEDIATION-VERIFIED` remain permanently preserved in `AWAITING_APPROVAL` and `STAGED_ONLY`.
- [x] AI command dispatch audit test suite (`tests/ai_command_dispatch_audit_test.ts`) verified: 13/13 scenarios PASS.
- [x] Tournament & cricket mathematics audit test suite (`tests/stage863_tournament_math_audit_test.ts`) verified: 11/11 checks PASS.
- [x] Strict TypeScript (`tsc --noEmit`) and production compilation (`compile_applet`) succeed with 0 errors.
