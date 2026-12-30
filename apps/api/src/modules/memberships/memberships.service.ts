import { createHash, randomBytes } from 'node:crypto'
import type {
  PaymentTransaction,
  PrismaClient,
  Refund,
  Subscription,
  VisitBalance,
} from '@prisma/client'
import type {
  AdminCreateSubscriptionInput,
  AdminSubscriptionStatusInput,
  AdminVisitAdjustmentInput,
  CheckoutResultDto,
  CoachingSelectionDto,
  CoachingSelectionInput,
  PaymentTransactionDto,
  PlanSnapshotDto,
  SubscriptionChangePlanInput,
  SubscriptionCheckoutInput,
  SubscriptionDto,
  SubscriptionRenewInput,
  VisitLedgerEntryDto,
} from '@rally/shared'

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'
import { egpToPiasters, evaluatePromotionForPlan, piastersToEgp } from '../catalog/pricing'
import { completeOnboarding, resolveOrCreateProvisionalGuest } from '../identity/identity.service'
import { toVisitLedgerDto } from './access-engine.service'
import { activateSubscriptionInTx } from './lifecycle.service'

export function hashCheckoutToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex')
}

export function generatePaymentReference(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `PAY-${stamp}-${randomBytes(4).toString('hex').toUpperCase()}`
}

export function toSubscriptionDto(
  row: Subscription & { visitBalance?: VisitBalance | null },
): SubscriptionDto {
  return {
    id: row.id,
    memberId: row.memberId,
    planId: row.planId,
    planTermId: row.planTermId,
    planType: row.planType,
    homeBranchId: row.homeBranchId,
    allowedBranchIds: row.allowedBranchIds,
    status: row.status,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    activatedAt: row.activatedAt ? row.activatedAt.toISOString() : null,
    pricePaidEgp: piastersToEgp(egpToPiasters(row.pricePaidEgp)),
    creditAppliedEgp: piastersToEgp(egpToPiasters(row.creditAppliedEgp)),
    promoCodeApplied: row.promoCodeApplied,
    autoRenew: row.autoRenew,
    previousSubscriptionId: row.previousSubscriptionId,
    planSnapshot: row.planSnapshotJson as unknown as PlanSnapshotDto,
    visitBalance: row.visitBalance
      ? {
          id: row.visitBalance.id,
          subscriptionId: row.visitBalance.subscriptionId,
          visitsTotal: row.visitBalance.visitsTotal,
          visitsRemaining: row.visitBalance.visitsRemaining,
          updatedAt: row.visitBalance.updatedAt.toISOString(),
        }
      : null,
    suspendedAt: row.suspendedAt ? row.suspendedAt.toISOString() : null,
    suspendedReason: row.suspendedReason,
    cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
    refundedAt: row.refundedAt ? row.refundedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toPaymentTransactionDto(
  row: PaymentTransaction & { refunds?: Refund[] },
): PaymentTransactionDto {
  return {
    id: row.id,
    reference: row.reference,
    purpose: row.purpose,
    subscriptionId: row.subscriptionId,
    addonPurchaseId: row.addonPurchaseId,
    ptPackageId: row.ptPackageId,
    orderId: row.orderId,
    memberId: row.memberId,
    branchId: row.branchId,
    provider: row.provider,
    method: row.method,
    amountEgp: piastersToEgp(egpToPiasters(row.amountEgp)),
    currency: row.currency,
    status: row.status,
    isSimulated: row.isSimulated,
    receiptStoragePath: row.receiptStoragePath,
    verifiedByStaffId: row.verifiedByStaffId,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.refunds
      ? {
          refunds: row.refunds.map((r) => ({
            id: r.id,
            paymentId: r.paymentId,
            amountEgp: piastersToEgp(egpToPiasters(r.amountEgp)),
            reason: r.reason,
            status: r.status,
            providerRefundId: r.providerRefundId,
            initiatedByStaffId: r.initiatedByStaffId,
            createdAt: r.createdAt.toISOString(),
          })),
        }
      : {}),
  }
}

async function resolveActivePlanAndTerm(prisma: PrismaClient, planCode: string, termCode: string) {
  const plan = await prisma.membershipPlan.findUnique({
    where: { code: planCode },
    include: {
      terms: { where: { termCode } },
      entitlements: {
        include: { benefit: true },
        orderBy: { benefit: { sortOrder: 'asc' } },
      },
    },
  })
  const term = plan?.terms[0]
  if (!plan || !term) {
    throw new AppError(404, 'NOT_FOUND', 'Requested membership plan or term does not exist.')
  }
  if (plan.catalogStatus !== 'ACTIVE' || !plan.isActive || !term.isActive || term.priceEgp === null) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'This plan or access product is currently inactive or awaiting pricing approval.',
    )
  }
  return { plan, term }
}

function buildPlanSnapshot(
  plan: Awaited<ReturnType<typeof resolveActivePlanAndTerm>>['plan'],
  term: Awaited<ReturnType<typeof resolveActivePlanAndTerm>>['term'],
): PlanSnapshotDto {
  return {
    capturedAt: new Date().toISOString(),
    planId: plan.id,
    planCode: plan.code,
    planName: plan.name,
    tagline: plan.tagline,
    planType: plan.planType,
    termId: term.id,
    termCode: term.termCode,
    termLabel: term.label,
    billingPeriod: term.billingPeriod,
    durationDays: term.durationDays,
    includedVisits: term.includedVisits,
    listPriceEgp: piastersToEgp(egpToPiasters(term.priceEgp!)),
    promoPriceEgp: term.promoPriceEgp !== null ? piastersToEgp(egpToPiasters(term.promoPriceEgp)) : null,
    dailyValidityMode: plan.dailyValidityMode,
    activationPolicy: plan.activationPolicy,
    classEligibilityMode: plan.classEligibilityMode,
    autoRenewAllowed: plan.autoRenewAllowed,
    sameDayReentryAllowed: plan.sameDayReentryAllowed,
    allowedBranchIds: plan.allowedBranchIds,
    isDemo: plan.isDemo || term.isDemo,
    entitlements: plan.entitlements.map((e) => ({
      benefitCode: e.benefit.code,
      benefitName: e.benefit.name,
      isIncluded: e.isIncluded,
      valueLabel: e.valueLabel,
    })),
  }
}

async function resolveSettingString(prisma: PrismaClient, key: string, fallback: string): Promise<string> {
  const row = await prisma.siteSetting.findUnique({ where: { key } })
  return typeof row?.valueJson === 'string' ? row.valueJson : fallback
}

export async function checkoutSubscription(
  prisma: PrismaClient,
  auth: AuthContext | undefined,
  input: SubscriptionCheckoutInput,
  options: { requestId?: string; demoModeEnabled: boolean },
): Promise<CheckoutResultDto> {
  const branch = await prisma.branch.findUnique({ where: { id: input.branchId } })
  if (!branch || !branch.isActive) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Selected branch is not active.')
  }

  const { plan, term } = await resolveActivePlanAndTerm(prisma, input.planCode, input.termCode)
  if (plan.allowedBranchIds.length > 0 && !plan.allowedBranchIds.includes(branch.id)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Selected plan is not available at this branch.')
  }

  if (input.provider === 'MOCK_SANDBOX' && !options.demoModeEnabled) {
    throw new AppError(403, 'FORBIDDEN', 'Mock sandbox payments are disabled in this environment.')
  }
  if (input.provider === 'PAYMOB' || input.provider === 'KASHIER') {
    throw new AppError(501 as number, 'INTERNAL_ERROR', `${input.provider} checkout is not enabled yet.`)
  }

  // Resolve member identity (Correction A: verified email requires sign-in, zero leak)
  let memberId: string
  let memberNumber: string
  let identityStatus: 'PROVISIONAL' | 'VERIFIED'
  let claimRequired = false

  if (auth?.member) {
    memberId = auth.member.id
    memberNumber = auth.member.memberNumber
    identityStatus = auth.member.identityStatus
  } else if (auth) {
    if (!auth.emailVerified) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Verify your email address before completing checkout under your signed-in account.',
      )
    }
    const onboarded = await completeOnboarding(
      prisma,
      auth,
      {
        fullName: input.guest?.fullName ?? auth.email.split('@')[0] ?? 'RALLY Member',
        phone: input.guest?.phone,
        homeBranchId: branch.id,
        marketingConsent: input.guest?.marketingConsent,
      },
      options.requestId,
    )
    memberId = onboarded.id
    memberNumber = onboarded.memberNumber
    identityStatus = onboarded.identityStatus
  } else if (input.guest) {
    const guestResult = await resolveOrCreateProvisionalGuest(
      prisma,
      {
        email: input.guest.email,
        fullName: input.guest.fullName,
        phone: input.guest.phone,
        homeBranchId: branch.id,
        marketingConsent: input.guest.marketingConsent,
      },
      options.requestId,
    )
    memberId = guestResult.memberId
    memberNumber = guestResult.memberNumber
    identityStatus = 'PROVISIONAL'
    claimRequired = true
  } else {
    throw new AppError(401, 'UNAUTHORIZED', 'Sign in or provide guest details to complete checkout.')
  }

  // Server-side authoritative pricing (NEVER trust client amounts!)
  const listPricePiasters = egpToPiasters(term.promoPriceEgp ?? term.priceEgp!)
  let discountPiasters = 0n
  let bonusDays = 0
  let appliedPromoCode: string | null = null

  if (input.promoCode) {
    const promo = await prisma.promotion.findUnique({
      where: { code: input.promoCode.trim().toUpperCase() },
    })
    if (!promo) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Promotion code was not found.')
    }
    const evaluated = evaluatePromotionForPlan({
      promotion: promo,
      planCode: plan.code,
      planType: plan.planType,
      baseAmountPiasters: listPricePiasters,
    })
    if (!evaluated.valid) {
      throw new AppError(400, 'VALIDATION_ERROR', evaluated.reason)
    }
    discountPiasters = evaluated.discountPiasters
    bonusDays = evaluated.bonusDays
    appliedPromoCode = promo.code
  }

  const payablePiasters = listPricePiasters - discountPiasters
  const snapshot = buildPlanSnapshot(plan, term)
  let resolvedTrainerName: string | null = null
  if (input.coachingSelection?.preferredTrainerId) {
    const trainerRow = await prisma.trainerProfile.findUnique({
      where: { id: input.coachingSelection.preferredTrainerId },
      select: { id: true, displayName: true, status: true },
    })
    if (!trainerRow || trainerRow.status !== 'ACTIVE') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Selected coach is not currently active.')
    }
    resolvedTrainerName = trainerRow.displayName
  }
  if (input.coachingSelection) {
    snapshot.coachingSelection = {
      trainingMode: input.coachingSelection.trainingMode,
      preferredTrainerId: input.coachingSelection.preferredTrainerId ?? null,
      preferredTrainerName: resolvedTrainerName,
      preferredClassId: input.coachingSelection.preferredClassId ?? null,
      preferredClassName: input.coachingSelection.preferredClassName ?? null,
      preferredSlotId: input.coachingSelection.preferredSlotId ?? null,
      preferredSlotLabel: input.coachingSelection.preferredSlotLabel ?? null,
    }
  }
  const rawCheckoutToken = randomBytes(24).toString('hex')
  const isSimulated = input.provider === 'MOCK_SANDBOX'
  const method =
    input.method ??
    (input.provider === 'MOCK_SANDBOX'
      ? 'DEMO_SIM'
      : input.provider === 'MANUAL_TRANSFER'
        ? 'INSTAPAY'
        : 'CASH')

  const scheduledStart = input.scheduledStartAt ? new Date(input.scheduledStartAt) : null

  const { subscription, payment } = await prisma.$transaction(async (tx) => {
    const sub = await tx.subscription.create({
      data: {
        memberId,
        planId: plan.id,
        planTermId: term.id,
        planType: plan.planType,
        homeBranchId: branch.id,
        allowedBranchIds: plan.allowedBranchIds,
        status: 'PENDING_PAYMENT',
        startsAt: scheduledStart,
        pricePaidEgp: piastersToEgp(payablePiasters),
        creditAppliedEgp: '0.00',
        promoCodeApplied: appliedPromoCode,
        autoRenew: plan.autoRenewAllowed ? Boolean(input.autoRenew) : false,
        planSnapshotJson: snapshot as unknown as object,
      },
      include: { visitBalance: true },
    })

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        fromStatus: null,
        toStatus: 'PENDING_PAYMENT',
        changeType: 'CREATED',
        actorId: auth?.authUserId ?? null,
        reason: 'Checkout initiated.',
        metadataJson: { bonusDays, promoCode: appliedPromoCode, isSimulated },
      },
    })

    const pay = await tx.paymentTransaction.create({
      data: {
        reference: generatePaymentReference(),
        purpose: 'MEMBERSHIP',
        subscriptionId: sub.id,
        memberId,
        branchId: branch.id,
        provider: input.provider,
        method,
        amountEgp: piastersToEgp(payablePiasters),
        currency: 'EGP',
        status: 'PENDING',
        isSimulated,
        checkoutTokenHash: hashCheckoutToken(rawCheckoutToken),
      },
    })

    await tx.paymentAttempt.create({
      data: {
        paymentId: pay.id,
        providerCheckoutId: `${input.provider.toLowerCase()}_${pay.reference}`,
        status: 'PENDING',
        rawMetadataJson: { bonusDays, demo: isSimulated },
      },
    })

    await recordAuditLog(tx, {
      actorId: auth?.authUserId ?? null,
      actorRole: auth ? auth.roles.join(',') : 'GUEST',
      action: 'subscription:checkout_created',
      entityType: 'subscriptions',
      entityId: sub.id,
      branchId: branch.id,
      requestId: options.requestId,
      metadata: {
        planCode: plan.code,
        termCode: term.termCode,
        provider: input.provider,
        isSimulated,
        payableEgp: piastersToEgp(payablePiasters),
      },
    })

    if (input.coachingSelection?.trainingMode) {
      await tx.memberProfile.update({
        where: { id: memberId },
        data: { trainingMode: input.coachingSelection.trainingMode },
      })
    }

    if (input.coachingSelection?.preferredTrainerId) {
      await tx.trainerAssignment.updateMany({
        where: { memberId, assignmentType: 'PRIMARY', isActive: true },
        data: { isActive: false, endedAt: new Date(), endedReason: 'Updated during membership checkout' },
      })
      await tx.trainerAssignment.create({
        data: {
          memberId,
          trainerId: input.coachingSelection.preferredTrainerId,
          assignmentType: 'PRIMARY',
          branchId: branch.id,
          isActive: true,
          notes: input.coachingSelection.preferredSlotLabel
            ? `Checkout class preference: ${input.coachingSelection.preferredClassName ?? ''} (${input.coachingSelection.preferredSlotLabel})`
            : 'Selected during membership checkout',
        },
      })
    }

    return { subscription: sub, payment: pay }
  })

  return {
    subscription: toSubscriptionDto(subscription),
    payment: toPaymentTransactionDto(payment),
    member: {
      id: memberId,
      memberNumber,
      identityStatus,
      claimRequired,
    },
    pricing: {
      listPriceEgp: piastersToEgp(listPricePiasters),
      creditAppliedEgp: '0.00',
      discountEgp: piastersToEgp(discountPiasters),
      bonusDays,
      payableEgp: piastersToEgp(payablePiasters),
      promoCodeApplied: appliedPromoCode,
    },
    checkoutToken: rawCheckoutToken,
    providerCheckoutUrl: null,
  }
}

export async function listOwnSubscriptions(
  prisma: PrismaClient,
  memberId: string,
): Promise<{ subscriptions: SubscriptionDto[]; visitLedger: VisitLedgerEntryDto[] }> {
  const [subs, ledger] = await Promise.all([
    prisma.subscription.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      include: { visitBalance: true },
    }),
    prisma.visitLedger.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ])

  return {
    subscriptions: subs.map(toSubscriptionDto),
    visitLedger: ledger.map(toVisitLedgerDto),
  }
}

export async function renewOwnSubscription(
  prisma: PrismaClient,
  auth: AuthContext,
  input: SubscriptionRenewInput,
  options: { requestId?: string; demoModeEnabled: boolean },
): Promise<CheckoutResultDto> {
  const latest = await prisma.subscription.findFirst({
    where: {
      memberId: auth.member!.id,
      status: { in: ['ACTIVE', 'EXPIRED', 'SCHEDULED', 'EXHAUSTED'] },
    },
    orderBy: { createdAt: 'desc' },
    include: { plan: true, planTerm: true },
  })
  if (!latest) {
    throw new AppError(404, 'NOT_FOUND', 'No previous subscription found to renew.')
  }
  if (latest.planType === 'DAILY_PASS') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Daily passes do not use recurring renewal. Purchase a new daily pass instead.',
    )
  }

  return checkoutSubscription(
    prisma,
    auth,
    {
      planCode: latest.plan.code,
      termCode: input.termCode ?? latest.planTerm.termCode,
      branchId: input.branchId ?? latest.homeBranchId,
      provider: input.provider,
      method: input.method,
      promoCode: input.promoCode,
      scheduledStartAt:
        latest.planType === 'TIME_BASED' && latest.status === 'ACTIVE' && latest.endsAt
          ? latest.endsAt.toISOString()
          : undefined,
    },
    options,
  )
}

export async function changeOwnPlan(
  prisma: PrismaClient,
  auth: AuthContext,
  input: SubscriptionChangePlanInput,
  options: { requestId?: string; demoModeEnabled: boolean },
): Promise<CheckoutResultDto> {
  if (input.provider === 'MOCK_SANDBOX' && !options.demoModeEnabled) {
    throw new AppError(403, 'FORBIDDEN', 'Mock sandbox payments are disabled in this environment.')
  }
  if (input.provider === 'PAYMOB' || input.provider === 'KASHIER') {
    throw new AppError(501 as number, 'INTERNAL_ERROR', `${input.provider} checkout is not enabled yet.`)
  }

  const now = new Date()
  const current = await prisma.subscription.findFirst({
    where: {
      memberId: auth.member!.id,
      status: 'ACTIVE',
      planType: { in: ['TIME_BASED', 'VISIT_BASED'] },
    },
    orderBy: { createdAt: 'desc' },
    include: { visitBalance: true },
  })
  if (!current) {
    throw new AppError(404, 'NOT_FOUND', 'No active subscription found to upgrade or downgrade.')
  }

  const { plan: targetPlan, term: targetTerm } = await resolveActivePlanAndTerm(
    prisma,
    input.targetPlanCode,
    input.targetTermCode,
  )
  const targetPricePiasters = egpToPiasters(targetTerm.promoPriceEgp ?? targetTerm.priceEgp!)
  const currentPaidPiasters = egpToPiasters(current.pricePaidEgp)

  let creditPiasters = 0n
  let carryOverVisits = 0

  if (input.changeMode === 'UPGRADE') {
    if (current.planType === 'TIME_BASED' && current.startsAt && current.endsAt && current.endsAt > now) {
      const mode = await resolveSettingString(prisma, 'upgrade_time_plan_mode', 'PRORATED_CREDIT')
      if (mode === 'PRORATED_CREDIT') {
        const totalMs = Math.max(1, current.endsAt.getTime() - current.startsAt.getTime())
        const remMs = Math.max(0, current.endsAt.getTime() - now.getTime())
        creditPiasters = (currentPaidPiasters * BigInt(remMs)) / BigInt(totalMs)
      }
    } else if (
      current.planType === 'VISIT_BASED' &&
      current.visitBalance &&
      current.visitBalance.visitsTotal > 0 &&
      (!current.endsAt || current.endsAt > now)
    ) {
      const mode = await resolveSettingString(prisma, 'upgrade_visit_plan_mode', 'CREDIT_VALUE')
      if (mode === 'CARRY_OVER_VISITS' && targetPlan.planType === 'VISIT_BASED') {
        carryOverVisits = current.visitBalance.visitsRemaining
      } else {
        creditPiasters =
          (currentPaidPiasters * BigInt(current.visitBalance.visitsRemaining)) /
          BigInt(current.visitBalance.visitsTotal)
      }
    }
  }

  let discountPiasters = 0n
  let bonusDays = 0
  let appliedPromoCode: string | null = null
  const afterCredit = targetPricePiasters > creditPiasters ? targetPricePiasters - creditPiasters : 0n

  if (input.promoCode) {
    const promo = await prisma.promotion.findUnique({
      where: { code: input.promoCode.trim().toUpperCase() },
    })
    if (!promo) throw new AppError(400, 'VALIDATION_ERROR', 'Promotion code was not found.')
    const evaluated = evaluatePromotionForPlan({
      promotion: promo,
      planCode: targetPlan.code,
      planType: targetPlan.planType,
      baseAmountPiasters: afterCredit,
    })
    if (!evaluated.valid) throw new AppError(400, 'VALIDATION_ERROR', evaluated.reason)
    discountPiasters = evaluated.discountPiasters
    bonusDays = evaluated.bonusDays
    appliedPromoCode = promo.code
  }

  const payablePiasters = afterCredit > discountPiasters ? afterCredit - discountPiasters : 0n
  const snapshot = buildPlanSnapshot(targetPlan, targetTerm)
  const rawCheckoutToken = randomBytes(24).toString('hex')
  const isDowngrade = input.changeMode === 'DOWNGRADE'
  const scheduledStart = isDowngrade && current.endsAt ? current.endsAt : null
  const isSimulated = input.provider === 'MOCK_SANDBOX'

  const { subscription, payment } = await prisma.$transaction(async (tx) => {
    const sub = await tx.subscription.create({
      data: {
        memberId: auth.member!.id,
        planId: targetPlan.id,
        planTermId: targetTerm.id,
        planType: targetPlan.planType,
        homeBranchId: current.homeBranchId,
        allowedBranchIds: targetPlan.allowedBranchIds,
        status: 'PENDING_PAYMENT',
        startsAt: scheduledStart,
        pricePaidEgp: piastersToEgp(payablePiasters),
        creditAppliedEgp: piastersToEgp(creditPiasters),
        promoCodeApplied: appliedPromoCode,
        previousSubscriptionId: current.id,
        planSnapshotJson: snapshot as unknown as object,
      },
      include: { visitBalance: true },
    })

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        fromStatus: null,
        toStatus: 'PENDING_PAYMENT',
        changeType: isDowngrade ? 'DOWNGRADE_SCHEDULED' : 'UPGRADE_INITIATED',
        actorId: auth.authUserId,
        metadataJson: {
          previousSubscriptionId: current.id,
          creditAppliedEgp: piastersToEgp(creditPiasters),
          carryOverVisits,
          bonusDays,
          isUpgrade: !isDowngrade,
        },
      },
    })

    const pay = await tx.paymentTransaction.create({
      data: {
        reference: generatePaymentReference(),
        purpose: 'MEMBERSHIP',
        subscriptionId: sub.id,
        memberId: auth.member!.id,
        branchId: current.homeBranchId,
        provider: input.provider,
        method: isSimulated ? 'DEMO_SIM' : input.method ?? 'INSTAPAY',
        amountEgp: piastersToEgp(payablePiasters),
        currency: 'EGP',
        status: payablePiasters === 0n ? 'SUCCEEDED' : 'PENDING',
        isSimulated,
        paidAt: payablePiasters === 0n ? now : null,
        checkoutTokenHash: hashCheckoutToken(rawCheckoutToken),
      },
    })

    // Zero-balance upgrade activates atomically immediately
    let finalSub = sub
    if (payablePiasters === 0n && !isDowngrade) {
      await activateSubscriptionInTx(tx, {
        subscriptionId: sub.id,
        actorId: auth.authUserId,
        now,
        bonusDays,
        carryOverVisits,
        isUpgradeFromId: current.id,
        reason: 'Zero-balance prorated upgrade completed.',
      })
      finalSub = await tx.subscription.findUniqueOrThrow({
        where: { id: sub.id },
        include: { visitBalance: true },
      })
    }

    return { subscription: finalSub, payment: pay }
  })

  return {
    subscription: toSubscriptionDto(subscription),
    payment: toPaymentTransactionDto(payment),
    member: {
      id: auth.member!.id,
      memberNumber: auth.member!.memberNumber,
      identityStatus: auth.member!.identityStatus,
      claimRequired: false,
    },
    pricing: {
      listPriceEgp: piastersToEgp(targetPricePiasters),
      creditAppliedEgp: piastersToEgp(creditPiasters),
      discountEgp: piastersToEgp(discountPiasters),
      bonusDays,
      payableEgp: piastersToEgp(payablePiasters),
      promoCodeApplied: appliedPromoCode,
    },
    checkoutToken: rawCheckoutToken,
    providerCheckoutUrl: null,
  }
}

export async function listAdminSubscriptions(prisma: PrismaClient, status?: string, memberId?: string) {
  const rows = await prisma.subscription.findMany({
    where: {
      ...(status ? { status: status as Subscription['status'] } : {}),
      ...(memberId ? { memberId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { visitBalance: true },
  })
  return rows.map(toSubscriptionDto)
}

export async function adminCreateSubscription(
  prisma: PrismaClient,
  auth: AuthContext,
  input: AdminCreateSubscriptionInput,
  requestId?: string,
) {
  const [member, branch] = await Promise.all([
    prisma.memberProfile.findUnique({ where: { id: input.memberId } }),
    prisma.branch.findUnique({ where: { id: input.branchId } }),
  ])
  if (!member) throw new AppError(404, 'NOT_FOUND', 'Member not found.')
  if (!branch || !branch.isActive) throw new AppError(400, 'VALIDATION_ERROR', 'Branch is not active.')

  const { plan, term } = await resolveActivePlanAndTerm(prisma, input.planCode, input.termCode)
  const listPricePiasters = egpToPiasters(term.promoPriceEgp ?? term.priceEgp!)
  const snapshot = buildPlanSnapshot(plan, term)
  const now = new Date()
  const isSimulated = input.provider === 'MOCK_SANDBOX'
  const shouldActivate = input.activateImmediately && input.provider === 'RECEPTION_POS'

  const result = await prisma.$transaction(async (tx) => {
    const sub = await tx.subscription.create({
      data: {
        memberId: member.id,
        planId: plan.id,
        planTermId: term.id,
        planType: plan.planType,
        homeBranchId: branch.id,
        allowedBranchIds: plan.allowedBranchIds,
        status: 'PENDING_PAYMENT',
        startsAt: input.scheduledStartAt ? new Date(input.scheduledStartAt) : null,
        pricePaidEgp: piastersToEgp(listPricePiasters),
        creditAppliedEgp: '0.00',
        autoRenew: false,
        planSnapshotJson: snapshot as unknown as object,
      },
    })

    const pay = await tx.paymentTransaction.create({
      data: {
        reference: generatePaymentReference(),
        purpose: 'MEMBERSHIP',
        subscriptionId: sub.id,
        memberId: member.id,
        branchId: branch.id,
        provider: input.provider,
        method: input.method,
        amountEgp: piastersToEgp(listPricePiasters),
        currency: 'EGP',
        status: shouldActivate ? 'SUCCEEDED' : 'PENDING',
        isSimulated,
        verifiedByStaffId: shouldActivate ? auth.staff?.id ?? null : null,
        verifiedAt: shouldActivate ? now : null,
        paidAt: shouldActivate ? now : null,
      },
    })

    if (shouldActivate) {
      await activateSubscriptionInTx(tx, {
        subscriptionId: sub.id,
        actorId: auth.authUserId,
        now,
        reason: input.reason ?? 'Reception POS activation.',
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: 'subscription:admin_created',
      entityType: 'subscriptions',
      entityId: sub.id,
      branchId: branch.id,
      requestId,
      reason: input.reason ?? null,
      metadata: { provider: input.provider, activated: shouldActivate },
    })

    const fullSub = await tx.subscription.findUniqueOrThrow({
      where: { id: sub.id },
      include: { visitBalance: true },
    })
    return { subscription: toSubscriptionDto(fullSub), payment: toPaymentTransactionDto(pay) }
  })

  return result
}

export async function adminUpdateSubscriptionStatus(
  prisma: PrismaClient,
  auth: AuthContext,
  subscriptionId: string,
  input: AdminSubscriptionStatusInput,
  requestId?: string,
): Promise<SubscriptionDto> {
  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const sub = await tx.subscription.findUnique({ where: { id: subscriptionId } })
    if (!sub) throw new AppError(404, 'NOT_FOUND', 'Subscription not found.')

    let nextStatus = sub.status
    let endsAt = sub.endsAt
    let suspendedAt = sub.suspendedAt
    let suspendedReason = sub.suspendedReason
    let cancelledAt = sub.cancelledAt

    if (input.action === 'SUSPEND') {
      if (sub.status !== 'ACTIVE') {
        throw new AppError(400, 'VALIDATION_ERROR', 'Only ACTIVE subscriptions can be suspended.')
      }
      nextStatus = 'SUSPENDED'
      suspendedAt = now
      suspendedReason = input.reason
    } else if (input.action === 'REACTIVATE') {
      if (sub.status !== 'SUSPENDED') {
        throw new AppError(400, 'VALIDATION_ERROR', 'Only SUSPENDED subscriptions can be reactivated.')
      }
      nextStatus = 'ACTIVE'
      suspendedAt = null
      suspendedReason = null
    } else if (input.action === 'CANCEL') {
      nextStatus = 'CANCELLED'
      cancelledAt = now
    } else if (input.action === 'EXTEND') {
      if (!input.extendDays) {
        throw new AppError(400, 'VALIDATION_ERROR', 'extendDays is required for EXTEND action.')
      }
      const base = sub.endsAt && sub.endsAt > now ? sub.endsAt : now
      endsAt = new Date(base.getTime() + input.extendDays * 24 * 60 * 60 * 1000)
      if (sub.status === 'EXPIRED') nextStatus = 'ACTIVE'
    }

    const saved = await tx.subscription.update({
      where: { id: sub.id },
      data: { status: nextStatus, endsAt, suspendedAt, suspendedReason, cancelledAt },
      include: { visitBalance: true },
    })

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        fromStatus: sub.status,
        toStatus: nextStatus,
        changeType: input.action,
        actorId: auth.authUserId,
        reason: input.reason,
        metadataJson: input.extendDays ? { extendDays: input.extendDays } : {},
      },
    })

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: `subscription:${input.action.toLowerCase()}`,
      entityType: 'subscriptions',
      entityId: sub.id,
      branchId: sub.homeBranchId,
      requestId,
      reason: input.reason,
    })

    return saved
  })

  return toSubscriptionDto(updated)
}

export async function adminAdjustVisits(
  prisma: PrismaClient,
  auth: AuthContext,
  subscriptionId: string,
  input: AdminVisitAdjustmentInput,
  requestId?: string,
): Promise<VisitLedgerEntryDto> {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{ id: string; member_id: string; visits_total: number; visits_remaining: number }>
    >`
      SELECT id, member_id, visits_total, visits_remaining
      FROM public.visit_balances
      WHERE subscription_id = ${subscriptionId}::uuid
      FOR UPDATE
    `
    const bal = locked[0]
    if (!bal) {
      throw new AppError(404, 'NOT_FOUND', 'Visit balance not found for this subscription.')
    }
    const nextRemaining = bal.visits_remaining + input.delta
    if (nextRemaining < 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Visit adjustment cannot reduce balance below 0.')
    }

    await tx.visitBalance.update({
      where: { id: bal.id },
      data: {
        visitsRemaining: nextRemaining,
        ...(input.delta > 0 ? { visitsTotal: bal.visits_total + input.delta } : {}),
      },
    })

    const entry = await tx.visitLedger.create({
      data: {
        visitBalanceId: bal.id,
        memberId: bal.member_id,
        subscriptionId,
        entryType: input.entryType,
        delta: input.delta,
        balanceAfter: nextRemaining,
        actorStaffId: auth.staff?.id ?? null,
        reason: input.reason,
      },
    })

    // Re-open EXHAUSTED pass when visits are added back
    if (nextRemaining > 0) {
      await tx.subscription.updateMany({
        where: { id: subscriptionId, status: 'EXHAUSTED' },
        data: { status: 'ACTIVE' },
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: 'subscription:visits_adjusted',
      entityType: 'visit_balances',
      entityId: bal.id,
      requestId,
      reason: input.reason,
      metadata: { delta: input.delta, balanceAfter: nextRemaining },
    })

    return toVisitLedgerDto(entry)
  })
}

export async function updateOwnCoachingPreferences(
  prisma: PrismaClient,
  auth: AuthContext,
  memberId: string,
  input: CoachingSelectionInput,
  requestId?: string,
): Promise<{ coachingSelection: CoachingSelectionDto }> {
  let trainerRow: { id: string; displayName: string; status: string } | null = null
  if (input.preferredTrainerId) {
    trainerRow = await prisma.trainerProfile.findUnique({
      where: { id: input.preferredTrainerId },
      select: { id: true, displayName: true, status: true },
    })
    if (!trainerRow || trainerRow.status !== 'ACTIVE') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Selected coach is not currently active.')
    }
  }

  const nextSelection: CoachingSelectionDto = {
    trainingMode: input.trainingMode ?? (input.preferredTrainerId ? 'WITH_TRAINER' : undefined),
    preferredTrainerId: input.preferredTrainerId ?? null,
    preferredTrainerName: trainerRow?.displayName ?? null,
    preferredClassId: input.preferredClassId ?? null,
    preferredClassName: input.preferredClassName ?? null,
    preferredSlotId: input.preferredSlotId ?? null,
    preferredSlotLabel: input.preferredSlotLabel ?? null,
  }

  await prisma.$transaction(async (tx) => {
    if (nextSelection.trainingMode) {
      await tx.memberProfile.update({
        where: { id: memberId },
        data: { trainingMode: nextSelection.trainingMode },
      })
    }

    if (input.preferredTrainerId !== undefined) {
      await tx.trainerAssignment.updateMany({
        where: { memberId, assignmentType: 'PRIMARY', isActive: true },
        data: { isActive: false, endedAt: new Date(), endedReason: 'Updated by member in portal' },
      })

      if (input.preferredTrainerId) {
        const member = await tx.memberProfile.findUnique({
          where: { id: memberId },
          select: { homeBranchId: true },
        })
        await tx.trainerAssignment.create({
          data: {
            memberId,
            trainerId: input.preferredTrainerId,
            assignmentType: 'PRIMARY',
            branchId: member?.homeBranchId ?? null,
            isActive: true,
            notes: nextSelection.preferredSlotLabel
              ? `Portal class preference: ${nextSelection.preferredClassName ?? ''} (${nextSelection.preferredSlotLabel})`
              : 'Selected in Member Portal',
          },
        })
      }
    }

    const latestSub = await tx.subscription.findFirst({
      where: { memberId, status: { in: ['ACTIVE', 'SCHEDULED', 'PENDING_PAYMENT'] } },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    })

    if (latestSub) {
      const snap = (latestSub.planSnapshotJson ?? {}) as unknown as PlanSnapshotDto
      await tx.subscription.update({
        where: { id: latestSub.id },
        data: {
          planSnapshotJson: {
            ...snap,
            coachingSelection: nextSelection,
          } as unknown as object,
        },
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: 'subscription:coaching_updated',
      entityType: 'member_profiles',
      entityId: memberId,
      requestId,
      metadata: nextSelection,
    })
  })

  return { coachingSelection: nextSelection }
}
