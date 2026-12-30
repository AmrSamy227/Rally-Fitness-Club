import type { Prisma, PrismaClient } from '@prisma/client'
import type { PlanSnapshotDto } from '@rally/shared'

import { recordAuditLog } from '../audit/audit.service'
import { computeAccessWindow } from './access-engine.service'

/**
 * Shared atomic fulfillment invoked inside a payment transaction when payment reaches SUCCEEDED.
 * Handles:
 *  - TIME_BASED (with UPGRADED_OUT cancellation on upgrade OR SCHEDULED queuing on renew/downgrade)
 *  - WEEKLY_PASS (7-day window, no auto-renew)
 *  - DAILY_PASS (BUSINESS_DAY or ROLLING_24H + 1-visit ledger balance)
 *  - VISIT_BASED (visit_balances + initial ALLOCATION ledger entry + optional carryover visits)
 */
export async function activateSubscriptionInTx(
  tx: Prisma.TransactionClient,
  params: {
    subscriptionId: string
    actorId?: string | null
    now?: Date
    reason?: string
    bonusDays?: number
    carryOverVisits?: number
    isUpgradeFromId?: string | null
  },
) {
  const now = params.now ?? new Date()
  const bonusDays = params.bonusDays ?? 0
  const carryOverVisits = params.carryOverVisits ?? 0

  const sub = await tx.subscription.findUniqueOrThrow({
    where: { id: params.subscriptionId },
  })

  // Idempotent guard: already fulfilled
  if (sub.status === 'ACTIVE' || sub.status === 'SCHEDULED' || sub.status === 'PAID') {
    return sub
  }

  const snapshot = sub.planSnapshotJson as unknown as PlanSnapshotDto

  // Atomically redeem promo code at payment confirmation (never during abandoned checkout)
  if (sub.promoCodeApplied) {
    await tx.$executeRaw`
      UPDATE public.promotions
      SET redemptions_count = redemptions_count + 1
      WHERE code = ${sub.promoCodeApplied}
        AND (max_redemptions IS NULL OR redemptions_count < max_redemptions)
    `
  }

  // Upgrade replaces the previous active TIME_BASED subscription atomically inside the same tx
  if (params.isUpgradeFromId) {
    const prev = await tx.subscription.findUnique({ where: { id: params.isUpgradeFromId } })
    if (prev && prev.status === 'ACTIVE') {
      await tx.subscription.update({
        where: { id: prev.id },
        data: { status: 'CANCELLED', cancelledAt: now },
      })
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: prev.id,
          fromStatus: 'ACTIVE',
          toStatus: 'CANCELLED',
          changeType: 'UPGRADED_OUT',
          actorId: params.actorId ?? null,
          reason: `Upgraded to ${snapshot.planName} (${snapshot.termLabel}).`,
          metadataJson: { newSubscriptionId: sub.id },
        },
      })
    }
  }

  // Check if TIME_BASED should be queued as SCHEDULED (future start OR active TIME_BASED already exists)
  let baseStart = sub.startsAt && sub.startsAt > now ? sub.startsAt : now
  let shouldSchedule = sub.startsAt !== null && sub.startsAt > now

  if (sub.planType === 'TIME_BASED' && !params.isUpgradeFromId) {
    const existingActiveTime = await tx.subscription.findFirst({
      where: {
        memberId: sub.memberId,
        planType: 'TIME_BASED',
        status: 'ACTIVE',
        id: { not: sub.id },
      },
      orderBy: { endsAt: 'desc' },
    })
    if (existingActiveTime?.endsAt && existingActiveTime.endsAt > now) {
      baseStart = existingActiveTime.endsAt
      shouldSchedule = true
    }
  }

  const { startsAt, endsAt } = computeAccessWindow({
    planType: sub.planType,
    dailyValidityMode: snapshot.dailyValidityMode,
    durationDays: snapshot.durationDays,
    baseStart,
    bonusDays,
  })

  const nextStatus = shouldSchedule ? 'SCHEDULED' : 'ACTIVE'
  const updated = await tx.subscription.update({
    where: { id: sub.id },
    data: {
      status: nextStatus,
      startsAt,
      endsAt,
      activatedAt: shouldSchedule ? null : now,
    },
  })

  await tx.subscriptionHistory.create({
    data: {
      subscriptionId: sub.id,
      fromStatus: sub.status,
      toStatus: nextStatus,
      changeType: params.isUpgradeFromId ? 'UPGRADED_IN' : shouldSchedule ? 'SCHEDULED' : 'ACTIVATED',
      actorId: params.actorId ?? null,
      reason: params.reason ?? 'Activated upon confirmed payment.',
    },
  })

  // Allocate visit balance strictly for VISIT_BASED and DAILY_PASS
  if (sub.planType === 'VISIT_BASED' || sub.planType === 'DAILY_PASS') {
    const baseVisits = sub.planType === 'DAILY_PASS' ? 1 : snapshot.includedVisits ?? 0
    const totalVisits = baseVisits + carryOverVisits
    if (totalVisits > 0) {
      const existingBal = await tx.visitBalance.findUnique({ where: { subscriptionId: sub.id } })
      if (!existingBal) {
        const balance = await tx.visitBalance.create({
          data: {
            subscriptionId: sub.id,
            memberId: sub.memberId,
            visitsTotal: totalVisits,
            visitsRemaining: totalVisits,
          },
        })
        await tx.visitLedger.create({
          data: {
            visitBalanceId: balance.id,
            memberId: sub.memberId,
            subscriptionId: sub.id,
            entryType: 'ALLOCATION',
            delta: totalVisits,
            balanceAfter: totalVisits,
            idempotencyKey: `alloc:${sub.id}`,
            reason:
              carryOverVisits > 0
                ? `Initial allocation (${baseVisits}) + carried over visits (${carryOverVisits}).`
                : `Initial visit allocation for ${snapshot.planName}.`,
          },
        })
      }
    }
  }

  await recordAuditLog(tx, {
    actorId: params.actorId ?? null,
    action: nextStatus === 'ACTIVE' ? 'subscription:activated' : 'subscription:scheduled',
    entityType: 'subscriptions',
    entityId: sub.id,
    branchId: sub.homeBranchId,
    metadata: {
      planCode: snapshot.planCode,
      planType: sub.planType,
      isDemo: snapshot.isDemo,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt?.toISOString() ?? null,
    },
  })

  return updated
}

/**
 * Reliable, idempotent background lifecycle sweep:
 * 1. Expires ACTIVE subscriptions/passes whose ends_at <= now.
 * 2. Promotes SCHEDULED subscriptions whose starts_at <= now (when no conflicting ACTIVE TIME_BASED remains).
 */
export async function runLifecycleSweep(
  prisma: PrismaClient,
  now: Date = new Date(),
): Promise<{ expiredCount: number; activatedCount: number }> {
  let expiredCount = 0
  let activatedCount = 0

  await prisma.$transaction(async (tx) => {
    const toExpire = await tx.subscription.findMany({
      where: {
        status: 'ACTIVE',
        endsAt: { not: null, lte: now },
      },
      select: { id: true, homeBranchId: true, planType: true },
    })

    for (const sub of toExpire) {
      const result = await tx.subscription.updateMany({
        where: { id: sub.id, status: 'ACTIVE' },
        data: { status: 'EXPIRED' },
      })
      if (result.count > 0) {
        expiredCount += 1
        await tx.subscriptionHistory.create({
          data: {
            subscriptionId: sub.id,
            fromStatus: 'ACTIVE',
            toStatus: 'EXPIRED',
            changeType: 'EXPIRED',
            reason: 'Expired automatically by lifecycle sweep.',
          },
        })
        await recordAuditLog(tx, {
          actorRole: 'SYSTEM',
          action: 'subscription:expired_auto',
          entityType: 'subscriptions',
          entityId: sub.id,
          branchId: sub.homeBranchId,
          metadata: { planType: sub.planType },
        })
      }
    }

    const toActivate = await tx.subscription.findMany({
      where: {
        status: 'SCHEDULED',
        startsAt: { not: null, lte: now },
      },
      orderBy: { startsAt: 'asc' },
      select: { id: true, memberId: true, planType: true, homeBranchId: true },
    })

    for (const sub of toActivate) {
      if (sub.planType === 'TIME_BASED') {
        const conflict = await tx.subscription.findFirst({
          where: { memberId: sub.memberId, planType: 'TIME_BASED', status: 'ACTIVE' },
          select: { id: true },
        })
        if (conflict) continue
      }

      const result = await tx.subscription.updateMany({
        where: { id: sub.id, status: 'SCHEDULED' },
        data: { status: 'ACTIVE', activatedAt: now },
      })
      if (result.count > 0) {
        activatedCount += 1
        await tx.subscriptionHistory.create({
          data: {
            subscriptionId: sub.id,
            fromStatus: 'SCHEDULED',
            toStatus: 'ACTIVE',
            changeType: 'ACTIVATED',
            reason: 'Activated automatically by lifecycle sweep.',
          },
        })
        await recordAuditLog(tx, {
          actorRole: 'SYSTEM',
          action: 'subscription:activated_auto',
          entityType: 'subscriptions',
          entityId: sub.id,
          branchId: sub.homeBranchId,
          metadata: { planType: sub.planType },
        })
      }
    }
  })

  return { expiredCount, activatedCount }
}
