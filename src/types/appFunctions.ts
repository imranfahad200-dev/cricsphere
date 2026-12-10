export type AppFunctionCategory =
  | 'MATCH_SCORING'
  | 'COMPETITIONS_BOARDS'
  | 'ACADEMY_COACHING'
  | 'BROADCAST_REVENUE'
  | 'PLATFORM_SECURITY';

export type AppFunctionStatus = 'ACTIVE' | 'DISABLED' | 'DELETED';

export type AppFunctionAccessLevel =
  | 'PUBLIC'
  | 'AUTHENTICATED'
  | 'ROLE_RESTRICTED'
  | 'APP_ADMIN_ONLY';

export interface AppFunctionRecord {
  id: string;
  order: number;
  name: string;
  nameUrdu: string;
  description: string;
  descriptionUrdu: string;
  category: AppFunctionCategory;
  accessLevel?: AppFunctionAccessLevel;
  sensitive?: boolean;
  viewTarget?: string;
  probeEndpoint?: string;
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
  adminOnly?: number;
  generalUsers?: number;
}

export interface AppFunctionVerificationResult {
  functionId: string;
  persistedOnDisk: boolean;
  persistedStatus: AppFunctionStatus;
  probeEndpoint: string;
  probeMethod: 'GET' | 'POST';
  probeHttpStatus: number;
  backendBlocked: boolean;
  backendCode?: string;
  verifiedAt: string;
  verdictEn: string;
  verdictUr: string;
}

export interface PermanentlyDeletedFunctionRecord {
  id: string;
  name: string;
  nameUrdu: string;
  viewTarget?: string;
  deletedAt: string;
  deletedBy?: string;
}

export interface AppFunctionsRegistryState {
  version: number;
  updatedAt: string;
  lastAdminMutationAt?: string;
  mutationSeq?: number;
  functions: AppFunctionRecord[];
  permanentlyDeletedFunctions?: PermanentlyDeletedFunctionRecord[];
}
