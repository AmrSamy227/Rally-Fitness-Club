import { Router, type RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import type { PrismaClient } from '@prisma/client'
import {
  claimProvisionalSchema,
  onboardingCompleteSchema,
  provisionalGuestSchema,
  updateOwnMemberProfileSchema,
  type ApiErrorResponse,
} from '@rally/shared'

import { requireMember, requireVerifiedEmail } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import {
  createAuthMeController,
  createClaimProvisionalController,
  createGetOwnMemberController,
  createOnboardingCompleteController,
  createProvisionalGuestController,
  createUpdateOwnMemberController,
} from './identity.controller'

export function createAuthRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/me', requireAuth, createAuthMeController(prisma))
  router.post(
    '/onboarding/complete',
    requireAuth,
    requireVerifiedEmail,
    validate({ body: onboardingCompleteSchema }),
    createOnboardingCompleteController(prisma),
  )
  router.post(
    '/claim-provisional',
    requireAuth,
    requireVerifiedEmail,
    validate({ body: claimProvisionalSchema }),
    createClaimProvisionalController(prisma),
  )

  return router
}

export function createIdentityPublicRouter(prisma: PrismaClient): Router {
  const router = Router()
  const guestLimiter = rateLimit({
    windowMs: 60_000,
    max: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again shortly.',
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      } satisfies ApiErrorResponse)
    },
  })

  router.post(
    '/provisional',
    guestLimiter,
    validate({ body: provisionalGuestSchema }),
    createProvisionalGuestController(prisma),
  )

  return router
}

export function createMembersSelfRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/me', requireAuth, requireMember, createGetOwnMemberController(prisma))
  router.patch(
    '/me',
    requireAuth,
    requireMember,
    validate({ body: updateOwnMemberProfileSchema }),
    createUpdateOwnMemberController(prisma),
  )

  return router
}
