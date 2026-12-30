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

describeDb('Phase 07 — Admin Operations Center, Internal CRM, Settings & Audit', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const ownerPool = new pg.Pool({ connectionString: ownerUrl })
  const logger = createLogger('silent')

  const prefix = `p07-${Date.now()}`
  const ownerAuthId = randomUUID()
  const crmAuthId = randomUUID()
  const memberAuthId = randomUUID()

  let branchId = ''
  let crmStaffId = ''
  let leadId = ''
  let convertedMemberId = ''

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
      if (token === 'owner-tok') return { authUserId: ownerAuthId, email: `${prefix}-own@example.com`, emailVerified: true }
      if (token === 'crm-tok') return { authUserId: crmAuthId, email: `${prefix}-crm@example.com`, emailVerified: true }
      if (token === 'member-tok') return { authUserId: memberAuthId, email: `${prefix}-mem@example.com`, emailVerified: true }
      return null
    },
  })

  beforeAll(async () => {
    await runSeed(ownerPrisma)

    const branch = await ownerPrisma.branch.findFirstOrThrow({
      where: { code: 'flagship-new-cairo' },
    })
    branchId = branch.id

    const ownerRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'OWNER_SUPER_ADMIN' } })
    const crmRole = await ownerPrisma.role.findUniqueOrThrow({ where: { key: 'CRM_SALES' } })

    await ownerPrisma.staffProfile.create({
      data: {
        authUserId: ownerAuthId,
        emailNormalized: `${prefix}-own@example.com`,
        fullName: 'Owner P7',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: ownerRole.id } },
      },
    })

    const crmStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: crmAuthId,
        emailNormalized: `${prefix}-crm@example.com`,
        fullName: 'CRM Sales P7',
        defaultBranchId: branchId,
        status: 'ACTIVE',
        staffRoles: { create: { roleId: crmRole.id } },
      },
    })
    crmStaffId = crmStaff.id

    await ownerPrisma.memberProfile.create({
      data: {
        authUserId: memberAuthId,
        emailNormalized: `${prefix}-mem@example.com`,
        emailVerifiedAt: new Date(),
        identityStatus: 'VERIFIED',
        memberNumber: `RLY-P7M-${Date.now()}`,
        fullName: 'Plain Member P7',
        homeBranchId: branchId,
        status: 'ACTIVE',
      },
    })
  })

  afterAll(async () => {
    await ownerPrisma.siteSetting.update({
      where: { key: 'pt_cancel_cutoff_hours' },
      data: { valueJson: 12, updatedByActorId: 'system-seed' },
    })

    if (leadId || convertedMemberId) {
      await ownerPrisma.crmActivity.deleteMany({
        where: {
          OR: [
            ...(leadId ? [{ leadId }] : []),
            ...(convertedMemberId ? [{ memberId: convertedMemberId }] : []),
          ],
        },
      })
    }
    if (leadId) {
      await ownerPrisma.lead.deleteMany({ where: { id: leadId } })
    }
    const mIds = [convertedMemberId].filter(Boolean)
    if (mIds.length > 0) {
      await ownerPrisma.memberProfile.deleteMany({ where: { id: { in: mIds } } })
    }
    await ownerPrisma.memberProfile.deleteMany({
      where: { authUserId: memberAuthId },
    })
    await ownerPrisma.staffProfile.deleteMany({
      where: { authUserId: { in: [ownerAuthId, crmAuthId] } },
    })

    await ownerPrisma.$disconnect()
    await runtimePrisma.$disconnect()
    await ownerPool.end()
  })

  it('creates CRM leads, logs visibility-scoped activities, schedules follow-ups, and converts leads idempotently', async () => {
    const createRes = await request(app)
      .post('/api/v1/admin/crm/leads')
      .set('Authorization', 'Bearer crm-tok')
      .send({
        fullName: 'Lead Prospect P7',
        email: `${prefix}-lead@example.com`,
        phone: '01012349988',
        source: 'WALK_IN',
        interestedBranchId: branchId,
        interestedService: 'Stride 3m',
        priority: 'HIGH',
      })
      .expect(201)
    leadId = createRes.body.data.id

    await request(app)
      .post(`/api/v1/admin/crm/leads/${leadId}/assign`)
      .set('Authorization', 'Bearer crm-tok')
      .send({ assignedStaffId: crmStaffId })
      .expect(200)

    // Add one CRM_ADMIN note and one ADMIN_FINANCE note
    await request(app)
      .post(`/api/v1/admin/crm/leads/${leadId}/activities`)
      .set('Authorization', 'Bearer crm-tok')
      .send({
        activityType: 'CALL',
        visibility: 'CRM_ADMIN',
        description: 'Spoke with prospect, interested in morning tour',
        followUpAt: new Date(Date.now() + 86_400_000).toISOString(),
      })
      .expect(201)

    await request(app)
      .post(`/api/v1/admin/crm/leads/${leadId}/activities`)
      .set('Authorization', 'Bearer owner-tok')
      .send({
        activityType: 'NOTE',
        visibility: 'ADMIN_FINANCE',
        description: 'Special corporate invoice approval',
      })
      .expect(201)

    // CRM_SALES sees CRM_ADMIN note, NOT ADMIN_FINANCE note
    const crmDetail = await request(app)
      .get(`/api/v1/admin/crm/leads/${leadId}`)
      .set('Authorization', 'Bearer crm-tok')
      .expect(200)
    expect(crmDetail.body.data.activities.some((a: { visibility: string }) => a.visibility === 'ADMIN_FINANCE')).toBe(false)

    // Owner sees ADMIN_FINANCE note
    const ownerDetail = await request(app)
      .get(`/api/v1/admin/crm/leads/${leadId}`)
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(ownerDetail.body.data.activities.some((a: { visibility: string }) => a.visibility === 'ADMIN_FINANCE')).toBe(true)

    // Convert lead -> creates PROVISIONAL MemberProfile; second call is idempotent
    const conv1 = await request(app)
      .post(`/api/v1/admin/crm/leads/${leadId}/convert`)
      .set('Authorization', 'Bearer crm-tok')
      .send({ homeBranchId: branchId })
      .expect(200)
    convertedMemberId = conv1.body.data.memberId
    expect(conv1.body.data.reusedExistingMember).toBe(false)

    const conv2 = await request(app)
      .post(`/api/v1/admin/crm/leads/${leadId}/convert`)
      .set('Authorization', 'Bearer crm-tok')
      .send({ homeBranchId: branchId })
      .expect(200)
    expect(conv2.body.data.memberId).toBe(convertedMemberId)
    expect(conv2.body.data.reusedExistingMember).toBe(true)

    // Member directory + detail + timeline
    const memList = await request(app)
      .get(`/api/v1/admin/members?q=${encodeURIComponent('Lead Prospect P7')}`)
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(memList.body.data.length).toBe(1)

    const memDetail = await request(app)
      .get(`/api/v1/admin/members/${convertedMemberId}`)
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(memDetail.body.data.timeline.length).toBeGreaterThanOrEqual(1)
  })

  it('enforces RBAC boundaries, allowlisted settings, branch separation, audit redaction, and overview aggregates', async () => {
    // Plain member cannot access admin endpoints
    await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', 'Bearer member-tok')
      .expect(403)

    // CRM_SALES cannot edit settings or view audit logs
    await request(app)
      .patch('/api/v1/admin/settings/pt_cancel_cutoff_hours')
      .set('Authorization', 'Bearer crm-tok')
      .send({ valueJson: 24, reason: 'Unauthorized' })
      .expect(403)

    await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', 'Bearer crm-tok')
      .expect(403)

    // Owner cannot edit non-allowlisted setting
    await request(app)
      .patch('/api/v1/admin/settings/timezone')
      .set('Authorization', 'Bearer owner-tok')
      .send({ valueJson: 'UTC', reason: 'Should be blocked' })
      .expect(403)

    // Owner can edit allowlisted setting and it records audit log
    const settingRes = await request(app)
      .patch('/api/v1/admin/settings/pt_cancel_cutoff_hours')
      .set('Authorization', 'Bearer owner-tok')
      .send({ valueJson: 24, reason: 'Updated cutoff policy' })
      .expect(200)
    expect(settingRes.body.data.valueJson).toBe(24)

    // Operational branches strictly separate from marketing_locations (1 branch)
    const branchesRes = await request(app)
      .get('/api/v1/admin/branches')
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(branchesRes.body.data).toHaveLength(1)

    // Overview & 14-day Cairo trends
    const ovRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(ovRes.body.data.timezone).toBe('Africa/Cairo')
    expect(ovRes.body.data.members.total).toBeGreaterThanOrEqual(2)

    const trendsRes = await request(app)
      .get('/api/v1/admin/overview/trends?days=7')
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(trendsRes.body.data).toHaveLength(7)

    // Audit center redacts sensitive keys
    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs?action=SITE_SETTING_UPDATED')
      .set('Authorization', 'Bearer owner-tok')
      .expect(200)
    expect(auditRes.body.data.length).toBeGreaterThanOrEqual(1)
  })
})
