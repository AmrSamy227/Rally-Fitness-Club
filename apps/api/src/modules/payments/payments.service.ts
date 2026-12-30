import { timingSafeEqual } from 'node:crypto'
import type { PrismaClient } from '@prisma/client'
import type {
  MockCompletePaymentInput,
  PaymentProviderKey,
  PaymentTransactionDto,
  RefundPaymentInput,
  UploadReceiptInput,
  VerifyManualPaymentInput,
} from '@rally/shared'

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'
import { egpToPiasters, piastersToEgp } from '../catalog/pricing'
import { activateSubscriptionInTx } from '../memberships/lifecycle.service'
import { hashCheckoutToken, toPaymentTransactionDto } from '../memberships/memberships.service'
import { createKashierStubProvider, createPaymobStubProvider } from './providers/gateway-stubs'
import { createMockSandboxProvider } from './providers/mock-sandbox.provider'
import type { PaymentProviderAdapter } from './providers/types'

export type PaymentsRuntimeConfig = {
  demoModeEnabled: boolean
  webhookSigningSecret: string
  paymobHmacSecret: string
  kashierApiKey: string
}

function constantTimeTokenMatch(provided: string, expectedHashHex: string): boolean {
  const actualHex = hashCheckoutToken(provided)
  if (actualHex.length !== expectedHashHex.length) return false
  try {
    return timingSafeEqual(Buffer.from(actualHex, 'hex'), Buffer.from(expectedHashHex, 'hex'))
  } catch {
    return false
  }
}

function assertPaymentOwnership(
  payment: { memberId: string | null; checkoutTokenHash: string | null },
  auth: AuthContext | undefined,
  checkoutToken: string | undefined,
  allowStaffRead = false,
): void {
  if (allowStaffRead && auth?.staff?.effectivePermissions.has('payments:read')) {
    return
  }
  if (auth?.member && payment.memberId === auth.member.id) {
    return
  }
  if (checkoutToken && payment.checkoutTokenHash && constantTimeTokenMatch(checkoutToken, payment.checkoutTokenHash)) {
    return
  }
  throw new AppError(403, 'FORBIDDEN', 'You do not have permission to access this payment.')
}

function resolveProviderAdapter(provider: string, config: PaymentsRuntimeConfig): PaymentProviderAdapter {
  const upper = provider.toUpperCase()
  if (upper === 'MOCK_SANDBOX' || upper === 'MOCK') {
    return createMockSandboxProvider(config.webhookSigningSecret)
  }
  if (upper === 'PAYMOB') {
    return createPaymobStubProvider(config.paymobHmacSecret)
  }
  if (upper === 'KASHIER') {
    return createKashierStubProvider(config.kashierApiKey)
  }
  throw new AppError(400, 'VALIDATION_ERROR', `Unsupported webhook provider: ${provider}`)
}

async function resolveUpgradeMetaFromHistory(
  tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
  subscriptionId: string,
): Promise<{ isUpgradeFromId: string | null; carryOverVisits: number; bonusDays: number }> {
  const hist = await tx.subscriptionHistory.findFirst({
    where: {
      subscriptionId,
      changeType: { in: ['CREATED', 'UPGRADE_INITIATED'] },
    },
    orderBy: { createdAt: 'asc' },
  })
  const meta = (hist?.metadataJson ?? {}) as Record<string, unknown>
  return {
    isUpgradeFromId:
      meta.isUpgrade === true && typeof meta.previousSubscriptionId === 'string'
        ? meta.previousSubscriptionId
        : null,
    carryOverVisits: typeof meta.carryOverVisits === 'number' ? meta.carryOverVisits : 0,
    bonusDays: typeof meta.bonusDays === 'number' ? meta.bonusDays : 0,
  }
}

export async function listOwnPayments(
  prisma: PrismaClient,
  memberId: string,
): Promise<PaymentTransactionDto[]> {
  const rows = await prisma.paymentTransaction.findMany({
    where: { memberId },
    orderBy: { createdAt: 'desc' },
    include: { refunds: true },
  })
  return rows.map(toPaymentTransactionDto)
}

export async function getPaymentStatusReadOnly(
  prisma: PrismaClient,
  paymentId: string,
  auth: AuthContext | undefined,
  checkoutToken: string | undefined,
): Promise<PaymentTransactionDto> {
  const payment = await prisma.paymentTransaction.findUnique({
    where: { id: paymentId },
    include: { refunds: true },
  })
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment transaction not found.')
  assertPaymentOwnership(payment, auth, checkoutToken, true)
  return toPaymentTransactionDto(payment)
}

export async function completeMockPayment(
  prisma: PrismaClient,
  paymentId: string,
  input: MockCompletePaymentInput,
  auth: AuthContext | undefined,
  headerCheckoutToken: string | undefined,
  config: PaymentsRuntimeConfig,
  requestId?: string,
): Promise<PaymentTransactionDto> {
  if (!config.demoModeEnabled) {
    throw new AppError(403, 'FORBIDDEN', 'Mock sandbox payments are disabled in this environment.')
  }

  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{ id: string; provider: string; is_simulated: boolean; status: string }>
    >`
      SELECT id, provider::text, is_simulated, status::text
      FROM public.payment_transactions
      WHERE id = ${paymentId}::uuid
      FOR UPDATE
    `
    if (!locked[0]) throw new AppError(404, 'NOT_FOUND', 'Payment transaction not found.')

    const payment = await tx.paymentTransaction.findUniqueOrThrow({ where: { id: paymentId } })
    assertPaymentOwnership(payment, auth, input.checkoutToken ?? headerCheckoutToken, false)

    if (payment.provider !== 'MOCK_SANDBOX' || !payment.isSimulated) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'mock-complete is strictly limited to simulated MOCK_SANDBOX transactions.',
      )
    }

    if (payment.status === 'SUCCEEDED') {
      return tx.paymentTransaction.findUniqueOrThrow({
        where: { id: payment.id },
        include: { refunds: true },
      })
    }

    const saved = await tx.paymentTransaction.update({
      where: { id: payment.id },
      data: {
        status: input.outcome,
        ...(input.outcome === 'SUCCEEDED' ? { paidAt: now } : {}),
      },
      include: { refunds: true },
    })

    await tx.paymentAttempt.create({
      data: {
        paymentId: payment.id,
        status: input.outcome,
        rawMetadataJson: { simulated: true },
      },
    })

    if (input.outcome === 'SUCCEEDED' && payment.subscriptionId) {
      const meta = await resolveUpgradeMetaFromHistory(tx, payment.subscriptionId)
      await activateSubscriptionInTx(tx, {
        subscriptionId: payment.subscriptionId,
        actorId: auth?.authUserId ?? null,
        now,
        isUpgradeFromId: meta.isUpgradeFromId,
        carryOverVisits: meta.carryOverVisits,
        bonusDays: meta.bonusDays,
        reason: 'DEMO SANDBOX payment succeeded.',
      })
    }

    await recordAuditLog(tx, {
      actorId: auth?.authUserId ?? null,
      actorRole: auth ? auth.roles.join(',') : 'GUEST',
      action: 'payment:mock_completed',
      entityType: 'payment_transactions',
      entityId: payment.id,
      branchId: payment.branchId,
      requestId,
      metadata: { outcome: input.outcome, isSimulated: true },
    })

    return saved
  })

  return toPaymentTransactionDto(updated)
}

export async function uploadManualReceipt(
  prisma: PrismaClient,
  paymentId: string,
  input: UploadReceiptInput,
  auth: AuthContext | undefined,
  headerCheckoutToken: string | undefined,
  requestId?: string,
): Promise<PaymentTransactionDto> {
  const payment = await prisma.paymentTransaction.findUnique({ where: { id: paymentId } })
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment transaction not found.')
  assertPaymentOwnership(payment, auth, input.checkoutToken ?? headerCheckoutToken, false)

  if (payment.provider !== 'MANUAL_TRANSFER') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Receipt upload applies only to MANUAL_TRANSFER payments.')
  }
  if (payment.status !== 'PENDING' && payment.status !== 'FAILED') {
    throw new AppError(409, 'CONFLICT', `Cannot upload receipt for payment in status ${payment.status}.`)
  }

  const updated = await prisma.paymentTransaction.update({
    where: { id: payment.id },
    data: {
      status: 'PENDING_VERIFICATION',
      receiptStoragePath: input.receiptStoragePath,
    },
    include: { refunds: true },
  })

  await recordAuditLog(prisma, {
    actorId: auth?.authUserId ?? null,
    actorRole: auth ? auth.roles.join(',') : 'GUEST',
    action: 'payment:receipt_uploaded',
    entityType: 'payment_transactions',
    entityId: payment.id,
    branchId: payment.branchId,
    requestId,
    metadata: { transferReference: input.transferReference ?? null },
  })

  return toPaymentTransactionDto(updated)
}

export async function handleProviderWebhook(
  prisma: PrismaClient,
  providerParam: string,
  rawBody: Buffer,
  headers: Record<string, string | string[] | undefined>,
  config: PaymentsRuntimeConfig,
  requestId?: string,
): Promise<{ duplicate: boolean; status: string }> {
  const adapter = resolveProviderAdapter(providerParam, config)
  const verified = adapter.verifyWebhook(rawBody, headers)
  const providerEnum = adapter.key as PaymentProviderKey

  if (!verified.valid) {
    // Log forged/invalid webhook attempts idempotently when possible
    await prisma.webhookEvent
      .upsert({
        where: {
          provider_providerEventId: {
            provider: providerEnum,
            providerEventId: verified.providerEventId,
          },
        },
        create: {
          provider: providerEnum,
          providerEventId: verified.providerEventId,
          signatureValid: false,
          payloadJson: (verified.rawPayload ?? {}) as object,
          processingError: 'Invalid HMAC signature',
        },
        update: {},
      })
      .catch(() => undefined)
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid webhook signature.')
  }

  return prisma.$transaction(async (tx) => {
    const payment = verified.paymentReference
      ? await tx.paymentTransaction.findUnique({ where: { reference: verified.paymentReference } })
      : null

    // Atomic conflict-safe webhook deduplication under concurrent retries (never throws 409)
    const insertedCount = await tx.$executeRaw`
      INSERT INTO public.webhook_events (
        provider, provider_event_id, payment_id, signature_valid, payload_json, processed_at
      )
      VALUES (
        ${providerEnum}::"payment_provider",
        ${verified.providerEventId},
        ${payment?.id ?? null}::uuid,
        true,
        ${JSON.stringify(verified.rawPayload ?? {})}::jsonb,
        NOW()
      )
      ON CONFLICT (provider, provider_event_id) DO NOTHING
    `
    if (insertedCount === 0) {
      return { duplicate: true, status: 'ALREADY_PROCESSED' }
    }

    if (!payment) {
      return { duplicate: false, status: 'PAYMENT_NOT_FOUND' }
    }

    const locked = await tx.$queryRaw<Array<{ id: string; status: string }>>`
      SELECT id, status::text
      FROM public.payment_transactions
      WHERE id = ${payment.id}::uuid
      FOR UPDATE
    `
    if (locked[0]?.status === 'SUCCEEDED') {
      return { duplicate: true, status: 'SUCCEEDED' }
    }

    const now = new Date()
    await tx.paymentTransaction.update({
      where: { id: payment.id },
      data: {
        status: verified.nextStatus,
        ...(verified.nextStatus === 'SUCCEEDED' ? { paidAt: now } : {}),
      },
    })

    if (verified.nextStatus === 'SUCCEEDED' && payment.subscriptionId) {
      const meta = await resolveUpgradeMetaFromHistory(tx, payment.subscriptionId)
      await activateSubscriptionInTx(tx, {
        subscriptionId: payment.subscriptionId,
        now,
        isUpgradeFromId: meta.isUpgradeFromId,
        carryOverVisits: meta.carryOverVisits,
        bonusDays: meta.bonusDays,
        reason: `Webhook confirmed via ${providerEnum}.`,
      })
    }

    await recordAuditLog(tx, {
      actorRole: 'WEBHOOK',
      action: 'payment:webhook_processed',
      entityType: 'payment_transactions',
      entityId: payment.id,
      branchId: payment.branchId,
      requestId,
      metadata: { provider: providerEnum, eventId: verified.providerEventId, status: verified.nextStatus },
    })

    return { duplicate: false, status: verified.nextStatus }
  })
}

export async function listAdminPayments(
  prisma: PrismaClient,
  filters: {
    purpose?: string
    provider?: string
    status?: string
    branchId?: string
    isSimulated?: boolean
  },
): Promise<PaymentTransactionDto[]> {
  const rows = await prisma.paymentTransaction.findMany({
    where: {
      ...(filters.purpose ? { purpose: filters.purpose as PaymentTransactionDto['purpose'] } : {}),
      ...(filters.provider ? { provider: filters.provider as PaymentProviderKey } : {}),
      ...(filters.status ? { status: filters.status as PaymentTransactionDto['status'] } : {}),
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(filters.isSimulated !== undefined ? { isSimulated: filters.isSimulated } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { refunds: true },
  })
  return rows.map(toPaymentTransactionDto)
}

export async function verifyManualPayment(
  prisma: PrismaClient,
  auth: AuthContext,
  paymentId: string,
  input: VerifyManualPaymentInput,
  requestId?: string,
): Promise<PaymentTransactionDto> {
  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string; provider: string; status: string }>>`
      SELECT id, provider::text, status::text
      FROM public.payment_transactions
      WHERE id = ${paymentId}::uuid
      FOR UPDATE
    `
    if (!locked[0]) throw new AppError(404, 'NOT_FOUND', 'Payment transaction not found.')
    if (locked[0].provider !== 'MANUAL_TRANSFER') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Manual verification applies only to MANUAL_TRANSFER payments.')
    }
    if (locked[0].status === 'SUCCEEDED' && input.decision === 'APPROVE') {
      return tx.paymentTransaction.findUniqueOrThrow({ where: { id: paymentId }, include: { refunds: true } })
    }
    if (locked[0].status !== 'PENDING_VERIFICATION' && locked[0].status !== 'PENDING') {
      throw new AppError(409, 'CONFLICT', `Cannot verify payment in status ${locked[0].status}.`)
    }

    const nextStatus = input.decision === 'APPROVE' ? 'SUCCEEDED' : 'FAILED'
    const saved = await tx.paymentTransaction.update({
      where: { id: paymentId },
      data: {
        status: nextStatus,
        verifiedByStaffId: auth.staff?.id ?? null,
        verifiedAt: now,
        ...(nextStatus === 'SUCCEEDED' ? { paidAt: now } : {}),
      },
      include: { refunds: true },
    })

    if (nextStatus === 'SUCCEEDED' && saved.subscriptionId) {
      const meta = await resolveUpgradeMetaFromHistory(tx, saved.subscriptionId)
      await activateSubscriptionInTx(tx, {
        subscriptionId: saved.subscriptionId,
        actorId: auth.authUserId,
        now,
        isUpgradeFromId: meta.isUpgradeFromId,
        carryOverVisits: meta.carryOverVisits,
        bonusDays: meta.bonusDays,
        reason: `Manual transfer approved: ${input.reason}`,
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: input.decision === 'APPROVE' ? 'payment:manual_approved' : 'payment:manual_rejected',
      entityType: 'payment_transactions',
      entityId: paymentId,
      branchId: saved.branchId,
      requestId,
      reason: input.reason,
    })

    return saved
  })

  return toPaymentTransactionDto(updated)
}

export async function refundPayment(
  prisma: PrismaClient,
  auth: AuthContext,
  paymentId: string,
  input: RefundPaymentInput,
  requestId?: string,
): Promise<PaymentTransactionDto> {
  const now = new Date()
  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string; status: string }>>`
      SELECT id, status::text
      FROM public.payment_transactions
      WHERE id = ${paymentId}::uuid
      FOR UPDATE
    `
    if (!locked[0]) throw new AppError(404, 'NOT_FOUND', 'Payment transaction not found.')

    const payment = await tx.paymentTransaction.findUniqueOrThrow({
      where: { id: paymentId },
      include: {
        refunds: true,
        subscription: { include: { visitBalance: true } },
      },
    })

    if (payment.status !== 'SUCCEEDED' && payment.status !== 'PARTIALLY_REFUNDED') {
      throw new AppError(409, 'CONFLICT', `Cannot refund payment in status ${payment.status}.`)
    }

    const totalPaidPiasters = egpToPiasters(payment.amountEgp)
    const alreadyRefundedPiasters = payment.refunds
      .filter((r) => r.status === 'SUCCEEDED')
      .reduce((acc, r) => acc + egpToPiasters(r.amountEgp), 0n)
    const remainingRefundablePiasters = totalPaidPiasters - alreadyRefundedPiasters

    // Unused-visit pro-rata cap for VISIT_BASED packages unless explicitly waived by authorized staff
    let maxAllowedPiasters = remainingRefundablePiasters
    if (
      payment.subscription?.planType === 'VISIT_BASED' &&
      payment.subscription.visitBalance &&
      payment.subscription.visitBalance.visitsTotal > 0 &&
      !input.waiveUnusedVisitCap
    ) {
      const bal = payment.subscription.visitBalance
      const unusedProRata =
        (totalPaidPiasters * BigInt(bal.visitsRemaining)) / BigInt(bal.visitsTotal)
      const capAfterPrior = unusedProRata > alreadyRefundedPiasters ? unusedProRata - alreadyRefundedPiasters : 0n
      if (capAfterPrior < maxAllowedPiasters) {
        maxAllowedPiasters = capAfterPrior
      }
    }

    const requestedPiasters = input.amountEgp
      ? egpToPiasters(input.amountEgp)
      : maxAllowedPiasters

    if (requestedPiasters <= 0n) {
      throw new AppError(400, 'VALIDATION_ERROR', 'No refundable balance remains for this payment.')
    }
    if (requestedPiasters > remainingRefundablePiasters) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Refund amount exceeds the remaining paid amount.')
    }
    if (requestedPiasters > maxAllowedPiasters) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Refund exceeds unused-visit cap of EGP ${piastersToEgp(maxAllowedPiasters)}.`,
      )
    }

    await tx.refund.create({
      data: {
        paymentId: payment.id,
        amountEgp: piastersToEgp(requestedPiasters),
        reason: input.reason,
        status: 'SUCCEEDED',
        providerRefundId: `ref_${payment.reference}_${payment.refunds.length + 1}`,
        initiatedByStaffId: auth.staff?.id ?? null,
      },
    })

    const totalAfter = alreadyRefundedPiasters + requestedPiasters
    const isFullRefund = totalAfter >= totalPaidPiasters
    const nextPaymentStatus = isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED'

    const saved = await tx.paymentTransaction.update({
      where: { id: payment.id },
      data: { status: nextPaymentStatus },
      include: { refunds: true },
    })

    // Full refund transitions subscription to REFUNDED immediately
    if (isFullRefund && payment.subscriptionId && payment.subscription) {
      await tx.subscription.update({
        where: { id: payment.subscriptionId },
        data: { status: 'REFUNDED', refundedAt: now },
      })
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: payment.subscriptionId,
          fromStatus: payment.subscription.status,
          toStatus: 'REFUNDED',
          changeType: 'REFUNDED',
          actorId: auth.authUserId,
          reason: input.reason,
        },
      })
    }

    await recordAuditLog(tx, {
      actorId: auth.authUserId,
      actorRole: auth.roles.join(','),
      action: isFullRefund ? 'payment:refunded_full' : 'payment:refunded_partial',
      entityType: 'payment_transactions',
      entityId: payment.id,
      branchId: payment.branchId,
      requestId,
      reason: input.reason,
      metadata: {
        refundedEgp: piastersToEgp(requestedPiasters),
        remainingPaidEgp: piastersToEgp(totalPaidPiasters - totalAfter),
      },
    })

    return saved
  })

  return toPaymentTransactionDto(updated)
}
