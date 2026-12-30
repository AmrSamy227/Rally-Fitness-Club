import { PrismaClient } from '@prisma/client'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import { runSeed } from '../prisma/seed'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL ?? runtimeUrl
const describeDb = runtimeUrl ? describe : describe.skip

describeDb('API foundation endpoints (Express + live PostgreSQL runtime role)', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const logger = createLogger('silent')
  const env = loadEnv({
    NODE_ENV: 'production',
    PORT: '4000',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:3000,https://rally-fitness.example',
    RATE_LIMIT_WINDOW_MS: '60000',
    RATE_LIMIT_MAX: '200',
    DATABASE_URL: runtimeUrl,
  })
  const app = createApp({ env, prisma: runtimePrisma, logger })

  let inactiveBranchId: string | null = null
  let privateLocationId: string | null = null

  beforeAll(async () => {
    await runSeed(ownerPrisma)

    const inactive = await ownerPrisma.branch.create({
      data: {
        code: 'test-inactive-branch',
        name: 'Hidden Inactive Branch',
        city: 'Cairo',
        address: 'Internal Test Address',
        phone: '+201000000000',
        isActive: false,
        isDemo: true,
      },
    })
    inactiveBranchId = inactive.id

    const hiddenLoc = await ownerPrisma.marketingLocation.create({
      data: {
        slug: 'test-private-location',
        name: 'Hidden Draft Site',
        city: 'Cairo',
        region: 'Cairo',
        displayAddress: 'Draft Only',
        lat: '30.000000',
        lng: '31.000000',
        locationStatus: 'PROPOSED',
        hoursLabel: 'TBD',
        isPublic: false,
        sortOrder: 99,
      },
    })
    privateLocationId = hiddenLoc.id
  })

  afterAll(async () => {
    if (inactiveBranchId) {
      await ownerPrisma.branch.deleteMany({ where: { id: inactiveBranchId } })
    }
    if (privateLocationId) {
      await ownerPrisma.marketingLocation.deleteMany({ where: { id: privateLocationId } })
    }
    await runtimePrisma.$disconnect()
    await ownerPrisma.$disconnect()
  })

  it('executes API runtime queries as the restricted rally_api_user role', async () => {
    const rows = await runtimePrisma.$queryRaw<Array<{ current_user: string }>>`SELECT current_user`
    expect(rows[0]?.current_user).toBe('rally_api_user')
  })

  it('GET /api/v1/health returns 200 with DB up and zero secret leakage', async () => {
    const res = await request(app).get('/api/v1/health').expect(200)
    expect(res.body.data).toMatchObject({
      status: 'ok',
      service: 'rally-api',
      database: { status: 'up' },
    })
    expect(res.headers['x-request-id']).toBeTruthy()
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(JSON.stringify(res.body)).not.toContain('postgres')
    expect(JSON.stringify(res.body)).not.toContain('DATABASE_URL')
  })

  it('GET /api/v1/health returns safe 503 when database readiness fails', async () => {
    const brokenPrisma = {
      $queryRaw: async () => {
        throw new Error('postgresql://secret-user:secret-pass@internal-host:5432/db')
      },
    } as unknown as PrismaClient

    const brokenApp = createApp({ env, prisma: brokenPrisma, logger })
    const res = await request(brokenApp).get('/api/v1/health').expect(503)

    expect(res.body.data).toMatchObject({
      status: 'degraded',
      database: { status: 'down' },
    })
    const raw = JSON.stringify(res.body)
    expect(raw).not.toContain('secret-pass')
    expect(raw).not.toContain('internal-host')
  })

  it('GET /api/v1/branches returns only active operational branches (no inactive, no proposed locations, no email)', async () => {
    const res = await request(app).get('/api/v1/branches').expect(200)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.meta).toMatchObject({ page: 1, limit: 20, total: 1 })
    expect(res.body.data).toHaveLength(1)

    const branch = res.body.data[0]
    expect(branch.code).toBe('flagship-new-cairo')
    expect(branch.name).toBe('RALLY Flagship — New Cairo')
    expect(branch.isDemo).toBe(true)
    expect(branch.email).toBeUndefined()
    expect(res.body.data.some((b: { code: string }) => b.code === 'test-inactive-branch')).toBe(false)
    expect(res.body.data.some((b: { code: string }) => b.code === 'zayed-october')).toBe(false)
  })

  it('GET /api/v1/marketing-locations returns 5 canonical public sites and supports filters', async () => {
    const allRes = await request(app).get('/api/v1/marketing-locations').expect(200)
    expect(allRes.body.meta.total).toBe(5)
    expect(allRes.body.data.map((l: { slug: string }) => l.slug)).toEqual([
      'zahraa-el-maadi',
      'fifth-settlement',
      'heliopolis',
      'zayed-october',
      'alexandria',
    ])

    const flagship = allRes.body.data.find((l: { slug: string }) => l.slug === 'fifth-settlement')
    expect(flagship.locationStatus).toBe('OPEN')
    expect(flagship.operationalBranch).toMatchObject({ code: 'flagship-new-cairo' })

    const cairoRes = await request(app)
      .get('/api/v1/marketing-locations?region=Cairo')
      .expect(200)
    expect(cairoRes.body.data.map((l: { slug: string }) => l.slug)).toEqual([
      'zahraa-el-maadi',
      'heliopolis',
    ])

    const openRes = await request(app)
      .get('/api/v1/marketing-locations?status=OPEN')
      .expect(200)
    expect(openRes.body.data).toHaveLength(1)
    expect(openRes.body.data[0].slug).toBe('fifth-settlement')
  })

  it('returns standardized 400 VALIDATION_ERROR on invalid query parameters', async () => {
    const res = await request(app).get('/api/v1/marketing-locations?status=INVALID&page=0').expect(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    expect(res.body.error.requestId).toBeTruthy()
    expect(res.body.error.details.issues.length).toBeGreaterThanOrEqual(1)
  })

  it('returns standardized 404 NOT_FOUND on unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist').expect(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
    expect(res.body.error.requestId).toBeTruthy()
  })

  it('enforces strict CORS allowlist', async () => {
    const allowed = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:3000')
      .expect(200)
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000')

    const blocked = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example')
      .expect(403)
    expect(blocked.body.error.code).toBe('FORBIDDEN')
    expect(blocked.body.error.details).toBeUndefined()
  })
})
