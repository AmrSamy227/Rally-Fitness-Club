import type { OverrideEffect } from './enums'

export const PERMISSION_KEYS = [
  'members:read',
  'members:create',
  'members:update',
  'plans:manage',
  'subscriptions:read',
  'subscriptions:write',
  'subscriptions:override',
  'cards:manage',
  'reception:checkin',
  'attendance:read',
  'attendance:correct',
  'access_logs:read',
  'trainers:manage',
  'locations:manage',
  'pt:assign',
  'pt:manage',
  'classes:manage',
  'crm:leads',
  'crm:read',
  'crm:write',
  'store:manage',
  'inventory:read',
  'inventory:adjust',
  'orders:read',
  'orders:fulfill',
  'pos:sell',
  'promotions:manage',
  'payments:read',
  'payments:verify',
  'payments:refund',
  'reports:read',
  'staff:manage',
  'settings:manage',
  'audit:read',
] as const

export type PermissionKey = (typeof PERMISSION_KEYS)[number]

export type PermissionOverride = {
  permissionKey: PermissionKey
  effect: OverrideEffect
}

/**
 * Deterministic multi-role permission resolver (Correction B):
 * 1. Union all permissions granted by assigned staff_roles
 * 2. Add explicit ALLOW overrides
 * 3. Remove explicit DENY overrides (DENY ALWAYS WINS)
 */
export function resolveEffectivePermissions(
  rolePermissionSets: ReadonlyArray<ReadonlyArray<PermissionKey>>,
  overrides: ReadonlyArray<PermissionOverride>,
): Set<PermissionKey> {
  const effective = new Set<PermissionKey>()
  for (const perms of rolePermissionSets) {
    for (const key of perms) effective.add(key)
  }
  for (const o of overrides) {
    if (o.effect === 'ALLOW') effective.add(o.permissionKey)
  }
  for (const o of overrides) {
    if (o.effect === 'DENY') effective.delete(o.permissionKey)
  }
  return effective
}
