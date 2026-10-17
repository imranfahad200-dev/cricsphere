# Feature Design Specification: Academy, Training & Player Development

## 1. Feature Purpose, Scope, and Exclusions
- **Purpose**: Power cricket academy operations, coaching evaluations, athlete fitness routines, 100-point developmental ratings, and AI biomechanical bowling video diagnostics.
- **Scope**:
  - Academy student roster and batch/group assignments.
  - Training session scheduling, attendance tracking, and drill logs.
  - 100-Point Developmental Scoring Model (Technique, Physicality, Biomechanics, Mental Fortitude).
  - AI Bowling Biomechanics Video Diagnosis (run-up velocity, trunk flexion, elbow extension angle, release trajectory).
  - Comprehensive Player Dossiers and PDF/print performance export.
- **Exclusions**: Tournament sanctioning and official board club registration (owned by Board Registry).

## 2. User Roles and Permission Rules
- `coach`: Create training plans, record attendance, log performance rubrics, and run AI biomechanical analysis.
- `academy_admin`: Manage coach assignments, academy subscriptions, and batch timetables.
- `player`: View assigned drills, personal progress charts, and biomechanical diagnosis reports.

## 3. Screens, Layouts, Components, Controls, States, and User Journeys
- **Screens & Components**:
  - `AcademyDashboard.tsx`: Overview of active batches, today's training sessions, and player attendance.
  - `PlayerDetailView.tsx`: Comprehensive multi-tab profile (Overview, Matches, Technical Analysis, Fitness).
  - `AiBowlingCoachModal.tsx`: Video upload and frame-by-frame pose analysis console.
- **User Journey**:
  1. Coach selects a player and opens their profile.
  2. Reviews current 100-point developmental score and recent net performance.
  3. Launches "AI Diagnosis", records a 5-second video of a bowling delivery.
  4. The engine analyzes delivery stride, arm elevation, and front-foot contact, generating actionable coaching recommendations.

## 4. Inputs, Outputs, Validation, Error States, Empty States, and Loading States
- **Inputs**: Video stream / MP4 upload, drill performance metrics, biometric measurements (height, weight, grip strength, bleep test scores).
- **Outputs**: Biomechanical metrics, radar charts, injury risk rating (LOW, MODERATE, HIGH), corrective drills.
- **Loading States**: Animated frame-processing scanner during video analysis.

## 5. Data Models, Ownership, Persistence, and Migration Requirements
- **Data Model**: `Player`, `AiCoachSession`, `BiomechanicsMetrics` in `src/types.ts` and `src/types/aiCoachTypes.ts`.
- **Ownership**: `db.ts` (Academy Database Engine).
- **Persistence**: Persisted to `localStorage` under `cricsphere_academy_state_v1`.

## 6. Business Rules and Calculation Formulas
- **100-Point Player Composite Score Formula**:
  $$\text{Score} = (\text{Technique} \times 0.35) + (\text{Match Impact} \times 0.30) + (\text{Physical Fitness} \times 0.20) + (\text{Mental Fortitude} \times 0.15)$$
- **Body Mass Index (BMI)**:
  $$\text{BMI} = \frac{\text{Weight (kg)}}{(\text{Height (m)})^2}$$

## 7. APIs, Events, Dependencies, and Integration Contracts
- `db.calculatePlayer100PointScore(playerId)`: Computes authoritative composite score.
- `boardService.getPlayerById(playerId)`: Resolves player identity for academy assessment.

## 8. Accuracy Requirements and Measurable Acceptance Criteria
- 100-point calculation must return bounded values between 0.0 and 100.0 with zero NaN anomalies.
- Biomechanical recommendations must cite specific frame timestamps and cricket-standard biomechanical terms.

## 9. Unit, Integration, Regression, and End-to-End Test Cases
- Case 1: Player without match history receives baseline technical evaluation score rather than crashing.
- Case 2: Video file format validation checks MIME type before initializing analysis.

## 10. Performance, Security, Accessibility, and Failure Handling
- **Performance**: Instant UI tab switching; asynchronous video frame processing in background worker.
- **Security**: Athlete medical and biometric notes are strictly accessible only to assigned coach and player.

## 11. Upgrade Strategy, Compatibility Requirements, Versioning, and Rollback
- Video analysis models are versioned independently (`biomech-v1`, `biomech-v2`) with backward compatibility for historical evaluation notes.
