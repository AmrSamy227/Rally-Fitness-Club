import { ROLE_KEYS, PERMISSION_KEYS } from '@rally/shared'

/** Reserved Phase 02 API workspace entry — verifies cross-workspace @rally/shared imports. */
export const API_BOUNDARY_META = {
  service: '@rally/api',
  phase: 'RESERVED_FOR_PHASE_02',
  rolesCount: ROLE_KEYS.length,
  permissionsCount: PERMISSION_KEYS.length,
} as const
