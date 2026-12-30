import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  resolveEffectivePermissions,
  type PermissionKey,
  type PermissionOverride,
} from '@rally/shared'

import type { AccessTokenVerifier } from '../integrations/jwt'
import { AppError } from './errors'

export type AuthStaffContext = {
  id: string
  email: string
  fullName: string
  defaultBranchId: string | null
  status: 'ACTIVE' | 'SUSPENDED' | 'OFFBOARDED'
  roles: Array<{ id: string; key: string; label: string }>
  overrides: Array<{
    permissionKey: PermissionKey
    effect: 'ALLOW' | 'DENY'
    reason: string
    updatedByStaffId: string | null
    updatedAt: Date
  }>
  effectivePermissions: Set<PermissionKey>
}

export type AuthMemberContext = {
  id: string
  memberNumber: string
  identityStatus: 'PROVISIONAL' | 'VERIFIED'
  status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED'
  homeBranchId: string | null
}

export type AuthContext = {
  authUserId: string
  email: string
  emailVerified: boolean
  staff: AuthStaffContext | null
  member: AuthMemberContext | null
  roles: string[]
  effectivePermissions: Set<PermissionKey>
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext
    }
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.header('authorization')
  if (!header) return null
  const [scheme, token] = header.trim().split(/\s+/)
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null
  return token
}

export type RequireAuthOptions = {
  prisma: PrismaClient
  verifyToken: AccessTokenVerifier
  supabaseAdmin?: SupabaseClient | null
}

/**
 * Primary mandatory authorization gate (Corrections B & E):
 * 1. Verifies Supabase JWT signature via JWKS (ignores user_metadata completely).
 * 2. When top-level JWT omits `email_verified` / `email_confirmed_at` (standard Supabase GoTrue
 *    ES256 access tokens), confirms email verification authoritatively via Supabase Admin API
 *    (`user.email_confirmed_at`), NEVER from `user_metadata`.
 * 3. Loads live staff_profiles (with M2M staff_roles + permission overrides) and member_profiles from DB.
 * 4. Immediately blocks SUSPENDED / OFFBOARDED staff even if JWT has not expired.
 * 5. Resolves effectivePermissions deterministically with DENY-always-wins.
 */
export function createRequireAuth({ prisma, verifyToken, supabaseAdmin }: RequireAuthOptions) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractBearerToken(req)
      if (!token) {
        next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'))
        return
      }

      const verified = await verifyToken(token)
      if (!verified) {
        next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired authentication token.'))
        return
      }

      let emailVerified = verified.emailVerified
      if (!emailVerified && supabaseAdmin) {
        try {
          const { data, error } = await supabaseAdmin.auth.admin.getUserById(verified.authUserId)
          if (!error && data?.user?.email_confirmed_at) {
            emailVerified = true
          }
        } catch {
          // Fail closed: keep emailVerified=false if authoritative lookup fails.
        }
      }

      const [staffRow, memberRow] = await Promise.all([
        prisma.staffProfile.findUnique({
          where: { authUserId: verified.authUserId },
          include: {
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
          },
        }),
        prisma.memberProfile.findUnique({
          where: { authUserId: verified.authUserId },
          select: {
            id: true,
            memberNumber: true,
            identityStatus: true,
            status: true,
            homeBranchId: true,
          },
        }),
      ])

      if (staffRow && staffRow.status !== 'ACTIVE') {
        next(new AppError(403, 'FORBIDDEN', 'Staff account is suspended or offboarded.'))
        return
      }

      if (memberRow && memberRow.status !== 'ACTIVE' && !staffRow) {
        next(new AppError(403, 'FORBIDDEN', 'Member account is not active.'))
        return
      }

      let staffContext: AuthStaffContext | null = null
      let effectivePermissions = new Set<PermissionKey>()
      const roles: string[] = []

      if (staffRow) {
        const rolePermissionSets: PermissionKey[][] = staffRow.staffRoles.map((sr) =>
          sr.role.rolePermissions.map((rp) => rp.permission.key as PermissionKey),
        )
        const overrides: PermissionOverride[] = staffRow.permissionOverrides.map((ov) => ({
          permissionKey: ov.permission.key as PermissionKey,
          effect: ov.effect,
        }))

        effectivePermissions = resolveEffectivePermissions(rolePermissionSets, overrides)
        const staffRoles = staffRow.staffRoles.map((sr) => ({
          id: sr.role.id,
          key: sr.role.key,
          label: sr.role.label,
        }))
        for (const r of staffRoles) roles.push(r.key)

        staffContext = {
          id: staffRow.id,
          email: staffRow.emailNormalized,
          fullName: staffRow.fullName,
          defaultBranchId: staffRow.defaultBranchId,
          status: staffRow.status,
          roles: staffRoles,
          overrides: staffRow.permissionOverrides.map((ov) => ({
            permissionKey: ov.permission.key as PermissionKey,
            effect: ov.effect,
            reason: ov.reason,
            updatedByStaffId: ov.updatedByStaffId,
            updatedAt: ov.updatedAt,
          })),
          effectivePermissions,
        }
      }

      if (memberRow && !roles.includes('MEMBER')) {
        roles.push('MEMBER')
      }

      req.auth = {
        authUserId: verified.authUserId,
        email: verified.email,
        emailVerified,
        staff: staffContext,
        member: memberRow,
        roles,
        effectivePermissions,
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}

export function requireVerifiedEmail(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'))
    return
  }
  if (!req.auth.emailVerified) {
    next(new AppError(403, 'FORBIDDEN', 'Verified email ownership is required for this action.'))
    return
  }
  next()
}

export function requirePermission(...required: PermissionKey[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'))
      return
    }
    if (!req.auth.staff) {
      next(new AppError(403, 'FORBIDDEN', 'Staff access is required.'))
      return
    }
    for (const perm of required) {
      if (!req.auth.effectivePermissions.has(perm)) {
        next(new AppError(403, 'FORBIDDEN', `Missing required permission: ${perm}`))
        return
      }
    }
    next()
  }
}

export function requireMember(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'))
    return
  }
  if (!req.auth.member) {
    next(new AppError(403, 'FORBIDDEN', 'Verified member profile is required.'))
    return
  }
  if (req.auth.member.status !== 'ACTIVE') {
    next(new AppError(403, 'FORBIDDEN', 'Member account is not active.'))
    return
  }
  next()
}
