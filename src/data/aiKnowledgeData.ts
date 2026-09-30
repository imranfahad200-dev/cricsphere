import { ProjectKnowledgeItem } from '../types/aiAgentTypes';

export const AI_PROJECT_KNOWLEDGE: ProjectKnowledgeItem[] = [
  {
    id: 'kb-arch-001',
    category: 'ARCHITECTURE',
    title: 'CricSphere Full-Stack System Topology',
    summary: 'Single-port hybrid architecture with React/Vite client and Express backend.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `CricSphere is built on an enterprise hybrid architecture:
1. Port 3000 Ingress: Both Express API (/api/*) and Vite dev middleware run on port 3000. In production, Vite compiles into /dist and Express serves static assets with an SPA fallback.
2. Persistence Layer: JSON document stores in /data/ directory with atomic file sync (academy_db.json, cricket_matches.json, live_match.json, users.json, sponsors.json).
3. Client State: Reactive in-memory database (src/services/db.ts) paired with offline localStorage queues (src/services/syncService.ts) ensuring uninterrupted field scoring during network dropouts.
4. AI Command Layer: Dedicated Orchestrator and specialized sub-agents running controlled diagnostic, testing, auditing, and approval-gated mutation pipelines.`
  },
  {
    id: 'kb-db-002',
    category: 'DATABASE',
    title: 'Data Model & Relationship Graph',
    summary: 'Hierarchical relational entities from Cricket Boards down to Ball-by-Ball delivery logs.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `Entity Hierarchy:
1. CricketBoard -> Multiple Competitions / Tournaments / Leagues -> Teams -> Squads & Players.
2. Independent Workspace -> User-owned Tournaments, Leagues, Teams, and Matches.
3. Match Entity:
   - Contains: id, name, format (T20, ODI, Test, Tape Ball, Custom), overs, ground, toss (winner, decision), teamA, teamB.
   - Innings: innings1, innings2. Each has currentBatters (striker, nonStriker), currentBowler, oversList (deliveries), fallOfWickets, extras breakdown (wides, noBalls, byes, legByes, penalty).
   - Ball-by-ball record: ballNumber, bowlerId, strikerId, nonStrikerId, runs, extrasType, extrasRuns, isLegalDelivery, wicket, commentary.
4. Foreign Key Constraints:
   - player.teamId must map to valid team.
   - match.teamA.id and match.teamB.id must exist.
   - match.innings.currentBatters must belong to the batting team squad.`
  },
  {
    id: 'kb-rules-003',
    category: 'CRICKET_RULES',
    title: 'Cricket Scoring & MCC Laws Alignment',
    summary: 'Official scoring logic for legal balls, extras combinations, strike rotation, and figure calculations.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `Official Cricket Scoring Rules Enforced:
1. No Ball Scoring (CRITICAL):
   - NO BALL + 0 batter runs: 1 penalty extra run to team, 1 run conceded to bowler figures, 0 balls to bowler legal count, 0 batter runs, strike remains unless physical run attempted. Total delivery runs = 1.
   - NO BALL + 1 batter run: 1 extra + 1 batter run = 2 total runs. Bowler concedes 2 runs. Batter credited with 1 run (1 ball faced). Strike rotates.
   - NO BALL + 4 batter runs: 1 extra + 4 batter runs = 5 total runs. Bowler concedes 5 runs. Batter credited 4 runs (four boundary). Strike does NOT rotate.
   - NO BALL + 6 batter runs: 1 extra + 6 batter runs = 7 total runs. Bowler concedes 7 runs. Batter credited 6 runs (six boundary). Strike does NOT rotate.
   - NO BALL combinations supported: NB+0, NB+1, NB+2, NB+3, NB+4, NB+5, NB+6.
   - No ball is an illegal delivery (does not increment legal balls bowled in the over). Next delivery is a Free Hit in standard limited overs.
2. Wide Ball Scoring:
   - WIDE + 1 (standard): 1 extra run to batting team, charged to bowler figures, 0 legal balls to over. Strike does not rotate.
   - WIDE + additional runs (bye/overthrow): W+1, W+2, W+3, W+4, W+5, W+6. All credited to Extras (Wides), charged to bowler, 0 legal balls.
3. Byes & Leg Byes:
   - Legal deliveries (increments legal ball count).
   - Credited to Team Extras, NOT to the batter's personal runs.
   - NOT charged against bowler runs conceded in official figures.
   - Odd runs (1, 3, 5) rotate strike. Even runs (2, 4, 6) keep striker.
4. Over Completion:
   - An over is completed strictly when 6 legal balls have been bowled.
   - At over end, strike swaps automatically (striker and non-striker change ends).
   - Bowler cannot bowl two consecutive overs from the same or alternating ends.`
  },
  {
    id: 'kb-engine-004',
    category: 'SCORING_ENGINE',
    title: 'CricketMatchEngine Service Architecture',
    summary: 'Stateful match engine managing live scoring, undo history, DLS/NRR, and public sync.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `CricketMatchEngine Implementation Rules:
1. Never replace or rebuild the existing CricketMatchEngine.
2. All scoring calculations must route through CricketMatchEngine.recordBall().
3. Undo functionality (undoLastBall()) restores previous state snapshots including batter scores, bowler overs/maidens, partnerships, and ball history.
4. Automatic match completion triggers when 2nd innings reaches or exceeds target, or 10 wickets fall, or maximum overs are reached.`
  },
  {
    id: 'kb-apis-005',
    category: 'APIS',
    title: 'CricSphere Backend API Specifications',
    summary: 'RESTful endpoints for auth, scoring, tournaments, boards, sponsors, and AI operations.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `API Endpoints:
- /api/auth/register, /api/auth/login, /api/auth/me, /api/auth/logout: User authentication and JWT session validation.
- /api/matches, /api/matches/:id, /api/matches/:id/ball, /api/matches/:id/undo: Live scoring engine operations.
- /api/tournaments, /api/tournaments/:id/fixtures, /api/tournaments/:id/standings: Tournament and points table management.
- /api/boards, /api/boards/:id/teams, /api/boards/:id/players: Regional cricket board governance.
- /api/ai/health, /api/ai/agents, /api/ai/command, /api/ai/approvals, /api/ai/incidents, /api/ai/audit-logs: AI Command Center and Orchestrator operations.`
  },
  {
    id: 'kb-rbac-006',
    category: 'ROLES',
    title: 'Role-Based Access Control (RBAC) Specification',
    summary: 'Detailed privilege matrix for all 11 user roles across CricSphere.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `Roles & Privilege Boundaries:
1. SUPER ADMIN: Full system access, AI Command Center Level 3 destructive approvals, owner account settings, API key config.
2. ADMIN: AI Command Center access, Level 2 code/feature change approvals, global tournament & board oversight.
3. BOARD ADMIN: Full governance over designated Cricket Board, affiliated clubs, player registrations, and official leagues.
4. CLUB ADMIN: Club profile, home ground, club squads, player transfers, club friendly fixtures.
5. TOURNAMENT ORGANIZER: Create and configure tournament rules, teams, fixtures, points table, and awards.
6. TEAM MANAGER: Manage squad roster, player availability, playing XI selection, captain/vice-captain designation.
7. COACH: Player skill assessments (batting, bowling, fielding), training drills, video analysis, smart targets.
8. SCORER: Live ball-by-ball scoring console access, toss entry, over change, scorecard updates.
9. PLAYER: View personal career stats, performance charts, assigned drills, fitness logs, match participation.
10. NORMAL USER: Browse public matches, follow favorite teams, view community tournaments.
11. PUBLIC VIEWER: Read-only access to live match broadcasts, public scorecards, and tournament standings.`
  },
  {
    id: 'kb-sec-007',
    category: 'SECURITY',
    title: 'Security, Privacy & Data Protection Rules',
    summary: 'Guidelines for sensitive identification masking, token security, and zero-leak frontend policies.',
    version: '2.4.0',
    updatedAt: '2026-09-13T00:00:00Z',
    content: `Security Policies:
1. CNIC / B-Form Privacy: Pakistani citizen identification numbers and government IDs must NEVER be exposed in public API responses or unauthenticated views. Mask as XXXXX-XXXXXXX-X.
2. Phone & Guardian Contacts: Contact numbers are restricted to Academy Director, Coach, and verified Guardians.
3. Password & Session Security: Passwords hashed with cryptographic salts (crypto PBKDF2/SHA-512). Never store plaintext passwords.
4. Server-Side Secret Isolation: API keys (Gemini, third-party integrations) must exist strictly in server environment variables. Never prefix with VITE_ or expose in client bundles.
5. AI Permission Guardrails: Agents are strictly prohibited from self-elevating permissions or executing Level 2/3 changes without Admin authorization.`
  }
];
