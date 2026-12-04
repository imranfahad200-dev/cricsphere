export type AppFunctionCategory =
  | 'MATCH_SCORING'
  | 'COMPETITIONS_BOARDS'
  | 'ACADEMY_COACHING'
  | 'BROADCAST_REVENUE'
  | 'PLATFORM_SECURITY';

export type AppFunctionStatus = 'ACTIVE' | 'DISABLED' | 'DELETED';

export interface AppFunctionRecord {
  id: string;
  order: number;
  name: string;
  nameUrdu: string;
  description: string;
  descriptionUrdu: string;
  category: AppFunctionCategory;
  viewTarget?: string;
  status: AppFunctionStatus;
  isProtectedCore?: boolean;
  isCustom?: boolean;
  disabledReason?: string;
  disabledAt?: string;
  disabledBy?: string;
  deletedAt?: string;
  deletedBy?: string;
  updatedAt: string;
}

export interface AppFunctionsSummary {
  total: number;
  active: number;
  disabled: number;
  deleted: number;
}

export interface AppFunctionsRegistryState {
  version: number;
  updatedAt: string;
  functions: AppFunctionRecord[];
}
