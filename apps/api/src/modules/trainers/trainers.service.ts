import type { PrismaClient } from '@prisma/client'
import type {
  CreateTrainerExceptionInput,
  CreateTrainerProfileInput,
  PtSlotDto,
  ReplaceTrainerAvailabilityInput,
  TrainerAvailabilityDto,
  TrainerAvailabilityExceptionDto,
  TrainerProfileDto,
  UpdateTrainerProfileInput,
  UpdateTrainerStatusInput,
} from '@rally/shared'

import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'

const CAIRO_OFFSET_MS = 2 * 60 * 60 * 1000

export function parseHhmmMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

export function getCairoDateParts(date: Date): {
  dateStr: string
  dayOfWeek: number
  minutesSinceMidnight: number
} {
  const cairo = new Date(date.getTime() + CAIRO_OFFSET_MS)
  const year = cairo.getUTCFullYear()
  const month = String(cairo.getUTCMonth() + 1).padStart(2, '0')
  const day = String(cairo.getUTCDate()).padStart(2, '0')
  return {
    dateStr: `${year}-${month}-${day}`,
    dayOfWeek: cairo.getUTCDay(),
    minutesSinceMidnight: cairo.getUTCHours() * 60 + cairo.getUTCMinutes(),
  }
}

export function cairoLocalToUtc(dateStr: string, minutesFromMidnight: number): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  const utcMidnightCairo = Date.UTC(y!, m! - 1, d!, 0, 0, 0) - CAIRO_OFFSET_MS
  return new Date(utcMidnightCairo + minutesFromMidnight * 60_000)
}

function toAvailabilityDto(row: {
  id: string
  trainerId: string
  branchId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  breakStart: string | null
  breakEnd: string | null
  isActive: boolean
  branch?: { name: string }
}): TrainerAvailabilityDto {
  return {
    id: row.id,
    trainerId: row.trainerId,
    branchId: row.branchId,
    ...(row.branch ? { branchName: row.branch.name } : {}),
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    breakStart: row.breakStart,
    breakEnd: row.breakEnd,
    isActive: row.isActive,
  }
}

function toTrainerDto(
  row: {
    id: string
    staffId: string | null
    slug: string
    displayName: string
    focus: string
    bio: string
    specialties: string[]
    qualifications: string[]
    experienceYears: number
    photoUrl: string | null
    primaryBranchId: string | null
    assignedBranchIds: string[]
    status: TrainerProfileDto['status']
    isBookable: boolean
    isPublic: boolean
    sortOrder: number
    internalNotes: string | null
    availability?: Array<{
      id: string
      trainerId: string
      branchId: string
      dayOfWeek: number
      startTime: string
      endTime: string
      breakStart: string | null
      breakEnd: string | null
      isActive: boolean
      branch?: { name: string }
    }>
  },
  includeInternal: boolean,
): TrainerProfileDto {
  return {
    id: row.id,
    staffId: row.staffId,
    slug: row.slug,
    displayName: row.displayName,
    focus: row.focus,
    bio: row.bio,
    specialties: row.specialties,
    qualifications: row.qualifications,
    experienceYears: row.experienceYears,
    photoUrl: row.photoUrl,
    primaryBranchId: row.primaryBranchId,
    assignedBranchIds: row.assignedBranchIds,
    status: row.status,
    isBookable: row.isBookable,
    isPublic: row.isPublic,
    sortOrder: row.sortOrder,
    ...(includeInternal ? { internalNotes: row.internalNotes } : {}),
    ...(row.availability ? { availability: row.availability.map(toAvailabilityDto) } : {}),
  }
}

export async function listPublicTrainers(
  prisma: PrismaClient,
  filters?: { branchId?: string; specialty?: string },
): Promise<TrainerProfileDto[]> {
  const rows = await prisma.trainerProfile.findMany({
    where: {
      isPublic: true,
      status: 'ACTIVE',
      ...(filters?.branchId ? { assignedBranchIds: { has: filters.branchId } } : {}),
      ...(filters?.specialty ? { specialties: { has: filters.specialty } } : {}),
    },
    include: {
      availability: {
        where: { isActive: true },
        include: { branch: { select: { name: true } } },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { displayName: 'asc' }],
  })
  return rows.map((r) => toTrainerDto(r, false))
}

export async function getPublicTrainer(
  prisma: PrismaClient,
  idOrSlug: string,
): Promise<TrainerProfileDto> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug)
  const row = await prisma.trainerProfile.findFirst({
    where: {
      isPublic: true,
      status: 'ACTIVE',
      ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
    },
    include: {
      availability: {
        where: { isActive: true },
        include: { branch: { select: { name: true } } },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      },
    },
  })
  if (!row) {
    throw new AppError(404, 'NOT_FOUND', 'Trainer profile not found.')
  }
  return toTrainerDto(row, false)
}

export async function getTrainerWeeklyAvailability(
  prisma: PrismaClient,
  trainerId: string,
): Promise<TrainerAvailabilityDto[]> {
  const trainer = await prisma.trainerProfile.findUnique({
    where: { id: trainerId },
    select: { id: true, status: true, isPublic: true },
  })
  if (!trainer || !trainer.isPublic || trainer.status !== 'ACTIVE') {
    throw new AppError(404, 'NOT_FOUND', 'Trainer not found or unavailable.')
  }
  const rows = await prisma.trainerAvailability.findMany({
    where: { trainerId, isActive: true },
    include: { branch: { select: { name: true } } },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  })
  return rows.map(toAvailabilityDto)
}

export async function getTrainerAvailableSlots(
  prisma: PrismaClient,
  params: {
    trainerId: string
    dateStr: string
    branchId?: string
    durationMinutes?: number
    now?: Date
  },
): Promise<PtSlotDto[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.dateStr)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'date must be in YYYY-MM-DD format.')
  }

  const duration = params.durationMinutes ?? 60
  const now = params.now ?? new Date()

  const trainer = await prisma.trainerProfile.findUnique({
    where: { id: params.trainerId },
    select: { id: true, status: true, isBookable: true, assignedBranchIds: true, primaryBranchId: true },
  })
  if (!trainer || trainer.status !== 'ACTIVE' || !trainer.isBookable) {
    return []
  }

  const targetBranchId = params.branchId ?? trainer.primaryBranchId ?? trainer.assignedBranchIds[0]
  if (!targetBranchId) return []
  if (trainer.assignedBranchIds.length > 0 && !trainer.assignedBranchIds.includes(targetBranchId)) {
    return []
  }

  // Compute day of week in Cairo timezone for dateStr
  const probeUtc = cairoLocalToUtc(params.dateStr, 12 * 60)
  const { dayOfWeek } = getCairoDateParts(probeUtc)

  const exception = await prisma.trainerAvailabilityException.findFirst({
    where: {
      trainerId: trainer.id,
      exceptionDate: params.dateStr,
      OR: [{ branchId: null }, { branchId: targetBranchId }],
    },
    orderBy: { createdAt: 'desc' },
  })
  if (exception?.isDayOff) {
    return []
  }

  const weekly = await prisma.trainerAvailability.findMany({
    where: {
      trainerId: trainer.id,
      branchId: targetBranchId,
      dayOfWeek,
      isActive: true,
    },
    orderBy: { startTime: 'asc' },
  })
  if (weekly.length === 0 && !exception) {
    return []
  }

  const windows: Array<{ startMin: number; endMin: number; breakStart?: number; breakEnd?: number }> =
    exception && !exception.isDayOff && exception.startTime && exception.endTime
      ? [{ startMin: parseHhmmMinutes(exception.startTime), endMin: parseHhmmMinutes(exception.endTime) }]
      : weekly.map((w) => ({
          startMin: parseHhmmMinutes(w.startTime),
          endMin: parseHhmmMinutes(w.endTime),
          ...(w.breakStart && w.breakEnd
            ? { breakStart: parseHhmmMinutes(w.breakStart), breakEnd: parseHhmmMinutes(w.breakEnd) }
            : {}),
        }))

  const dayStartUtc = cairoLocalToUtc(params.dateStr, 0)
  const dayEndUtc = cairoLocalToUtc(params.dateStr, 24 * 60)
  const booked = await prisma.ptSession.findMany({
    where: {
      trainerId: trainer.id,
      status: { in: ['PENDING', 'CONFIRMED'] },
      scheduledStart: { lt: dayEndUtc },
      scheduledEnd: { gt: dayStartUtc },
    },
    select: { scheduledStart: true, scheduledEnd: true },
  })

  const slots: PtSlotDto[] = []
  for (const win of windows) {
    for (let cursor = win.startMin; cursor + duration <= win.endMin; cursor += 60) {
      const slotEndMin = cursor + duration
      if (
        win.breakStart !== undefined &&
        win.breakEnd !== undefined &&
        cursor < win.breakEnd &&
        slotEndMin > win.breakStart
      ) {
        continue
      }
      const startUtc = cairoLocalToUtc(params.dateStr, cursor)
      const endUtc = cairoLocalToUtc(params.dateStr, slotEndMin)
      if (startUtc <= now) continue

      const overlapsBooked = booked.some(
        (b) => startUtc < b.scheduledEnd && endUtc > b.scheduledStart,
      )
      slots.push({
        start: startUtc.toISOString(),
        end: endUtc.toISOString(),
        branchId: targetBranchId,
        available: !overlapsBooked,
      })
    }
  }

  return slots
}

export async function listAdminTrainers(prisma: PrismaClient): Promise<TrainerProfileDto[]> {
  const rows = await prisma.trainerProfile.findMany({
    include: {
      availability: {
        include: { branch: { select: { name: true } } },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { displayName: 'asc' }],
  })
  return rows.map((r) => toTrainerDto(r, true))
}

export async function createTrainerProfile(
  prisma: PrismaClient,
  input: CreateTrainerProfileInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<TrainerProfileDto> {
  const dup = await prisma.trainerProfile.findUnique({ where: { slug: input.slug } })
  if (dup) {
    throw new AppError(409, 'CONFLICT', `Trainer slug "${input.slug}" already exists.`)
  }
  if (input.staffId) {
    const staff = await prisma.staffProfile.findUnique({ where: { id: input.staffId } })
    if (!staff) throw new AppError(404, 'NOT_FOUND', 'Linked staff profile not found.')
  }

  const branchIds = new Set(input.assignedBranchIds)
  if (input.primaryBranchId) branchIds.add(input.primaryBranchId)

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.trainerProfile.create({
      data: {
        staffId: input.staffId ?? null,
        slug: input.slug,
        displayName: input.displayName,
        focus: input.focus,
        bio: input.bio,
        specialties: input.specialties,
        qualifications: input.qualifications,
        experienceYears: input.experienceYears,
        photoUrl: input.photoUrl ?? null,
        primaryBranchId: input.primaryBranchId ?? null,
        assignedBranchIds: [...branchIds],
        status: input.status,
        isBookable: input.isBookable,
        isPublic: input.isPublic,
        sortOrder: input.sortOrder,
        internalNotes: input.internalNotes ?? null,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'TRAINER_CREATED',
      entityType: 'trainer_profiles',
      entityId: row.id,
      metadata: { slug: row.slug, status: row.status },
      requestId: actor.requestId,
    })

    return row
  })

  return toTrainerDto(created, true)
}

export async function updateTrainerProfile(
  prisma: PrismaClient,
  trainerId: string,
  input: UpdateTrainerProfileInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<TrainerProfileDto> {
  const existing = await prisma.trainerProfile.findUnique({ where: { id: trainerId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Trainer profile not found.')

  if (input.staffId !== undefined && input.staffId !== null) {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: input.staffId },
      select: { id: true, status: true },
    })
    if (!staff) {
      throw new AppError(404, 'NOT_FOUND', 'Target staff profile not found.')
    }
    if (staff.status === 'OFFBOARDED') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Cannot link an offboarded staff account to a trainer profile.')
    }
    const alreadyLinked = await prisma.trainerProfile.findFirst({
      where: { staffId: input.staffId, id: { not: trainerId } },
      select: { id: true },
    })
    if (alreadyLinked) {
      throw new AppError(409, 'CONFLICT', 'Staff profile is already linked to another trainer profile.')
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.trainerProfile.update({
      where: { id: trainerId },
      data: {
        ...(input.staffId !== undefined ? { staffId: input.staffId } : {}),
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.focus !== undefined ? { focus: input.focus } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.specialties !== undefined ? { specialties: input.specialties } : {}),
        ...(input.qualifications !== undefined ? { qualifications: input.qualifications } : {}),
        ...(input.experienceYears !== undefined ? { experienceYears: input.experienceYears } : {}),
        ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
        ...(input.primaryBranchId !== undefined ? { primaryBranchId: input.primaryBranchId } : {}),
        ...(input.assignedBranchIds !== undefined ? { assignedBranchIds: input.assignedBranchIds } : {}),
        ...(input.isBookable !== undefined ? { isBookable: input.isBookable } : {}),
        ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes } : {}),
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'TRAINER_UPDATED',
      entityType: 'trainer_profiles',
      entityId: row.id,
      metadata: { fields: Object.keys(input) },
      requestId: actor.requestId,
    })

    return row
  })

  return toTrainerDto(updated, true)
}

export async function updateTrainerStatus(
  prisma: PrismaClient,
  trainerId: string,
  input: UpdateTrainerStatusInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<TrainerProfileDto> {
  const existing = await prisma.trainerProfile.findUnique({ where: { id: trainerId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Trainer profile not found.')

  const nextBookable =
    input.status !== 'ACTIVE' ? false : (input.isBookable ?? existing.isBookable)

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.trainerProfile.update({
      where: { id: trainerId },
      data: {
        status: input.status,
        isBookable: nextBookable,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'TRAINER_STATUS_CHANGED',
      entityType: 'trainer_profiles',
      entityId: row.id,
      reason: input.reason,
      metadata: { fromStatus: existing.status, toStatus: input.status, isBookable: nextBookable },
      requestId: actor.requestId,
    })

    return row
  })

  return toTrainerDto(updated, true)
}

export async function replaceTrainerAvailability(
  prisma: PrismaClient,
  trainerId: string,
  input: ReplaceTrainerAvailabilityInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<TrainerAvailabilityDto[]> {
  const trainer = await prisma.trainerProfile.findUnique({ where: { id: trainerId } })
  if (!trainer) throw new AppError(404, 'NOT_FOUND', 'Trainer profile not found.')

  // Validate start < end & no overlapping slots for same dayOfWeek
  const byDay = new Map<number, Array<{ start: number; end: number }>>()
  for (const s of input.slots) {
    const start = parseHhmmMinutes(s.startTime)
    const end = parseHhmmMinutes(s.endTime)
    if (end <= start) {
      throw new AppError(400, 'VALIDATION_ERROR', `Availability endTime must be after startTime (${s.startTime}-${s.endTime}).`)
    }
    if (s.breakStart && s.breakEnd) {
      const bStart = parseHhmmMinutes(s.breakStart)
      const bEnd = parseHhmmMinutes(s.breakEnd)
      if (bEnd <= bStart || bStart < start || bEnd > end) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Break window must sit inside availability window.')
      }
    }
    const list = byDay.get(s.dayOfWeek) ?? []
    if (list.some((other) => start < other.end && end > other.start)) {
      throw new AppError(409, 'CONFLICT', `Overlapping availability windows on day ${s.dayOfWeek}.`)
    }
    list.push({ start, end })
    byDay.set(s.dayOfWeek, list)
  }

  const saved = await prisma.$transaction(async (tx) => {
    await tx.trainerAvailability.deleteMany({ where: { trainerId } })
    if (input.slots.length > 0) {
      await tx.trainerAvailability.createMany({
        data: input.slots.map((s) => ({
          trainerId,
          branchId: s.branchId,
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          breakStart: s.breakStart ?? null,
          breakEnd: s.breakEnd ?? null,
          isActive: s.isActive,
        })),
      })
    }

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'TRAINER_AVAILABILITY_UPDATED',
      entityType: 'trainer_availability',
      entityId: trainerId,
      metadata: { slotCount: input.slots.length },
      requestId: actor.requestId,
    })

    return tx.trainerAvailability.findMany({
      where: { trainerId },
      include: { branch: { select: { name: true } } },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    })
  })

  return saved.map(toAvailabilityDto)
}

export async function createTrainerException(
  prisma: PrismaClient,
  trainerId: string,
  input: CreateTrainerExceptionInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<TrainerAvailabilityExceptionDto> {
  const trainer = await prisma.trainerProfile.findUnique({ where: { id: trainerId } })
  if (!trainer) throw new AppError(404, 'NOT_FOUND', 'Trainer profile not found.')

  if (!input.isDayOff && (!input.startTime || !input.endTime)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Provide startTime and endTime when isDayOff is false.')
  }

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.trainerAvailabilityException.create({
      data: {
        trainerId,
        branchId: input.branchId ?? null,
        exceptionDate: input.exceptionDate,
        isDayOff: input.isDayOff,
        startTime: input.startTime ?? null,
        endTime: input.endTime ?? null,
        reason: input.reason,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'TRAINER_EXCEPTION_CREATED',
      entityType: 'trainer_availability_exceptions',
      entityId: row.id,
      reason: input.reason,
      metadata: { trainerId, exceptionDate: input.exceptionDate, isDayOff: input.isDayOff },
      requestId: actor.requestId,
    })

    return row
  })

  return {
    id: created.id,
    trainerId: created.trainerId,
    branchId: created.branchId,
    exceptionDate: created.exceptionDate,
    isDayOff: created.isDayOff,
    startTime: created.startTime,
    endTime: created.endTime,
    reason: created.reason,
  }
}

export async function resolveTrainerForStaff(prisma: PrismaClient, staffId: string | null | undefined) {
  if (!staffId) {
    throw new AppError(403, 'FORBIDDEN', 'Staff profile is required for trainer portal access.')
  }
  const trainer = await prisma.trainerProfile.findUnique({
    where: { staffId },
  })
  if (!trainer) {
    throw new AppError(403, 'FORBIDDEN', 'No trainer profile is linked to your staff account.')
  }
  return trainer
}
