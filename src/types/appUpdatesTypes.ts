export type AppUpdateCategory =
  | 'NEW_FEATURE'
  | 'CLUB_MIRROR'
  | 'MATCH_UPDATE'
  | 'RANKINGS_BOARD'
  | 'TOURNAMENT'
  | 'SYSTEM_UPGRADE';

export type AppUpdateAccentHue = 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';

export interface AppUpdateEntry {
  id: string;
  title: string;
  summary: string;
  category: AppUpdateCategory;
  viewTarget: string;
  boardId?: string | null;
  matchId?: string | null;
  timestamp: string;
  accentHue: AppUpdateAccentHue;
  adminOnly?: boolean;
}

export interface AppUpdatesFeedPayload {
  items: AppUpdateEntry[];
  lastHourCount: number;
  lastDayCount: number;
  latestTimestamp: string | null;
  serverTime: string;
}

export type AppUpdatesWsEvent =
  | {
      type: 'UPDATES_INITIAL';
      payload: AppUpdatesFeedPayload;
    }
  | {
      type: 'UPDATES_CHANGED';
      payload: AppUpdatesFeedPayload;
      newestEntry?: AppUpdateEntry;
    };
