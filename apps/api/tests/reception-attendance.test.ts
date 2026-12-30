import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import pg from 'pg'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import { runSeed } from '../prisma/seed'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL ?? runtimeUrl
const describeDb = runtimeUrl ? describe : describe.skip

describeDb('Phase 05 — Digital Card, QR Rotation, Reception Check-In Race & Attendance', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const ownerPool = new pg.Pool({ connectionString: ownerUrl })
  const logger = createLogger('silent')

  const prefix = `p05-${Date.now()}`
  const receptionAuthId = randomUUID()
  const adminAuthId = randomUUID()
  const visitMemberAuthId = randomUUID()
  const paceMemberAuthId = randomUUID()

  let branchId = ''
  let frontGateId = ''
  let saunaGateId = ''
  let visitMemberId = ''
  let paceMemberId = ''
  let visitSubId = ''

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
      if (token === 'reception-tok') {
        return { authUserId: receptionAuthId, email: `${prefix}-rec@example.com`, emailVerified: true }
      }
      if (token === 'admin-tok') {
        return { authUserId: adminAuthId, email: `${prefix}-adm@example.com`, emailVerified: true }
      }
      if (token === 'visit-member-tok') {
        return { authUserId: visitMemberAuthId, email: `${prefix}-visit@example.com`, emailVerified: true }
      }
      if (token === 'pace-member-tok') {
        return { authUserId: paceMemberAuthId, email: `${prefix}-pace@example.com`, emailVerified: true }
      }
      return null
    },
  })

  beforeAll(async () => {
    await runSeed(ownerPrisma)

    const branch = await ownerPrisma.branch.findFirstOrThrow({
      where: { code: 'flagship-new-cairo' },
    })
    branchId = branch.id

    const frontGate = await ownerPrisma.accessPoint.findUniqueOrThrow({
      where: { branchId_code: { branchId, code: 'front-desk-gate' } },
    })
    frontGateId = frontGate.id

    const saunaGate = await ownerPrisma.accessPoint.findUniqueOrThrow({
      where: { branchId_code: { branchId, code: 'recovery-zone-gate' } },
    })
    saunaGateId = saunaGate.id

    // Create reception staff + admin staff
    const receptionRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'RECEPTIONIST' } })
    const adminRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'OWNER_SUPER_ADMIN' } })

    await ownerPrisma.staffProfile.create({
      data: {
        authUserId: receptionAuthId,
        emailNormalized: `${prefix}-rec@example.com`,
        fullName: 'Reception Staff P5',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: receptionRole.id } },
      },
    })
    await ownerPrisma.staffProfile.create({
      data: {
        authUserId: adminAuthId,
        emailNormalized: `${prefix}-adm@example.com`,
        fullName: 'Owner Admin P5',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: adminRole.id } },
      },
    })

    // Create visit-based member (5-visit pack) & pace member (no sauna-access)
    const visitMember = await ownerPrisma.memberProfile.create({
      data: {
        authUserId: visitMemberAuthId,
        emailNormalized: `${prefix}-visit@example.com`,
        emailVerifiedAt: new Date(),
        identityStatus: 'VERIFIED',
        memberNumber: `RLY-P5V-${Date.now()}`,
        fullName: 'Visit Pack Athlete',
        phoneNormalized: '01099887701',
        homeBranchId: branchId,
        status: 'ACTIVE',
      },
    })
    visitMemberId = visitMember.id

    const paceMember = await ownerPrisma.memberProfile.create({
      data: {
        authUserId: paceMemberAuthId,
        emailNormalized: `${prefix}-pace@example.com`,
        emailVerifiedAt: new Date(),
        identityStatus: 'VERIFIED',
        memberNumber: `RLY-P5P-${Date.now()}`,
        fullName: 'Pace Athlete',
        phoneNormalized: '01099887702',
        homeBranchId: branchId,
        status: 'ACTIVE',
      },
    })
    paceMemberId = paceMember.id

    const visitPlan = await ownerPrisma.membershipPlan.findUniqueOrThrow({
      where: { code: 'visit-pack-5' },
      include: { terms: { take: 1 } },
    })
    const visitTerm = visitPlan.terms[0]!

    const now = new Date()
    const endsAt = new Date(now.getTime() + 60 * 86_400_000)

    const vSub = await ownerPrisma.subscription.create({
      data: {
        memberId: visitMemberId,
        planId: visitPlan.id,
        planTermId: visitTerm.id,
        homeBranchId: branchId,
        planType: 'VISIT_BASED',
        status: 'ACTIVE',
        startsAt: now,
        endsAt,
        activatedAt: now,
        pricePaidEgp: '500.00',
        planSnapshotJson: {
          capturedAt: now.toISOString(),
          planId: visitPlan.id,
          planCode: visitPlan.code,
          planName: visitPlan.name,
          tagline: visitPlan.tagline,
          planType: 'VISIT_BASED',
          termId: visitTerm.id,
          termCode: visitTerm.termCode,
          termLabel: visitTerm.label,
          billingPeriod: visitTerm.billingPeriod,
          durationDays: 60,
          includedVisits: 5,
          listPriceEgp: '500.00',
          promoPriceEgp: null,
          dailyValidityMode: null,
          activationPolicy: 'IMMEDIATE_ON_PAYMENT',
          classEligibilityMode: 'NONE',
          autoRenewAllowed: false,
          sameDayReentryAllowed: true,
          allowedBranchIds: [],
          isDemo: true,
          entitlements: [],
        },
        visitBalance: {
          create: {
            memberId: visitMemberId,
            visitsTotal: 5,
            visitsRemaining: 5,
          },
        },
      },
    })
    visitSubId = vSub.id

    const pacePlan = await ownerPrisma.membershipPlan.findUniqueOrThrow({
      where: { code: 'pace' },
      include: {
        terms: { where: { termCode: '1m' } },
        entitlements: { include: { benefit: true } },
      },
    })
    const paceTerm = pacePlan.terms[0]!

    await ownerPrisma.subscription.create({
      data: {
        memberId: paceMemberId,
        planId: pacePlan.id,
        planTermId: paceTerm.id,
        homeBranchId: branchId,
        planType: 'TIME_BASED',
        status: 'ACTIVE',
        startsAt: now,
        endsAt,
        activatedAt: now,
        pricePaidEgp: '900.00',
        planSnapshotJson: {
          capturedAt: now.toISOString(),
          planId: pacePlan.id,
          planCode: pacePlan.code,
          planName: pacePlan.name,
          tagline: pacePlan.tagline,
          planType: 'TIME_BASED',
          termId: paceTerm.id,
          termCode: paceTerm.termCode,
          termLabel: paceTerm.label,
          billingPeriod: paceTerm.billingPeriod,
          durationDays: 30,
          includedVisits: null,
          listPriceEgp: '900.00',
          promoPriceEgp: null,
          dailyValidityMode: null,
          activationPolicy: 'IMMEDIATE_ON_PAYMENT',
          classEligibilityMode: 'NONE',
          autoRenewAllowed: true,
          sameDayReentryAllowed: true,
          allowedBranchIds: [],
          isDemo: true,
          entitlements: pacePlan.entitlements.map((e) => ({
            benefitCode: e.benefit.code,
            benefitName: e.benefit.name,
            isIncluded: e.isIncluded,
            valueLabel: e.valueLabel,
          })),
        },
      },
    })
  })

  afterAll(async () => {
    await ownerPrisma.siteSetting.update({
      where: { key: 'same_day_reentry_consumes_visit' },
      data: { valueJson: false },
    })

    const mIds = [visitMemberId, paceMemberId].filter(Boolean)
    if (mIds.length > 0) {
      await ownerPool.query(`ALTER TABLE public.access_logs DISABLE TRIGGER USER`)
      await ownerPrisma.accessLog.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPool.query(`ALTER TABLE public.access_logs ENABLE TRIGGER USER`)

      await ownerPool.query(`ALTER TABLE public.visit_ledger DISABLE TRIGGER USER`)
      await ownerPrisma.visitLedger.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPool.query(`ALTER TABLE public.visit_ledger ENABLE TRIGGER USER`)

      await ownerPrisma.attendanceRecord.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPrisma.accessCredential.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPrisma.visitBalance.deleteMany({ where: { memberId: { in: mIds } } })

      await ownerPool.query(`ALTER TABLE public.subscription_history DISABLE TRIGGER USER`)
      await ownerPrisma.subscriptionHistory.deleteMany({
        where: { subscription: { memberId: { in: mIds } } },
      })
      await ownerPool.query(`ALTER TABLE public.subscription_history ENABLE TRIGGER USER`)

      await ownerPrisma.subscription.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPrisma.memberProfile.deleteMany({ where: { id: { in: mIds } } })
    }

    await ownerPrisma.staffProfile.deleteMany({
      where: { authUserId: { in: [receptionAuthId, adminAuthId] } },
    })
    await ownerPrisma.$disconnect()
    await runtimePrisma.$disconnect()
    await ownerPool.end()
  })

  it('issues opaque zero-PII digital card, rotates QR invalidating old token, and revokes card', async () => {
    const firstRes = await request(app)
      .get('/api/v1/cards/me')
      .set('Authorization', 'Bearer visit-member-tok')
      .expect(200)

    const card1 = firstRes.body.data
    expect(card1.qrPayload).toMatch(/^RLY1:[0-9a-f]{8}\./)
    expect(card1.qrPayload).not.toContain('Visit Pack Athlete')
    expect(card1.qrPayload).not.toContain(visitMemberId)
    expect(card1.barcodeValue).toMatch(/^88\d{10}$/)
    expect(card1.status).toBe('ACTIVE')

    // Rotate QR
    const rotateRes = await request(app)
      .post('/api/v1/cards/me/rotate')
      .set('Authorization', 'Bearer visit-member-tok')
      .expect(200)
    const card2 = rotateRes.body.data
    expect(card2.qrPayload).not.toBe(card1.qrPayload)

    // Old QR is denied as REPLACED
    const oldScan = await request(app)
      .post('/api/v1/reception/check-in')
      .set('Authorization', 'Bearer reception-tok')
      .set('Idempotency-Key', randomUUID())
      .send({
        branchId,
        accessPointId: frontGateId,
        credentialType: 'QR',
        credentialValue: card1.qrPayload,
      })
      .expect(200)
    expect(oldScan.body.data.decision).toBe('DENIED')

    // Admin revokes Pace member's card and scan is denied
    const paceCardRes = await request(app)
      .get('/api/v1/cards/me')
      .set('Authorization', 'Bearer pace-member-tok')
      .expect(200)
    const paceQr = paceCardRes.body.data.qrPayload

    await request(app)
      .post(`/api/v1/admin/members/${paceMemberId}/card/revoke`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ reason: 'Lost phone reported at front desk' })
      .expect(200)

    const revokedScan = await request(app)
      .post('/api/v1/reception/check-in')
      .set('Authorization', 'Bearer reception-tok')
      .set('Idempotency-Key', randomUUID())
      .send({
        branchId,
        accessPointId: frontGateId,
        credentialType: 'QR',
        credentialValue: paceQr,
      })
      .expect(200)
    expect(revokedScan.body.data.decision).toBe('DENIED')
    expect(revokedScan.body.data.reason).toContain('revoked')

    // Re-rotate Pace member card so they have an active card for entitlement test
    await request(app)
      .post('/api/v1/cards/me/rotate')
      .set('Authorization', 'Bearer pace-member-tok')
      .expect(200)
  })

  it('handles concurrent double check-in race: 1 GRANTED, 1 ALREADY_CHECKED_IN, exactly 1 visit debited', async () => {
    const cardRes = await request(app)
      .get('/api/v1/cards/me')
      .set('Authorization', 'Bearer visit-member-tok')
      .expect(200)
    const qrPayload = cardRes.body.data.qrPayload

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/v1/reception/check-in')
        .set('Authorization', 'Bearer reception-tok')
        .set('Idempotency-Key', randomUUID())
        .send({
          branchId,
          accessPointId: frontGateId,
          credentialType: 'QR',
          credentialValue: qrPayload,
        }),
      request(app)
        .post('/api/v1/reception/check-in')
        .set('Authorization', 'Bearer reception-tok')
        .set('Idempotency-Key', randomUUID())
        .send({
          branchId,
          accessPointId: frontGateId,
          credentialType: 'QR',
          credentialValue: qrPayload,
        }),
    ])

    expect(r1.status).toBe(200)
    expect(r2.status).toBe(200)
    const decisions = [r1.body.data.decision, r2.body.data.decision].sort()
    expect(decisions).toEqual(['ALREADY_CHECKED_IN', 'GRANTED'])

    const grantedRes = r1.body.data.decision === 'GRANTED' ? r1.body.data : r2.body.data
    const dupRes = r1.body.data.decision === 'ALREADY_CHECKED_IN' ? r1.body.data : r2.body.data
    expect(grantedRes.visitDeducted).toBe(true)
    expect(grantedRes.visitsRemaining).toBe(4)
    expect(dupRes.visitDeducted).toBe(false)

    const bal = await ownerPrisma.visitBalance.findUniqueOrThrow({
      where: { subscriptionId: visitSubId },
    })
    expect(bal.visitsRemaining).toBe(4)

    const openAtt = await ownerPrisma.attendanceRecord.findMany({
      where: { memberId: visitMemberId, checkedOutAt: null },
    })
    expect(openAtt).toHaveLength(1)
  })

  it('supports check-out and same-day re-entry respecting same_day_reentry_consumes_visit policy', async () => {
    const open = await ownerPrisma.attendanceRecord.findFirstOrThrow({
      where: { memberId: visitMemberId, checkedOutAt: null },
    })

    await request(app)
      .post(`/api/v1/reception/check-out/${open.id}`)
      .set('Authorization', 'Bearer reception-tok')
      .expect(200)

    const cardRes = await request(app)
      .get('/api/v1/cards/me')
      .set('Authorization', 'Bearer visit-member-tok')
      .expect(200)
    const barcode = cardRes.body.data.barcodeValue

    // Policy is false -> same-day re-entry should NOT consume a second visit
    const reentry1 = await request(app)
      .post('/api/v1/reception/check-in')
      .set('Authorization', 'Bearer reception-tok')
      .set('Idempotency-Key', randomUUID())
      .send({
        branchId,
        accessPointId: frontGateId,
        credentialType: 'BARCODE',
        credentialValue: barcode,
      })
      .expect(200)

    expect(reentry1.body.data.decision).toBe('GRANTED')
    expect(reentry1.body.data.sameDayReentry).toBe(true)
    expect(reentry1.body.data.visitDeducted).toBe(false)
    expect(reentry1.body.data.visitsRemaining).toBe(4)

    // Check out again, flip policy to true, and verify re-entry DOES consume 1 visit
    await request(app)
      .post(`/api/v1/reception/check-out/${reentry1.body.data.attendance.id}`)
      .set('Authorization', 'Bearer reception-tok')
      .expect(200)

    await ownerPrisma.siteSetting.update({
      where: { key: 'same_day_reentry_consumes_visit' },
      data: { valueJson: true },
    })

    const reentry2 = await request(app)
      .post('/api/v1/reception/check-in')
      .set('Authorization', 'Bearer reception-tok')
      .set('Idempotency-Key', randomUUID())
      .send({
        branchId,
        accessPointId: frontGateId,
        credentialType: 'BARCODE',
        credentialValue: barcode,
      })
      .expect(200)

    expect(reentry2.body.data.decision).toBe('GRANTED')
    expect(reentry2.body.data.sameDayReentry).toBe(true)
    expect(reentry2.body.data.visitDeducted).toBe(true)
    expect(reentry2.body.data.visitsRemaining).toBe(3)
  })

  it('enforces access-point entitlement, lookup, feed, CSV export, audited correction, and append-only access_logs', async () => {
    // Pace member lacks sauna-access -> denied at recovery-zone-gate
    const saunaDeny = await request(app)
      .post('/api/v1/reception/check-in')
      .set('Authorization', 'Bearer reception-tok')
      .set('Idempotency-Key', randomUUID())
      .send({
        branchId,
        accessPointId: saunaGateId,
        credentialType: 'MANUAL',
        memberId: paceMemberId,
      })
      .expect(200)
    expect(saunaDeny.body.data.decision).toBe('DENIED')
    expect(saunaDeny.body.data.reason).toContain('Recovery & Sauna Zone')

    // Lookup + Feed + Member self attendance
    const lookupRes = await request(app)
      .get('/api/v1/reception/lookup?q=Visit%20Pack')
      .set('Authorization', 'Bearer reception-tok')
      .expect(200)
    expect(lookupRes.body.data.length).toBeGreaterThanOrEqual(1)

    const feedRes = await request(app)
      .get(`/api/v1/reception/feed?branchId=${branchId}`)
      .set('Authorization', 'Bearer reception-tok')
      .expect(200)
    expect(feedRes.body.data.length).toBeGreaterThanOrEqual(3)

    const ownAtt = await request(app)
      .get('/api/v1/attendance/me')
      .set('Authorization', 'Bearer visit-member-tok')
      .expect(200)
    expect(ownAtt.body.data.length).toBe(3)

    // Admin attendance + CSV export + audited correction + access logs
    const csvRes = await request(app)
      .get('/api/v1/admin/attendance/export')
      .set('Authorization', 'Bearer admin-tok')
      .expect(200)
    expect(csvRes.text).toContain('attendance_id,member_number')

    const attId = ownAtt.body.data[0].id
    const corrRes = await request(app)
      .post(`/api/v1/admin/attendance/${attId}/correct`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ correctionNote: 'Member forgot to tap out at front desk' })
      .expect(200)
    expect(corrRes.body.data.isCorrected).toBe(true)

    const logsRes = await request(app)
      .get(`/api/v1/admin/access-logs?memberId=${paceMemberId}`)
      .set('Authorization', 'Bearer admin-tok')
      .expect(200)
    expect(logsRes.body.data.length).toBeGreaterThanOrEqual(1)

    const logId = logsRes.body.data[0].id
    await expect(
      ownerPool.query(`UPDATE public.access_logs SET decision = 'GRANTED' WHERE id = $1`, [logId]),
    ).rejects.toThrow(/append-only/)
    await expect(
      ownerPool.query(`DELETE FROM public.access_logs WHERE id = $1`, [logId]),
    ).rejects.toThrow(/append-only/)
  })
})
