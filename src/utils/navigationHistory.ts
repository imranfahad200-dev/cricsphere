export interface ViewHistorySnapshot {
  view: string;
  matchId?: string | null;
  boardId?: string | null;
  playerId?: string | null;
}

export function isHomeView(view: string): boolean {
  return view === 'home' || view === 'workspace' || view === 'dashboard';
}

export function isSameViewSnapshot(a: ViewHistorySnapshot, b: ViewHistorySnapshot): boolean {
  return (
    a.view === b.view &&
    (a.matchId || null) === (b.matchId || null) &&
    (a.boardId || null) === (b.boardId || null) &&
    (a.playerId || null) === (b.playerId || null)
  );
}

export function pushViewHistory(
  history: ViewHistorySnapshot[],
  current: ViewHistorySnapshot,
  next: ViewHistorySnapshot,
  maxEntries = 30
): ViewHistorySnapshot[] {
  if (isSameViewSnapshot(current, next)) {
    return history;
  }
  const last = history[history.length - 1];
  if (last && isSameViewSnapshot(last, current)) {
    return history;
  }
  const updated = [...history, current];
  if (updated.length > maxEntries) {
    return updated.slice(updated.length - maxEntries);
  }
  return updated;
}

export function getContextualFallbackView(currentView: string): ViewHistorySnapshot {
  switch (currentView) {
    case 'board_dashboard':
      return { view: 'boards' };
    case 'player_detail':
      return { view: 'players' };
    case 'public_scoreboard':
      return { view: 'matches' };
    case 'broadcast_overlay':
      return { view: 'live_match' };
    default:
      return { view: 'workspace' };
  }
}

export function popViewHistory(
  history: ViewHistorySnapshot[],
  current: ViewHistorySnapshot
): { target: ViewHistorySnapshot; remainingHistory: ViewHistorySnapshot[] } {
  const nextHistory = [...history];
  while (nextHistory.length > 0) {
    const candidate = nextHistory.pop()!;
    if (!isSameViewSnapshot(candidate, current)) {
      return { target: candidate, remainingHistory: nextHistory };
    }
  }
  return {
    target: getContextualFallbackView(current.view),
    remainingHistory: [],
  };
}
