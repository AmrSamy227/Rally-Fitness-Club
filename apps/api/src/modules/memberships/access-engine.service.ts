import type { Prisma, PrismaClient } from '@prisma/client'
import type { PlanSnapshotDto, VisitLedgerEntryDto } from '@rally/shared'

import { AppError } from '../../middleware/errors'
import { getCairoBusinessDayEndUtc } from '../catalog/pricing'

export function computeAccessWindow(params: {
  planType: 'TIME_BASED' | 'WEEKLY_PASS' | 'DAILY_PASS' | 'VISIT_BASED'
  dailyValidityMode: 'BUSINESS_DAY' | 'ROLLING_24H' | null
  durationDays: number | null
  baseStart: Date
  bonusDays?: number
}): { startsAt: Date; endsAt: Date | null } {
  const { planType, dailyValidityMode, durationDays, baseStart } = params
  const bonusDays = params.bonusDays ?? 0
  const startsAt = new Date(baseStart.getTime())

  if (planType === 'DAILY_PASS') {
    if (dailyValidityMode === 'ROLLING_24H') {
      return {
        startsAt,
        endsAt: new Date(startsAt.getTime() + 24 * 60 * 60 * 1000),
      }
    }
    return {
      startsAt,
      endsAt: getCairoBusinessDayEndUtc(startsAt),
    }
  }

  if (planType === 'WEEKLY_PASS') {
    const days = (durationDays ?? 7) + bonusDays
    return {
      startsAt,
      endsAt: new Date(startsAt.getTime() + days * 24 * 60 * 60 * 1000),
    }
  }

  if (planType === 'VISIT_BASED') {
    if (!durationDays) {
      return { startsAt, endsAt: null }
    }
    return {
      startsAt,
      endsAt: new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000),
    }
  }

  // TIME_BASED
  const days = (durationDays ?? 30) + bonusDays
  return {
    startsAt,
    endsAt: new Date(startsAt.getTime() + days * 24 * 60 * 60 * 1000),
  }
}

export type AccessValidationResult = {
  allowed: boolean
  code?:
    | 'PAYMENT_PENDING'
    | 'MEMBERSHIP_SUSPENDED'
    | 'SUBSCRIPTION_EXPIRED'
    | 'NO_REMAINING_VISITS'
    | 'ACCESS_NOT_INCLUDED'
    | 'NOT_FOUND'
  reason?: string
  subscriptionId: string
  planType?: string
  visitsRemaining?: number | null
}

/**
 * PURE NON-MUTATING check. A raw QR scan calling this function MUST NEVER consume a visit.
 */
export async function validateAccessEntitlement(
  prisma: PrismaClient | Prisma.TransactionClient,
  params: {
    subscriptionId: string
    branchId: string
    now?: Date
  },
): Promise<AccessValidationResult> {
  const now = params.now ?? new Date()
  const sub = await prisma.subscription.findUnique({
    where: { id: params.subscriptionId },
    include: {
      visitBalance: true,
      payments: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  })

  if (!sub) {
    return {
      allowed: false,
      code: 'NOT_FOUND',
      reason: 'Subscription or access pass not found.',
      subscriptionId: params.subscriptionId,
    }
  }

  if (sub.status === 'PENDING_PAYMENT') {
    return {
      allowed: false,
      code: 'PAYMENT_PENDING',
      reason: 'Access cannot be granted before payment succeeds.',
      subscriptionId: sub.id,
      planType: sub.planType,
    }
  }
  if (sub.status === 'SUSPENDED') {
    return {
      allowed: false,
      code: 'MEMBERSHIP_SUSPENDED',
      reason: 'Membership is currently suspended.',
      subscriptionId: sub.id,
      planType: sub.planType,
    }
  }
  if (sub.status === 'CANCELLED' || sub.status === 'REFUNDED' || sub.status === 'EXPIRED') {
    return {
      allowed: false,
      code: 'SUBSCRIPTION_EXPIRED',
      reason: `Access is not active (status: ${sub.status}).`,
      subscriptionId: sub.id,
      planType: sub.planType,
    }
  }
  if (sub.status === 'EXHAUSTED') {
    return {
      allowed: false,
      code: 'NO_REMAINING_VISITS',
      reason: 'All visits on this pass have been used.',
      subscriptionId: sub.id,
      planType: sub.planType,
      visitsRemaining: 0,
    }
  }
  if (sub.status === 'SCHEDULED' || (sub.startsAt && sub.startsAt > now)) {
    return {
      allowed: false,
      code: 'SUBSCRIPTION_EXPIRED',
      reason: 'Access pass has not started yet.',
      subscriptionId: sub.id,
      planType: sub.planType,
    }
  }
  if (sub.endsAt && sub.endsAt < now) {
    return {
      allowed: false,
      code: 'SUBSCRIPTION_EXPIRED',
      reason: 'Access pass has expired.',
      subscriptionId: sub.id,
      planType: sub.planType,
    }
  }

  // Enforce branch restrictions when allowedBranchIds is non-empty
  if (sub.allowedBranchIds.length > 0 && !sub.allowedBranchIds.includes(params.branchId)) {
    return {
      allowed: false,
      code: 'ACCESS_NOT_INCLUDED',
      reason: 'This access pass is not valid at the selected branch.',
      subscriptionId: sub.id,
      planType: sub.planType,
    }
  }

  // Visit-tracked products (VISIT_BASED and DAILY_PASS)
  if (sub.planType === 'VISIT_BASED' || sub.planType === 'DAILY_PASS') {
    const remaining = sub.visitBalance?.visitsRemaining ?? 0
    if (remaining <= 0) {
      return {
        allowed: false,
        code: 'NO_REMAINING_VISITS',
        reason: 'No remaining visits on this access pass.',
        subscriptionId: sub.id,
        planType: sub.planType,
        visitsRemaining: 0,
      }
    }
    return {
      allowed: true,
      subscriptionId: sub.id,
      planType: sub.planType,
      visitsRemaining: remaining,
    }
  }

  return {
    allowed: true,
    subscriptionId: sub.id,
    planType: sub.planType,
    visitsRemaining: sub.visitBalance?.visitsRemaining ?? null,
  }
}

export type DeductVisitResult = {
  debited: boolean
  replayed: boolean
  visitsRemaining: number
  subscriptionStatus: string
  ledgerEntry: VisitLedgerEntryDto | null
}

/**
 * Atomic, concurrency-safe visit deduction for VISIT_BASED packs and DAILY_PASS single-entry passes.
 * Uses SELECT ... FOR UPDATE on visit_balances + unique idempotency_key + unique attendance_id guard.
 */
export async function deductVisitInTx(
  tx: Prisma.TransactionClient,
  params: {
    subscriptionId: string
    branchId: string
    attendanceId?: string | null
    idempotencyKey?: string | null
    sameDayReentry?: boolean
    actorStaffId?: string | null
    reason?: string
    now?: Date
  },
): Promise<DeductVisitResult> {
  const now = params.now ?? new Date()
  const lockedSubs = await tx.$queryRaw<
    Array<{
      id: string
      member_id: string
      plan_type: string
      status: string
      starts_at: Date | null
      ends_at: Date | null
      allowed_branch_ids: string[]
      plan_snapshot_json: PlanSnapshotDto
    }>
  >`
    SELECT id, member_id, plan_type::text, status::text, starts_at, ends_at, allowed_branch_ids, plan_snapshot_json
    FROM public.subscriptions
    WHERE id = ${params.subscriptionId}::uuid
    FOR UPDATE
  `
  const sub = lockedSubs[0]
  if (!sub) {
    throw new AppError(404, 'NOT_FOUND', 'Subscription or access pass not found.')
  }
  if (sub.status === 'PENDING_PAYMENT') {
    throw new AppError(402 as number, 'PAYMENT_PENDING', 'Payment is still pending for this access pass.')
  }
  if (sub.status === 'SUSPENDED') {
    throw new AppError(403, 'MEMBERSHIP_SUSPENDED', 'Access pass is suspended.')
  }
  if (sub.status === 'EXPIRED' || sub.status === 'CANCELLED' || sub.status === 'REFUNDED') {
    throw new AppError(403, 'SUBSCRIPTION_EXPIRED', `Access pass is not active (${sub.status}).`)
  }
  if (sub.ends_at && sub.ends_at < now) {
    await tx.subscription.update({
      where: { id: sub.id },
      data: { status: 'EXPIRED' },
    })
    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        fromStatus: sub.status as 'ACTIVE',
        toStatus: 'EXPIRED',
        changeType: 'EXPIRED',
        reason: 'Pass expired before check-in.',
      },
    })
    throw new AppError(403, 'SUBSCRIPTION_EXPIRED', 'Access pass has expired.')
  }
  if (sub.allowed_branch_ids.length > 0 && !sub.allowed_branch_ids.includes(params.branchId)) {
    throw new AppError(403, 'ACCESS_NOT_INCLUDED', 'This access pass is not valid at this branch.')
  }

  // Re-check inside lock for strict race protection
  if (params.idempotencyKey) {
    const dupKey = await tx.visitLedger.findUnique({ where: { idempotencyKey: params.idempotencyKey } })
    if (dupKey) {
      return {
        debited: false,
        replayed: true,
        visitsRemaining: dupKey.balanceAfter,
        subscriptionStatus: sub.status,
        ledgerEntry: toVisitLedgerDto(dupKey),
      }
    }
  }
  if (params.attendanceId) {
    const dupAtt = await tx.visitLedger.findFirst({
      where: { attendanceId: params.attendanceId, entryType: 'CHECKIN_DEBIT' },
    })
    if (dupAtt) {
      return {
        debited: false,
        replayed: true,
        visitsRemaining: dupAtt.balanceAfter,
        subscriptionStatus: sub.status,
        ledgerEntry: toVisitLedgerDto(dupAtt),
      }
    }
  }

  // Lock visit balance row
  const lockedBalances = await tx.$queryRaw<
    Array<{ id: string; visits_total: number; visits_remaining: number }>
  >`
    SELECT id, visits_total, visits_remaining
    FROM public.visit_balances
    WHERE subscription_id = ${sub.id}::uuid
    FOR UPDATE
  `
  const bal = lockedBalances[0]
  if (!bal) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This subscription does not track a visit balance.')
  }

  const snapshot = sub.plan_snapshot_json
  const allowReentry = Boolean(params.sameDayReentry && snapshot?.sameDayReentryAllowed)

  if (sub.plan_type === 'DAILY_PASS' && bal.visits_remaining <= 0) {
    if (allowReentry) {
      return {
        debited: false,
        replayed: false,
        visitsRemaining: bal.visits_remaining,
        subscriptionStatus: sub.status,
        ledgerEntry: null,
      }
    }
    throw new AppError(409, 'NO_REMAINING_VISITS', 'Daily pass has already been used for entry.')
  }

  if (bal.visits_remaining <= 0) {
    throw new AppError(409, 'NO_REMAINING_VISITS', 'No remaining visits on this access pass.')
  }

  const nextRemaining = bal.visits_remaining - 1
  await tx.visitBalance.update({
    where: { id: bal.id },
    data: { visitsRemaining: nextRemaining },
  })

  const ledgerRow = await tx.visitLedger.create({
    data: {
      visitBalanceId: bal.id,
      memberId: sub.member_id,
      subscriptionId: sub.id,
      entryType: 'CHECKIN_DEBIT',
      delta: -1,
      balanceAfter: nextRemaining,
      attendanceId: params.attendanceId ?? null,
      actorStaffId: params.actorStaffId ?? null,
      idempotencyKey: params.idempotencyKey ?? null,
      reason: params.reason ?? 'Validated check-in visit debit',
    },
  })

  let nextSubStatus = sub.status
  // For VISIT_BASED, mark EXHAUSTED at 0. For DAILY_PASS, keep ACTIVE until end-of-day if re-entry is allowed!
  if (nextRemaining === 0 && (sub.plan_type === 'VISIT_BASED' || !snapshot?.sameDayReentryAllowed)) {
    nextSubStatus = 'EXHAUSTED'
    await tx.subscription.update({
      where: { id: sub.id },
      data: { status: 'EXHAUSTED' },
    })
    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        fromStatus: sub.status as 'ACTIVE',
        toStatus: 'EXHAUSTED',
        changeType: 'EXHAUSTED',
        actorId: params.actorStaffId ?? null,
        reason: 'All included visits have been consumed.',
      },
    })
  }

  return {
    debited: true,
    replayed: false,
    visitsRemaining: nextRemaining,
    subscriptionStatus: nextSubStatus,
    ledgerEntry: toVisitLedgerDto(ledgerRow),
  }
}

export async function deductVisitAtomically(
  prisma: PrismaClient,
  params: {
    subscriptionId: string
    branchId: string
    attendanceId?: string | null
    idempotencyKey?: string | null
    sameDayReentry?: boolean
    actorStaffId?: string | null
    reason?: string
    now?: Date
  },
): Promise<DeductVisitResult> {
  // Fast idempotency replay checks before locking
  if (params.idempotencyKey) {
    const existingByKey = await prisma.visitLedger.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    })
    if (existingByKey) {
      const sub = await prisma.subscription.findUnique({
        where: { id: existingByKey.subscriptionId },
        select: { status: true },
      })
      return {
        debited: false,
        replayed: true,
        visitsRemaining: existingByKey.balanceAfter,
        subscriptionStatus: sub?.status ?? 'ACTIVE',
        ledgerEntry: toVisitLedgerDto(existingByKey),
      }
    }
  }

  if (params.attendanceId) {
    const existingByAtt = await prisma.visitLedger.findFirst({
      where: {
        attendanceId: params.attendanceId,
        entryType: 'CHECKIN_DEBIT',
      },
    })
    if (existingByAtt) {
      const sub = await prisma.subscription.findUnique({
        where: { id: existingByAtt.subscriptionId },
        select: { status: true },
      })
      return {
        debited: false,
        replayed: true,
        visitsRemaining: existingByAtt.balanceAfter,
        subscriptionStatus: sub?.status ?? 'ACTIVE',
        ledgerEntry: toVisitLedgerDto(existingByAtt),
      }
    }
  }

  return prisma.$transaction((tx) => deductVisitInTx(tx, params))
}

export function toVisitLedgerDto(row: {
  id: string
  visitBalanceId: string
  subscriptionId: string
  entryType: VisitLedgerEntryDto['entryType']
  delta: number
  balanceAfter: number
  attendanceId: string | null
  actorStaffId: string | null
  reason: string
  createdAt: Date
}): VisitLedgerEntryDto {
  return {
    id: row.id,
    visitBalanceId: row.visitBalanceId,
    subscriptionId: row.subscriptionId,
    entryType: row.entryType,
    delta: row.delta,
    balanceAfter: row.balanceAfter,
    attendanceId: row.attendanceId,
    actorStaffId: row.actorStaffId,
    reason: row.reason,
    createdAt: row.createdAt.toISOString(),
  }
}
