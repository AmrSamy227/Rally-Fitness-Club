import { Router, type RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import type { PrismaClient } from '@prisma/client'
import {
  adminCreateSubscriptionSchema,
  adminSubscriptionStatusSchema,
  adminVisitAdjustmentSchema,
  coachingSelectionSchema,
  subscriptionChangePlanSchema,
  subscriptionCheckoutSchema,
  subscriptionRenewSchema,
  type ApiErrorResponse,
} from '@rally/shared'
import { z } from 'zod'

import { requireMember, requirePermission, type AuthContext } from '../../middleware/auth'
import { createIdempotencyMiddleware } from '../../middleware/idempotency'
import { validate } from '../../middleware/validate'
import {
  createAdminLifecycleSweepController,
  createAdminSubscriptionController,
  createAdminSubscriptionStatusController,
  createAdminVisitAdjustController,
  createAdminVisitLedgerController,
  createChangeOwnPlanController,
  createCheckoutController,
  createListAdminSubscriptionsController,
  createListOwnSubscriptionsController,
  createRenewOwnSubscriptionController,
  createUpdateOwnCoachingController,
} from './memberships.controller'

const uuidParam = z.object({ id: z.string().uuid() })

export function createSubscriptionsRouter(
  prisma: PrismaClient,
  requireAuth: RequestHandler,
  options: {
    demoModeEnabled: boolean
    resolveOptionalAuth?: (token: string) => Promise<AuthContext | undefined>
  },
): Router {
  const router = Router()
  const checkoutLimiter = rateLimit({
    windowMs: 60_000,
    max: 25,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many checkout requests. Please try again shortly.',
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      } satisfies ApiErrorResponse)
    },
  })

  router.post(
    '/checkout',
    checkoutLimiter,
    createIdempotencyMiddleware(prisma, { scope: 'subscriptions:checkout', required: true }),
    validate({ body: subscriptionCheckoutSchema }),
    createCheckoutController(prisma, options),
  )

  router.get('/me', requireAuth, requireMember, createListOwnSubscriptionsController(prisma))

  router.post(
    '/me/renew',
    requireAuth,
    requireMember,
    createIdempotencyMiddleware(prisma, { scope: 'subscriptions:renew', required: true }),
    validate({ body: subscriptionRenewSchema }),
    createRenewOwnSubscriptionController(prisma, options.demoModeEnabled),
  )

  router.post(
    '/me/change-plan',
    requireAuth,
    requireMember,
    createIdempotencyMiddleware(prisma, { scope: 'subscriptions:change-plan', required: true }),
    validate({ body: subscriptionChangePlanSchema }),
    createChangeOwnPlanController(prisma, options.demoModeEnabled),
  )

  router.patch(
    '/me/coaching',
    requireAuth,
    requireMember,
    validate({ body: coachingSelectionSchema }),
    createUpdateOwnCoachingController(prisma),
  )

  return router
}

export function createSubscriptionsAdminRouter(
  prisma: PrismaClient,
  requireAuth: RequestHandler,
): Router {
  const router = Router()

  router.get(
    '/subscriptions',
    requireAuth,
    requirePermission('subscriptions:read'),
    createListAdminSubscriptionsController(prisma),
  )
  router.post(
    '/subscriptions',
    requireAuth,
    requirePermission('subscriptions:write'),
    createIdempotencyMiddleware(prisma, { scope: 'admin:subscriptions:create', required: false }),
    validate({ body: adminCreateSubscriptionSchema }),
    createAdminSubscriptionController(prisma),
  )
  router.post(
    '/subscriptions/lifecycle-sweep',
    requireAuth,
    requirePermission('subscriptions:override'),
    createAdminLifecycleSweepController(prisma),
  )
  router.post(
    '/subscriptions/:id/status',
    requireAuth,
    requirePermission('subscriptions:override'),
    validate({ params: uuidParam, body: adminSubscriptionStatusSchema }),
    createAdminSubscriptionStatusController(prisma),
  )
  router.get(
    '/subscriptions/:id/visit-ledger',
    requireAuth,
    requirePermission('subscriptions:read'),
    validate({ params: uuidParam }),
    createAdminVisitLedgerController(prisma),
  )
  router.post(
    '/subscriptions/:id/visit-adjustments',
    requireAuth,
    requirePermission('subscriptions:override'),
    validate({ params: uuidParam, body: adminVisitAdjustmentSchema }),
    createAdminVisitAdjustController(prisma),
  )

  return router
}
