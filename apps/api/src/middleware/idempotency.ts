import { createHash } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { Prisma, type PrismaClient } from '@prisma/client'

import { AppError } from './errors'

const KEY_PATTERN = /^[a-zA-Z0-9._:-]{8,128}$/
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000
const WAIT_ATTEMPTS = 25
const WAIT_INTERVAL_MS = 40

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`
}

export function computeRequestFingerprint(req: Request): string {
  const canonical = stableStringify({
    method: req.method,
    path: req.baseUrl + req.path,
    query: req.query ?? {},
    body: req.body ?? null,
  })
  return createHash('sha256').update(canonical).digest('hex')
}

export async function purgeExpiredIdempotencyKeys(
  prisma: PrismaClient,
  now: Date = new Date(),
): Promise<number> {
  const result = await prisma.idempotencyKey.deleteMany({
    where: { expiresAt: { lte: now } },
  })
  return result.count
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export type IdempotencyOptions = {
  scope: string
  required?: boolean
  ttlMs?: number
  waitAttempts?: number
  waitIntervalMs?: number
}

/**
 * Reusable database-backed Idempotency-Key middleware.
 * Ensures concurrent or retried identical requests never execute the underlying handler twice.
 */
export function createIdempotencyMiddleware(prisma: PrismaClient, options: IdempotencyOptions) {
  const {
    scope,
    required = true,
    ttlMs = DEFAULT_TTL_MS,
    waitAttempts = WAIT_ATTEMPTS,
    waitIntervalMs = WAIT_INTERVAL_MS,
  } = options

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const rawKey = req.header('idempotency-key')?.trim()
    if (!rawKey) {
      if (required) {
        next(new AppError(400, 'VALIDATION_ERROR', 'Idempotency-Key header is required.'))
        return
      }
      next()
      return
    }

    if (!KEY_PATTERN.test(rawKey)) {
      next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          'Idempotency-Key must be 8-128 characters using letters, numbers, ".", "_", ":", or "-".',
        ),
      )
      return
    }

    const requestHash = computeRequestFingerprint(req)
    const now = new Date()
    const expiresAt = new Date(now.getTime() + ttlMs)

    try {
      // Remove expired record for this exact (scope, key) before attempting claim
      await prisma.idempotencyKey.deleteMany({
        where: { scope, key: rawKey, expiresAt: { lte: now } },
      })

      let claimed = false
      try {
        await prisma.idempotencyKey.create({
          data: {
            scope,
            key: rawKey,
            requestHash,
            status: 'IN_PROGRESS',
            expiresAt,
          },
        })
        claimed = true
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) {
          throw error
        }
      }

      if (!claimed) {
        for (let attempt = 0; attempt < waitAttempts; attempt += 1) {
          const existing = await prisma.idempotencyKey.findUnique({
            where: { scope_key: { scope, key: rawKey } },
          })

          if (!existing) {
            // Original attempt failed/rolled back — let caller retry cleanly
            next(new AppError(409, 'CONFLICT', 'Previous request did not complete. Please retry.'))
            return
          }

          if (existing.requestHash !== requestHash) {
            next(
              new AppError(
                409,
                'CONFLICT',
                'Idempotency-Key was already used with a different request payload.',
              ),
            )
            return
          }

          if (existing.status === 'COMPLETED' && existing.responseStatus !== null) {
            res.setHeader('Idempotency-Replayed', 'true')
            res.status(existing.responseStatus).json(existing.responseBodyJson ?? {})
            return
          }

          if (existing.status === 'FAILED') {
            next(new AppError(409, 'CONFLICT', 'Previous request with this key failed. Use a new key or retry after expiry.'))
            return
          }

          await sleep(waitIntervalMs)
        }

        next(new AppError(409, 'CONFLICT', 'A request with this Idempotency-Key is currently in progress.'))
        return
      }

      let finalized = false
      const originalJson = res.json.bind(res)

      res.json = ((body: unknown) => {
        if (!finalized) {
          finalized = true
          const status = res.statusCode || 200
          const isServerError = status >= 500
          const updatePromise = isServerError
            ? prisma.idempotencyKey.deleteMany({
                where: { scope, key: rawKey },
              })
            : prisma.idempotencyKey.update({
                where: { scope_key: { scope, key: rawKey } },
                data: {
                  status: 'COMPLETED',
                  responseStatus: status,
                  responseBodyJson: (body ?? {}) as Prisma.InputJsonValue,
                },
              })

          void updatePromise
            .catch(() => undefined)
            .finally(() => {
              originalJson(body)
            })
          return res
        }
        return originalJson(body)
      }) as Response['json']

      res.on('close', () => {
        if (!finalized && !res.writableEnded) {
          finalized = true
          void prisma.idempotencyKey
            .deleteMany({ where: { scope, key: rawKey, status: 'IN_PROGRESS' } })
            .catch(() => undefined)
        }
      })

      next()
    } catch (error) {
      next(error)
    }
  }
}
