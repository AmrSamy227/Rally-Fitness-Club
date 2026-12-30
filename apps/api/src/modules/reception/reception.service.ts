import type { Prisma, PrismaClient } from '@prisma/client'
import type {
  AccessLogDto,
  AccessPointDto,
  AttendanceRecordDto,
  CheckInResultDto,
  PlanSnapshotDto,
  ReceptionLookupItemDto,
} from '@rally/shared'
import { normalizeEgyptianMobile } from '@rally/shared'

import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'
import { hashCredentialToken } from '../cards/cards.service'
import { getCairoBusinessDayEndUtc } from '../catalog/pricing'
import {
  deductVisitInTx,
  validateAccessEntitlement,
} from '../memberships/access-engine.service'

function getCairoDayStartUtc(now: Date): Date {
  const dayEnd = getCairoBusinessDayEndUtc(now)
  return new Date(dayEnd.getTime() - 24 * 60 * 60 * 1000 + 1)
}

function toAttendanceDto(row: {
  id: string
  memberId: string
  subscriptionId: string
  branchId: string
  accessPointId: string
  credentialType: AttendanceRecordDto['credentialType']
  checkedInAt: Date
  checkedOutAt: Date | null
  receptionStaffId: string | null
  isCorrected: boolean
  correctionNote: string | null
  member?: { memberNumber: string; fullName: string }
  subscription?: { planSnapshotJson: unknown }
  branch?: { name: string }
  accessPoint?: { name: string }
}): AttendanceRecordDto {
  const snap = row.subscription?.planSnapshotJson as PlanSnapshotDto | undefined
  return {
    id: row.id,
    memberId: row.memberId,
    ...(row.member ? { memberNumber: row.member.memberNumber, memberName: row.member.fullName } : {}),
    subscriptionId: row.subscriptionId,
    ...(snap?.planName ? { planName: snap.planName } : {}),
    branchId: row.branchId,
    ...(row.branch ? { branchName: row.branch.name } : {}),
    accessPointId: row.accessPointId,
    ...(row.accessPoint ? { accessPointName: row.accessPoint.name } : {}),
    credentialType: row.credentialType,
    checkedInAt: row.checkedInAt.toISOString(),
    checkedOutAt: row.checkedOutAt ? row.checkedOutAt.toISOString() : null,
    receptionStaffId: row.receptionStaffId,
    isCorrected: row.isCorrected,
    correctionNote: row.correctionNote,
  }
}

function toAccessLogDto(row: {
  id: string
  branchId: string
  accessPointId: string | null
  credentialId: string | null
  memberId: string | null
  rawMethod: AccessLogDto['rawMethod']
  decision: AccessLogDto['decision']
  denialReason: string | null
  receptionStaffId: string | null
  attendanceId: string | null
  createdAt: Date
  branch?: { name: string }
  accessPoint?: { name: string } | null
  member?: { memberNumber: string; fullName: string } | null
}): AccessLogDto {
  return {
    id: row.id,
    branchId: row.branchId,
    ...(row.branch ? { branchName: row.branch.name } : {}),
    accessPointId: row.accessPointId,
    ...(row.accessPoint !== undefined ? { accessPointName: row.accessPoint?.name ?? null } : {}),
    credentialId: row.credentialId,
    memberId: row.memberId,
    ...(row.member !== undefined
      ? {
          memberNumber: row.member?.memberNumber ?? null,
          memberName: row.member?.fullName ?? null,
        }
      : {}),
    rawMethod: row.rawMethod,
    decision: row.decision,
    denialReason: row.denialReason,
    receptionStaffId: row.receptionStaffId,
    attendanceId: row.attendanceId,
    createdAt: row.createdAt.toISOString(),
  }
}

async function resolveAccessPoint(
  prisma: PrismaClient,
  branchId: string,
  accessPointId?: string,
): Promise<AccessPointDto> {
  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    select: { id: true, isActive: true },
  })
  if (!branch || !branch.isActive) {
    throw new AppError(404, 'NOT_FOUND', 'Operational branch not found or inactive.')
  }

  const ap = accessPointId
    ? await prisma.accessPoint.findFirst({
        where: { id: accessPointId, branchId, isActive: true },
      })
    : await prisma.accessPoint.findFirst({
        where: { branchId, isActive: true },
        orderBy: [{ code: 'asc' }],
      })

  if (!ap) {
    throw new AppError(404, 'NOT_FOUND', 'No active access point found for this branch.')
  }

  return {
    id: ap.id,
    branchId: ap.branchId,
    code: ap.code,
    name: ap.name,
    requiredEntitlementCode: ap.requiredEntitlementCode,
    isActive: ap.isActive,
  }
}

async function logAccessAttempt(
  db: PrismaClient | Prisma.TransactionClient,
  params: {
    branchId: string
    accessPointId: string | null
    credentialId: string | null
    memberId: string | null
    rawMethod: 'QR' | 'BARCODE' | 'MANUAL'
    decision: 'GRANTED' | 'ALREADY_CHECKED_IN' | 'DENIED'
    denialReason: string | null
    receptionStaffId: string | null
    attendanceId: string | null
  },
) {
  return db.accessLog.create({
    data: {
      branchId: params.branchId,
      accessPointId: params.accessPointId,
      credentialId: params.credentialId,
      memberId: params.memberId,
      rawMethod: params.rawMethod,
      decision: params.decision,
      denialReason: params.denialReason,
      receptionStaffId: params.receptionStaffId,
      attendanceId: params.attendanceId,
    },
  })
}

export async function listBranchAccessPoints(
  prisma: PrismaClient,
  branchId?: string,
): Promise<AccessPointDto[]> {
  const rows = await prisma.accessPoint.findMany({
    where: {
      isActive: true,
      ...(branchId ? { branchId } : {}),
    },
    orderBy: [{ branchId: 'asc' }, { code: 'asc' }],
  })
  return rows.map((ap) => ({
    id: ap.id,
    branchId: ap.branchId,
    code: ap.code,
    name: ap.name,
    requiredEntitlementCode: ap.requiredEntitlementCode,
    isActive: ap.isActive,
  }))
}

export async function performCheckIn(
  prisma: PrismaClient,
  params: {
    branchId: string
    accessPointId?: string
    credentialType: 'QR' | 'BARCODE' | 'MANUAL'
    credentialValue?: string
    memberId?: string
    receptionStaffId: string | null
    idempotencyKey?: string
    now?: Date
  },
): Promise<CheckInResultDto> {
  const now = params.now ?? new Date()
  const accessPoint = await resolveAccessPoint(prisma, params.branchId, params.accessPointId)

  // 1. Resolve credential / member
  let credentialId: string | null = null
  let targetMemberId: string | null = null

  if (params.credentialType === 'QR') {
    const tokenHash = hashCredentialToken(params.credentialValue ?? '')
    const cred = await prisma.accessCredential.findUnique({
      where: { tokenHash },
      select: { id: true, memberId: true, status: true, revokedReason: true },
    })
    if (!cred) {
      const log = await logAccessAttempt(prisma, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId: null,
        memberId: null,
        rawMethod: 'QR',
        decision: 'DENIED',
        denialReason: 'CREDENTIAL_NOT_FOUND',
        receptionStaffId: params.receptionStaffId,
        attendanceId: null,
      })
      return {
        decision: 'DENIED',
        reason: 'QR credential not recognized.',
        replayed: false,
        visitDeducted: false,
        visitsRemaining: null,
        sameDayReentry: false,
        member: null,
        subscription: null,
        attendance: null,
        accessLogId: log.id,
      }
    }
    credentialId = cred.id
    targetMemberId = cred.memberId
    if (cred.status !== 'ACTIVE') {
      const log = await logAccessAttempt(prisma, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId: cred.id,
        memberId: cred.memberId,
        rawMethod: 'QR',
        decision: 'DENIED',
        denialReason: `CREDENTIAL_${cred.status}`,
        receptionStaffId: params.receptionStaffId,
        attendanceId: null,
      })
      return {
        decision: 'DENIED',
        reason:
          cred.status === 'REVOKED'
            ? `Digital card has been revoked${cred.revokedReason ? `: ${cred.revokedReason}` : '.'}`
            : 'This QR code has been replaced. Ask the member to show their latest card.',
        replayed: false,
        visitDeducted: false,
        visitsRemaining: null,
        sameDayReentry: false,
        member: null,
        subscription: null,
        attendance: null,
        accessLogId: log.id,
      }
    }
  } else if (params.credentialType === 'BARCODE') {
    const rawBarcode = (params.credentialValue ?? '').trim()
    const cred = await prisma.accessCredential.findUnique({
      where: { barcodeValue: rawBarcode },
      select: { id: true, memberId: true, status: true, revokedReason: true },
    })
    if (!cred) {
      const log = await logAccessAttempt(prisma, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId: null,
        memberId: null,
        rawMethod: 'BARCODE',
        decision: 'DENIED',
        denialReason: 'CREDENTIAL_NOT_FOUND',
        receptionStaffId: params.receptionStaffId,
        attendanceId: null,
      })
      return {
        decision: 'DENIED',
        reason: 'Barcode not recognized.',
        replayed: false,
        visitDeducted: false,
        visitsRemaining: null,
        sameDayReentry: false,
        member: null,
        subscription: null,
        attendance: null,
        accessLogId: log.id,
      }
    }
    credentialId = cred.id
    targetMemberId = cred.memberId
    if (cred.status !== 'ACTIVE') {
      const log = await logAccessAttempt(prisma, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId: cred.id,
        memberId: cred.memberId,
        rawMethod: 'BARCODE',
        decision: 'DENIED',
        denialReason: `CREDENTIAL_${cred.status}`,
        receptionStaffId: params.receptionStaffId,
        attendanceId: null,
      })
      return {
        decision: 'DENIED',
        reason:
          cred.status === 'REVOKED'
            ? `Digital card has been revoked${cred.revokedReason ? `: ${cred.revokedReason}` : '.'}`
            : 'This barcode has been replaced.',
        replayed: false,
        visitDeducted: false,
        visitsRemaining: null,
        sameDayReentry: false,
        member: null,
        subscription: null,
        attendance: null,
        accessLogId: log.id,
      }
    }
  } else {
    // MANUAL lookup by memberId or memberNumber
    if (params.memberId) {
      targetMemberId = params.memberId
    } else if (params.credentialValue) {
      const val = params.credentialValue.trim()
      const member = await prisma.memberProfile.findFirst({
        where: {
          OR: [
            { memberNumber: { equals: val, mode: 'insensitive' } },
            ...(normalizeEgyptianMobile(val) ? [{ phoneNormalized: normalizeEgyptianMobile(val)! }] : []),
          ],
        },
        select: { id: true },
      })
      targetMemberId = member?.id ?? null
    }
    if (!targetMemberId) {
      const log = await logAccessAttempt(prisma, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId: null,
        memberId: null,
        rawMethod: 'MANUAL',
        decision: 'DENIED',
        denialReason: 'MEMBER_NOT_FOUND',
        receptionStaffId: params.receptionStaffId,
        attendanceId: null,
      })
      return {
        decision: 'DENIED',
        reason: 'Member not found.',
        replayed: false,
        visitDeducted: false,
        visitsRemaining: null,
        sameDayReentry: false,
        member: null,
        subscription: null,
        attendance: null,
        accessLogId: log.id,
      }
    }
  }

  // Read same_day_reentry_consumes_visit policy outside/before lock
  const reentrySetting = await prisma.siteSetting.findUnique({
    where: { key: 'same_day_reentry_consumes_visit' },
    select: { valueJson: true },
  })
  const sameDayReentryConsumesVisit = reentrySetting?.valueJson === true

  try {
    return await prisma.$transaction(async (tx) => {
      // Lock member row to serialize concurrent check-ins for the same member
      const lockedMembers = await tx.$queryRaw<
        Array<{ id: string; member_number: string; full_name: string; status: string }>
      >`
        SELECT id, member_number, full_name, status::text
        FROM public.member_profiles
        WHERE id = ${targetMemberId}::uuid
        FOR UPDATE
      `
      const member = lockedMembers[0]
      if (!member) {
        const log = await logAccessAttempt(tx, {
          branchId: params.branchId,
          accessPointId: accessPoint.id,
          credentialId,
          memberId: null,
          rawMethod: params.credentialType,
          decision: 'DENIED',
          denialReason: 'MEMBER_NOT_FOUND',
          receptionStaffId: params.receptionStaffId,
          attendanceId: null,
        })
        return {
          decision: 'DENIED',
          reason: 'Member profile not found.',
          replayed: false,
          visitDeducted: false,
          visitsRemaining: null,
          sameDayReentry: false,
          member: null,
          subscription: null,
          attendance: null,
          accessLogId: log.id,
        }
      }

      const memberSummary = {
        id: member.id,
        memberNumber: member.member_number,
        fullName: member.full_name,
        status: member.status as CheckInResultDto['member'] extends infer T
          ? T extends { status: infer S }
            ? S
            : never
          : never,
      }

      if (member.status !== 'ACTIVE') {
        const log = await logAccessAttempt(tx, {
          branchId: params.branchId,
          accessPointId: accessPoint.id,
          credentialId,
          memberId: member.id,
          rawMethod: params.credentialType,
          decision: 'DENIED',
          denialReason: `MEMBER_${member.status}`,
          receptionStaffId: params.receptionStaffId,
          attendanceId: null,
        })
        return {
          decision: 'DENIED',
          reason: `Member account is ${member.status.toLowerCase()}.`,
          replayed: false,
          visitDeducted: false,
          visitsRemaining: null,
          sameDayReentry: false,
          member: memberSummary,
          subscription: null,
          attendance: null,
          accessLogId: log.id,
        }
      }

      // Check for open attendance session -> ALREADY_CHECKED_IN without debiting!
      const openAttendance = await tx.attendanceRecord.findFirst({
        where: { memberId: member.id, checkedOutAt: null },
        include: {
          member: { select: { memberNumber: true, fullName: true } },
          subscription: { select: { planSnapshotJson: true } },
          branch: { select: { name: true } },
          accessPoint: { select: { name: true } },
        },
      })
      if (openAttendance) {
        const log = await logAccessAttempt(tx, {
          branchId: params.branchId,
          accessPointId: accessPoint.id,
          credentialId,
          memberId: member.id,
          rawMethod: params.credentialType,
          decision: 'ALREADY_CHECKED_IN',
          denialReason: 'OPEN_ATTENDANCE_SESSION',
          receptionStaffId: params.receptionStaffId,
          attendanceId: openAttendance.id,
        })
        return {
          decision: 'ALREADY_CHECKED_IN',
          reason: 'Member already has an open check-in session. Check out first before re-entering.',
          replayed: false,
          visitDeducted: false,
          visitsRemaining: null,
          sameDayReentry: false,
          member: memberSummary,
          subscription: null,
          attendance: toAttendanceDto(openAttendance),
          accessLogId: log.id,
        }
      }

      // Pick candidate subscription (prioritize ACTIVE, then latest non-terminal)
      const candidates = await tx.subscription.findMany({
        where: {
          memberId: member.id,
          status: { in: ['ACTIVE', 'SCHEDULED', 'SUSPENDED', 'EXHAUSTED', 'PENDING_PAYMENT', 'EXPIRED'] },
        },
        include: { visitBalance: true },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 10,
      })

      const activeCandidate =
        candidates.find(
          (s) =>
            s.status === 'ACTIVE' &&
            (s.allowedBranchIds.length === 0 || s.allowedBranchIds.includes(params.branchId)),
        ) ?? candidates[0]

      if (!activeCandidate) {
        const log = await logAccessAttempt(tx, {
          branchId: params.branchId,
          accessPointId: accessPoint.id,
          credentialId,
          memberId: member.id,
          rawMethod: params.credentialType,
          decision: 'DENIED',
          denialReason: 'NO_ACTIVE_SUBSCRIPTION',
          receptionStaffId: params.receptionStaffId,
          attendanceId: null,
        })
        return {
          decision: 'DENIED',
          reason: 'Member has no active membership or access pass.',
          replayed: false,
          visitDeducted: false,
          visitsRemaining: null,
          sameDayReentry: false,
          member: memberSummary,
          subscription: null,
          attendance: null,
          accessLogId: log.id,
        }
      }

      const validation = await validateAccessEntitlement(tx, {
        subscriptionId: activeCandidate.id,
        branchId: params.branchId,
        now,
      })

      const snapshot = activeCandidate.planSnapshotJson as unknown as PlanSnapshotDto
      const subSummary = {
        id: activeCandidate.id,
        planName: snapshot?.planName ?? 'Membership',
        planType: activeCandidate.planType,
        status: activeCandidate.status,
        endsAt: activeCandidate.endsAt ? activeCandidate.endsAt.toISOString() : null,
      }

      if (!validation.allowed) {
        const log = await logAccessAttempt(tx, {
          branchId: params.branchId,
          accessPointId: accessPoint.id,
          credentialId,
          memberId: member.id,
          rawMethod: params.credentialType,
          decision: 'DENIED',
          denialReason: validation.code ?? 'ACCESS_DENIED',
          receptionStaffId: params.receptionStaffId,
          attendanceId: null,
        })
        return {
          decision: 'DENIED',
          reason: validation.reason ?? 'Access denied.',
          replayed: false,
          visitDeducted: false,
          visitsRemaining: validation.visitsRemaining ?? null,
          sameDayReentry: false,
          member: memberSummary,
          subscription: subSummary,
          attendance: null,
          accessLogId: log.id,
        }
      }

      // Check access-point-specific entitlement if configured (e.g. sauna-access)
      if (accessPoint.requiredEntitlementCode) {
        const hasEntitlement = snapshot?.entitlements?.some(
          (e) => e.benefitCode === accessPoint.requiredEntitlementCode && e.isIncluded,
        )
        if (!hasEntitlement) {
          const log = await logAccessAttempt(tx, {
            branchId: params.branchId,
            accessPointId: accessPoint.id,
            credentialId,
            memberId: member.id,
            rawMethod: params.credentialType,
            decision: 'DENIED',
            denialReason: 'ENTITLEMENT_NOT_INCLUDED',
            receptionStaffId: params.receptionStaffId,
            attendanceId: null,
          })
          return {
            decision: 'DENIED',
            reason: `Plan does not include access to ${accessPoint.name}.`,
            replayed: false,
            visitDeducted: false,
            visitsRemaining: validation.visitsRemaining ?? null,
            sameDayReentry: false,
            member: memberSummary,
            subscription: subSummary,
            attendance: null,
            accessLogId: log.id,
          }
        }
      }

      // Check same-day re-entry (closed attendance earlier on the same Cairo day)
      const cairoDayStart = getCairoDayStartUtc(now)
      const earlierToday = await tx.attendanceRecord.findFirst({
        where: {
          memberId: member.id,
          subscriptionId: activeCandidate.id,
          checkedInAt: { gte: cairoDayStart },
          checkedOutAt: { not: null },
        },
        select: { id: true },
      })
      const sameDayReentry = Boolean(earlierToday)

      // Create attendance record
      const attendance = await tx.attendanceRecord.create({
        data: {
          memberId: member.id,
          subscriptionId: activeCandidate.id,
          branchId: params.branchId,
          accessPointId: accessPoint.id,
          credentialType: params.credentialType,
          checkedInAt: now,
          receptionStaffId: params.receptionStaffId,
        },
        include: {
          member: { select: { memberNumber: true, fullName: true } },
          subscription: { select: { planSnapshotJson: true } },
          branch: { select: { name: true } },
          accessPoint: { select: { name: true } },
        },
      })

      let visitDeducted = false
      let visitsRemaining: number | null = activeCandidate.visitBalance?.visitsRemaining ?? null
      let finalSubStatus = activeCandidate.status

      if (activeCandidate.planType === 'VISIT_BASED' || activeCandidate.planType === 'DAILY_PASS') {
        const skipVisitDebitForReentry = sameDayReentry && !sameDayReentryConsumesVisit
        if (!skipVisitDebitForReentry) {
          const debit = await deductVisitInTx(tx, {
            subscriptionId: activeCandidate.id,
            branchId: params.branchId,
            attendanceId: attendance.id,
            idempotencyKey: params.idempotencyKey ? `checkin:${params.idempotencyKey}` : undefined,
            sameDayReentry,
            actorStaffId: params.receptionStaffId,
            reason: `Reception check-in at ${accessPoint.name}`,
            now,
          })
          visitDeducted = debit.debited
          visitsRemaining = debit.visitsRemaining
          finalSubStatus = debit.subscriptionStatus as typeof finalSubStatus
        }
      }

      const log = await logAccessAttempt(tx, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId,
        memberId: member.id,
        rawMethod: params.credentialType,
        decision: 'GRANTED',
        denialReason: null,
        receptionStaffId: params.receptionStaffId,
        attendanceId: attendance.id,
      })

      return {
        decision: 'GRANTED',
        reason: sameDayReentry && !visitDeducted ? 'Same-day re-entry granted without additional visit debit.' : null,
        replayed: false,
        visitDeducted,
        visitsRemaining,
        sameDayReentry,
        member: memberSummary,
        subscription: { ...subSummary, status: finalSubStatus },
        attendance: toAttendanceDto(attendance),
        accessLogId: log.id,
      }
    })
  } catch (err) {
    if (err instanceof AppError && err.statusCode >= 400 && err.statusCode < 500) {
      const log = await logAccessAttempt(prisma, {
        branchId: params.branchId,
        accessPointId: accessPoint.id,
        credentialId,
        memberId: targetMemberId,
        rawMethod: params.credentialType,
        decision: 'DENIED',
        denialReason: err.code,
        receptionStaffId: params.receptionStaffId,
        attendanceId: null,
      })
      return {
        decision: 'DENIED',
        reason: err.message,
        replayed: false,
        visitDeducted: false,
        visitsRemaining: null,
        sameDayReentry: false,
        member: null,
        subscription: null,
        attendance: null,
        accessLogId: log.id,
      }
    }
    throw err
  }
}

export async function performCheckOut(
  prisma: PrismaClient,
  params: {
    attendanceId: string
    actorAuthUserId: string
    actorStaffId: string | null
    requestId?: string
  },
): Promise<AttendanceRecordDto> {
  const existing = await prisma.attendanceRecord.findUnique({
    where: { id: params.attendanceId },
  })
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Attendance record not found.')
  }
  if (existing.checkedOutAt) {
    throw new AppError(409, 'CONFLICT', 'Attendance session is already checked out.')
  }

  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.attendanceRecord.update({
      where: { id: params.attendanceId },
      data: { checkedOutAt: now },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        subscription: { select: { planSnapshotJson: true } },
        branch: { select: { name: true } },
        accessPoint: { select: { name: true } },
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: params.actorStaffId ?? params.actorAuthUserId,
      action: 'ATTENDANCE_CHECKOUT',
      entityType: 'attendance_records',
      entityId: row.id,
      branchId: row.branchId,
      metadata: {
        memberId: row.memberId,
        branchId: row.branchId,
        checkedOutAt: now.toISOString(),
      },
      requestId: params.requestId,
    })

    return row
  })

  return toAttendanceDto(updated)
}

export async function lookupMembersForReception(
  prisma: PrismaClient,
  query: string,
): Promise<ReceptionLookupItemDto[]> {
  const q = query.trim()
  if (!q) return []
  const maybeMobile = normalizeEgyptianMobile(q)

  const members = await prisma.memberProfile.findMany({
    where: {
      OR: [
        { memberNumber: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
        { emailNormalized: { contains: q.toLowerCase(), mode: 'insensitive' } },
        ...(maybeMobile ? [{ phoneNormalized: maybeMobile }] : [{ phoneNormalized: { contains: q } }]),
      ],
    },
    include: {
      attendanceRecords: {
        where: { checkedOutAt: null },
        take: 1,
        orderBy: { checkedInAt: 'desc' },
      },
      subscriptions: {
        where: { status: { in: ['ACTIVE', 'SCHEDULED', 'SUSPENDED', 'EXHAUSTED'] } },
        include: { visitBalance: true },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 1,
      },
    },
    take: 15,
    orderBy: { createdAt: 'desc' },
  })

  return members.map((m) => {
    const open = m.attendanceRecords[0] ?? null
    const sub = m.subscriptions[0] ?? null
    const snap = sub?.planSnapshotJson as PlanSnapshotDto | undefined
    return {
      id: m.id,
      memberNumber: m.memberNumber,
      fullName: m.fullName,
      phoneNormalized: m.phoneNormalized,
      emailNormalized: m.emailNormalized,
      status: m.status,
      openAttendanceId: open?.id ?? null,
      openCheckedInAt: open ? open.checkedInAt.toISOString() : null,
      activeSubscription: sub
        ? {
            id: sub.id,
            planName: snap?.planName ?? 'Membership',
            planType: sub.planType,
            status: sub.status,
            endsAt: sub.endsAt ? sub.endsAt.toISOString() : null,
            visitsRemaining: sub.visitBalance?.visitsRemaining ?? null,
          }
        : null,
    }
  })
}

export async function getReceptionFeed(
  prisma: PrismaClient,
  branchId?: string,
  limit = 25,
): Promise<AccessLogDto[]> {
  const rows = await prisma.accessLog.findMany({
    where: branchId ? { branchId } : undefined,
    include: {
      branch: { select: { name: true } },
      accessPoint: { select: { name: true } },
      member: { select: { memberNumber: true, fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(limit, 1), 100),
  })
  return rows.map(toAccessLogDto)
}

export async function listOwnAttendance(
  prisma: PrismaClient,
  memberId: string,
  limit = 30,
): Promise<AttendanceRecordDto[]> {
  const rows = await prisma.attendanceRecord.findMany({
    where: { memberId },
    include: {
      subscription: { select: { planSnapshotJson: true } },
      branch: { select: { name: true } },
      accessPoint: { select: { name: true } },
    },
    orderBy: { checkedInAt: 'desc' },
    take: Math.min(Math.max(limit, 1), 100),
  })
  return rows.map(toAttendanceDto)
}

export async function listAdminAttendance(
  prisma: PrismaClient,
  filters: { branchId?: string; memberId?: string; openOnly?: boolean; limit?: number },
): Promise<AttendanceRecordDto[]> {
  const rows = await prisma.attendanceRecord.findMany({
    where: {
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
      ...(filters.openOnly ? { checkedOutAt: null } : {}),
    },
    include: {
      member: { select: { memberNumber: true, fullName: true } },
      subscription: { select: { planSnapshotJson: true } },
      branch: { select: { name: true } },
      accessPoint: { select: { name: true } },
    },
    orderBy: { checkedInAt: 'desc' },
    take: Math.min(Math.max(filters.limit ?? 50, 1), 500),
  })
  return rows.map(toAttendanceDto)
}

export async function exportAdminAttendanceCsv(
  prisma: PrismaClient,
  filters: { branchId?: string; memberId?: string; openOnly?: boolean },
): Promise<string> {
  const rows = await listAdminAttendance(prisma, { ...filters, limit: 500 })
  const header = [
    'attendance_id',
    'member_number',
    'member_name',
    'plan_name',
    'branch_name',
    'access_point',
    'credential_type',
    'checked_in_at',
    'checked_out_at',
    'is_corrected',
    'correction_note',
  ].join(',')

  const escapeCsv = (val: string | boolean | null | undefined) => {
    const s = String(val ?? '')
    return `"${s.replace(/"/g, '""')}"`
  }

  const lines = rows.map((r) =>
    [
      r.id,
      r.memberNumber ?? '',
      r.memberName ?? '',
      r.planName ?? '',
      r.branchName ?? '',
      r.accessPointName ?? '',
      r.credentialType,
      r.checkedInAt,
      r.checkedOutAt ?? '',
      r.isCorrected,
      r.correctionNote ?? '',
    ]
      .map(escapeCsv)
      .join(','),
  )

  return [header, ...lines].join('\n')
}

export async function correctAttendance(
  prisma: PrismaClient,
  params: {
    attendanceId: string
    correctionNote: string
    checkedOutAt?: string
    actorAuthUserId: string
    actorStaffId: string | null
    requestId?: string
  },
): Promise<AttendanceRecordDto> {
  const existing = await prisma.attendanceRecord.findUnique({
    where: { id: params.attendanceId },
  })
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Attendance record not found.')
  }

  const nextCheckedOut = params.checkedOutAt ? new Date(params.checkedOutAt) : existing.checkedOutAt
  if (nextCheckedOut && nextCheckedOut < existing.checkedInAt) {
    throw new AppError(400, 'VALIDATION_ERROR', 'checkedOutAt cannot be earlier than checkedInAt.')
  }

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.attendanceRecord.update({
      where: { id: params.attendanceId },
      data: {
        isCorrected: true,
        correctionNote: params.correctionNote,
        ...(params.checkedOutAt ? { checkedOutAt: nextCheckedOut } : {}),
      },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        subscription: { select: { planSnapshotJson: true } },
        branch: { select: { name: true } },
        accessPoint: { select: { name: true } },
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: params.actorStaffId ?? params.actorAuthUserId,
      action: 'ATTENDANCE_CORRECTED',
      entityType: 'attendance_records',
      entityId: row.id,
      branchId: row.branchId,
      reason: params.correctionNote,
      metadata: {
        previousCheckedOutAt: existing.checkedOutAt?.toISOString() ?? null,
        nextCheckedOutAt: nextCheckedOut?.toISOString() ?? null,
      },
      requestId: params.requestId,
    })

    return row
  })

  return toAttendanceDto(updated)
}

export async function listAdminAccessLogs(
  prisma: PrismaClient,
  filters: { branchId?: string; memberId?: string; decision?: 'GRANTED' | 'ALREADY_CHECKED_IN' | 'DENIED'; limit?: number },
): Promise<AccessLogDto[]> {
  const rows = await prisma.accessLog.findMany({
    where: {
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
      ...(filters.decision ? { decision: filters.decision } : {}),
    },
    include: {
      branch: { select: { name: true } },
      accessPoint: { select: { name: true } },
      member: { select: { memberNumber: true, fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(filters.limit ?? 50, 1), 200),
  })
  return rows.map(toAccessLogDto)
}
