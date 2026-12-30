import type { PrismaClient } from '@prisma/client'
import type {
  AdminCreatePtPackageInput,
  AssignMemberTrainerInput,
  CancelPtBookingInput,
  CompletePtSessionInput,
  CreatePtBookingInput,
  CreatePtPlanInput,
  MemberPtPackageDto,
  NoShowPtSessionInput,
  PtPlanDto,
  PtSessionDto,
  ReschedulePtBookingInput,
  TrainerAssignmentDto,
  UpdatePtPlanInput,
} from '@rally/shared'

import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'
import {
  getCairoDateParts,
  parseHhmmMinutes,
} from '../trainers/trainers.service'

const DEFAULT_PT_CANCEL_CUTOFF_HOURS = 12

async function emitPtNotification(
  prisma: PrismaClient,
  event: {
    type:
      | 'PT_BOOKING_CONFIRMED'
      | 'PT_BOOKING_CANCELLED'
      | 'PT_BOOKING_RESCHEDULED'
      | 'PT_SESSION_COMPLETED'
      | 'PT_SESSION_NO_SHOW'
      | 'TRAINER_ASSIGNED'
    memberId: string
    trainerId: string
    entityId: string
    summary: string
  },
) {
  // Mock/audit notification dispatch — never sends real emails or SMS
  await recordAuditLog(prisma, {
    actorRole: 'SYSTEM',
    actorId: 'pt-notification-dispatcher',
    action: `NOTIFICATION_${event.type}`,
    entityType: 'notifications_mock',
    entityId: event.entityId,
    metadata: {
      channel: 'MOCK_LOG',
      memberId: event.memberId,
      trainerId: event.trainerId,
      summary: event.summary,
    },
  })
}

function toPtPlanDto(row: {
  id: string
  code: string
  name: string
  description: string
  sessionsIncluded: number
  validityDays: number
  priceEgp: { toFixed: (d: number) => string } | null
  allowedBranchIds: string[]
  eligibleSpecialties: string[]
  catalogStatus: PtPlanDto['catalogStatus']
  isActive: boolean
  isPublic: boolean
  isDemo: boolean
  sortOrder: number
}): PtPlanDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    sessionsIncluded: row.sessionsIncluded,
    validityDays: row.validityDays,
    priceEgp: row.priceEgp ? row.priceEgp.toFixed(2) : null,
    allowedBranchIds: row.allowedBranchIds,
    eligibleSpecialties: row.eligibleSpecialties,
    catalogStatus: row.catalogStatus,
    isActive: row.isActive,
    isPublic: row.isPublic,
    isDemo: row.isDemo,
    sortOrder: row.sortOrder,
  }
}

function toPtPackageDto(row: {
  id: string
  memberId: string
  ptPlanId: string
  branchId: string
  assignedTrainerId: string | null
  sessionsTotal: number
  sessionsUsed: number
  sessionsRemaining: number
  startsAt: Date | null
  expiresAt: Date | null
  status: MemberPtPackageDto['status']
  ptPlan: { code: string; name: string }
  assignedTrainer?: { displayName: string } | null
}): MemberPtPackageDto {
  return {
    id: row.id,
    memberId: row.memberId,
    ptPlanId: row.ptPlanId,
    planCode: row.ptPlan.code,
    planName: row.ptPlan.name,
    branchId: row.branchId,
    assignedTrainerId: row.assignedTrainerId,
    assignedTrainerName: row.assignedTrainer?.displayName ?? null,
    sessionsTotal: row.sessionsTotal,
    sessionsUsed: row.sessionsUsed,
    sessionsRemaining: row.sessionsRemaining,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    status: row.status,
  }
}

function toPtSessionDto(
  row: {
    id: string
    ptPackageId: string
    memberId: string
    trainerId: string
    branchId: string
    scheduledStart: Date
    scheduledEnd: Date
    status: PtSessionDto['status']
    completedAt: Date | null
    cancelledAt: Date | null
    cancellationReason: string | null
    rescheduleCount: number
    sessionNotes: string | null
    progressNotes: string | null
    checkedInAt: Date | null
    createdAt: Date
    member?: { memberNumber: string; fullName: string }
    trainer?: { displayName: string }
    branch?: { name: string }
  },
  includeProgressNotes: boolean,
): PtSessionDto {
  return {
    id: row.id,
    ptPackageId: row.ptPackageId,
    memberId: row.memberId,
    ...(row.member ? { memberNumber: row.member.memberNumber, memberName: row.member.fullName } : {}),
    trainerId: row.trainerId,
    ...(row.trainer ? { trainerName: row.trainer.displayName } : {}),
    branchId: row.branchId,
    ...(row.branch ? { branchName: row.branch.name } : {}),
    scheduledStart: row.scheduledStart.toISOString(),
    scheduledEnd: row.scheduledEnd.toISOString(),
    status: row.status,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
    cancellationReason: row.cancellationReason,
    rescheduleCount: row.rescheduleCount,
    sessionNotes: row.sessionNotes,
    ...(includeProgressNotes ? { progressNotes: row.progressNotes } : {}),
    checkedInAt: row.checkedInAt ? row.checkedInAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function listPublicPtPlans(prisma: PrismaClient): Promise<PtPlanDto[]> {
  const rows = await prisma.ptPlan.findMany({
    where: {
      catalogStatus: 'ACTIVE',
      isActive: true,
      isPublic: true,
      priceEgp: { not: null },
    },
    orderBy: [{ sortOrder: 'asc' }, { sessionsIncluded: 'asc' }],
  })
  return rows.map(toPtPlanDto)
}

export async function listAdminPtPlans(prisma: PrismaClient): Promise<PtPlanDto[]> {
  const rows = await prisma.ptPlan.findMany({
    orderBy: [{ sortOrder: 'asc' }, { sessionsIncluded: 'asc' }],
  })
  return rows.map(toPtPlanDto)
}

export async function createPtPlan(
  prisma: PrismaClient,
  input: CreatePtPlanInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<PtPlanDto> {
  const dup = await prisma.ptPlan.findUnique({ where: { code: input.code } })
  if (dup) throw new AppError(409, 'CONFLICT', `PT plan code "${input.code}" already exists.`)

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.ptPlan.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        sessionsIncluded: input.sessionsIncluded,
        validityDays: input.validityDays,
        priceEgp: input.priceEgp ?? null,
        allowedBranchIds: input.allowedBranchIds,
        eligibleSpecialties: input.eligibleSpecialties,
        catalogStatus: input.catalogStatus,
        isActive: input.isActive,
        isPublic: input.isPublic,
        isDemo: input.isDemo,
        sortOrder: input.sortOrder,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'PT_PLAN_CREATED',
      entityType: 'pt_plans',
      entityId: row.id,
      metadata: { code: row.code, catalogStatus: row.catalogStatus },
      requestId: actor.requestId,
    })

    return row
  })

  return toPtPlanDto(created)
}

export async function updatePtPlan(
  prisma: PrismaClient,
  planId: string,
  input: UpdatePtPlanInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<PtPlanDto> {
  const existing = await prisma.ptPlan.findUnique({ where: { id: planId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'PT plan not found.')

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.ptPlan.update({
      where: { id: planId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.sessionsIncluded !== undefined ? { sessionsIncluded: input.sessionsIncluded } : {}),
        ...(input.validityDays !== undefined ? { validityDays: input.validityDays } : {}),
        ...(input.priceEgp !== undefined ? { priceEgp: input.priceEgp } : {}),
        ...(input.allowedBranchIds !== undefined ? { allowedBranchIds: input.allowedBranchIds } : {}),
        ...(input.eligibleSpecialties !== undefined ? { eligibleSpecialties: input.eligibleSpecialties } : {}),
        ...(input.catalogStatus !== undefined ? { catalogStatus: input.catalogStatus } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
        ...(input.isDemo !== undefined ? { isDemo: input.isDemo } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'PT_PLAN_UPDATED',
      entityType: 'pt_plans',
      entityId: row.id,
      metadata: { fields: Object.keys(input) },
      requestId: actor.requestId,
    })

    return row
  })

  return toPtPlanDto(updated)
}

export async function assignMemberTrainer(
  prisma: PrismaClient,
  memberId: string,
  input: AssignMemberTrainerInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<TrainerAssignmentDto> {
  const member = await prisma.memberProfile.findUnique({ where: { id: memberId } })
  if (!member) throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')

  const trainer = await prisma.trainerProfile.findUnique({ where: { id: input.trainerId } })
  if (!trainer || trainer.status !== 'ACTIVE') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Target trainer must be ACTIVE.')
  }

  const now = new Date()
  const created = await prisma.$transaction(async (tx) => {
    if (input.assignmentType === 'PRIMARY') {
      await tx.trainerAssignment.updateMany({
        where: { memberId, assignmentType: 'PRIMARY', isActive: true },
        data: {
          isActive: false,
          endedAt: now,
          endedReason: input.endedReason ?? 'Reassigned to another primary trainer',
        },
      })
    }

    const row = await tx.trainerAssignment.create({
      data: {
        memberId,
        trainerId: input.trainerId,
        assignmentType: input.assignmentType,
        branchId: input.branchId ?? trainer.primaryBranchId ?? null,
        isActive: true,
        startedAt: now,
        assignedByStaffId: actor.staffId,
        notes: input.notes ?? null,
      },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        trainer: { select: { displayName: true, slug: true } },
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'TRAINER_ASSIGNED',
      entityType: 'trainer_assignments',
      entityId: row.id,
      metadata: { memberId, trainerId: input.trainerId, assignmentType: input.assignmentType },
      requestId: actor.requestId,
    })

    return row
  })

  await emitPtNotification(prisma, {
    type: 'TRAINER_ASSIGNED',
    memberId,
    trainerId: input.trainerId,
    entityId: created.id,
    summary: `Assigned ${created.trainer.displayName} (${input.assignmentType}) to ${created.member.memberNumber}`,
  })

  return {
    id: created.id,
    memberId: created.memberId,
    memberNumber: created.member.memberNumber,
    memberName: created.member.fullName,
    trainerId: created.trainerId,
    trainerName: created.trainer.displayName,
    trainerSlug: created.trainer.slug,
    assignmentType: created.assignmentType,
    branchId: created.branchId,
    isActive: created.isActive,
    startedAt: created.startedAt.toISOString(),
    endedAt: null,
    endedReason: null,
    notes: created.notes,
  }
}

export async function getOwnTrainerAssignment(
  prisma: PrismaClient,
  memberId: string,
): Promise<TrainerAssignmentDto[]> {
  const rows = await prisma.trainerAssignment.findMany({
    where: { memberId, isActive: true },
    include: {
      trainer: { select: { displayName: true, slug: true } },
    },
    orderBy: [{ assignmentType: 'asc' }, { startedAt: 'desc' }],
  })
  return rows.map((r) => ({
    id: r.id,
    memberId: r.memberId,
    trainerId: r.trainerId,
    trainerName: r.trainer.displayName,
    trainerSlug: r.trainer.slug,
    assignmentType: r.assignmentType,
    branchId: r.branchId,
    isActive: r.isActive,
    startedAt: r.startedAt.toISOString(),
    endedAt: r.endedAt ? r.endedAt.toISOString() : null,
    endedReason: r.endedReason,
  }))
}

export async function listMemberTrainerHistory(
  prisma: PrismaClient,
  memberId: string,
): Promise<TrainerAssignmentDto[]> {
  const rows = await prisma.trainerAssignment.findMany({
    where: { memberId },
    include: {
      member: { select: { memberNumber: true, fullName: true } },
      trainer: { select: { displayName: true, slug: true } },
    },
    orderBy: { startedAt: 'desc' },
  })
  return rows.map((r) => ({
    id: r.id,
    memberId: r.memberId,
    memberNumber: r.member.memberNumber,
    memberName: r.member.fullName,
    trainerId: r.trainerId,
    trainerName: r.trainer.displayName,
    trainerSlug: r.trainer.slug,
    assignmentType: r.assignmentType,
    branchId: r.branchId,
    isActive: r.isActive,
    startedAt: r.startedAt.toISOString(),
    endedAt: r.endedAt ? r.endedAt.toISOString() : null,
    endedReason: r.endedReason,
    notes: r.notes,
  }))
}

export async function adminCreatePtPackage(
  prisma: PrismaClient,
  input: AdminCreatePtPackageInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<MemberPtPackageDto> {
  const member = await prisma.memberProfile.findUnique({ where: { id: input.memberId } })
  if (!member) throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')

  const plan = await prisma.ptPlan.findUnique({ where: { id: input.ptPlanId } })
  if (!plan) throw new AppError(404, 'NOT_FOUND', 'PT plan not found.')

  const branch = await prisma.branch.findUnique({ where: { id: input.branchId } })
  if (!branch || !branch.isActive) {
    throw new AppError(404, 'NOT_FOUND', 'Operational branch not found or inactive.')
  }

  const now = new Date()
  const expiresAt = new Date(now.getTime() + plan.validityDays * 86_400_000)

  const created = await prisma.$transaction(async (tx) => {
    const pkg = await tx.memberPtPackage.create({
      data: {
        memberId: input.memberId,
        ptPlanId: input.ptPlanId,
        branchId: input.branchId,
        assignedTrainerId: input.assignedTrainerId ?? null,
        sessionsTotal: plan.sessionsIncluded,
        sessionsUsed: 0,
        sessionsRemaining: plan.sessionsIncluded,
        startsAt: input.activateImmediately ? now : null,
        expiresAt: input.activateImmediately ? expiresAt : null,
        status: input.activateImmediately ? 'ACTIVE' : 'PENDING_PAYMENT',
        planSnapshotJson: {
          planCode: plan.code,
          planName: plan.name,
          sessionsIncluded: plan.sessionsIncluded,
          validityDays: plan.validityDays,
        },
      },
      include: {
        ptPlan: { select: { code: true, name: true } },
        assignedTrainer: { select: { displayName: true } },
      },
    })

    await tx.ptSessionLedger.create({
      data: {
        ptPackageId: pkg.id,
        entryType: 'ALLOCATION',
        delta: plan.sessionsIncluded,
        balanceAfter: plan.sessionsIncluded,
        actorStaffId: actor.staffId,
        reason: `PT package allocated (${plan.name})`,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'PT_PACKAGE_ALLOCATED',
      entityType: 'member_pt_packages',
      entityId: pkg.id,
      branchId: input.branchId,
      metadata: { memberId: input.memberId, planCode: plan.code, sessions: plan.sessionsIncluded },
      requestId: actor.requestId,
    })

    return pkg
  })

  return toPtPackageDto(created)
}

export async function listOwnPtPackages(
  prisma: PrismaClient,
  memberId: string,
): Promise<MemberPtPackageDto[]> {
  const rows = await prisma.memberPtPackage.findMany({
    where: { memberId },
    include: {
      ptPlan: { select: { code: true, name: true } },
      assignedTrainer: { select: { displayName: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return rows.map(toPtPackageDto)
}

async function assertTrainerWindowValid(
  tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
  params: {
    trainerId: string
    branchId: string
    scheduledStart: Date
    scheduledEnd: Date
  },
) {
  const { dateStr, dayOfWeek, minutesSinceMidnight } = getCairoDateParts(params.scheduledStart)
  const endParts = getCairoDateParts(params.scheduledEnd)
  if (endParts.dateStr !== dateStr) {
    throw new AppError(400, 'VALIDATION_ERROR', 'PT session must start and end on the same Cairo calendar day.')
  }
  const startMin = minutesSinceMidnight
  const endMin = endParts.minutesSinceMidnight

  const exception = await tx.trainerAvailabilityException.findFirst({
    where: {
      trainerId: params.trainerId,
      exceptionDate: dateStr,
      OR: [{ branchId: null }, { branchId: params.branchId }],
    },
    orderBy: { createdAt: 'desc' },
  })
  if (exception?.isDayOff) {
    throw new AppError(409, 'CONFLICT', `Trainer is unavailable on ${dateStr} (${exception.reason}).`)
  }

  if (exception && !exception.isDayOff && exception.startTime && exception.endTime) {
    const eStart = parseHhmmMinutes(exception.startTime)
    const eEnd = parseHhmmMinutes(exception.endTime)
    if (startMin < eStart || endMin > eEnd) {
      throw new AppError(409, 'CONFLICT', 'Requested time is outside trainer exception window.')
    }
    return
  }

  const slots = await tx.trainerAvailability.findMany({
    where: {
      trainerId: params.trainerId,
      branchId: params.branchId,
      dayOfWeek,
      isActive: true,
    },
  })
  const fits = slots.some((s) => {
    const wStart = parseHhmmMinutes(s.startTime)
    const wEnd = parseHhmmMinutes(s.endTime)
    if (startMin < wStart || endMin > wEnd) return false
    if (s.breakStart && s.breakEnd) {
      const bStart = parseHhmmMinutes(s.breakStart)
      const bEnd = parseHhmmMinutes(s.breakEnd)
      if (startMin < bEnd && endMin > bStart) return false
    }
    return true
  })

  if (!fits) {
    throw new AppError(409, 'CONFLICT', 'Requested time is outside trainer working hours at this branch.')
  }
}

export async function createPtBooking(
  prisma: PrismaClient,
  params: {
    memberId: string
    input: CreatePtBookingInput
    now?: Date
  },
): Promise<PtSessionDto> {
  const now = params.now ?? new Date()
  const scheduledStart = new Date(params.input.scheduledStart)
  if (Number.isNaN(scheduledStart.getTime()) || scheduledStart <= now) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Scheduled start time must be in the future.')
  }
  const scheduledEnd = new Date(scheduledStart.getTime() + params.input.durationMinutes * 60_000)

  const created = await prisma.$transaction(async (tx) => {
    // Consistent lock order: 1) member_profiles -> 2) trainer_profiles -> 3) member_pt_packages
    const lockedMembers = await tx.$queryRaw<Array<{ id: string; status: string }>>`
      SELECT id, status::text
      FROM public.member_profiles
      WHERE id = ${params.memberId}::uuid
      FOR UPDATE
    `
    const member = lockedMembers[0]
    if (!member) throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')
    if (member.status !== 'ACTIVE') {
      throw new AppError(403, 'FORBIDDEN', 'Only active members can book PT sessions.')
    }

    // Lock trainer row to serialize concurrent bookings for the same trainer
    const lockedTrainers = await tx.$queryRaw<
      Array<{
        id: string
        status: string
        is_bookable: boolean
        assigned_branch_ids: string[]
      }>
    >`
      SELECT id, status::text, is_bookable, assigned_branch_ids
      FROM public.trainer_profiles
      WHERE id = ${params.input.trainerId}::uuid
      FOR UPDATE
    `
    const trainer = lockedTrainers[0]
    if (!trainer) throw new AppError(404, 'NOT_FOUND', 'Trainer not found.')
    if (trainer.status !== 'ACTIVE' || !trainer.is_bookable) {
      throw new AppError(403, 'FORBIDDEN', 'This trainer is currently not accepting bookings.')
    }
    if (
      trainer.assigned_branch_ids.length > 0 &&
      !trainer.assigned_branch_ids.includes(params.input.branchId)
    ) {
      throw new AppError(403, 'ACCESS_NOT_INCLUDED', 'Trainer is not assigned to this branch.')
    }

    // Lock PT package row & validate ownership + remaining balance
    const lockedPackages = await tx.$queryRaw<
      Array<{
        id: string
        member_id: string
        branch_id: string
        sessions_remaining: number
        expires_at: Date | null
        status: string
      }>
    >`
      SELECT id, member_id, branch_id, sessions_remaining, expires_at, status::text
      FROM public.member_pt_packages
      WHERE id = ${params.input.ptPackageId}::uuid
      FOR UPDATE
    `
    const pkg = lockedPackages[0]
    if (!pkg || pkg.member_id !== params.memberId) {
      throw new AppError(404, 'NOT_FOUND', 'PT package not found for this member.')
    }
    if (pkg.status !== 'ACTIVE') {
      throw new AppError(403, 'FORBIDDEN', `PT package is not active (${pkg.status}).`)
    }
    if (pkg.expires_at && pkg.expires_at < scheduledStart) {
      throw new AppError(403, 'SUBSCRIPTION_EXPIRED', 'PT package expires before the requested session.')
    }
    if (pkg.sessions_remaining <= 0) {
      throw new AppError(409, 'NO_REMAINING_VISITS', 'No sessions remaining in this PT package.')
    }
    if (pkg.branch_id !== params.input.branchId) {
      throw new AppError(403, 'ACCESS_NOT_INCLUDED', 'PT package is scoped to a different branch.')
    }

    // Count already scheduled future CONFIRMED/PENDING bookings on this package so member cannot over-reserve
    const activeBookedCount = await tx.ptSession.count({
      where: {
        ptPackageId: pkg.id,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    })
    if (activeBookedCount >= pkg.sessions_remaining) {
      throw new AppError(
        409,
        'CONFLICT',
        'All remaining sessions in this PT package are already booked.',
      )
    }

    await assertTrainerWindowValid(tx, {
      trainerId: params.input.trainerId,
      branchId: params.input.branchId,
      scheduledStart,
      scheduledEnd,
    })

    // Prevent trainer double-booking
    const trainerConflict = await tx.ptSession.findFirst({
      where: {
        trainerId: params.input.trainerId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        scheduledStart: { lt: scheduledEnd },
        scheduledEnd: { gt: scheduledStart },
      },
      select: { id: true },
    })
    if (trainerConflict) {
      throw new AppError(409, 'CONFLICT', 'Trainer already has a session booked in this time slot.')
    }

    // Prevent member double-booking
    const memberConflict = await tx.ptSession.findFirst({
      where: {
        memberId: params.memberId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        scheduledStart: { lt: scheduledEnd },
        scheduledEnd: { gt: scheduledStart },
      },
      select: { id: true },
    })
    if (memberConflict) {
      throw new AppError(409, 'CONFLICT', 'Member already has another PT session in this time slot.')
    }

    return tx.ptSession.create({
      data: {
        ptPackageId: pkg.id,
        memberId: params.memberId,
        trainerId: params.input.trainerId,
        branchId: params.input.branchId,
        scheduledStart,
        scheduledEnd,
        status: 'CONFIRMED',
        sessionNotes: params.input.sessionNotes ?? null,
      },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        trainer: { select: { displayName: true } },
        branch: { select: { name: true } },
      },
    })
  })

  await emitPtNotification(prisma, {
    type: 'PT_BOOKING_CONFIRMED',
    memberId: params.memberId,
    trainerId: params.input.trainerId,
    entityId: created.id,
    summary: `PT session confirmed with ${created.trainer.displayName} at ${created.scheduledStart.toISOString()}`,
  })

  return toPtSessionDto(created, false)
}

export async function listOwnPtBookings(
  prisma: PrismaClient,
  memberId: string,
): Promise<PtSessionDto[]> {
  const rows = await prisma.ptSession.findMany({
    where: { memberId },
    include: {
      trainer: { select: { displayName: true } },
      branch: { select: { name: true } },
    },
    orderBy: { scheduledStart: 'desc' },
    take: 50,
  })
  // Never expose trainer-only progressNotes to members
  return rows.map((r) => toPtSessionDto(r, false))
}

export async function getOwnPtBooking(
  prisma: PrismaClient,
  memberId: string,
  bookingId: string,
): Promise<PtSessionDto> {
  const row = await prisma.ptSession.findUnique({
    where: { id: bookingId },
    include: {
      trainer: { select: { displayName: true } },
      branch: { select: { name: true } },
    },
  })
  if (!row || row.memberId !== memberId) {
    throw new AppError(404, 'NOT_FOUND', 'PT booking not found.')
  }
  return toPtSessionDto(row, false)
}

export async function cancelPtBooking(
  prisma: PrismaClient,
  params: {
    bookingId: string
    memberId: string
    input: CancelPtBookingInput
    now?: Date
  },
): Promise<PtSessionDto> {
  const now = params.now ?? new Date()
  const cutoffSetting = await prisma.siteSetting.findUnique({
    where: { key: 'pt_cancel_cutoff_hours' },
    select: { valueJson: true },
  })
  const cutoffHours =
    typeof cutoffSetting?.valueJson === 'number' && cutoffSetting.valueJson >= 0
      ? cutoffSetting.valueJson
      : DEFAULT_PT_CANCEL_CUTOFF_HOURS

  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{
        id: string
        pt_package_id: string
        member_id: string
        trainer_id: string
        scheduled_start: Date
        status: string
      }>
    >`
      SELECT id, pt_package_id, member_id, trainer_id, scheduled_start, status::text
      FROM public.pt_sessions
      WHERE id = ${params.bookingId}::uuid
      FOR UPDATE
    `
    const session = locked[0]
    if (!session || session.member_id !== params.memberId) {
      throw new AppError(404, 'NOT_FOUND', 'PT booking not found.')
    }
    if (session.status !== 'CONFIRMED' && session.status !== 'PENDING') {
      throw new AppError(409, 'CONFLICT', `Cannot cancel session in status ${session.status}.`)
    }

    const hoursUntil = (session.scheduled_start.getTime() - now.getTime()) / 3_600_000
    const isLate = hoursUntil < cutoffHours
    const nextStatus = isLate ? 'CANCELLED_LATE' : 'CANCELLED_FREE'

    if (isLate) {
      const existingDebit = await tx.ptSessionLedger.findFirst({
        where: { ptSessionId: session.id, entryType: 'LATE_CANCEL_DEBIT' },
      })
      if (!existingDebit) {
        const pkgRows = await tx.$queryRaw<
          Array<{ id: string; sessions_used: number; sessions_remaining: number }>
        >`
          SELECT id, sessions_used, sessions_remaining
          FROM public.member_pt_packages
          WHERE id = ${session.pt_package_id}::uuid
          FOR UPDATE
        `
        const pkg = pkgRows[0]
        if (pkg && pkg.sessions_remaining > 0) {
          const nextRem = pkg.sessions_remaining - 1
          await tx.memberPtPackage.update({
            where: { id: pkg.id },
            data: {
              sessionsUsed: pkg.sessions_used + 1,
              sessionsRemaining: nextRem,
              ...(nextRem === 0 ? { status: 'EXHAUSTED' } : {}),
            },
          })
          await tx.ptSessionLedger.create({
            data: {
              ptPackageId: pkg.id,
              ptSessionId: session.id,
              entryType: 'LATE_CANCEL_DEBIT',
              delta: -1,
              balanceAfter: nextRem,
              reason: `Late cancellation (< ${cutoffHours}h cutoff): ${params.input.reason}`,
            },
          })
        }
      }
    }

    return tx.ptSession.update({
      where: { id: session.id },
      data: {
        status: nextStatus,
        cancelledAt: now,
        cancellationReason: params.input.reason,
      },
      include: {
        trainer: { select: { displayName: true } },
        branch: { select: { name: true } },
      },
    })
  })

  await emitPtNotification(prisma, {
    type: 'PT_BOOKING_CANCELLED',
    memberId: params.memberId,
    trainerId: updated.trainerId,
    entityId: updated.id,
    summary: `PT booking ${updated.status}: ${params.input.reason}`,
  })

  return toPtSessionDto(updated, false)
}

export async function reschedulePtBooking(
  prisma: PrismaClient,
  params: {
    bookingId: string
    memberId: string
    input: ReschedulePtBookingInput
    now?: Date
  },
): Promise<PtSessionDto> {
  const now = params.now ?? new Date()
  const newStart = new Date(params.input.scheduledStart)
  if (Number.isNaN(newStart.getTime()) || newStart <= now) {
    throw new AppError(400, 'VALIDATION_ERROR', 'New scheduled start must be in the future.')
  }
  const newEnd = new Date(newStart.getTime() + params.input.durationMinutes * 60_000)

  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id FROM public.member_profiles WHERE id = ${params.memberId}::uuid FOR UPDATE
    `
    const existing = await tx.ptSession.findUnique({ where: { id: params.bookingId } })
    if (!existing || existing.memberId !== params.memberId) {
      throw new AppError(404, 'NOT_FOUND', 'PT booking not found.')
    }
    if (existing.status !== 'CONFIRMED' && existing.status !== 'PENDING') {
      throw new AppError(409, 'CONFLICT', `Cannot reschedule session in status ${existing.status}.`)
    }

    await tx.$queryRaw`
      SELECT id FROM public.trainer_profiles WHERE id = ${existing.trainerId}::uuid FOR UPDATE
    `

    await assertTrainerWindowValid(tx, {
      trainerId: existing.trainerId,
      branchId: existing.branchId,
      scheduledStart: newStart,
      scheduledEnd: newEnd,
    })

    const trainerConflict = await tx.ptSession.findFirst({
      where: {
        id: { not: existing.id },
        trainerId: existing.trainerId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        scheduledStart: { lt: newEnd },
        scheduledEnd: { gt: newStart },
      },
      select: { id: true },
    })
    if (trainerConflict) {
      throw new AppError(409, 'CONFLICT', 'Trainer already has a session in the new time slot.')
    }

    const memberConflict = await tx.ptSession.findFirst({
      where: {
        id: { not: existing.id },
        memberId: params.memberId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        scheduledStart: { lt: newEnd },
        scheduledEnd: { gt: newStart },
      },
      select: { id: true },
    })
    if (memberConflict) {
      throw new AppError(409, 'CONFLICT', 'Member already has another PT session in the new time slot.')
    }

    return tx.ptSession.update({
      where: { id: existing.id },
      data: {
        scheduledStart: newStart,
        scheduledEnd: newEnd,
        rescheduleCount: existing.rescheduleCount + 1,
        sessionNotes: params.input.reason,
      },
      include: {
        trainer: { select: { displayName: true } },
        branch: { select: { name: true } },
      },
    })
  })

  await emitPtNotification(prisma, {
    type: 'PT_BOOKING_RESCHEDULED',
    memberId: params.memberId,
    trainerId: updated.trainerId,
    entityId: updated.id,
    summary: `PT booking rescheduled to ${updated.scheduledStart.toISOString()}`,
  })

  return toPtSessionDto(updated, false)
}

export async function completePtSession(
  prisma: PrismaClient,
  params: {
    sessionId: string
    trainerId?: string
    actorStaffId: string | null
    actorAuthUserId: string
    input: CompletePtSessionInput
    requestId?: string
  },
): Promise<PtSessionDto> {
  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{
        id: string
        pt_package_id: string
        member_id: string
        trainer_id: string
        status: string
      }>
    >`
      SELECT id, pt_package_id, member_id, trainer_id, status::text
      FROM public.pt_sessions
      WHERE id = ${params.sessionId}::uuid
      FOR UPDATE
    `
    const session = locked[0]
    if (!session) throw new AppError(404, 'NOT_FOUND', 'PT session not found.')
    if (params.trainerId && session.trainer_id !== params.trainerId) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot complete a session assigned to another trainer.')
    }
    if (session.status === 'COMPLETED') {
      // Idempotent replay
      const replay = await tx.ptSession.findUniqueOrThrow({
        where: { id: session.id },
        include: {
          member: { select: { memberNumber: true, fullName: true } },
          trainer: { select: { displayName: true } },
          branch: { select: { name: true } },
        },
      })
      return replay
    }
    if (session.status !== 'CONFIRMED' && session.status !== 'PENDING') {
      throw new AppError(409, 'CONFLICT', `Cannot complete session in status ${session.status}.`)
    }

    const existingDebit = await tx.ptSessionLedger.findFirst({
      where: { ptSessionId: session.id, entryType: 'SESSION_COMPLETED' },
    })
    if (!existingDebit) {
      const pkgRows = await tx.$queryRaw<
        Array<{ id: string; sessions_used: number; sessions_remaining: number }>
      >`
        SELECT id, sessions_used, sessions_remaining
        FROM public.member_pt_packages
        WHERE id = ${session.pt_package_id}::uuid
        FOR UPDATE
      `
      const pkg = pkgRows[0]
      if (!pkg || pkg.sessions_remaining <= 0) {
        throw new AppError(409, 'NO_REMAINING_VISITS', 'No remaining sessions on PT package.')
      }
      const nextRem = pkg.sessions_remaining - 1
      await tx.memberPtPackage.update({
        where: { id: pkg.id },
        data: {
          sessionsUsed: pkg.sessions_used + 1,
          sessionsRemaining: nextRem,
          ...(nextRem === 0 ? { status: 'EXHAUSTED' } : {}),
        },
      })
      await tx.ptSessionLedger.create({
        data: {
          ptPackageId: pkg.id,
          ptSessionId: session.id,
          entryType: 'SESSION_COMPLETED',
          delta: -1,
          balanceAfter: nextRem,
          actorStaffId: params.actorStaffId,
          reason: 'PT session completed',
        },
      })
    }

    const row = await tx.ptSession.update({
      where: { id: session.id },
      data: {
        status: 'COMPLETED',
        completedAt: now,
        ...(params.input.sessionNotes !== undefined ? { sessionNotes: params.input.sessionNotes } : {}),
        ...(params.input.progressNotes !== undefined ? { progressNotes: params.input.progressNotes } : {}),
      },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        trainer: { select: { displayName: true } },
        branch: { select: { name: true } },
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: params.actorStaffId ?? params.actorAuthUserId,
      action: 'PT_SESSION_COMPLETED',
      entityType: 'pt_sessions',
      entityId: row.id,
      metadata: { memberId: row.memberId, trainerId: row.trainerId },
      requestId: params.requestId,
    })

    return row
  })

  await emitPtNotification(prisma, {
    type: 'PT_SESSION_COMPLETED',
    memberId: updated.memberId,
    trainerId: updated.trainerId,
    entityId: updated.id,
    summary: `PT session completed`,
  })

  return toPtSessionDto(updated, true)
}

export async function markPtNoShow(
  prisma: PrismaClient,
  params: {
    sessionId: string
    trainerId?: string
    actorStaffId: string | null
    actorAuthUserId: string
    input: NoShowPtSessionInput
    requestId?: string
  },
): Promise<PtSessionDto> {
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{
        id: string
        pt_package_id: string
        member_id: string
        trainer_id: string
        status: string
      }>
    >`
      SELECT id, pt_package_id, member_id, trainer_id, status::text
      FROM public.pt_sessions
      WHERE id = ${params.sessionId}::uuid
      FOR UPDATE
    `
    const session = locked[0]
    if (!session) throw new AppError(404, 'NOT_FOUND', 'PT session not found.')
    if (params.trainerId && session.trainer_id !== params.trainerId) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot mark no-show for another trainer’s session.')
    }
    if (session.status !== 'CONFIRMED' && session.status !== 'PENDING') {
      throw new AppError(409, 'CONFLICT', `Cannot mark no-show in status ${session.status}.`)
    }

    const existingDebit = await tx.ptSessionLedger.findFirst({
      where: { ptSessionId: session.id, entryType: 'NO_SHOW_DEBIT' },
    })
    if (!existingDebit) {
      const pkgRows = await tx.$queryRaw<
        Array<{ id: string; sessions_used: number; sessions_remaining: number }>
      >`
        SELECT id, sessions_used, sessions_remaining
        FROM public.member_pt_packages
        WHERE id = ${session.pt_package_id}::uuid
        FOR UPDATE
      `
      const pkg = pkgRows[0]
      if (pkg && pkg.sessions_remaining > 0) {
        const nextRem = pkg.sessions_remaining - 1
        await tx.memberPtPackage.update({
          where: { id: pkg.id },
          data: {
            sessionsUsed: pkg.sessions_used + 1,
            sessionsRemaining: nextRem,
            ...(nextRem === 0 ? { status: 'EXHAUSTED' } : {}),
          },
        })
        await tx.ptSessionLedger.create({
          data: {
            ptPackageId: pkg.id,
            ptSessionId: session.id,
            entryType: 'NO_SHOW_DEBIT',
            delta: -1,
            balanceAfter: nextRem,
            actorStaffId: params.actorStaffId,
            reason: `No-show: ${params.input.reason}`,
          },
        })
      }
    }

    const row = await tx.ptSession.update({
      where: { id: session.id },
      data: {
        status: 'NO_SHOW',
        cancellationReason: params.input.reason,
      },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        trainer: { select: { displayName: true } },
        branch: { select: { name: true } },
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: params.actorStaffId ?? params.actorAuthUserId,
      action: 'PT_SESSION_NO_SHOW',
      entityType: 'pt_sessions',
      entityId: row.id,
      reason: params.input.reason,
      requestId: params.requestId,
    })

    return row
  })

  await emitPtNotification(prisma, {
    type: 'PT_SESSION_NO_SHOW',
    memberId: updated.memberId,
    trainerId: updated.trainerId,
    entityId: updated.id,
    summary: `PT session marked NO_SHOW: ${params.input.reason}`,
  })

  return toPtSessionDto(updated, true)
}

export async function listTrainerBookings(
  prisma: PrismaClient,
  trainerId: string,
): Promise<PtSessionDto[]> {
  const rows = await prisma.ptSession.findMany({
    where: { trainerId },
    include: {
      member: { select: { memberNumber: true, fullName: true } },
      branch: { select: { name: true } },
    },
    orderBy: { scheduledStart: 'asc' },
    take: 100,
  })
  return rows.map((r) => toPtSessionDto(r, true))
}

export async function listTrainerAssignedMembers(prisma: PrismaClient, trainerId: string) {
  // Never expose financial/payment fields to trainer!
  const assignments = await prisma.trainerAssignment.findMany({
    where: { trainerId, isActive: true },
    include: {
      member: {
        select: {
          id: true,
          memberNumber: true,
          fullName: true,
          status: true,
          trainingMode: true,
        },
      },
    },
    orderBy: { startedAt: 'desc' },
  })
  return assignments.map((a) => ({
    assignmentId: a.id,
    assignmentType: a.assignmentType,
    startedAt: a.startedAt.toISOString(),
    member: a.member,
  }))
}

export async function listReceptionPtBookings(
  prisma: PrismaClient,
  branchId?: string,
): Promise<PtSessionDto[]> {
  const rows = await prisma.ptSession.findMany({
    where: {
      ...(branchId ? { branchId } : {}),
      status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW'] },
    },
    include: {
      member: { select: { memberNumber: true, fullName: true } },
      trainer: { select: { displayName: true } },
      branch: { select: { name: true } },
    },
    orderBy: { scheduledStart: 'asc' },
    take: 100,
  })
  // Strip trainer progressNotes from reception
  return rows.map((r) => toPtSessionDto(r, false))
}

export async function checkInReceptionPtBooking(
  prisma: PrismaClient,
  bookingId: string,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<PtSessionDto> {
  const existing = await prisma.ptSession.findUnique({ where: { id: bookingId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'PT booking not found.')
  if (existing.status !== 'CONFIRMED') {
    throw new AppError(409, 'CONFLICT', `Cannot check in PT booking with status ${existing.status}.`)
  }

  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.ptSession.update({
      where: { id: bookingId },
      data: { checkedInAt: now },
      include: {
        member: { select: { memberNumber: true, fullName: true } },
        trainer: { select: { displayName: true } },
        branch: { select: { name: true } },
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'PT_BOOKING_CHECKED_IN',
      entityType: 'pt_sessions',
      entityId: row.id,
      branchId: row.branchId,
      requestId: actor.requestId,
    })

    return row
  })

  return toPtSessionDto(updated, false)
}

export async function getAdminPtAnalytics(prisma: PrismaClient) {
  const [totalTrainers, activeTrainers, activePackages, groupedSessions] = await Promise.all([
    prisma.trainerProfile.count(),
    prisma.trainerProfile.count({ where: { status: 'ACTIVE', isBookable: true } }),
    prisma.memberPtPackage.count({ where: { status: 'ACTIVE' } }),
    prisma.ptSession.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
  ])

  const sessionsByStatus: Record<string, number> = {}
  for (const row of groupedSessions) {
    sessionsByStatus[row.status] = row._count._all
  }

  return {
    totalTrainers,
    activeTrainers,
    activePackages,
    sessionsByStatus,
  }
}
