import { randomBytes } from 'node:crypto'
import type { MemberProfile, PrismaClient } from '@prisma/client'
import {
  normalizeEmail,
  normalizeEgyptianMobile,
  type AuthMeDto,
  type MemberProfileDto,
  type PermissionKey,
  type ProvisionalGuestInput,
  type ProvisionalGuestResultDto,
  type OnboardingCompleteInput,
  type StaffProfileDto,
  type UpdateOwnMemberProfileInput,
} from '@rally/shared'

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'

function generateMemberNumber(): string {
  const year = new Date().getUTCFullYear()
  const num = randomBytes(3).readUIntBE(0, 3) % 100_000
  return `RLY-${year}-${String(num).padStart(5, '0')}`
}

export function toMemberProfileDto(row: MemberProfile): MemberProfileDto {
  return {
    id: row.id,
    memberNumber: row.memberNumber,
    authUserId: row.authUserId,
    identityStatus: row.identityStatus,
    email: row.emailNormalized,
    emailVerifiedAt: row.emailVerifiedAt ? row.emailVerifiedAt.toISOString() : null,
    phone: row.phoneNormalized,
    fullName: row.fullName,
    avatarUrl: row.avatarUrl,
    homeBranchId: row.homeBranchId,
    trainingMode: row.trainingMode,
    dateOfBirth: row.dateOfBirth ? row.dateOfBirth.toISOString().slice(0, 10) : null,
    emergencyContact: row.emergencyContact,
    status: row.status,
    marketingConsent: row.marketingConsent,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function getAuthMe(prisma: PrismaClient, auth: AuthContext): Promise<AuthMeDto> {
  const [memberRow, staffRow] = await Promise.all([
    auth.member
      ? prisma.memberProfile.findUnique({ where: { id: auth.member.id } })
      : null,
    auth.staff
      ? prisma.staffProfile.findUnique({
          where: { id: auth.staff.id },
          include: {
            staffRoles: { include: { role: true } },
            permissionOverrides: { include: { permission: true } },
          },
        })
      : null,
  ])

  const staffDto: StaffProfileDto | null =
    staffRow && auth.staff
      ? {
          id: staffRow.id,
          authUserId: staffRow.authUserId,
          email: staffRow.emailNormalized,
          fullName: staffRow.fullName,
          phone: staffRow.phone,
          defaultBranchId: staffRow.defaultBranchId,
          status: staffRow.status,
          roles: staffRow.staffRoles.map((sr) => ({
            id: sr.role.id,
            key: sr.role.key,
            label: sr.role.label,
          })),
          overrides: staffRow.permissionOverrides.map((ov) => ({
            permissionKey: ov.permission.key as PermissionKey,
            effect: ov.effect,
            reason: ov.reason,
            updatedByStaffId: ov.updatedByStaffId,
            updatedAt: ov.updatedAt.toISOString(),
          })),
          effectivePermissions: Array.from(auth.staff.effectivePermissions).sort(),
          createdAt: staffRow.createdAt.toISOString(),
          updatedAt: staffRow.updatedAt.toISOString(),
        }
      : null

  return {
    authUserId: auth.authUserId,
    email: auth.email,
    emailVerified: auth.emailVerified,
    member: memberRow ? toMemberProfileDto(memberRow) : null,
    staff: staffDto,
    roles: auth.roles,
    effectivePermissions: Array.from(auth.effectivePermissions).sort(),
  }
}

/**
 * Correction A — Guest Identity (Anti-Account-Takeover):
 * - If email belongs to an existing VERIFIED or auth-linked account: throw 409 SIGN_IN_REQUIRED
 *   without leaking any profile details or linking automatically.
 * - If email belongs to an unlinked PROVISIONAL profile: safely reuse it.
 * - Otherwise create a fresh PROVISIONAL member profile (auth_user_id = NULL).
 */
export async function resolveOrCreateProvisionalGuest(
  prisma: PrismaClient,
  input: ProvisionalGuestInput,
  requestId?: string,
): Promise<ProvisionalGuestResultDto> {
  const emailNormalized = normalizeEmail(input.email)
  const phoneNormalized = input.phone ? normalizeEgyptianMobile(input.phone) : null

  if (input.homeBranchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: input.homeBranchId },
      select: { id: true, isActive: true },
    })
    if (!branch || !branch.isActive) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Selected branch is not active.')
    }
  }

  const existing = await prisma.memberProfile.findUnique({
    where: { emailNormalized },
  })

  if (existing) {
    if (existing.authUserId !== null || existing.identityStatus === 'VERIFIED') {
      throw new AppError(
        409,
        'SIGN_IN_REQUIRED',
        'An account with this email already exists. Please sign in to continue.',
      )
    }

    await recordAuditLog(prisma, {
      action: 'identity:provisional_reused',
      entityType: 'member_profiles',
      entityId: existing.id,
      branchId: existing.homeBranchId,
      requestId,
      metadata: { identityStatus: existing.identityStatus },
    })

    return {
      memberId: existing.id,
      memberNumber: existing.memberNumber,
      identityStatus: 'PROVISIONAL',
      reusedExisting: true,
    }
  }

  const created = await prisma.memberProfile.create({
    data: {
      memberNumber: generateMemberNumber(),
      authUserId: null,
      identityStatus: 'PROVISIONAL',
      emailNormalized,
      phoneNormalized,
      fullName: input.fullName,
      homeBranchId: input.homeBranchId ?? null,
      trainingMode: input.trainingMode ?? 'INDEPENDENT',
      marketingConsent: input.marketingConsent ?? false,
      status: 'ACTIVE',
    },
  })

  await recordAuditLog(prisma, {
    action: 'identity:provisional_created',
    entityType: 'member_profiles',
    entityId: created.id,
    branchId: created.homeBranchId,
    requestId,
    metadata: { identityStatus: created.identityStatus },
  })

  return {
    memberId: created.id,
    memberNumber: created.memberNumber,
    identityStatus: 'PROVISIONAL',
    reusedExisting: false,
  }
}

/**
 * Safely links an unlinked PROVISIONAL profile to the caller's verified Supabase Auth user.
 * Caller MUST have emailVerified === true (enforced by middleware AND checked here).
 */
export async function claimProvisionalProfile(
  prisma: PrismaClient,
  auth: AuthContext,
  targetEmail?: string,
  requestId?: string,
): Promise<MemberProfileDto> {
  if (!auth.emailVerified) {
    throw new AppError(403, 'FORBIDDEN', 'Verified email ownership is required to claim a profile.')
  }

  const emailNormalized = normalizeEmail(targetEmail ?? auth.email)
  if (emailNormalized !== normalizeEmail(auth.email)) {
    throw new AppError(403, 'FORBIDDEN', 'You can only claim a provisional profile matching your verified email.')
  }

  const alreadyLinkedToCaller = await prisma.memberProfile.findUnique({
    where: { authUserId: auth.authUserId },
  })
  if (alreadyLinkedToCaller) {
    return toMemberProfileDto(alreadyLinkedToCaller)
  }

  const existingByEmail = await prisma.memberProfile.findUnique({
    where: { emailNormalized },
  })
  if (!existingByEmail) {
    throw new AppError(404, 'NOT_FOUND', 'No provisional profile found for this verified email.')
  }

  if (existingByEmail.authUserId !== null || existingByEmail.identityStatus === 'VERIFIED') {
    throw new AppError(409, 'CONFLICT', 'This profile is already linked to an authenticated account.')
  }

  const updated = await prisma.memberProfile.update({
    where: { id: existingByEmail.id },
    data: {
      authUserId: auth.authUserId,
      identityStatus: 'VERIFIED',
      emailVerifiedAt: new Date(),
    },
  })

  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: 'MEMBER',
    action: 'identity:provisional_claimed',
    entityType: 'member_profiles',
    entityId: updated.id,
    branchId: updated.homeBranchId,
    requestId,
  })

  return toMemberProfileDto(updated)
}

export async function completeOnboarding(
  prisma: PrismaClient,
  auth: AuthContext,
  input: OnboardingCompleteInput,
  requestId?: string,
): Promise<MemberProfileDto> {
  if (!auth.emailVerified) {
    throw new AppError(403, 'FORBIDDEN', 'Verify your email address before completing onboarding.')
  }

  const emailNormalized = normalizeEmail(auth.email)
  const phoneNormalized = input.phone ? normalizeEgyptianMobile(input.phone) : null

  if (input.homeBranchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: input.homeBranchId },
      select: { id: true, isActive: true },
    })
    if (!branch || !branch.isActive) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Selected branch is not active.')
    }
  }

  const existingByAuth = await prisma.memberProfile.findUnique({
    where: { authUserId: auth.authUserId },
  })
  if (existingByAuth) {
    const updated = await prisma.memberProfile.update({
      where: { id: existingByAuth.id },
      data: {
        fullName: input.fullName,
        ...(phoneNormalized ? { phoneNormalized } : {}),
        ...(input.homeBranchId !== undefined ? { homeBranchId: input.homeBranchId } : {}),
        ...(input.trainingMode ? { trainingMode: input.trainingMode } : {}),
        ...(input.marketingConsent !== undefined ? { marketingConsent: input.marketingConsent } : {}),
        identityStatus: 'VERIFIED',
        emailVerifiedAt: existingByAuth.emailVerifiedAt ?? new Date(),
      },
    })
    return toMemberProfileDto(updated)
  }

  const existingByEmail = await prisma.memberProfile.findUnique({
    where: { emailNormalized },
  })
  if (existingByEmail) {
    if (existingByEmail.authUserId !== null) {
      throw new AppError(409, 'CONFLICT', 'Email is already linked to another authenticated account.')
    }
    const upgraded = await prisma.memberProfile.update({
      where: { id: existingByEmail.id },
      data: {
        authUserId: auth.authUserId,
        identityStatus: 'VERIFIED',
        emailVerifiedAt: new Date(),
        fullName: input.fullName,
        ...(phoneNormalized ? { phoneNormalized } : {}),
        ...(input.homeBranchId !== undefined ? { homeBranchId: input.homeBranchId } : {}),
        ...(input.trainingMode ? { trainingMode: input.trainingMode } : {}),
        ...(input.marketingConsent !== undefined ? { marketingConsent: input.marketingConsent } : {}),
      },
    })

    await recordAuditLog(prisma, {
      actorId: auth.authUserId,
      actorRole: 'MEMBER',
      action: 'identity:onboarding_linked_provisional',
      entityType: 'member_profiles',
      entityId: upgraded.id,
      branchId: upgraded.homeBranchId,
      requestId,
    })

    return toMemberProfileDto(upgraded)
  }

  const created = await prisma.memberProfile.create({
    data: {
      memberNumber: generateMemberNumber(),
      authUserId: auth.authUserId,
      identityStatus: 'VERIFIED',
      emailNormalized,
      emailVerifiedAt: new Date(),
      phoneNormalized,
      fullName: input.fullName,
      homeBranchId: input.homeBranchId ?? null,
      trainingMode: input.trainingMode ?? 'INDEPENDENT',
      marketingConsent: input.marketingConsent ?? false,
      status: 'ACTIVE',
    },
  })

  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: 'MEMBER',
    action: 'identity:onboarding_completed',
    entityType: 'member_profiles',
    entityId: created.id,
    branchId: created.homeBranchId,
    requestId,
  })

  return toMemberProfileDto(created)
}

export async function getOwnMemberProfile(
  prisma: PrismaClient,
  memberId: string,
): Promise<MemberProfileDto> {
  const row = await prisma.memberProfile.findUniqueOrThrow({ where: { id: memberId } })
  return toMemberProfileDto(row)
}

export async function updateOwnMemberProfile(
  prisma: PrismaClient,
  auth: AuthContext,
  memberId: string,
  input: UpdateOwnMemberProfileInput,
  requestId?: string,
): Promise<MemberProfileDto> {
  if (input.homeBranchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: input.homeBranchId },
      select: { id: true, isActive: true },
    })
    if (!branch || !branch.isActive) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Selected branch is not active.')
    }
  }

  const phoneNormalized =
    input.phone === undefined ? undefined : input.phone === null ? null : normalizeEgyptianMobile(input.phone)

  const updated = await prisma.memberProfile.update({
    where: { id: memberId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(phoneNormalized !== undefined ? { phoneNormalized } : {}),
      ...(input.homeBranchId !== undefined ? { homeBranchId: input.homeBranchId } : {}),
      ...(input.trainingMode !== undefined ? { trainingMode: input.trainingMode } : {}),
      ...(input.dateOfBirth !== undefined
        ? { dateOfBirth: input.dateOfBirth ? new Date(`${input.dateOfBirth}T00:00:00.000Z`) : null }
        : {}),
      ...(input.emergencyContact !== undefined ? { emergencyContact: input.emergencyContact } : {}),
      ...(input.marketingConsent !== undefined ? { marketingConsent: input.marketingConsent } : {}),
    },
  })

  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: 'MEMBER',
    action: 'member:profile_updated_self',
    entityType: 'member_profiles',
    entityId: updated.id,
    branchId: updated.homeBranchId,
    requestId,
  })

  return toMemberProfileDto(updated)
}
