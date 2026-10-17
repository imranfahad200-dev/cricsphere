# Feature Design Specification: Broadcast Graphics & Automation

## 1. Feature Purpose, Scope, and Exclusions
- **Purpose**: Deliver television-grade live graphics overlays (Lower Thirds, Score Bug, Milestone Cards, Wicket Cards, Wagon Wheels) optimized for streaming output (OBS Studio, vMix, Browser Source) driven automatically by authoritative match events.
- **Scope**:
  - Transparent broadcast output view (`/broadcast/:matchId` or popup mode).
  - Score bug bar: Current Inning score, target, overs, striker/non-striker, bowler.
  - Event-triggered auto-graphics: Four, Six, Wicket, Milestone 50/100, Maiden Over, Partnerhsip.
  - Graphics Queue & Priority Manager: Prevents overlay overlaps, enforces minimum screen dwell time (default 4.5s) and smooth exit transitions.
  - Sponsor logo insertion and lower-third brand placements.
- **Exclusions**: Video mixing and RTMP streaming encoding (handled externally by OBS/vMix via browser capture).

## 2. User Roles and Permission Rules
- `super_admin` / `admin` / `organizer`: Full access to configure overlay themes, sponsor branding, and graphics timing.
- `broadcast_operator` / `graphics_operator`: Trigger manual graphics cards (e.g. Squad Lineups, Key Batter Comparison, Tournament Table).
- `scorer`: Indirectly drives auto-graphics via scoring actions.

## 3. Screens, Layouts, Components, Controls, States, and User Journeys
- **Screens & Components**:
  - `BroadcastManagerView.tsx`: Control console for live broadcast producers.
  - `BroadcastScoreBug.tsx`: Permanent or toggleable header/footer score banner.
  - `BroadcastLowerThird.tsx`: Animated banner for batter milestone, bowler spell, or match situation.
  - `BroadcastWicketCard.tsx`: High-impact full-width or lower-corner dismissal banner.
- **User Journey**:
  1. Producer adds CricSphere Broadcast URL as a transparent Browser Source (1920x1080) in OBS Studio.
  2. Scorer records a boundary or wicket.
  3. The Broadcast Queue intercepts the authoritative ball event and slides in the corresponding graphic with zero jitter.
  4. Graphic remains visible for configured dwell duration and animates out.

## 4. Inputs, Outputs, Validation, Error States, Empty States, and Loading States
- **Inputs**: Authoritative match stream, graphics trigger events, sponsor assets, layout coordinates.
- **Outputs**: Transparent alpha-channel DOM output with CSS GPU-accelerated animations.
- **Empty States**: When match is paused or before toss, displays clean "Waiting for Match Toss / Coverage" card.

## 5. Data Models, Ownership, Persistence, and Migration Requirements
- **Data Model**:
  - `BroadcastActiveGraphic` in `src/types/broadcastTypes.ts`:
    - `id`: string
    - `type`: `'SCORE_BUG' | 'BATTER_CARD' | 'BOWLER_CARD' | 'WICKET_CARD' | 'MILESTONE' | 'SPONSOR'`
    - `durationMs`: number
    - `priority`: number
    - `payload`: Record<string, any>
- **Ownership**: `cricketEngine` manages the live event dispatch; broadcast controller handles queue transitions.

## 6. Business Rules and Calculation Formulas
- **Queue Priority Engine**:
  - Priority 1 (Highest): Wicket Fall & Milestone 100 (duration: 6000ms).
  - Priority 2: Milestone 50 & Sixes (duration: 4500ms).
  - Priority 3: Fours & Bowling Spell End (duration: 3500ms).
  - Priority 4: Routine Score Bug updates.
- If a higher-priority graphic fires while a lower-priority graphic is active, the lower-priority graphic gracefully fades out early.

## 7. APIs, Events, Dependencies, and Integration Contracts
- `cricketEngine.subscribe((event) => ...)`: Event listener detecting boundaries, wickets, and milestones.
- Integration Contract: Broadcast components are completely stateless renderers of authoritative match snapshots.

## 8. Accuracy Requirements and Measurable Acceptance Criteria
- Latency between scorer click and broadcast overlay trigger < 150ms.
- 0% clipping or overflow on 1080p and 720p broadcast canvases.
- High-contrast typography readable on dark and light video streams.

## 9. Unit, Integration, Regression, and End-to-End Test Cases
- Case 1: Recording a 6 triggers `SIX` auto-graphic card and enqueues for 4.5 seconds.
- Case 2: Consecutive events (e.g. 4 followed by wicket) transition cleanly through queue without colliding or sticking on screen.

## 10. Performance, Security, Accessibility, and Failure Handling
- **Performance**: Strict GPU-composited animations using CSS `transform` and `opacity`. No layout recalculations.
- **Failure Handling**: If websocket or local store connection stutters, overlay holds last valid state rather than flashing or vanishing.

## 11. Upgrade Strategy, Compatibility Requirements, Versioning, and Rollback
- Template theme engine decoupled from data bindings, allowing new graphic themes (e.g., retro, modern glass, IPL-style) without modifying scoring logic.
