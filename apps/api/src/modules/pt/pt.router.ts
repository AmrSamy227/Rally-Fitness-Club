import { Router, type RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import type { PrismaClient } from '@prisma/client'
import {
  adminCreatePtPackageSchema,
  assignMemberTrainerSchema,
  cancelPtBookingSchema,
  createPtBookingSchema,
  createPtPlanSchema,
  reschedulePtBookingSchema,
  updatePtPlanSchema,
  type ApiErrorResponse,
} from '@rally/shared'
import { z } from 'zod'

import { requireMember, requirePermission } from '../../middleware/auth'
import { createIdempotencyMiddleware } from '../../middleware/idempotency'
import { validate } from '../../middleware/validate'
import {
  adminCreatePtPackage,
  assignMemberTrainer,
  cancelPtBooking,
  checkInReceptionPtBooking,
  createPtBooking,
  createPtPlan,
  getAdminPtAnalytics,
  getOwnPtBooking,
  getOwnTrainerAssignment,
  listAdminPtPlans,
  listMemberTrainerHistory,
  listOwnPtBookings,
  listOwnPtPackages,
  listPublicPtPlans,
  listReceptionPtBookings,
  reschedulePtBooking,
  updatePtPlan,
} from './pt.service'

const idParam = z.object({ id: z.string().uuid() })
const memberIdParam = z.object({ memberId: z.string().uuid() })

export function createPtRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()
  const idempotency = createIdempotencyMiddleware(prisma, { scope: 'pt-booking' })
  const bookingLimiter = rateLimit({
    windowMs: 60_000,
    max: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      const payload: ApiErrorResponse = {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many booking requests. Please wait a moment.',
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      }
      res.status(429).json(payload)
    },
  })

  router.get('/packages', async (_req, res, next) => {
    try {
      const data = await listPublicPtPlans(prisma)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get('/packages/me', requireAuth, requireMember, async (req, res, next) => {
    try {
      const data = await listOwnPtPackages(prisma, req.auth!.member!.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.post(
    '/bookings',
    requireAuth,
    requireMember,
    bookingLimiter,
    idempotency,
    validate({ body: createPtBookingSchema }),
    async (req, res, next) => {
      try {
        const data = await createPtBooking(prisma, {
          memberId: req.auth!.member!.id,
          input: req.body,
        })
        res.status(201).json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get('/bookings/me', requireAuth, requireMember, async (req, res, next) => {
    try {
      const data = await listOwnPtBookings(prisma, req.auth!.member!.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get(
    '/bookings/:id',
    requireAuth,
    requireMember,
    validate({ params: idParam }),
    async (req, res, next) => {
      try {
        const data = await getOwnPtBooking(prisma, req.auth!.member!.id, req.params.id!)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/bookings/:id/cancel',
    requireAuth,
    requireMember,
    validate({ params: idParam, body: cancelPtBookingSchema }),
    async (req, res, next) => {
      try {
        const data = await cancelPtBooking(prisma, {
          bookingId: req.params.id!,
          memberId: req.auth!.member!.id,
          input: req.body,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/bookings/:id/reschedule',
    requireAuth,
    requireMember,
    validate({ params: idParam, body: reschedulePtBookingSchema }),
    async (req, res, next) => {
      try {
        const data = await reschedulePtBooking(prisma, {
          bookingId: req.params.id!,
          memberId: req.auth!.member!.id,
          input: req.body,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}

export function createPtMemberAssignmentRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/me/trainer-assignment', requireAuth, requireMember, async (req, res, next) => {
    try {
      const data = await getOwnTrainerAssignment(prisma, req.auth!.member!.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  return router
}

export function createPtAdminRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get(
    '/personal-training/packages',
    requireAuth,
    requirePermission('pt:manage'),
    async (_req, res, next) => {
      try {
        const data = await listAdminPtPlans(prisma)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/personal-training/packages',
    requireAuth,
    requirePermission('pt:manage'),
    validate({ body: createPtPlanSchema }),
    async (req, res, next) => {
      try {
        const data = await createPtPlan(prisma, req.body, {
          staffId: req.auth!.staff?.id ?? null,
          authUserId: req.auth!.authUserId,
          requestId: req.requestId,
        })
        res.status(201).json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.patch(
    '/personal-training/packages/:id',
    requireAuth,
    requirePermission('pt:manage'),
    validate({ params: idParam, body: updatePtPlanSchema }),
    async (req, res, next) => {
      try {
        const data = await updatePtPlan(prisma, req.params.id!, req.body, {
          staffId: req.auth!.staff?.id ?? null,
          authUserId: req.auth!.authUserId,
          requestId: req.requestId,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/personal-training/member-packages',
    requireAuth,
    requirePermission('pt:manage'),
    validate({ body: adminCreatePtPackageSchema }),
    async (req, res, next) => {
      try {
        const data = await adminCreatePtPackage(prisma, req.body, {
          staffId: req.auth!.staff?.id ?? null,
          authUserId: req.auth!.authUserId,
          requestId: req.requestId,
        })
        res.status(201).json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/members/:memberId/trainer-assignment',
    requireAuth,
    requirePermission('pt:assign'),
    validate({ params: memberIdParam, body: assignMemberTrainerSchema }),
    async (req, res, next) => {
      try {
        const data = await assignMemberTrainer(prisma, req.params.memberId!, req.body, {
          staffId: req.auth!.staff?.id ?? null,
          authUserId: req.auth!.authUserId,
          requestId: req.requestId,
        })
        res.status(201).json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/members/:memberId/trainer-history',
    requireAuth,
    requirePermission('pt:assign'),
    validate({ params: memberIdParam }),
    async (req, res, next) => {
      try {
        const data = await listMemberTrainerHistory(prisma, req.params.memberId!)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/personal-training/analytics',
    requireAuth,
    requirePermission('pt:manage'),
    async (_req, res, next) => {
      try {
        const data = await getAdminPtAnalytics(prisma)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}

export function createPtReceptionRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get(
    '/personal-training/bookings',
    requireAuth,
    requirePermission('reception:checkin'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const data = await listReceptionPtBookings(prisma, branchId)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/personal-training/bookings/:id/check-in',
    requireAuth,
    requirePermission('reception:checkin'),
    validate({ params: idParam }),
    async (req, res, next) => {
      try {
        const data = await checkInReceptionPtBooking(prisma, req.params.id!, {
          staffId: req.auth!.staff?.id ?? null,
          authUserId: req.auth!.authUserId,
          requestId: req.requestId,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}
