import { randomUUID } from 'node:crypto'
import { PrismaClient } from '@prisma/client'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import {
  createIdempotencyMiddleware,
  purgeExpiredIdempotencyKeys,
} from '../src/middleware/idempotency'

const runtimeUrl = process.env.DATABASE_URL
const describeDb = runtimeUrl ? describe : describe.skip

describeDb('Idempotency foundation (PostgreSQL-backed)', () => {
  const prisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const logger = createLogger('silent')
  const env = loadEnv({
    NODE_ENV: 'test',
    PORT: '4000',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:3000',
    RATE_LIMIT_WINDOW_MS: '60000',
    RATE_LIMIT_MAX: '500',
    DATABASE_URL: runtimeUrl,
  })

  let executions = 0
  const scope = 'test:critical-op'

  const app = createApp({
    env,
    prisma,
    logger,
    mountTestRoutes: (router) => {
      router.post(
        '/test-idempotent',
        createIdempotencyMiddleware(prisma, { scope }),
        async (req, res) => {
          await new Promise((resolve) => setTimeout(resolve, 60))
          executions += 1
          res.status(201).json({
            data: {
              executionNumber: executions,
              note: req.body?.note ?? null,
            },
          })
        },
      )
    },
  })

  beforeEach(async () => {
    executions = 0
    await prisma.idempotencyKey.deleteMany({ where: { scope } })
  })

  afterAll(async () => {
    await prisma.idempotencyKey.deleteMany({ where: { scope } })
    await prisma.$disconnect()
  })

  it('executes idempotency operations as the restricted rally_api_user role', async () => {
    const rows = await prisma.$queryRaw<Array<{ current_user: string }>>`SELECT current_user`
    expect(rows[0]?.current_user).toBe('rally_api_user')
  })

  it('replays identical duplicate request without re-executing handler', async () => {
    const key = `idem-${randomUUID()}`
    const first = await request(app)
      .post('/api/v1/test-idempotent')
      .set('Idempotency-Key', key)
      .send({ note: 'alpha' })
      .expect(201)

    const second = await request(app)
      .post('/api/v1/test-idempotent')
      .set('Idempotency-Key', key)
      .send({ note: 'alpha' })
      .expect(201)

    expect(executions).toBe(1)
    expect(second.headers['idempotency-replayed']).toBe('true')
    expect(second.body).toEqual(first.body)
  })

  it('rejects reusing the same key with a different payload (409 CONFLICT)', async () => {
    const key = `idem-${randomUUID()}`
    await request(app)
      .post('/api/v1/test-idempotent')
      .set('Idempotency-Key', key)
      .send({ note: 'first' })
      .expect(201)

    const mismatch = await request(app)
      .post('/api/v1/test-idempotent')
      .set('Idempotency-Key', key)
      .send({ note: 'second' })
      .expect(409)

    expect(mismatch.body.error.code).toBe('CONFLICT')
    expect(executions).toBe(1)
  })

  it('executes handler strictly once across 5 concurrent identical requests', async () => {
    const key = `idem-${randomUUID()}`
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post('/api/v1/test-idempotent')
          .set('Idempotency-Key', key)
          .send({ note: 'race' }),
      ),
    )

    expect(executions).toBe(1)
    for (const res of responses) {
      expect(res.status).toBe(201)
      expect(res.body.data.executionNumber).toBe(1)
    }
    const replayedCount = responses.filter((r) => r.headers['idempotency-replayed'] === 'true').length
    expect(replayedCount).toBe(4)
  })

  it('purges expired keys and permits fresh execution after expiration', async () => {
    const key = `idem-${randomUUID()}`
    await prisma.idempotencyKey.create({
      data: {
        scope,
        key,
        requestHash: 'expired-hash',
        status: 'COMPLETED',
        responseStatus: 201,
        responseBodyJson: { data: { executionNumber: 999 } },
        expiresAt: new Date(Date.now() - 60_000),
      },
    })

    const deleted = await purgeExpiredIdempotencyKeys(prisma)
    expect(deleted).toBeGreaterThanOrEqual(1)

    const fresh = await request(app)
      .post('/api/v1/test-idempotent')
      .set('Idempotency-Key', key)
      .send({ note: 'after-expiry' })
      .expect(201)

    expect(executions).toBe(1)
    expect(fresh.body.data.executionNumber).toBe(1)
  })
})
