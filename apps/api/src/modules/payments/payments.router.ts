import express, { Router, type RequestHandler } from 'express'
import type { PrismaClient } from '@prisma/client'
import {
  mockCompletePaymentSchema,
  refundPaymentSchema,
  uploadReceiptSchema,
  verifyManualPaymentSchema,
} from '@rally/shared'
import { z } from 'zod'

import { requireMember, requirePermission, type AuthContext } from '../../middleware/auth'
import { createIdempotencyMiddleware } from '../../middleware/idempotency'
import { validate } from '../../middleware/validate'
import {
  createListAdminPaymentsController,
  createListOwnPaymentsController,
  createMockCompletePaymentController,
  createPaymentStatusController,
  createRefundPaymentController,
  createUploadReceiptController,
  createVerifyManualPaymentController,
  createWebhookController,
} from './payments.controller'
import type { PaymentsRuntimeConfig } from './payments.service'

const uuidParam = z.object({ id: z.string().uuid() })

/** Mounted BEFORE express.json() so raw request bytes stay intact for HMAC verification. */
export function createPaymentsWebhookRouter(
  prisma: PrismaClient,
  config: PaymentsRuntimeConfig,
): Router {
  const router = Router()
  router.post(
    '/:provider',
    express.raw({ type: 'application/json', limit: '1mb' }),
    createWebhookController(prisma, config),
  )
  return router
}

export function createPaymentsRouter(
  prisma: PrismaClient,
  requireAuth: RequestHandler,
  config: PaymentsRuntimeConfig,
  optionalAuthResolver?: (token: string) => Promise<AuthContext | undefined>,
): Router {
  const router = Router()

  router.get('/me', requireAuth, requireMember, createListOwnPaymentsController(prisma))

  router.get(
    '/:id/status',
    validate({ params: uuidParam }),
    createPaymentStatusController(prisma, optionalAuthResolver),
  )

  router.post(
    '/:id/mock-complete',
    createIdempotencyMiddleware(prisma, { scope: 'payments:mock-complete', required: true }),
    validate({ params: uuidParam, body: mockCompletePaymentSchema }),
    createMockCompletePaymentController(prisma, config, optionalAuthResolver),
  )

  router.post(
    '/:id/receipt',
    validate({ params: uuidParam, body: uploadReceiptSchema }),
    createUploadReceiptController(prisma, optionalAuthResolver),
  )

  return router
}

export function createPaymentsAdminRouter(
  prisma: PrismaClient,
  requireAuth: RequestHandler,
): Router {
  const router = Router()

  router.get(
    '/payments',
    requireAuth,
    requirePermission('payments:read'),
    createListAdminPaymentsController(prisma),
  )

  router.post(
    '/payments/:id/verify-manual',
    requireAuth,
    requirePermission('payments:verify'),
    createIdempotencyMiddleware(prisma, { scope: 'payments:verify-manual', required: true }),
    validate({ params: uuidParam, body: verifyManualPaymentSchema }),
    createVerifyManualPaymentController(prisma),
  )

  router.post(
    '/payments/:id/refund',
    requireAuth,
    requirePermission('payments:refund'),
    createIdempotencyMiddleware(prisma, { scope: 'payments:refund', required: true }),
    validate({ params: uuidParam, body: refundPaymentSchema }),
    createRefundPaymentController(prisma),
  )

  return router
}
