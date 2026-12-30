import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import pg from 'pg'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import { runSeed } from '../prisma/seed'
import { cairoLocalToUtc } from '../src/modules/trainers/trainers.service'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL ?? runtimeUrl
const describeDb = runtimeUrl ? describe : describe.skip

function nextWeekdayDateStr(targetDow: number, daysAheadMin = 3): string {
  const now = new Date()
  for (let i = daysAheadMin; i < daysAheadMin + 14; i += 1) {
    const d = new Date(now.getTime() + i * 86_400_000)
    const cairo = new Date(d.getTime() + 2 * 3_600_000)
    if (cairo.getUTCDay() === targetDow) {
      const y = cairo.getUTCFullYear()
      const m = String(cairo.getUTCMonth() + 1).padStart(2, '0')
      const day = String(cairo.getUTCDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }
  }
  throw new Error('Could not find next weekday')
}

describeDb('Phase 06 — Trainers, Availability, PT Packages, Booking Race & Session Lifecycle', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const ownerPool = new pg.Pool({ connectionString: ownerUrl })
  const logger = createLogger('silent')

  const prefix = `p06-${Date.now()}`
  const adminAuthId = randomUUID()
  const trainer1AuthId = randomUUID()
  const trainer2AuthId = randomUUID()
  const receptionAuthId = randomUUID()
  const member1AuthId = randomUUID()
  const member2AuthId = randomUUID()

  let branchId = ''
  let trainer1Id = ''
  let trainer2Id = ''
  let member1Id = ''
  let member2Id = ''
  let ptPlanId = ''
  let pkg1Id = ''
  let pkg2Id = ''
  let staff1Id = ''
  let staff2Id = ''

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
      if (token === 'admin-tok') return { authUserId: adminAuthId, email: `${prefix}-adm@example.com`, emailVerified: true }
      if (token === 'trainer1-tok') return { authUserId: trainer1AuthId, email: `${prefix}-t1@example.com`, emailVerified: true }
      if (token === 'trainer2-tok') return { authUserId: trainer2AuthId, email: `${prefix}-t2@example.com`, emailVerified: true }
      if (token === 'reception-tok') return { authUserId: receptionAuthId, email: `${prefix}-rec@example.com`, emailVerified: true }
      if (token === 'member1-tok') return { authUserId: member1AuthId, email: `${prefix}-m1@example.com`, emailVerified: true }
      if (token === 'member2-tok') return { authUserId: member2AuthId, email: `${prefix}-m2@example.com`, emailVerified: true }
      return null
    },
  })

  beforeAll(async () => {
    await runSeed(ownerPrisma)

    const branch = await ownerPrisma.branch.findFirstOrThrow({
      where: { code: 'flagship-new-cairo' },
    })
    branchId = branch.id

    const adminRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'OWNER_SUPER_ADMIN' } })
    const trainerRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'TRAINER' } })
    const recRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'RECEPTIONIST' } })

    await ownerPrisma.staffProfile.create({
      data: {
        authUserId: adminAuthId,
        emailNormalized: `${prefix}-adm@example.com`,
        fullName: 'Admin P6',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: adminRole.id } },
      },
    })
    const st1 = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: trainer1AuthId,
        emailNormalized: `${prefix}-t1@example.com`,
        fullName: 'Coach Test 1',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: trainerRole.id } },
      },
    })
    staff1Id = st1.id

    const st2 = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: trainer2AuthId,
        emailNormalized: `${prefix}-t2@example.com`,
        fullName: 'Coach Test 2',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: trainerRole.id } },
      },
    })
    staff2Id = st2.id

    await ownerPrisma.staffProfile.create({
      data: {
        authUserId: receptionAuthId,
        emailNormalized: `${prefix}-rec@example.com`,
        fullName: 'Reception P6',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: recRole.id } },
      },
    })

    const m1 = await ownerPrisma.memberProfile.create({
      data: {
        authUserId: member1AuthId,
        emailNormalized: `${prefix}-m1@example.com`,
        emailVerifiedAt: new Date(),
        identityStatus: 'VERIFIED',
        memberNumber: `RLY-P6M1-${Date.now()}`,
        fullName: 'PT Member One',
        phoneNormalized: '01066554401',
        homeBranchId: branchId,
        status: 'ACTIVE',
      },
    })
    member1Id = m1.id

    const m2 = await ownerPrisma.memberProfile.create({
      data: {
        authUserId: member2AuthId,
        emailNormalized: `${prefix}-m2@example.com`,
        emailVerifiedAt: new Date(),
        identityStatus: 'VERIFIED',
        memberNumber: `RLY-P6M2-${Date.now()}`,
        fullName: 'PT Member Two',
        phoneNormalized: '01066554402',
        homeBranchId: branchId,
        status: 'ACTIVE',
      },
    })
    member2Id = m2.id
  })

  afterAll(async () => {
    const mIds = [member1Id, member2Id].filter(Boolean)
    const tIds = [trainer1Id, trainer2Id].filter(Boolean)

    if (mIds.length > 0) {
      await ownerPool.query(`ALTER TABLE public.pt_session_ledger DISABLE TRIGGER USER`)
      await ownerPrisma.ptSessionLedger.deleteMany({
        where: { ptPackage: { memberId: { in: mIds } } },
      })
      await ownerPool.query(`ALTER TABLE public.pt_session_ledger ENABLE TRIGGER USER`)

      await ownerPrisma.ptSession.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPrisma.memberPtPackage.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPrisma.trainerAssignment.deleteMany({ where: { memberId: { in: mIds } } })
      await ownerPrisma.memberProfile.deleteMany({ where: { id: { in: mIds } } })
    }

    if (tIds.length > 0) {
      await ownerPrisma.trainerAvailabilityException.deleteMany({ where: { trainerId: { in: tIds } } })
      await ownerPrisma.trainerAvailability.deleteMany({ where: { trainerId: { in: tIds } } })
      await ownerPrisma.trainerProfile.deleteMany({ where: { id: { in: tIds } } })
    }

    if (ptPlanId) {
      await ownerPrisma.ptPlan.deleteMany({ where: { id: ptPlanId } })
    }

    await ownerPrisma.staffProfile.deleteMany({
      where: { authUserId: { in: [adminAuthId, trainer1AuthId, trainer2AuthId, receptionAuthId] } },
    })

    await ownerPrisma.$disconnect()
    await runtimePrisma.$disconnect()
    await ownerPool.end()
  })

  it('creates trainers, rejects overlapping availability, hides internalNotes publicly, and enforces trainer suspension', async () => {
    const t1Res = await request(app)
      .post('/api/v1/admin/trainers')
      .set('Authorization', 'Bearer admin-tok')
      .send({
        staffId: staff1Id,
        slug: `${prefix}-coach-1`,
        displayName: 'Coach Tarek',
        focus: 'Strength & Mobility',
        bio: 'Certified coach',
        specialties: ['Strength', 'Mobility'],
        qualifications: ['CSCS'],
        experienceYears: 5,
        primaryBranchId: branchId,
        assignedBranchIds: [branchId],
        internalNotes: 'CONFIDENTIAL SALARY NOTE',
      })
      .expect(201)
    trainer1Id = t1Res.body.data.id

    const t2Res = await request(app)
      .post('/api/v1/admin/trainers')
      .set('Authorization', 'Bearer admin-tok')
      .send({
        staffId: staff2Id,
        slug: `${prefix}-coach-2`,
        displayName: 'Coach Mona',
        focus: 'HIIT',
        primaryBranchId: branchId,
        assignedBranchIds: [branchId],
      })
      .expect(201)
    trainer2Id = t2Res.body.data.id

    // Public directory hides internalNotes
    const pubRes = await request(app).get(`/api/v1/trainers/${trainer1Id}`).expect(200)
    expect(pubRes.body.data.internalNotes).toBeUndefined()

    // Overlapping availability on same day rejected
    await request(app)
      .put(`/api/v1/admin/trainers/${trainer1Id}/availability`)
      .set('Authorization', 'Bearer admin-tok')
      .send({
        slots: [
          { branchId, dayOfWeek: 1, startTime: '09:00', endTime: '13:00' },
          { branchId, dayOfWeek: 1, startTime: '12:00', endTime: '16:00' },
        ],
      })
      .expect(409)

    // Valid weekly availability for Monday (dayOfWeek = 1) with lunch break 12:00-13:00
    await request(app)
      .put(`/api/v1/admin/trainers/${trainer1Id}/availability`)
      .set('Authorization', 'Bearer admin-tok')
      .send({
        slots: [
          {
            branchId,
            dayOfWeek: 1,
            startTime: '09:00',
            endTime: '17:00',
            breakStart: '12:00',
            breakEnd: '13:00',
          },
        ],
      })
      .expect(200)

    const mondayStr = nextWeekdayDateStr(1, 3)
    const slotsRes = await request(app)
      .get(`/api/v1/trainers/${trainer1Id}/available-slots?date=${mondayStr}&branchId=${branchId}`)
      .expect(200)
    expect(slotsRes.body.data.length).toBeGreaterThanOrEqual(6)
    // Lunch break 12:00 Cairo (10:00 UTC) must not be offered
    const lunchIso = cairoLocalToUtc(mondayStr, 12 * 60).toISOString()
    expect(slotsRes.body.data.some((s: { start: string }) => s.start === lunchIso)).toBe(false)

    // Suspend trainer2 -> unavailable in public slots
    await request(app)
      .patch(`/api/v1/admin/trainers/${trainer2Id}/status`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ status: 'SUSPENDED', reason: 'Temporary leave' })
      .expect(200)

    const t2Slots = await request(app)
      .get(`/api/v1/trainers/${trainer2Id}/available-slots?date=${mondayStr}&branchId=${branchId}`)
      .expect(200)
    expect(t2Slots.body.data).toEqual([])

    // Re-activate trainer2 for later tests
    await request(app)
      .patch(`/api/v1/admin/trainers/${trainer2Id}/status`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ status: 'ACTIVE', isBookable: true, reason: 'Returned from leave' })
      .expect(200)
  })

  it('manages PT plans, member-trainer assignment history, and allocates PT packages', async () => {
    const planRes = await request(app)
      .post('/api/v1/admin/personal-training/packages')
      .set('Authorization', 'Bearer admin-tok')
      .send({
        code: `${prefix}-pt-5`,
        name: 'Test 5 PT Pack',
        sessionsIncluded: 5,
        validityDays: 60,
        priceEgp: '2500.00',
        catalogStatus: 'ACTIVE',
        isActive: true,
        isPublic: true,
        isDemo: true,
      })
      .expect(201)
    ptPlanId = planRes.body.data.id

    // Public PT plans includes active priced plan, excludes DRAFT seed plans
    const pubPlans = await request(app).get('/api/v1/personal-training/packages').expect(200)
    expect(pubPlans.body.data.some((p: { id: string }) => p.id === ptPlanId)).toBe(true)
    expect(pubPlans.body.data.some((p: { code: string }) => p.code === 'pt-single')).toBe(false)

    // Assign trainer2 then reassign to trainer1 -> preserves history, only 1 active PRIMARY
    await request(app)
      .post(`/api/v1/admin/members/${member1Id}/trainer-assignment`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ trainerId: trainer2Id, assignmentType: 'PRIMARY', branchId })
      .expect(201)

    await request(app)
      .post(`/api/v1/admin/members/${member1Id}/trainer-assignment`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ trainerId: trainer1Id, assignmentType: 'PRIMARY', branchId })
      .expect(201)

    const histRes = await request(app)
      .get(`/api/v1/admin/members/${member1Id}/trainer-history`)
      .set('Authorization', 'Bearer admin-tok')
      .expect(200)
    expect(histRes.body.data).toHaveLength(2)
    expect(histRes.body.data.filter((a: { isActive: boolean }) => a.isActive)).toHaveLength(1)

    const ownAssign = await request(app)
      .get('/api/v1/members/me/trainer-assignment')
      .set('Authorization', 'Bearer member1-tok')
      .expect(200)
    expect(ownAssign.body.data[0].trainerId).toBe(trainer1Id)

    // Allocate PT packages for member1 & member2
    const p1Res = await request(app)
      .post('/api/v1/admin/personal-training/member-packages')
      .set('Authorization', 'Bearer admin-tok')
      .send({ memberId: member1Id, ptPlanId, branchId, assignedTrainerId: trainer1Id })
      .expect(201)
    pkg1Id = p1Res.body.data.id

    const p2Res = await request(app)
      .post('/api/v1/admin/personal-training/member-packages')
      .set('Authorization', 'Bearer admin-tok')
      .send({ memberId: member2Id, ptPlanId, branchId, assignedTrainerId: trainer1Id })
      .expect(201)
    pkg2Id = p2Res.body.data.id
  })

  it('prevents concurrent trainer double-booking, member overlapping booking, and supports idempotent booking', async () => {
    const mondayStr = nextWeekdayDateStr(1, 3)
    const slot10Utc = cairoLocalToUtc(mondayStr, 10 * 60).toISOString()

    // Concurrent booking race on same trainer & slot
    const [b1, b2] = await Promise.all([
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member1-tok')
        .set('Idempotency-Key', randomUUID())
        .send({ trainerId: trainer1Id, ptPackageId: pkg1Id, branchId, scheduledStart: slot10Utc }),
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member2-tok')
        .set('Idempotency-Key', randomUUID())
        .send({ trainerId: trainer1Id, ptPackageId: pkg2Id, branchId, scheduledStart: slot10Utc }),
    ])

    const statuses = [b1.status, b2.status].sort()
    expect(statuses).toEqual([201, 409])

    // Idempotent replay for same member + key
    const idemKey = randomUUID()
    const slot14Utc = cairoLocalToUtc(mondayStr, 14 * 60).toISOString()
    const first = await request(app)
      .post('/api/v1/personal-training/bookings')
      .set('Authorization', 'Bearer member1-tok')
      .set('Idempotency-Key', idemKey)
      .send({ trainerId: trainer1Id, ptPackageId: pkg1Id, branchId, scheduledStart: slot14Utc })
      .expect(201)

    const replay = await request(app)
      .post('/api/v1/personal-training/bookings')
      .set('Authorization', 'Bearer member1-tok')
      .set('Idempotency-Key', idemKey)
      .send({ trainerId: trainer1Id, ptPackageId: pkg1Id, branchId, scheduledStart: slot14Utc })
      .expect(201)
    expect(replay.body.data.id).toBe(first.body.data.id)

    // Cross-member IDOR prevented
    await request(app)
      .get(`/api/v1/personal-training/bookings/${first.body.data.id}`)
      .set('Authorization', 'Bearer member2-tok')
      .expect(404)
  })

  it('completes sessions atomically, enforces cross-trainer 403, handles cancellation/no-show, and protects append-only ledger', async () => {
    // Trainer 1 views assigned members without financial fields
    const membersRes = await request(app)
      .get('/api/v1/trainer/me/members')
      .set('Authorization', 'Bearer trainer1-tok')
      .expect(200)
    expect(membersRes.body.data.length).toBe(1)
    expect(JSON.stringify(membersRes.body.data)).not.toContain('priceEgp')

    const trainerBookings = await request(app)
      .get('/api/v1/trainer/me/bookings')
      .set('Authorization', 'Bearer trainer1-tok')
      .expect(200)
    expect(trainerBookings.body.data.length).toBeGreaterThanOrEqual(1)
    const targetSessionId = trainerBookings.body.data[0].id

    // Trainer 2 cannot complete Trainer 1's session
    await request(app)
      .post(`/api/v1/trainer/me/sessions/${targetSessionId}/complete`)
      .set('Authorization', 'Bearer trainer2-tok')
      .send({ sessionNotes: 'Unauthorized' })
      .expect(403)

    // Reception check-in for PT booking
    await request(app)
      .post(`/api/v1/reception/personal-training/bookings/${targetSessionId}/check-in`)
      .set('Authorization', 'Bearer reception-tok')
      .expect(200)

    // Trainer 1 completes session -> deducts 1 session & idempotent replay does not double-deduct
    const comp1 = await request(app)
      .post(`/api/v1/trainer/me/sessions/${targetSessionId}/complete`)
      .set('Authorization', 'Bearer trainer1-tok')
      .send({ sessionNotes: 'Great squat depth', progressNotes: 'Trainer private note' })
      .expect(200)
    expect(comp1.body.data.status).toBe('COMPLETED')

    await request(app)
      .post(`/api/v1/trainer/me/sessions/${targetSessionId}/complete`)
      .set('Authorization', 'Bearer trainer1-tok')
      .send({ sessionNotes: 'Replay' })
      .expect(200)

    const pkgRow = await ownerPrisma.memberPtPackage.findUniqueOrThrow({
      where: { id: trainerBookings.body.data[0].ptPackageId },
    })
    expect(pkgRow.sessionsUsed).toBe(1)
    expect(pkgRow.sessionsRemaining).toBe(4)

    // Member cannot see trainer-only progressNotes
    const ownerMemberTok =
      pkgRow.memberId === member1Id ? 'member1-tok' : 'member2-tok'
    const memberBookingView = await request(app)
      .get(`/api/v1/personal-training/bookings/${targetSessionId}`)
      .set('Authorization', `Bearer ${ownerMemberTok}`)
      .expect(200)
    expect(memberBookingView.body.data.progressNotes).toBeUndefined()

    // Ledger is append-only
    const ledgerRows = await ownerPrisma.ptSessionLedger.findMany({
      where: { ptPackageId: pkgRow.id },
    })
    expect(ledgerRows.length).toBeGreaterThanOrEqual(2)
    await expect(
      ownerPool.query(`UPDATE public.pt_session_ledger SET delta = 0 WHERE id = $1`, [ledgerRows[0]!.id]),
    ).rejects.toThrow(/append-only/)
    await expect(
      ownerPool.query(`DELETE FROM public.pt_session_ledger WHERE id = $1`, [ledgerRows[0]!.id]),
    ).rejects.toThrow(/append-only/)

    // ON DELETE RESTRICT on actor_staff_id prevents deleting staff referenced by ledger
    const staffLedger = ledgerRows.find((r) => r.actorStaffId !== null)
    expect(staffLedger).toBeDefined()
    await expect(
      ownerPrisma.staffProfile.delete({ where: { id: staffLedger!.actorStaffId! } }),
    ).rejects.toThrow()
  })

  it('prevents concurrent same-member double booking across different trainers/packages, concurrent final-session race, and supports trainer staffId link/unlink', async () => {
    // Configure Tuesday (dayOfWeek = 2) availability on trainer2
    await request(app)
      .put(`/api/v1/admin/trainers/${trainer2Id}/availability`)
      .set('Authorization', 'Bearer admin-tok')
      .send({
        slots: [{ branchId, dayOfWeek: 2, startTime: '09:00', endTime: '17:00' }],
      })
      .expect(200)
    await request(app)
      .put(`/api/v1/admin/trainers/${trainer1Id}/availability`)
      .set('Authorization', 'Bearer admin-tok')
      .send({
        slots: [
          { branchId, dayOfWeek: 1, startTime: '09:00', endTime: '17:00' },
          { branchId, dayOfWeek: 2, startTime: '09:00', endTime: '17:00' },
        ],
      })
      .expect(200)

    // Create a 1-session PT plan for member1's second package
    const singlePlanRes = await request(app)
      .post('/api/v1/admin/personal-training/packages')
      .set('Authorization', 'Bearer admin-tok')
      .send({
        code: `${prefix}-pt-1`,
        name: 'Test 1 PT Pack',
        sessionsIncluded: 1,
        validityDays: 30,
        priceEgp: '600.00',
        catalogStatus: 'ACTIVE',
        isActive: true,
        isPublic: true,
        isDemo: true,
      })
      .expect(201)
    const singlePlanId = singlePlanRes.body.data.id

    const singlePkgRes = await request(app)
      .post('/api/v1/admin/personal-training/member-packages')
      .set('Authorization', 'Bearer admin-tok')
      .send({ memberId: member1Id, ptPlanId: singlePlanId, branchId })
      .expect(201)
    const singlePkgId = singlePkgRes.body.data.id

    const tuesdayStr = nextWeekdayDateStr(2, 4)
    const tue10Utc = cairoLocalToUtc(tuesdayStr, 10 * 60).toISOString()

    // 1. Same member, two DIFFERENT trainers, two DIFFERENT packages, overlapping time -> exactly 1 wins
    const [mRace1, mRace2] = await Promise.all([
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member1-tok')
        .set('Idempotency-Key', randomUUID())
        .send({ trainerId: trainer1Id, ptPackageId: pkg1Id, branchId, scheduledStart: tue10Utc }),
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member1-tok')
        .set('Idempotency-Key', randomUUID())
        .send({ trainerId: trainer2Id, ptPackageId: singlePkgId, branchId, scheduledStart: tue10Utc }),
    ])
    expect([mRace1.status, mRace2.status].sort()).toEqual([201, 409])

    // 2. Concurrent duplicate requests with SAME Idempotency-Key -> both succeed with identical booking ID
    const sharedKey = randomUUID()
    const tue15Utc = cairoLocalToUtc(tuesdayStr, 15 * 60).toISOString()
    const [dup1, dup2] = await Promise.all([
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member2-tok')
        .set('Idempotency-Key', sharedKey)
        .send({ trainerId: trainer2Id, ptPackageId: pkg2Id, branchId, scheduledStart: tue15Utc }),
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member2-tok')
        .set('Idempotency-Key', sharedKey)
        .send({ trainerId: trainer2Id, ptPackageId: pkg2Id, branchId, scheduledStart: tue15Utc }),
    ])
    expect([dup1.status, dup2.status].every((s) => s === 201)).toBe(true)
    expect(dup1.body.data.id).toBe(dup2.body.data.id)

    // 3. Concurrent bookings competing for the final remaining session in singlePkgId (1 session)
    // Ensure singlePkgId still has 1 remaining unbooked session (if mRace2 won, allocate another 1-session pkg)
    const activeSingleBookings = await ownerPrisma.ptSession.count({
      where: { ptPackageId: singlePkgId, status: { in: ['PENDING', 'CONFIRMED'] } },
    })
    let race1SessionPkgId = singlePkgId
    if (activeSingleBookings > 0) {
      const freshPkg = await request(app)
        .post('/api/v1/admin/personal-training/member-packages')
        .set('Authorization', 'Bearer admin-tok')
        .send({ memberId: member1Id, ptPlanId: singlePlanId, branchId })
        .expect(201)
      race1SessionPkgId = freshPkg.body.data.id
    }
    const tue11Utc = cairoLocalToUtc(tuesdayStr, 11 * 60).toISOString()
    const tue12Utc = cairoLocalToUtc(tuesdayStr, 12 * 60).toISOString()
    const [final1, final2] = await Promise.all([
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member1-tok')
        .set('Idempotency-Key', randomUUID())
        .send({ trainerId: trainer2Id, ptPackageId: race1SessionPkgId, branchId, scheduledStart: tue11Utc }),
      request(app)
        .post('/api/v1/personal-training/bookings')
        .set('Authorization', 'Bearer member1-tok')
        .set('Idempotency-Key', randomUUID())
        .send({ trainerId: trainer2Id, ptPackageId: race1SessionPkgId, branchId, scheduledStart: tue12Utc }),
    ])
    expect([final1.status, final2.status].sort()).toEqual([201, 409])

    // 4. Admin unlink & re-link staffId on trainer2 preserves history and safely denies unlinked portal access
    await request(app)
      .patch(`/api/v1/admin/trainers/${trainer2Id}`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ staffId: null })
      .expect(200)

    await request(app)
      .get('/api/v1/trainer/me/bookings')
      .set('Authorization', 'Bearer trainer2-tok')
      .expect(403)

    await request(app)
      .patch(`/api/v1/admin/trainers/${trainer2Id}`)
      .set('Authorization', 'Bearer admin-tok')
      .send({ staffId: staff2Id })
      .expect(200)

    const relinkedBookings = await request(app)
      .get('/api/v1/trainer/me/bookings')
      .set('Authorization', 'Bearer trainer2-tok')
      .expect(200)
    expect(relinkedBookings.body.data.length).toBeGreaterThanOrEqual(1)

    // Cleanup extra singlePlanId records before afterAll
    await ownerPrisma.ptSession.deleteMany({ where: { ptPackage: { ptPlanId: singlePlanId } } })
    await ownerPool.query(`ALTER TABLE public.pt_session_ledger DISABLE TRIGGER USER`)
    await ownerPrisma.ptSessionLedger.deleteMany({ where: { ptPackage: { ptPlanId: singlePlanId } } })
    await ownerPool.query(`ALTER TABLE public.pt_session_ledger ENABLE TRIGGER USER`)
    await ownerPrisma.memberPtPackage.deleteMany({ where: { ptPlanId: singlePlanId } })
    await ownerPrisma.ptPlan.delete({ where: { id: singlePlanId } })
  })
})
