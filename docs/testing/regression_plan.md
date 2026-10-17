# CricSphere Regression Test Plan & Measurable Acceptance Criteria

## 1. Regression Test Philosophy
Every modification to CricSphere must undergo rigorous validation before being approved for production.
Automated regression tests must be executable via the command line with zero manual intervention.

---

## 2. Regression Test Suites

### Suite 1: Player & Squad Registration Integrity (`tests/player_registration_test.ts`)
- **Execution Command**: `npx tsx tests/player_registration_test.ts`
- **Scope**:
  - Validates that multiple players sharing identical names can be registered in the same team squad.
  - Validates that players sharing identical names can be registered across different clubs and boards.
  - Validates that unique system IDs and registration numbers are assigned without collision.
  - Validates that `isDuplicatePlayerInTeam` does not block legitimate players.
  - Validates that `boardService.updateTeam` and `cricketEngine.registerTeam` merge squads cleanly without error.
- **Pass Criteria**: Output finishes with `SUCCESS: All 3 same-name players verified with independent identity, distinct IDs, and valid club links.` and exit code 0.

### Suite 2: Codebase Static Analysis & TypeScript Type Safety
- **Execution Command**: `npm run lint` (`tsc --noEmit`)
- **Scope**:
  - Full project static analysis across all TypeScript files in `src/` and `tests/`.
  - Verifies interface conformance, enum safety, and import integrity.
- **Pass Criteria**: Output returns 0 errors and exit code 0.

### Suite 3: Build & Production Compilation
- **Execution Command**: `npm run build`
- **Scope**:
  - Vite frontend bundle compilation.
  - Node.js backend server bundle (`esbuild server.ts --bundle --platform=node`).
- **Pass Criteria**: Clean output with dist artifacts generated and exit code 0.

---

## 3. Measurable Acceptance Criteria Matrix

| Criterion | Target Metric | Verification Method |
| :--- | :--- | :--- |
| **Identical Name Player Tolerance** | 100% success for duplicate names in same team squad | Automated test in `tests/player_registration_test.ts` |
| **Identity Disambiguation in UI** | Every player row and search result displays unique ID and club badge | Visual and DOM verification |
| **National Identity Privacy** | 100% of CNIC records masked to non-admin roles | `maskCnic` validation in `boardService.ts` |
| **Scoring Arithmetic Accuracy** | Total team runs $\equiv \sum \text{Batter Runs} + \sum \text{Extras}$ | Dynamic assertion in `cricketEngine.ts` |
| **Net Run Rate Precision** | Matched to 3 decimal places against official ICC formula | Automated test in standings calculator |
| **Compile & Lint Health** | 0 TypeScript errors, 0 bundle build warnings | `tsc --noEmit` and `vite build` |
