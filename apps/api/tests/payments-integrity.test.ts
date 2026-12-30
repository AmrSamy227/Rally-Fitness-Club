import { createHmac, randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import pg from 'pg'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import { runSeed } from '../prisma/seed'
import { deductVisitAtomically, validateAccessEntitlement } from '../src/modules/memberships/access-engine.service'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL ?? runtimeUrl
const describeDb = runtimeUrl ? describe : describe.skip

describeDb('Phase 04 — Payments Integrity, Exclusive-Arc FK, Webhooks, Promos & Refunds', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const ownerPool = new pg.Pool({ connectionString: ownerUrl })
  const logger = createLogger('silent')

  const prefix = `p04p-${Date.now()}`
  const webhookSecret = 'rally-phase04-test-hmac-secret'
  const financeAuthId = randomUUID()
  const memberAuthId = randomUUID()
  const freshAuthId = randomUUID()
  const memberEmail = `${prefix}-member@example.com`
  const freshEmail = `${prefix}-fresh@example.com`
  const guestEmail = `${prefix}-guest@example.com`

  let flagshipBranchId = ''
  let visitPlanCode = ''

  const env = loadEnv({
    NODE_ENV: 'test',
    PORT: '4000',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:3000',
    DATABASE_URL: runtimeUrl,
    PAYMENT_PROVIDER_DEFAULT: 'mock',
    ALLOW_MOCK_PAYMENTS: 'true',
    WEBHOOK_SIGNING_SECRET: webhookSecret,
  })

  const app = createApp({
    env,
    prisma: runtimePrisma,
    logger,
    verifyToken: async (token) => {
      if (token === 'fin-tok') return { authUserId: financeAuthId, email: `${prefix}-fin@example.com`, emailVerified: true }
      if (token === 'mem-tok') return { authUserId: memberAuthId, email: memberEmail, emailVerified: true }
      if (token === 'fresh-tok') return { authUserId: freshAuthId, email: freshEmail, emailVerified: true }
      return null
    },
  })

  function signMockWebhook(bodyStr: string) {
    return createHmac('sha256', webhookSecret).update(Buffer.from(bodyStr, 'utf8')).digest('hex')
  }

  beforeAll(async () => {
    await runSeed(ownerPrisma)
    flagshipBranchId = (await ownerPrisma.branch.findUniqueOrThrow({ where: { code: 'flagship-new-cairo' } })).id

    const ownerRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'OWNER_SUPER_ADMIN' } })
    const finStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: financeAuthId,
        emailNormalized: `${prefix}-fin@example.com`,
        fullName: 'Finance Test Staff',
        status: 'ACTIVE',
      },
    })
    await ownerPrisma.staffRole.create({ data: { staffId: finStaff.id, roleId: ownerRole.id } })

    await ownerPrisma.memberProfile.create({
      data: {
        memberNumber: `RLY-P-${Math.floor(10000 + Math.random() * 89999)}`,
        authUserId: memberAuthId,
        identityStatus: 'VERIFIED',
        emailNormalized: memberEmail,
        emailVerifiedAt: new Date(),
        fullName: 'Payment Test Member',
        homeBranchId: flagshipBranchId,
        status: 'ACTIVE',
      },
    })

    // Create active 4-visit package for promotion incompatibility & refund cap tests
    visitPlanCode = `${prefix}-4v`
    const vp = await ownerPrisma.membershipPlan.create({
      data: {
        code: visitPlanCode,
        name: 'Test 4-Visit Pack',
        planType: 'VISIT_BASED',
        catalogStatus: 'ACTIVE',
        isActive: true,
        isPublic: true,
      },
    })
    await ownerPrisma.membershipPlanTerm.create({
      data: {
        planId: vp.id,
        termCode: '4v',
        label: '4 visits',
        billingPeriod: 'CUSTOM',
        durationDays: 60,
        includedVisits: 4,
        priceEgp: '400.00',
        isActive: true,
        isPublic: true,
      },
    })
  })

  afterAll(async () => {
    const members = await ownerPrisma.memberProfile.findMany({
      where: { emailNormalized: { in: [memberEmail, freshEmail, guestEmail] } },
      select: { id: true },
    })
    const mIds = members.map((m) => m.id)
    if (mIds.length > 0) {
      const subs = await ownerPrisma.subscription.findMany({ where: { memberId: { in: mIds } }, select: { id: true } })
      const subIds = subs.map((s) => s.id)
      const pays = await ownerPrisma.paymentTransaction.findMany({
        where: { memberId: { in: mIds } },
        select: { id: true },
      })
      const pIds = pays.map((p) => p.id)
      if (pIds.length > 0) {
        await ownerPrisma.webhookEvent.deleteMany({ where: { paymentId: { in: pIds } } })
        await ownerPrisma.paymentAttempt.deleteMany({ where: { paymentId: { in: pIds } } })
        await ownerPrisma.refund.deleteMany({ where: { paymentId: { in: pIds } } })
        await ownerPrisma.paymentTransaction.deleteMany({ where: { id: { in: pIds } } })
      }
      if (subIds.length > 0) {
        await ownerPrisma.$executeRawUnsafe(`ALTER TABLE public.visit_ledger DISABLE TRIGGER trg_visit_ledger_append_only`)
        await ownerPrisma.$executeRawUnsafe(`ALTER TABLE public.subscription_history DISABLE TRIGGER trg_subscription_history_append_only`)
        try {
          await ownerPrisma.visitLedger.deleteMany({ where: { subscriptionId: { in: subIds } } })
          await ownerPrisma.subscriptionHistory.deleteMany({ where: { subscriptionId: { in: subIds } } })
        } finally {
          await ownerPrisma.$executeRawUnsafe(`ALTER TABLE public.visit_ledger ENABLE TRIGGER trg_visit_ledger_append_only`)
          await ownerPrisma.$executeRawUnsafe(`ALTER TABLE public.subscription_history ENABLE TRIGGER trg_subscription_history_append_only`)
        }
        await ownerPrisma.visitBalance.deleteMany({ where: { subscriptionId: { in: subIds } } })
        await ownerPrisma.subscription.deleteMany({ where: { id: { in: subIds } } })
      }
      await ownerPrisma.memberProfile.deleteMany({ where: { id: { in: mIds } } })
    }
    await ownerPrisma.webhookEvent.deleteMany({ where: { providerEventId: { startsWith: prefix } } })
    await ownerPrisma.membershipPlan.deleteMany({ where: { code: visitPlanCode } })
    await ownerPrisma.staffProfile.deleteMany({ where: { authUserId: financeAuthId } })
    await ownerPool.end()
    await runtimePrisma.$disconnect()
    await ownerPrisma.$disconnect()
  })

  it('enforces PostgreSQL Exclusive-Arc CHECK constraint on payment_transactions', async () => {
    // 0 targets -> rejected
    await expect(
      ownerPool.query(
        `INSERT INTO public.payment_transactions (reference, purpose, branch_id, provider, method, amount_egp)
         VALUES ($1, 'MEMBERSHIP', $2, 'MOCK_SANDBOX', 'DEMO_SIM', 100.00)`,
        [`${prefix}-arc0`, flagshipBranchId],
      ),
    ).rejects.toThrow(/chk_payment_exclusive_arc/)

    // 2 targets -> rejected
    await expect(
      ownerPool.query(
        `INSERT INTO public.payment_transactions (reference, purpose, subscription_id, pt_package_id, branch_id, provider, method, amount_egp)
         VALUES ($1, 'MEMBERSHIP', $2, $3, $4, 'MOCK_SANDBOX', 'DEMO_SIM', 100.00)`,
        [`${prefix}-arc2`, randomUUID(), randomUUID(), flagshipBranchId],
      ),
    ).rejects.toThrow(/chk_payment_exclusive_arc/)

    // Purpose mismatch -> rejected
    await expect(
      ownerPool.query(
        `INSERT INTO public.payment_transactions (reference, purpose, pt_package_id, branch_id, provider, method, amount_egp)
         VALUES ($1, 'MEMBERSHIP', $2, $3, 'MOCK_SANDBOX', 'DEMO_SIM', 100.00)`,
        [`${prefix}-arcmis`, randomUUID(), flagshipBranchId],
      ),
    ).rejects.toThrow(/chk_payment_exclusive_arc/)
  })

  it('ignores client price tampering and enforces promotion eligibility (rejects BONUS_MONTHS on VISIT_BASED)', async () => {
    // Client tries to send fake priceEgp=1.00 -> server charges canonical EGP 1400.00 for Stride 1m
    const co = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-tamper`)
      .send({ planCode: 'stride', termCode: '1m', branchId: flagshipBranchId, priceEgp: '1.00', amountEgp: '1.00' })
      .expect(201)
    expect(co.body.data.payment.amountEgp).toBe('1400.00')
    expect(co.body.data.payment.isSimulated).toBe(true)

    // BONUS_MONTHS promo RALLY3PLUS1 rejected on VISIT_BASED pack
    const badPromo = await request(app)
      .post('/api/v1/promotions/validate')
      .send({ code: 'RALLY3PLUS1', planCode: visitPlanCode, termCode: '4v' })
      .expect(200)
    expect(badPromo.body.data.valid).toBe(false)
    expect(badPromo.body.data.reason).toMatch(/TIME_BASED|does not apply/i)

    // Eligible promo STUDENT20 works on Pace 1m (20% off 900 = 180 -> 720)
    const okPromo = await request(app)
      .post('/api/v1/promotions/validate')
      .send({ code: 'STUDENT20', planCode: 'pace', termCode: '1m' })
      .expect(200)
    expect(okPromo.body.data.valid).toBe(true)
    expect(okPromo.body.data.discountEgp).toBe('180.00')
    expect(okPromo.body.data.finalAmountEgp).toBe('720.00')
  })

  it('rejects forged HMAC webhook (401) and handles duplicate concurrent webhook race idempotently', async () => {
    const co = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-wh-co`)
      .send({ planCode: visitPlanCode, termCode: '4v', branchId: flagshipBranchId })
      .expect(201)

    const ref = co.body.data.payment.reference
    const subId = co.body.data.subscription.id

    // Forged signature -> 401
    const badPayload = JSON.stringify({ eventId: `${prefix}-bad-evt`, reference: ref, status: 'SUCCEEDED' })
    await request(app)
      .post('/api/v1/payments/webhooks/mock_sandbox')
      .set('Content-Type', 'application/json')
      .set('x-rally-signature', 'deadbeef'.repeat(8))
      .send(badPayload)
      .expect(401)

    const badEvtRow = await ownerPrisma.webhookEvent.findUniqueOrThrow({
      where: { provider_providerEventId: { provider: 'MOCK_SANDBOX', providerEventId: `${prefix}-bad-evt` } },
    })
    expect(badEvtRow.signatureValid).toBe(false)
    expect((await ownerPrisma.subscription.findUniqueOrThrow({ where: { id: subId } })).status).toBe('PENDING_PAYMENT')

    // Valid signed webhook fired 3x concurrently -> exactly 1 activation & 1 ALLOCATION row
    const okPayload = JSON.stringify({ eventId: `${prefix}-ok-evt`, reference: ref, status: 'SUCCEEDED' })
    const sig = signMockWebhook(okPayload)
    const responses = await Promise.all([
      request(app).post('/api/v1/payments/webhooks/mock_sandbox').set('Content-Type', 'application/json').set('x-rally-signature', sig).send(okPayload),
      request(app).post('/api/v1/payments/webhooks/mock_sandbox').set('Content-Type', 'application/json').set('x-rally-signature', sig).send(okPayload),
      request(app).post('/api/v1/payments/webhooks/mock_sandbox').set('Content-Type', 'application/json').set('x-rally-signature', sig).send(okPayload),
    ])
    for (const r of responses) {
      expect(r.status).toBe(200)
    }

    const allocs = await ownerPrisma.visitLedger.findMany({
      where: { subscriptionId: subId, entryType: 'ALLOCATION' },
    })
    expect(allocs).toHaveLength(1)
    expect(allocs[0]?.balanceAfter).toBe(4)
  })

  it('handles Manual Transfer receipt -> Finance verify, blocks mock-complete on non-mock, enforces payment failure, and enforces unused-visit refund cap', async () => {
    // 1. Failed mock payment leaves subscription unactivated
    const failCo = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-fail-co`)
      .send({ planCode: visitPlanCode, termCode: '4v', branchId: flagshipBranchId })
      .expect(201)
    await request(app)
      .post(`/api/v1/payments/${failCo.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-fail-pay`)
      .send({ outcome: 'FAILED' })
      .expect(200)
    expect((await ownerPrisma.subscription.findUniqueOrThrow({ where: { id: failCo.body.data.subscription.id } })).status).toBe('PENDING_PAYMENT')

    // 2. Manual transfer flow
    const manCo = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-man-co`)
      .send({
        planCode: visitPlanCode,
        termCode: '4v',
        branchId: flagshipBranchId,
        provider: 'MANUAL_TRANSFER',
        method: 'INSTAPAY',
      })
      .expect(201)

    const payId = manCo.body.data.payment.id
    const subId = manCo.body.data.subscription.id
    expect(manCo.body.data.payment.isSimulated).toBe(false)

    // mock-complete MUST be blocked (403) on MANUAL_TRANSFER
    await request(app)
      .post(`/api/v1/payments/${payId}/mock-complete`)
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-man-mock-block`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(403)

    // Upload receipt -> PENDING_VERIFICATION
    const rec = await request(app)
      .post(`/api/v1/payments/${payId}/receipt`)
      .set('Authorization', 'Bearer mem-tok')
      .send({ receiptStoragePath: `payment-receipts/${prefix}.png`, transferReference: 'INSTA-9988' })
      .expect(200)
    expect(rec.body.data.status).toBe('PENDING_VERIFICATION')

    // Finance approves -> SUCCEEDED + subscription ACTIVE
    await request(app)
      .post(`/api/v1/admin/payments/${payId}/verify-manual`)
      .set('Authorization', 'Bearer fin-tok')
      .set('Idempotency-Key', `${prefix}-man-approve`)
      .send({ decision: 'APPROVE', reason: 'Verified InstaPay transfer statement' })
      .expect(200)

    expect((await ownerPrisma.subscription.findUniqueOrThrow({ where: { id: subId } })).status).toBe('ACTIVE')

    // Consume 1 of 4 visits -> unused pro-rata refund cap = 300.00 EGP
    await deductVisitAtomically(runtimePrisma, {
      subscriptionId: subId,
      branchId: flagshipBranchId,
      attendanceId: randomUUID(),
    })

    // Refund > unused cap (350.00 > 300.00) rejected
    await request(app)
      .post(`/api/v1/admin/payments/${payId}/refund`)
      .set('Authorization', 'Bearer fin-tok')
      .set('Idempotency-Key', `${prefix}-ref-over`)
      .send({ amountEgp: '350.00', reason: 'Attempt over cap' })
      .expect(400)

    // Refund 300.00 succeeds -> PARTIALLY_REFUNDED
    const refOk = await request(app)
      .post(`/api/v1/admin/payments/${payId}/refund`)
      .set('Authorization', 'Bearer fin-tok')
      .set('Idempotency-Key', `${prefix}-ref-300`)
      .send({ amountEgp: '300.00', reason: 'Refund 3 unused visits' })
      .expect(200)
    expect(refOk.body.data.status).toBe('PARTIALLY_REFUNDED')

    // Over-refund remaining 100 rejected when requesting 150
    await request(app)
      .post(`/api/v1/admin/payments/${payId}/refund`)
      .set('Authorization', 'Bearer fin-tok')
      .set('Idempotency-Key', `${prefix}-ref-150`)
      .send({ amountEgp: '150.00', reason: 'Over remaining balance', waiveUnusedVisitCap: true })
      .expect(400)
  })

  it('blocks unauthenticated guest checkout matching verified account email with 409 SIGN_IN_REQUIRED and zero leakage', async () => {
    const res = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Idempotency-Key', `${prefix}-guest-takeover`)
      .send({
        planCode: 'pace',
        termCode: '1m',
        branchId: flagshipBranchId,
        guest: { email: memberEmail, fullName: 'Probe Attacker' },
      })
      .expect(409)

    expect(res.body.error.code).toBe('SIGN_IN_REQUIRED')
    expect(JSON.stringify(res.body)).not.toContain('Payment Test Member')

    // New guest checkout works cleanly and returns checkoutToken
    const okGuest = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Idempotency-Key', `${prefix}-guest-ok`)
      .send({
        planCode: 'pace',
        termCode: '1m',
        branchId: flagshipBranchId,
        guest: { email: guestEmail, fullName: 'Brand New Guest' },
      })
      .expect(201)
    expect(okGuest.body.data.member.identityStatus).toBe('PROVISIONAL')
    expect(okGuest.body.data.member.claimRequired).toBe(true)
    expect(okGuest.body.data.checkoutToken).toBeTruthy()
  })

  it('enforces idempotent checkout replay, full refund revocation, and signed-in auto-onboarding E2E', async () => {
    // 1. Idempotent checkout replay returns identical IDs with zero duplicates
    const idemKey = `${prefix}-idem-replay`
    const first = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', idemKey)
      .send({ planCode: 'pace', termCode: '1m', branchId: flagshipBranchId })
      .expect(201)
    const second = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', idemKey)
      .send({ planCode: 'pace', termCode: '1m', branchId: flagshipBranchId })
      .expect(201)

    expect(second.headers['idempotency-replayed']).toBe('true')
    expect(second.body.data.subscription.id).toBe(first.body.data.subscription.id)
    expect(second.body.data.payment.id).toBe(first.body.data.payment.id)

    // Complete payment twice safely
    const payId = first.body.data.payment.id
    const subId = first.body.data.subscription.id
    await request(app)
      .post(`/api/v1/payments/${payId}/mock-complete`)
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-idem-pay-1`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)
    await request(app)
      .post(`/api/v1/payments/${payId}/mock-complete`)
      .set('Authorization', 'Bearer mem-tok')
      .set('Idempotency-Key', `${prefix}-idem-pay-2`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    // 2. Full refund revokes payment & subscription access immediately
    const fullRef = await request(app)
      .post(`/api/v1/admin/payments/${payId}/refund`)
      .set('Authorization', 'Bearer fin-tok')
      .set('Idempotency-Key', `${prefix}-full-refund`)
      .send({ reason: 'Full refund E2E verification' })
      .expect(200)
    expect(fullRef.body.data.status).toBe('REFUNDED')

    const refundedSub = await ownerPrisma.subscription.findUniqueOrThrow({ where: { id: subId } })
    expect(refundedSub.status).toBe('REFUNDED')
    expect(refundedSub.refundedAt).not.toBeNull()
    const afterRefundAccess = await validateAccessEntitlement(runtimePrisma, {
      subscriptionId: subId,
      branchId: flagshipBranchId,
    })
    expect(afterRefundAccess.allowed).toBe(false)

    // 3. Signed-in verified user with NO pre-existing MemberProfile checks out seamlessly
    const onboardCo = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer fresh-tok')
      .set('Idempotency-Key', `${prefix}-fresh-co`)
      .send({ planCode: 'stride', termCode: '1m', branchId: flagshipBranchId })
      .expect(201)
    expect(onboardCo.body.data.member.identityStatus).toBe('VERIFIED')

    // Read-only polling stays PENDING and never activates
    const pollBefore = await request(app)
      .get(`/api/v1/payments/${onboardCo.body.data.payment.id}/status`)
      .set('Authorization', 'Bearer fresh-tok')
      .expect(200)
    expect(pollBefore.body.data.status).toBe('PENDING')

    // Complete payment -> portal /subscriptions/me and /payments/me reflect live state
    await request(app)
      .post(`/api/v1/payments/${onboardCo.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer fresh-tok')
      .set('Idempotency-Key', `${prefix}-fresh-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    const mySubs = await request(app)
      .get('/api/v1/subscriptions/me')
      .set('Authorization', 'Bearer fresh-tok')
      .expect(200)
    expect(mySubs.body.data.subscriptions[0].status).toBe('ACTIVE')
    expect(mySubs.body.data.subscriptions[0].planSnapshot.planCode).toBe('stride')

    const myPays = await request(app)
      .get('/api/v1/payments/me')
      .set('Authorization', 'Bearer fresh-tok')
      .expect(200)
    expect(myPays.body.data[0].status).toBe('SUCCEEDED')
    expect(myPays.body.data[0].isSimulated).toBe(true)
  })
})
