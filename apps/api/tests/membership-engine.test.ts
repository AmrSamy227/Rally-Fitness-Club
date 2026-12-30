import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import { runSeed } from '../prisma/seed'
import {
  deductVisitAtomically,
  validateAccessEntitlement,
} from '../src/modules/memberships/access-engine.service'
import { runLifecycleSweep } from '../src/modules/memberships/lifecycle.service'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL ?? runtimeUrl
const describeDb = runtimeUrl ? describe : describe.skip

describeDb('Phase 04 — Membership Catalog, Access Products & Lifecycle Engine', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const logger = createLogger('silent')

  const prefix = `p04m-${Date.now()}`
  const ownerAuthId = randomUUID()
  const memberAuthId = randomUUID()
  const memberEmail = `${prefix}-member@example.com`

  const createdPlanCodes: string[] = []
  const createdBranchIds: string[] = []

  let flagshipBranchId = ''
  let otherBranchId = ''
  let memberId = ''

  const env = loadEnv({
    NODE_ENV: 'test',
    PORT: '4000',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:3000',
    DATABASE_URL: runtimeUrl,
    PAYMENT_PROVIDER_DEFAULT: 'mock',
    ALLOW_MOCK_PAYMENTS: 'true',
    WEBHOOK_SIGNING_SECRET: 'test-webhook-secret-123456',
  })

  const app = createApp({
    env,
    prisma: runtimePrisma,
    logger,
    verifyToken: async (token) => {
      if (token === 'owner-tok') return { authUserId: ownerAuthId, email: `${prefix}-owner@example.com`, emailVerified: true }
      if (token === 'member-tok') return { authUserId: memberAuthId, email: memberEmail, emailVerified: true }
      return null
    },
  })

  beforeAll(async () => {
    await runSeed(ownerPrisma)

    const branch = await ownerPrisma.branch.findUniqueOrThrow({ where: { code: 'flagship-new-cairo' } })
    flagshipBranchId = branch.id

    const secondBranch = await ownerPrisma.branch.create({
      data: {
        code: `${prefix}-branch-2`,
        name: 'Test Secondary Branch',
        city: 'Alexandria',
        address: 'Test Only',
        phone: '+201000000002',
        isActive: true,
        isDemo: true,
      },
    })
    otherBranchId = secondBranch.id
    createdBranchIds.push(otherBranchId)

    const ownerRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'OWNER_SUPER_ADMIN' } })
    const ownerStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: ownerAuthId,
        emailNormalized: `${prefix}-owner@example.com`,
        fullName: 'Phase04 Owner',
        status: 'ACTIVE',
      },
    })
    await ownerPrisma.staffRole.create({
      data: { staffId: ownerStaff.id, roleId: ownerRole.id },
    })

    const member = await ownerPrisma.memberProfile.create({
      data: {
        memberNumber: `RLY-M-${Math.floor(10000 + Math.random() * 89999)}`,
        authUserId: memberAuthId,
        identityStatus: 'VERIFIED',
        emailNormalized: memberEmail,
        emailVerifiedAt: new Date(),
        fullName: 'Phase04 Member',
        homeBranchId: flagshipBranchId,
        status: 'ACTIVE',
      },
    })
    memberId = member.id
  })

  afterAll(async () => {
    // Cleanup synthetic records using owner (only test rows created by this file)
    const subs = await ownerPrisma.subscription.findMany({
      where: { memberId },
      select: { id: true },
    })
    const subIds = subs.map((s) => s.id)
    if (subIds.length > 0) {
      await ownerPrisma.paymentAttempt.deleteMany({
        where: { payment: { subscriptionId: { in: subIds } } },
      })
      await ownerPrisma.refund.deleteMany({
        where: { payment: { subscriptionId: { in: subIds } } },
      })
      await ownerPrisma.paymentTransaction.deleteMany({ where: { subscriptionId: { in: subIds } } })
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
    if (createdPlanCodes.length > 0) {
      await ownerPrisma.membershipPlan.deleteMany({ where: { code: { in: createdPlanCodes } } })
    }
    await ownerPrisma.memberProfile.deleteMany({ where: { id: memberId } })
    await ownerPrisma.staffProfile.deleteMany({ where: { authUserId: ownerAuthId } })
    if (createdBranchIds.length > 0) {
      await ownerPrisma.branch.deleteMany({ where: { id: { in: createdBranchIds } } })
    }
    await runtimePrisma.$disconnect()
    await ownerPrisma.$disconnect()
  })

  it('preserves exact canonical Pace/Stride/Sprint catalog and hides DRAFT unpriced access products', async () => {
    const res = await request(app).get('/api/v1/membership-plans').expect(200)
    expect(res.body.data.map((p: { code: string }) => p.code)).toEqual(['pace', 'stride', 'sprint'])

    const stride = res.body.data.find((p: { code: string }) => p.code === 'stride')
    expect(stride.name).toBe('Stride')
    expect(stride.isFeatured).toBe(true)
    expect(stride.entitlements).toHaveLength(19)
    expect(stride.terms.map((t: { termCode: string; priceEgp: string }) => [t.termCode, t.priceEgp])).toEqual([
      ['1m', '1400.00'],
      ['3m', '3750.00'],
      ['12m', '12600.00'],
    ])

    const addonsRes = await request(app).get('/api/v1/addons').expect(200)
    expect(addonsRes.body.data).toHaveLength(4)

    // Attempting to buy a DRAFT unpriced access product MUST fail
    const draftBuy = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-draft-buy`)
      .send({ planCode: 'daily-pass', termCode: '1d', branchId: flagshipBranchId })
      .expect(400)
    expect(draftBuy.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('supports Weekly Pass (7 days, no auto-renew) activation and automatic lifecycle expiration', async () => {
    const planCode = `${prefix}-weekly`
    createdPlanCodes.push(planCode)

    const planRes = await request(app)
      .post('/api/v1/admin/membership-plans')
      .set('Authorization', 'Bearer owner-tok')
      .send({
        code: planCode,
        name: 'Test Weekly Pass',
        planType: 'WEEKLY_PASS',
        catalogStatus: 'DRAFT',
        autoRenewAllowed: true, // backend forces false for WEEKLY_PASS
        allowedBranchIds: [flagshipBranchId],
      })
      .expect(201)
    expect(planRes.body.data.autoRenewAllowed).toBe(false)

    await request(app)
      .post(`/api/v1/admin/membership-plans/${planRes.body.data.id}/terms`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ termCode: '7d', label: '7 days', durationDays: 7, priceEgp: '350.00', isActive: true, isPublic: true })
      .expect(201)

    await request(app)
      .patch(`/api/v1/admin/membership-plans/${planRes.body.data.id}`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ catalogStatus: 'ACTIVE', isActive: true, isPublic: true })
      .expect(200)

    const co = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-weekly-co`)
      .send({ planCode, termCode: '7d', branchId: flagshipBranchId, autoRenew: true })
      .expect(201)

    expect(co.body.data.subscription.autoRenew).toBe(false)
    expect(co.body.data.subscription.status).toBe('PENDING_PAYMENT')

    // Unpaid pass must be rejected by access engine
    const unpaidCheck = await validateAccessEntitlement(runtimePrisma, {
      subscriptionId: co.body.data.subscription.id,
      branchId: flagshipBranchId,
    })
    expect(unpaidCheck.allowed).toBe(false)
    expect(unpaidCheck.code).toBe('PAYMENT_PENDING')

    // Complete mock payment -> ACTIVE for 7 days
    await request(app)
      .post(`/api/v1/payments/${co.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-weekly-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    const okCheck = await validateAccessEntitlement(runtimePrisma, {
      subscriptionId: co.body.data.subscription.id,
      branchId: flagshipBranchId,
    })
    expect(okCheck.allowed).toBe(true)

    // Invalid branch restriction rejected
    const badBranch = await validateAccessEntitlement(runtimePrisma, {
      subscriptionId: co.body.data.subscription.id,
      branchId: otherBranchId,
    })
    expect(badBranch.allowed).toBe(false)
    expect(badBranch.code).toBe('ACCESS_NOT_INCLUDED')

    // Fast-forward lifecycle sweep past 7 days -> EXPIRED idempotently
    const future = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000)
    const sweep1 = await runLifecycleSweep(runtimePrisma, future)
    expect(sweep1.expiredCount).toBeGreaterThanOrEqual(1)
    const sweep2 = await runLifecycleSweep(runtimePrisma, future)
    expect(sweep2.expiredCount).toBe(0)

    const expiredSub = await runtimePrisma.subscription.findUniqueOrThrow({
      where: { id: co.body.data.subscription.id },
    })
    expect(expiredSub.status).toBe('EXPIRED')
  })

  it('enforces Daily Pass one-time entry, rejects repeat scan, and supports same-day re-entry policy', async () => {
    const planCode = `${prefix}-daily`
    createdPlanCodes.push(planCode)

    const planRes = await request(app)
      .post('/api/v1/admin/membership-plans')
      .set('Authorization', 'Bearer owner-tok')
      .send({
        code: planCode,
        name: 'Test Daily Pass',
        planType: 'DAILY_PASS',
        catalogStatus: 'DRAFT',
        dailyValidityMode: 'ROLLING_24H',
        sameDayReentryAllowed: false,
      })
      .expect(201)

    await request(app)
      .post(`/api/v1/admin/membership-plans/${planRes.body.data.id}/terms`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ termCode: '1d', label: '1 day', durationDays: 1, includedVisits: 1, priceEgp: '150.00', isActive: true, isPublic: true })
      .expect(201)
    await request(app)
      .patch(`/api/v1/admin/membership-plans/${planRes.body.data.id}`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ catalogStatus: 'ACTIVE', isActive: true, isPublic: true })
      .expect(200)

    const co = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-daily-co`)
      .send({ planCode, termCode: '1d', branchId: flagshipBranchId })
      .expect(201)

    await request(app)
      .post(`/api/v1/payments/${co.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-daily-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    // Raw QR scan check does NOT deduct a visit
    const preScan = await validateAccessEntitlement(runtimePrisma, {
      subscriptionId: co.body.data.subscription.id,
      branchId: flagshipBranchId,
    })
    expect(preScan.allowed).toBe(true)
    expect(preScan.visitsRemaining).toBe(1)

    // Validated check-in consumes 1 visit and marks EXHAUSTED
    const d1 = await deductVisitAtomically(runtimePrisma, {
      subscriptionId: co.body.data.subscription.id,
      branchId: flagshipBranchId,
      attendanceId: randomUUID(),
      idempotencyKey: `${prefix}-d1-in`,
    })
    expect(d1.debited).toBe(true)
    expect(d1.visitsRemaining).toBe(0)
    expect(d1.subscriptionStatus).toBe('EXHAUSTED')

    // Second entry rejected (no unauthorized reuse)
    await expect(
      deductVisitAtomically(runtimePrisma, {
        subscriptionId: co.body.data.subscription.id,
        branchId: flagshipBranchId,
        attendanceId: randomUUID(),
      }),
    ).rejects.toThrow(/already been used|not active|no remaining visits/i)

    // Re-create daily pass with sameDayReentryAllowed=true to verify optional re-entry
    const reentryCode = `${prefix}-daily-re`
    createdPlanCodes.push(reentryCode)
    const rePlan = await request(app)
      .post('/api/v1/admin/membership-plans')
      .set('Authorization', 'Bearer owner-tok')
      .send({
        code: reentryCode,
        name: 'Test Daily Re-entry',
        planType: 'DAILY_PASS',
        dailyValidityMode: 'BUSINESS_DAY',
        sameDayReentryAllowed: true,
      })
      .expect(201)
    await request(app)
      .post(`/api/v1/admin/membership-plans/${rePlan.body.data.id}/terms`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ termCode: '1d', label: '1 day', durationDays: 1, includedVisits: 1, priceEgp: '180.00', isActive: true, isPublic: true })
      .expect(201)
    await request(app)
      .patch(`/api/v1/admin/membership-plans/${rePlan.body.data.id}`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ catalogStatus: 'ACTIVE', isActive: true, isPublic: true })
      .expect(200)
    const reCo = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-re-co`)
      .send({ planCode: reentryCode, termCode: '1d', branchId: flagshipBranchId })
      .expect(201)
    await request(app)
      .post(`/api/v1/payments/${reCo.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-re-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)
    const r1 = await deductVisitAtomically(runtimePrisma, {
      subscriptionId: reCo.body.data.subscription.id,
      branchId: flagshipBranchId,
      attendanceId: randomUUID(),
      sameDayReentry: true,
    })
    expect(r1.debited).toBe(true)
    expect(r1.subscriptionStatus).toBe('ACTIVE')
    const r2 = await deductVisitAtomically(runtimePrisma, {
      subscriptionId: reCo.body.data.subscription.id,
      branchId: flagshipBranchId,
      attendanceId: randomUUID(),
      sameDayReentry: true,
    })
    expect(r2.debited).toBe(false)
    expect(r2.visitsRemaining).toBe(0)
  })

  it('handles Visit Package concurrency race (5 parallel check-ins on 2 visits -> exactly 2 win, 0 negative), duplicate attendance guard, and snapshot immutability', async () => {
    const planCode = `${prefix}-vpack`
    createdPlanCodes.push(planCode)

    const pRes = await request(app)
      .post('/api/v1/admin/membership-plans')
      .set('Authorization', 'Bearer owner-tok')
      .send({
        code: planCode,
        name: 'Custom 2-Visit Test Pack',
        planType: 'VISIT_BASED',
      })
      .expect(201)

    const tRes = await request(app)
      .post(`/api/v1/admin/membership-plans/${pRes.body.data.id}/terms`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ termCode: '2v', label: '2 visits', durationDays: 30, includedVisits: 2, priceEgp: '300.00', isActive: true, isPublic: true })
      .expect(201)

    await request(app)
      .patch(`/api/v1/admin/membership-plans/${pRes.body.data.id}`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ catalogStatus: 'ACTIVE', isActive: true, isPublic: true })
      .expect(200)

    const co = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-vp-co`)
      .send({ planCode, termCode: '2v', branchId: flagshipBranchId })
      .expect(201)

    await request(app)
      .post(`/api/v1/payments/${co.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-vp-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    // Snapshot immutability: admin edits price & label -> existing purchase snapshot stays unchanged!
    await request(app)
      .patch(`/api/v1/admin/membership-plans/${pRes.body.data.id}/terms/${tRes.body.data.id}`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ priceEgp: '999.00', label: 'Edited Price Label' })
      .expect(200)

    const savedSub = await runtimePrisma.subscription.findUniqueOrThrow({
      where: { id: co.body.data.subscription.id },
    })
    const snap = savedSub.planSnapshotJson as { listPriceEgp: string; termLabel: string }
    expect(snap.listPriceEgp).toBe('300.00')
    expect(snap.termLabel).toBe('2 visits')

    // Duplicate attendanceId guard
    const sameAttId = randomUUID()
    const firstAtt = await deductVisitAtomically(runtimePrisma, {
      subscriptionId: savedSub.id,
      branchId: flagshipBranchId,
      attendanceId: sameAttId,
    })
    const dupAtt = await deductVisitAtomically(runtimePrisma, {
      subscriptionId: savedSub.id,
      branchId: flagshipBranchId,
      attendanceId: sameAttId,
    })
    expect(firstAtt.debited).toBe(true)
    expect(dupAtt.debited).toBe(false)
    expect(dupAtt.replayed).toBe(true)
    expect(dupAtt.visitsRemaining).toBe(1)

    // Admin adds +1 visit -> balance = 2, then fire 5 PARALLEL check-ins
    await request(app)
      .post(`/api/v1/admin/subscriptions/${savedSub.id}/visit-adjustments`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ delta: 1, reason: 'Add 1 visit for race test' })
      .expect(201)

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, (_, idx) =>
        deductVisitAtomically(runtimePrisma, {
          subscriptionId: savedSub.id,
          branchId: flagshipBranchId,
          attendanceId: randomUUID(),
          idempotencyKey: `${prefix}-race-${idx}`,
        }),
      ),
    )
    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')
    expect(fulfilled).toHaveLength(2)
    expect(rejected).toHaveLength(3)

    const finalBal = await runtimePrisma.visitBalance.findUniqueOrThrow({
      where: { subscriptionId: savedSub.id },
    })
    expect(finalBal.visitsRemaining).toBe(0)

    const finalSub = await runtimePrisma.subscription.findUniqueOrThrow({
      where: { id: savedSub.id },
    })
    expect(finalSub.status).toBe('EXHAUSTED')
  })

  it('supports TIME_BASED renewal queuing (SCHEDULED), prorated UPGRADE, and next-renewal DOWNGRADE', async () => {
    // Buy Pace 1m (EGP 900)
    const co1 = await request(app)
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-pace-co`)
      .send({ planCode: 'pace', termCode: '1m', branchId: flagshipBranchId })
      .expect(201)
    await request(app)
      .post(`/api/v1/payments/${co1.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-pace-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    // Renew while ACTIVE -> queued as SCHEDULED (no duplicate ACTIVE TIME_BASED!)
    const ren = await request(app)
      .post('/api/v1/subscriptions/me/renew')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-pace-renew`)
      .send({ termCode: '1m' })
      .expect(201)
    await request(app)
      .post(`/api/v1/payments/${ren.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-pace-renew-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)
    expect((await runtimePrisma.subscription.findUniqueOrThrow({ where: { id: ren.body.data.subscription.id } })).status).toBe('SCHEDULED')

    // Prorated UPGRADE Pace -> Stride 1m (EGP 1400 - ~900 credit = ~500 payable)
    const upg = await request(app)
      .post('/api/v1/subscriptions/me/change-plan')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-pace-upg`)
      .send({ targetPlanCode: 'stride', targetTermCode: '1m', changeMode: 'UPGRADE' })
      .expect(201)
    expect(Number(upg.body.data.pricing.creditAppliedEgp)).toBeGreaterThan(800)
    await request(app)
      .post(`/api/v1/payments/${upg.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-pace-upg-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)
    expect((await runtimePrisma.subscription.findUniqueOrThrow({ where: { id: co1.body.data.subscription.id } })).status).toBe('CANCELLED')
    expect((await runtimePrisma.subscription.findUniqueOrThrow({ where: { id: upg.body.data.subscription.id } })).status).toBe('ACTIVE')

    // Suspend & reactivate via admin with required reason
    await request(app)
      .post(`/api/v1/admin/subscriptions/${upg.body.data.subscription.id}/status`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ action: 'SUSPEND', reason: 'Member travel freeze' })
      .expect(200)
    expect((await runtimePrisma.subscription.findUniqueOrThrow({ where: { id: upg.body.data.subscription.id } })).status).toBe('SUSPENDED')

    await request(app)
      .post(`/api/v1/admin/subscriptions/${upg.body.data.subscription.id}/status`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ action: 'REACTIVATE', reason: 'Member returned' })
      .expect(200)
    expect((await runtimePrisma.subscription.findUniqueOrThrow({ where: { id: upg.body.data.subscription.id } })).status).toBe('ACTIVE')

    // DB partial unique index forbids a conflicting second ACTIVE TIME_BASED subscription
    const pacePlan = await ownerPrisma.membershipPlan.findUniqueOrThrow({
      where: { code: 'pace' },
      include: { terms: { where: { termCode: '1m' } } },
    })
    await expect(
      ownerPrisma.subscription.create({
        data: {
          memberId,
          planId: pacePlan.id,
          planTermId: pacePlan.terms[0]!.id,
          planType: 'TIME_BASED',
          homeBranchId: flagshipBranchId,
          status: 'ACTIVE',
          pricePaidEgp: '900.00',
          planSnapshotJson: {},
        },
      }),
    ).rejects.toThrow()

    // Next-renewal DOWNGRADE (Stride -> Pace) queues as SCHEDULED at current.endsAt
    const dwn = await request(app)
      .post('/api/v1/subscriptions/me/change-plan')
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-stride-dwn`)
      .send({ targetPlanCode: 'pace', targetTermCode: '1m', changeMode: 'DOWNGRADE' })
      .expect(201)
    await request(app)
      .post(`/api/v1/payments/${dwn.body.data.payment.id}/mock-complete`)
      .set('Authorization', 'Bearer member-tok')
      .set('Idempotency-Key', `${prefix}-stride-dwn-pay`)
      .send({ outcome: 'SUCCEEDED' })
      .expect(200)

    const scheduledDwn = await runtimePrisma.subscription.findUniqueOrThrow({
      where: { id: dwn.body.data.subscription.id },
    })
    expect(scheduledDwn.status).toBe('SCHEDULED')

    // Cancel active Stride subscription -> access revoked immediately
    await request(app)
      .post(`/api/v1/admin/subscriptions/${upg.body.data.subscription.id}/status`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ action: 'CANCEL', reason: 'Cancelled for E2E verification' })
      .expect(200)
    const cancelledStride = await runtimePrisma.subscription.findUniqueOrThrow({
      where: { id: upg.body.data.subscription.id },
    })
    expect(cancelledStride.status).toBe('CANCELLED')
    expect(cancelledStride.cancelledAt).not.toBeNull()
    expect(
      (await validateAccessEntitlement(runtimePrisma, {
        subscriptionId: cancelledStride.id,
        branchId: flagshipBranchId,
      })).allowed,
    ).toBe(false)

    // First cancel the earlier queued renewal `ren` so `dwn` is next in line (proves conflict-free single ACTIVE invariant)
    await request(app)
      .post(`/api/v1/admin/subscriptions/${ren.body.data.subscription.id}/status`)
      .set('Authorization', 'Bearer owner-tok')
      .send({ action: 'CANCEL', reason: 'Cleared queued renewal before downgrade sweep' })
      .expect(200)

    // Advance clock past downgrade startsAt -> lifecycle sweep promotes Pace to ACTIVE
    await runLifecycleSweep(runtimePrisma, new Date(scheduledDwn.startsAt!.getTime() + 60_000))
    expect(
      (await runtimePrisma.subscription.findUniqueOrThrow({ where: { id: scheduledDwn.id } })).status,
    ).toBe('ACTIVE')
  })
})
