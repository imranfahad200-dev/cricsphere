# CricSphere Prioritized Upgrade Backlog

A risk-ranked, dependency-mapped backlog for future system enhancements, refactorings, and feature rollouts.

---

## Prioritization Framework
- **P0 (Critical / Immediate)**: Data accuracy, identity integrity, and anti-crash fixes. Zero risk tolerance.
- **P1 (High)**: Performance bottlenecks, integration contracts, and core user workflows.
- **P2 (Medium)**: New feature expansions, UI polish, and advanced analytics.
- **P3 (Low)**: Minor administrative optimizations and cosmetic styling.

---

## Upgrade Item Matrix

| Priority | ID | Domain | Feature / Task Description | Primary Impact | Dependencies | Risk Level |
| :---: | :---: | :--- | :--- | :--- | :--- | :---: |
| **P0** | **UPG-01** | **Registry** | **Enable Same-Name Player Registration in Squads & Clubs**<br>Allow players with identical names to register legitimately in the same squad or across clubs. Distinguish players via unique system ID and club badge. | Eliminates club registration blocker for identical names. | None | **Low (COMPLETED & VERIFIED)** |
| **P0** | **UPG-02** | **Scoring** | **Idempotent Team Sync Between BoardService and CricketEngine**<br>Allow team updates to merge by `id` rather than re-registering and triggering duplicate name errors. | Prevents silent sync failures during player squad registration. | UPG-01 | **Low (COMPLETED & VERIFIED)** |
| **P1** | **UPG-03** | **Architecture** | **Establish Specification Framework & Feature Catalogue**<br>Create centralized `docs/` repository specifications, source-of-truth maps, and regression test suites. | Ensures safe, testable upgrades without breaking dependent domains. | None | **Zero (COMPLETED & VERIFIED)** |
| **P1** | **UPG-04** | **Scoring Engine** | **Dual-Innings Multi-Day Test Match Event Sourcing**<br>Extend standard T20/ODI match engine to support 4-innings First-Class / Multi-Day matches with follow-on rules and declarations. | Enables formal regional multi-day tournaments. | Scoring Engine | Medium |
| **P1** | **UPG-05** | **Broadcast** | **Custom Lower-Third Graphic CSS Theme Builder**<br>Provide UI configuration modal for custom tournament brand colors, typography, and sponsor watermark placement on OBS overlays. | Eliminates code edits for custom streaming aesthetics. | Broadcast Engine | Low |
| **P2** | **UPG-06** | **AI Coaching** | **Real-Time WebCam Delivery Stride Pose Estimation**<br>Integrate client-side MediaPipe/TensorFlow.js pose landmark detection for live bowling crease analysis during practice nets. | Provides instant feedback without manual video file upload. | AI Coaching | Medium |
| **P2** | **UPG-07** | **Registry** | **Bulk Player CSV Import with CNIC Validation & Auto-ID**<br>Allow club managers to upload full 25-man squad rosters in a single CSV file with automated formatting and duplicate checks. | Reduces manual onboarding friction for large cricket boards. | Registry | Low |
| **P3** | **UPG-08** | **Administration** | **Dynamic In-App Invoice & Sponsorship PDF Generator**<br>Generate formal printable sponsorship agreements and board registration tax receipts. | Streamlines administrative billing. | Admin Engine | Low |
