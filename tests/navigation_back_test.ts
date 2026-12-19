import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getContextualFallbackView,
  isHomeView,
  isSameViewSnapshot,
  popViewHistory,
  pushViewHistory,
  type ViewHistorySnapshot,
} from '../src/utils/navigationHistory.ts';

function runNavigationHistoryTests() {
  console.log('1. Testing View History Stack (pushViewHistory & popViewHistory)...');

  assert.equal(isHomeView('workspace'), true);
  assert.equal(isHomeView('home'), true);
  assert.equal(isHomeView('dashboard'), true);
  assert.equal(isHomeView('matches'), false);
  assert.equal(isHomeView('board_dashboard'), false);

  assert.equal(
    isSameViewSnapshot(
      { view: 'board_dashboard', boardId: 'board-1' },
      { view: 'board_dashboard', boardId: 'board-1' }
    ),
    true
  );
  assert.equal(
    isSameViewSnapshot(
      { view: 'board_dashboard', boardId: 'board-1' },
      { view: 'board_dashboard', boardId: 'board-2' }
    ),
    false
  );

  let stack: ViewHistorySnapshot[] = [];
  const step0: ViewHistorySnapshot = { view: 'workspace' };
  const step1: ViewHistorySnapshot = { view: 'boards' };
  const step2: ViewHistorySnapshot = { view: 'board_dashboard', boardId: 'board-rwp' };
  const step3: ViewHistorySnapshot = { view: 'live_match', matchId: 'match-99' };
  const step4: ViewHistorySnapshot = { view: 'advertising', matchId: 'match-99' };

  stack = pushViewHistory(stack, step0, step1);
  assert.equal(stack.length, 1);
  assert.equal(stack[0].view, 'workspace');

  // Duplicate navigation to the same view+ID must not push duplicate history entry
  stack = pushViewHistory(stack, step1, step1);
  assert.equal(stack.length, 1);

  stack = pushViewHistory(stack, step1, step2);
  stack = pushViewHistory(stack, step2, step3);
  stack = pushViewHistory(stack, step3, step4);
  assert.equal(stack.length, 4);

  // Step-by-step Back unwinding: advertising -> live_match -> board_dashboard -> boards -> workspace
  let popResult = popViewHistory(stack, step4);
  assert.equal(popResult.target.view, 'live_match');
  assert.equal(popResult.target.matchId, 'match-99');
  stack = popResult.remainingHistory;

  popResult = popViewHistory(stack, popResult.target);
  assert.equal(popResult.target.view, 'board_dashboard');
  assert.equal(popResult.target.boardId, 'board-rwp');
  stack = popResult.remainingHistory;

  popResult = popViewHistory(stack, popResult.target);
  assert.equal(popResult.target.view, 'boards');
  stack = popResult.remainingHistory;

  popResult = popViewHistory(stack, popResult.target);
  assert.equal(popResult.target.view, 'workspace');
  assert.equal(popResult.remainingHistory.length, 0);

  // Contextual fallbacks for deep links when history stack is empty
  assert.equal(getContextualFallbackView('board_dashboard').view, 'boards');
  assert.equal(getContextualFallbackView('player_detail').view, 'players');
  assert.equal(getContextualFallbackView('public_scoreboard').view, 'matches');
  assert.equal(getContextualFallbackView('broadcast_overlay').view, 'live_match');
  assert.equal(getContextualFallbackView('matches').view, 'workspace');

  const emptyPop = popViewHistory([], { view: 'player_detail', playerId: 'ply-1' });
  assert.equal(emptyPop.target.view, 'players');

  // Max capacity cap (30 entries)
  let largeStack: ViewHistorySnapshot[] = [];
  for (let i = 0; i < 45; i++) {
    largeStack = pushViewHistory(
      largeStack,
      { view: 'player_detail', playerId: `ply-${i}` },
      { view: 'player_detail', playerId: `ply-${i + 1}` }
    );
  }
  assert.equal(largeStack.length, 30);

  console.log('   OK: View History Stack passed all assertions.');
}

function runCoverageAudit() {
  console.log('2. Auditing every page component for 3D Back Sign Button integration...');

  const rootDir = path.resolve(process.cwd());
  const requiredViewsWith3DBack = [
    'src/App.tsx',
    'src/components/matches/MatchesCenterView.tsx',
    'src/components/mycricket/MyCricketView.tsx',
    'src/components/TournamentHubView.tsx',
    'src/components/CricketBoardsView.tsx',
    'src/components/BoardDashboardView.tsx',
    'src/components/PublicScoreboardView.tsx',
    'src/components/LiveMatchBroadcast.tsx',
    'src/components/scoring/ProScoringConsole.tsx',
    'src/components/BroadcastOverlayView.tsx',
    'src/components/broadcast/BroadcastCenterView.tsx',
    'src/components/advertising/LiveAdMarketplaceView.tsx',
    'src/components/PlayerListView.tsx',
    'src/components/PlayerDetailView.tsx',
    'src/components/TrainingSessionsView.tsx',
    'src/components/PlansAndTargetsView.tsx',
    'src/components/AiCoachView.tsx',
    'src/components/admin/AppAdminHubView.tsx',
    'src/components/AppFunctionsDashboardView.tsx',
    'src/components/ai/AiCommandCenterView.tsx',
    'src/components/architecture/Architecture3DView.tsx',
    'src/components/linked/LinkedClubsView.tsx',
  ];

  for (const relPath of requiredViewsWith3DBack) {
    const absPath = path.join(rootDir, relPath);
    assert.ok(fs.existsSync(absPath), `Missing expected file: ${relPath}`);
    const content = fs.readFileSync(absPath, 'utf8');
    assert.ok(
      content.includes('Back3DButton'),
      `${relPath} must import and render Back3DButton`
    );
    const visibleOnly = content
      .replace(/^\s*import\s+.*?from\s+['"].*?['"];?\s*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .replace(/<\s*CrickslabStartupSplash[\s\S]*?\/>/g, '');
    assert.ok(
      !/crickslab|spotlight/i.test(visibleOnly),
      `${relPath} must not contain disallowed third-party naming or fluff in visible UI`
    );
  }

  const backComponentPath = path.join(rootDir, 'src/components/common/Back3DButton.tsx');
  const backComponentContent = fs.readFileSync(backComponentPath, 'utf8');
  assert.ok(backComponentContent.includes('border-b-'), 'Back3DButton must use extruded 3D bottom lip styling');
  assert.ok(backComponentContent.includes('active:translate-y-'), 'Back3DButton must depress cleanly on click');
  assert.ok(backComponentContent.includes('ArrowLeft'), 'Back3DButton must render directional Back arrow sign');

  console.log(`   OK: Audited ${requiredViewsWith3DBack.length} views & Back3DButton component.`);
}

runNavigationHistoryTests();
runCoverageAudit();
console.log('ALL 3D BACK BUTTON & NAVIGATION TESTS PASSED!');
