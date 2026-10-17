# CricSphere Feature Catalogue

A master inventory of all core platform capabilities, current implementations, owning modules, dependency contracts, and validation test status.

---

## Master Feature Matrix

| ID | Feature Name | Owner Module | Primary Components / Files | Key Dependencies | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-01** | **Club & Team Registration** | Board Registry | `src/services/boardService.ts`<br>`src/components/RegisterBoardTeamModal.tsx` | Core RBAC, Board Service | Verified |
| **F-02** | **Squad & Player Registration (Duplicate Name Tolerant)** | Board Registry | `src/services/boardService.ts`<br>`src/components/RegisterBoardPlayerModal.tsx`<br>`src/utils/duplicatePrevention.ts` | Board Service, Academy DB | Verified (Automated Suite: `tests/player_registration_test.ts`) |
| **F-03** | **Player Identity & Disambiguation** | Board Registry & UI Common | `src/components/BoardDashboardView.tsx`<br>`src/components/common/GlobalCommandBar.tsx` | Board Service, Cricket Engine | Verified |
| **F-04** | **Ball-by-Ball Live Scoring Ledger** | Cricket Engine | `src/services/cricketEngine.ts`<br>`src/components/MatchView.tsx` | Scoring Engine, Auth RBAC | Verified |
| **F-05** | **Authoritative Scorecard & Match Summaries** | Cricket Engine | `src/components/ScorecardView.tsx`<br>`src/services/cricketEngine.ts` | Cricket Engine | Verified |
| **F-06** | **Tournament Fixture Generation & Group Pools** | Tournaments & Standings | `src/services/boardService.ts`<br>`src/components/BoardPoolsManager.tsx`<br>`src/components/BoardCompetitionsTab.tsx` | Board Service, Cricket Engine | Verified |
| **F-07** | **Standings & Net Run Rate (NRR) Calculations** | Tournaments & Standings | `src/services/cricketEngine.ts`<br>`src/components/BoardStandingsTable.tsx` | Cricket Engine | Verified |
| **F-08** | **Broadcast Graphics & Automated Overlays** | Broadcast Engine | `src/types/broadcastTypes.ts`<br>`src/types/autoGraphicsTypes.ts`<br>`src/components/broadcast/*` | Cricket Engine (Event Bus) | Verified |
| **F-09** | **AI Bowling Biomechanics & Video Coaching** | AI Coaching | `src/types/aiCoachTypes.ts`<br>`src/components/AiBowlingCoachModal.tsx` | Academy DB, Media Capture | Verified |
| **F-10** | **Player Career Statistics & Dossier** | Player Development | `src/components/PlayerDetailView.tsx`<br>`src/services/cricketEngine.ts`<br>`src/services/db.ts` | Board Registry, Cricket Engine | Verified |
| **F-11** | **National CNIC / B-Form Masking & Admin Unmasking** | Security & Privacy | `src/services/boardService.ts` (`maskCnic`)<br>`src/components/BoardDashboardView.tsx` | Core RBAC | Verified |
| **F-12** | **Sponsorships & Dynamic Ad Placements** | Administration | `src/services/adCampaignEngine.ts`<br>`src/components/AdCampaignManagerModal.tsx` | Core RBAC, Engine Viewports | Verified |
