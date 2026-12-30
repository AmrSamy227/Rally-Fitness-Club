import type { PrismaClient } from '@prisma/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  normalizeEmail,
  resolveEffectivePermissions,
  type CreateStaffInput,
  type InviteStaffInput,
  type PermissionKey,
  type PermissionOverride,
  type RoleWithPermissionsDto,
  type StaffProfileDto,
  type UpdateStaffInput,
} from '@rally/shared'

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'

const OWNER_ROLE_KEY = 'OWNER_SUPER_ADMIN'

function isOwner(auth: AuthContext): boolean {
  return auth.roles.includes(OWNER_ROLE_KEY)
}

function mapStaffRowToDto(row: {
  id: string
  authUserId: string
  emailNormalized: string
  fullName: string
  phone: string | null
  defaultBranchId: string | null
  status: 'ACTIVE' | 'SUSPENDED' | 'OFFBOARDED'
  createdAt: Date
  updatedAt: Date
  staffRoles: Array<{
    role: {
      id: string
      key: string
      label: string
      rolePermissions: Array<{ permission: { key: string } }>
    }
  }>
  permissionOverrides: Array<{
    effect: 'ALLOW' | 'DENY'
    reason: string
    updatedByStaffId: string | null
    updatedAt: Date
    permission: { key: string }
  }>
}): StaffProfileDto {
  const rolePermSets: PermissionKey[][] = row.staffRoles.map((sr) =>
    sr.role.rolePermissions.map((rp) => rp.permission.key as PermissionKey),
  )
  const overrides: PermissionOverride[] = row.permissionOverrides.map((ov) => ({
    permissionKey: ov.permission.key as PermissionKey,
    effect: ov.effect,
  }))
  const effective = resolveEffectivePermissions(rolePermSets, overrides)

  return {
    id: row.id,
    authUserId: row.authUserId,
    email: row.emailNormalized,
    fullName: row.fullName,
    phone: row.phone,
    defaultBranchId: row.defaultBranchId,
    status: row.status,
    roles: row.staffRoles.map((sr) => ({
      id: sr.role.id,
      key: sr.role.key,
      label: sr.role.label,
    })),
    overrides: row.permissionOverrides.map((ov) => ({
      permissionKey: ov.permission.key as PermissionKey,
      effect: ov.effect,
      reason: ov.reason,
      updatedByStaffId: ov.updatedByStaffId,
      updatedAt: ov.updatedAt.toISOString(),
    })),
    effectivePermissions: Array.from(effective).sort(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

const STAFF_INCLUDE = {
  staffRoles: {
    include: {
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
    },
  },
  permissionOverrides: {
    include: { permission: true },
  },
} as const

export async function listRolesWithPermissions(prisma: PrismaClient): Promise<RoleWithPermissionsDto[]> {
  const roles = await prisma.role.findMany({
    orderBy: { key: 'asc' },
    include: {
      rolePermissions: {
        include: { permission: true },
      },
    },
  })

  return roles.map((role) => ({
    id: role.id,
    key: role.key,
    label: role.label,
    description: role.description,
    isSystem: role.isSystem,
    permissions: role.rolePermissions.map((rp) => rp.permission.key as PermissionKey).sort(),
  }))
}

export async function listStaffProfiles(prisma: PrismaClient): Promise<StaffProfileDto[]> {
  const rows = await prisma.staffProfile.findMany({
    orderBy: { createdAt: 'asc' },
    include: STAFF_INCLUDE,
  })
  return rows.map(mapStaffRowToDto)
}

export async function createStaffProfile(
  prisma: PrismaClient,
  auth: AuthContext,
  input: CreateStaffInput,
  requestId?: string,
): Promise<StaffProfileDto> {
  const emailNormalized = normalizeEmail(input.email)
  const uniqueRoleIds = Array.from(new Set(input.roleIds))
  const roles = await prisma.role.findMany({
    where: { id: { in: uniqueRoleIds } },
    select: { id: true, key: true },
  })
  if (roles.length !== uniqueRoleIds.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'One or more roleIds do not exist.')
  }

  // Anti-escalation (Correction B footnote 16): non-owners cannot grant OWNER_SUPER_ADMIN
  if (!isOwner(auth) && roles.some((r) => r.key === OWNER_ROLE_KEY)) {
    throw new AppError(403, 'FORBIDDEN', 'Only OWNER_SUPER_ADMIN can assign the owner role.')
  }

  const overrideKeys = Array.from(new Set(input.overrides.map((o) => o.permissionKey)))
  const permissions = overrideKeys.length
    ? await prisma.permission.findMany({
        where: { key: { in: overrideKeys } },
        select: { id: true, key: true },
      })
    : []
  const permIdByKey = new Map(permissions.map((p) => [p.key, p.id]))

  const createdId = await prisma.$transaction(async (tx) => {
    const staff = await tx.staffProfile.create({
      data: {
        authUserId: input.authUserId,
        emailNormalized,
        fullName: input.fullName,
        phone: input.phone ?? null,
        defaultBranchId: input.defaultBranchId ?? null,
        status: input.status,
      },
    })

    await tx.staffRole.createMany({
      data: uniqueRoleIds.map((roleId) => ({
        staffId: staff.id,
        roleId,
        assignedByStaffId: auth.staff?.id ?? null,
      })),
    })

    if (input.overrides.length > 0) {
      await tx.staffPermissionOverride.createMany({
        data: input.overrides.map((ov) => ({
          staffId: staff.id,
          permissionId: permIdByKey.get(ov.permissionKey)!,
          effect: ov.effect,
          reason: ov.reason,
          updatedByStaffId: auth.staff?.id ?? null,
        })),
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: 'staff:created',
      entityType: 'staff_profiles',
      entityId: staff.id,
      branchId: staff.defaultBranchId,
      requestId,
      metadata: {
        roleKeys: roles.map((r) => r.key),
        overridesCount: input.overrides.length,
      },
    })

    return staff.id
  })

  const full = await prisma.staffProfile.findUniqueOrThrow({
    where: { id: createdId },
    include: STAFF_INCLUDE,
  })
  return mapStaffRowToDto(full)
}

export async function updateStaffProfile(
  prisma: PrismaClient,
  auth: AuthContext,
  staffId: string,
  input: UpdateStaffInput,
  options: { requestId?: string; supabaseAdmin?: SupabaseClient | null } = {},
): Promise<StaffProfileDto> {
  const existing = await prisma.staffProfile.findUnique({
    where: { id: staffId },
    include: STAFF_INCLUDE,
  })
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Staff profile not found.')
  }

  const targetIsOwner = existing.staffRoles.some((sr) => sr.role.key === OWNER_ROLE_KEY)
  if (targetIsOwner && !isOwner(auth)) {
    throw new AppError(403, 'FORBIDDEN', 'Only OWNER_SUPER_ADMIN can modify an owner account.')
  }

  let nextRoles: Array<{ id: string; key: string }> | null = null
  if (input.roleIds) {
    const uniqueRoleIds = Array.from(new Set(input.roleIds))
    nextRoles = await prisma.role.findMany({
      where: { id: { in: uniqueRoleIds } },
      select: { id: true, key: true },
    })
    if (nextRoles.length !== uniqueRoleIds.length) {
      throw new AppError(400, 'VALIDATION_ERROR', 'One or more roleIds do not exist.')
    }
    if (!isOwner(auth) && nextRoles.some((r) => r.key === OWNER_ROLE_KEY)) {
      throw new AppError(403, 'FORBIDDEN', 'Only OWNER_SUPER_ADMIN can assign the owner role.')
    }
  }

  // Anti-escalation: non-owner cannot remove their own DENY overrides
  if (input.overrides && auth.staff?.id === staffId && !isOwner(auth)) {
    const existingDenyKeys = existing.permissionOverrides
      .filter((ov) => ov.effect === 'DENY')
      .map((ov) => ov.permission.key as PermissionKey)
    const nextDenySet = new Set(
      input.overrides.filter((ov) => ov.effect === 'DENY').map((ov) => ov.permissionKey),
    )
    const removedOwnDeny = existingDenyKeys.some((key) => !nextDenySet.has(key))
    if (removedOwnDeny) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot remove your own DENY permission overrides.')
    }
  }

  const overrideKeys = input.overrides
    ? Array.from(new Set(input.overrides.map((o) => o.permissionKey)))
    : []
  const permissions = overrideKeys.length
    ? await prisma.permission.findMany({
        where: { key: { in: overrideKeys } },
        select: { id: true, key: true },
      })
    : []
  const permIdByKey = new Map(permissions.map((p) => [p.key, p.id]))

  await prisma.$transaction(async (tx) => {
    await tx.staffProfile.update({
      where: { id: staffId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.defaultBranchId !== undefined ? { defaultBranchId: input.defaultBranchId } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    })

    if (nextRoles) {
      await tx.staffRole.deleteMany({ where: { staffId } })
      await tx.staffRole.createMany({
        data: nextRoles.map((r) => ({
          staffId,
          roleId: r.id,
          assignedByStaffId: auth.staff?.id ?? null,
        })),
      })
    }

    if (input.overrides) {
      await tx.staffPermissionOverride.deleteMany({ where: { staffId } })
      if (input.overrides.length > 0) {
        await tx.staffPermissionOverride.createMany({
          data: input.overrides.map((ov) => ({
            staffId,
            permissionId: permIdByKey.get(ov.permissionKey)!,
            effect: ov.effect,
            reason: ov.reason,
            updatedByStaffId: auth.staff?.id ?? null,
          })),
        })
      }
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: input.status === 'OFFBOARDED' ? 'staff:offboarded' : 'staff:updated',
      entityType: 'staff_profiles',
      entityId: staffId,
      branchId: existing.defaultBranchId,
      requestId: options.requestId,
      reason: input.reason ?? null,
      metadata: {
        previousStatus: existing.status,
        nextStatus: input.status ?? existing.status,
        rolesUpdated: Boolean(nextRoles),
        overridesUpdated: Boolean(input.overrides),
      },
    })
  })

  // Best-effort session revocation on offboarding/suspension when Supabase Admin is configured
  if (
    options.supabaseAdmin &&
    input.status &&
    input.status !== 'ACTIVE' &&
    existing.status === 'ACTIVE'
  ) {
    try {
      await options.supabaseAdmin.auth.admin.signOut(existing.authUserId, 'global')
    } catch {
      // Live DB staff status check in requireAuth already blocks unexpired JWTs immediately.
    }
  }

  const updated = await prisma.staffProfile.findUniqueOrThrow({
    where: { id: staffId },
    include: STAFF_INCLUDE,
  })
  return mapStaffRowToDto(updated)
}

export type StaffInviteRuntimeConfig = {
  invitationsEnabled: boolean
  publicAppUrl?: string
  nodeEnv?: 'development' | 'test' | 'production'
}

export type StaffInviteResult = {
  staff: StaffProfileDto
  invitationStatus: 'INVITED' | 'ALREADY_PROVISIONED' | 'LINKED_EXISTING_AUTH'
  created: boolean
}

/**
 * Server-side staff invitation workflow:
 * 1. Validates caller authorization (including OWNER_SUPER_ADMIN anti-escalation).
 * 2. Refuses live invitation dispatch unless STAFF_INVITATIONS_ENABLED=true and a valid PUBLIC_APP_URL is configured.
 * 3. Reuses existing StaffProfile or existing Supabase Auth user idempotently to prevent duplicate Auth accounts.
 * 4. Dispatches Supabase Auth inviteUserByEmail -> /auth/callback?next=/auth/set-password and records StaffProfile + StaffRole + AuditLog.
 */
export async function inviteStaffMember(
  prisma: PrismaClient,
  auth: AuthContext,
  input: InviteStaffInput,
  options: {
    requestId?: string
    supabaseAdmin?: SupabaseClient | null
    inviteConfig: StaffInviteRuntimeConfig
  },
): Promise<StaffInviteResult> {
  const emailNormalized = normalizeEmail(input.email)
  const uniqueRoleIds = Array.from(new Set(input.roleIds))
  const roles = await prisma.role.findMany({
    where: { id: { in: uniqueRoleIds } },
    select: { id: true, key: true },
  })
  if (roles.length !== uniqueRoleIds.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'One or more roleIds do not exist.')
  }

  if (!isOwner(auth) && roles.some((r) => r.key === OWNER_ROLE_KEY)) {
    throw new AppError(403, 'FORBIDDEN', 'Only OWNER_SUPER_ADMIN can invite an owner account.')
  }

  if (input.defaultBranchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: input.defaultBranchId },
      select: { id: true, isActive: true },
    })
    if (!branch || !branch.isActive) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Selected defaultBranchId is not an active operational branch.')
    }
  }

  const existingStaff = await prisma.staffProfile.findUnique({
    where: { emailNormalized },
    include: STAFF_INCLUDE,
  })
  if (existingStaff) {
    return {
      staff: mapStaffRowToDto(existingStaff),
      invitationStatus: 'ALREADY_PROVISIONED',
      created: false,
    }
  }

  const baseAppUrl = options.inviteConfig.publicAppUrl?.trim().replace(/\/$/, '') ?? ''
  if (!options.inviteConfig.invitationsEnabled || !baseAppUrl) {
    throw new AppError(
      503,
      'CONFLICT',
      'Staff email invitations are disabled until PUBLIC_APP_URL and custom SMTP delivery are configured.',
    )
  }

  if (options.inviteConfig.nodeEnv === 'production') {
    const parsed = new URL(baseAppUrl)
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Production staff invitations cannot redirect to localhost.',
      )
    }
  }

  if (!options.supabaseAdmin) {
    throw new AppError(503, 'CONFLICT', 'Supabase admin client is not configured.')
  }

  const redirectTo = `${baseAppUrl}/auth/callback?next=/auth/set-password`
  let authUserId: string | null = null
  let invitationStatus: StaffInviteResult['invitationStatus'] = 'INVITED'

  // Check if a Supabase Auth user already exists for this email to prevent duplicates on retry.
  const { data: listed } = await options.supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 })
  const existingAuthUser = listed?.users?.find((u) => u.email && normalizeEmail(u.email) === emailNormalized)

  if (existingAuthUser) {
    authUserId = existingAuthUser.id
    invitationStatus = 'LINKED_EXISTING_AUTH'
  } else {
    const { data: invited, error: inviteError } = await options.supabaseAdmin.auth.admin.inviteUserByEmail(
      emailNormalized,
      {
        redirectTo,
        data: {
          full_name: input.fullName,
          rally_staff_invite: true,
        },
      },
    )
    if (inviteError || !invited?.user?.id) {
      throw new AppError(
        502,
        'INTERNAL_ERROR',
        inviteError?.message ?? 'Unable to dispatch staff invitation via Supabase Auth.',
      )
    }
    authUserId = invited.user.id
  }

  const overrideKeys = Array.from(new Set(input.overrides.map((o) => o.permissionKey)))
  const permissions = overrideKeys.length
    ? await prisma.permission.findMany({
        where: { key: { in: overrideKeys } },
        select: { id: true, key: true },
      })
    : []
  const permIdByKey = new Map(permissions.map((p) => [p.key, p.id]))

  const createdId = await prisma.$transaction(async (tx) => {
    const staff = await tx.staffProfile.create({
      data: {
        authUserId: authUserId!,
        emailNormalized,
        fullName: input.fullName,
        phone: input.phone ?? null,
        defaultBranchId: input.defaultBranchId ?? null,
        status: 'ACTIVE',
      },
    })

    await tx.staffRole.createMany({
      data: uniqueRoleIds.map((roleId) => ({
        staffId: staff.id,
        roleId,
        assignedByStaffId: auth.staff?.id ?? null,
      })),
    })

    if (input.overrides.length > 0) {
      await tx.staffPermissionOverride.createMany({
        data: input.overrides.map((ov) => ({
          staffId: staff.id,
          permissionId: permIdByKey.get(ov.permissionKey)!,
          effect: ov.effect,
          reason: ov.reason,
          updatedByStaffId: auth.staff?.id ?? null,
        })),
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: 'staff:invited',
      entityType: 'staff_profiles',
      entityId: staff.id,
      branchId: staff.defaultBranchId,
      requestId: options.requestId,
      metadata: {
        invitationStatus,
        roleKeys: roles.map((r) => r.key),
        overridesCount: input.overrides.length,
        redirectTarget: '/auth/callback?next=/auth/set-password',
      },
    })

    return staff.id
  })

  const full = await prisma.staffProfile.findUniqueOrThrow({
    where: { id: createdId },
    include: STAFF_INCLUDE,
  })

  return {
    staff: mapStaffRowToDto(full),
    invitationStatus,
    created: true,
  }
}
