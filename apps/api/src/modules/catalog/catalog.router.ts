import { Router, type RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import type { PrismaClient } from '@prisma/client'
import {
  createBenefitSchema,
  createMembershipPlanSchema,
  createPlanTermSchema,
  createPromotionSchema,
  PLAN_TYPES,
  updateBenefitSchema,
  updateMembershipPlanSchema,
  updatePlanTermSchema,
  updatePromotionSchema,
  validatePromotionSchema,
  type ApiErrorResponse,
} from '@rally/shared'
import { z } from 'zod'

import { requirePermission } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import {
  createAdminPlanController,
  createAdminPlanTermController,
  createAdminPromotionController,
  createBenefitController,
  createListActivePromotionsController,
  createListAdminPlansController,
  createListAdminPromotionsController,
  createListBenefitsController,
  createListPublicAddonsController,
  createListPublicPlansController,
  createUpdateAdminPlanController,
  createUpdateAdminPlanTermController,
  createUpdateAdminPromotionController,
  createUpdateBenefitController,
  createValidatePromotionController,
} from './catalog.controller'

const uuidParam = z.object({ id: z.string().uuid() })
const planIdParam = z.object({ planId: z.string().uuid() })
const termParams = z.object({ planId: z.string().uuid(), termId: z.string().uuid() })
const plansQuerySchema = z.object({ planType: z.enum(PLAN_TYPES).optional() })

export function createPublicPlansRouter(prisma: PrismaClient): Router {
  const router = Router()
  router.get('/', validate({ query: plansQuerySchema }), createListPublicPlansController(prisma))
  return router
}

export function createPublicAddonsRouter(prisma: PrismaClient): Router {
  const router = Router()
  router.get('/', createListPublicAddonsController(prisma))
  return router
}

export function createPublicPromotionsRouter(prisma: PrismaClient): Router {
  const router = Router()
  const promoLimiter = rateLimit({
    windowMs: 60_000,
    max: 40,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many promotion validation requests.',
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      } satisfies ApiErrorResponse)
    },
  })

  router.get('/active', createListActivePromotionsController(prisma))
  router.post(
    '/validate',
    promoLimiter,
    validate({ body: validatePromotionSchema }),
    createValidatePromotionController(prisma),
  )
  return router
}

export function createCatalogAdminRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/benefits', requireAuth, requirePermission('plans:manage'), createListBenefitsController(prisma))
  router.post(
    '/benefits',
    requireAuth,
    requirePermission('plans:manage'),
    validate({ body: createBenefitSchema }),
    createBenefitController(prisma),
  )
  router.patch(
    '/benefits/:id',
    requireAuth,
    requirePermission('plans:manage'),
    validate({ params: uuidParam, body: updateBenefitSchema }),
    createUpdateBenefitController(prisma),
  )

  router.get('/membership-plans', requireAuth, requirePermission('plans:manage'), createListAdminPlansController(prisma))
  router.post(
    '/membership-plans',
    requireAuth,
    requirePermission('plans:manage'),
    validate({ body: createMembershipPlanSchema }),
    createAdminPlanController(prisma),
  )
  router.patch(
    '/membership-plans/:id',
    requireAuth,
    requirePermission('plans:manage'),
    validate({ params: uuidParam, body: updateMembershipPlanSchema }),
    createUpdateAdminPlanController(prisma),
  )
  router.post(
    '/membership-plans/:planId/terms',
    requireAuth,
    requirePermission('plans:manage'),
    validate({ params: planIdParam, body: createPlanTermSchema }),
    createAdminPlanTermController(prisma),
  )
  router.patch(
    '/membership-plans/:planId/terms/:termId',
    requireAuth,
    requirePermission('plans:manage'),
    validate({ params: termParams, body: updatePlanTermSchema }),
    createUpdateAdminPlanTermController(prisma),
  )

  router.get('/promotions', requireAuth, requirePermission('promotions:manage'), createListAdminPromotionsController(prisma))
  router.post(
    '/promotions',
    requireAuth,
    requirePermission('promotions:manage'),
    validate({ body: createPromotionSchema }),
    createAdminPromotionController(prisma),
  )
  router.patch(
    '/promotions/:id',
    requireAuth,
    requirePermission('promotions:manage'),
    validate({ params: uuidParam, body: updatePromotionSchema }),
    createUpdateAdminPromotionController(prisma),
  )

  return router
}
