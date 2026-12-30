import { Router, type RequestHandler } from 'express'
import type { PrismaClient } from '@prisma/client'
import {
  completePtSessionSchema,
  createTrainerExceptionSchema,
  createTrainerProfileSchema,
  noShowPtSessionSchema,
  replaceTrainerAvailabilitySchema,
  updateTrainerProfileSchema,
  updateTrainerStatusSchema,
} from '@rally/shared'
import { z } from 'zod'

import { requirePermission } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import {
  completePtSession,
  listTrainerAssignedMembers,
  listTrainerBookings,
  markPtNoShow,
} from '../pt/pt.service'
import {
  createTrainerException,
  createTrainerProfile,
  getPublicTrainer,
  getTrainerAvailableSlots,
  getTrainerWeeklyAvailability,
  listAdminTrainers,
  listPublicTrainers,
  replaceTrainerAvailability,
  resolveTrainerForStaff,
  updateTrainerProfile,
  updateTrainerStatus,
} from './trainers.service'

const idParam = z.object({ id: z.string().uuid() })
const trainerIdParam = z.object({ trainerId: z.string().uuid() })

export function createTrainersPublicRouter(prisma: PrismaClient): Router {
  const router = Router()

  router.get('/', async (req, res, next) => {
    try {
      const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
      const specialty = typeof req.query.specialty === 'string' ? req.query.specialty : undefined
      const data = await listPublicTrainers(prisma, { branchId, specialty })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get('/:id', async (req, res, next) => {
    try {
      const data = await getPublicTrainer(prisma, req.params.id!)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get('/:id/availability', validate({ params: idParam }), async (req, res, next) => {
    try {
      const data = await getTrainerWeeklyAvailability(prisma, req.params.id!)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get(
    '/:trainerId/available-slots',
    validate({ params: trainerIdParam }),
    async (req, res, next) => {
      try {
        const dateStr =
          typeof req.query.date === 'string'
            ? req.query.date
            : new Date().toISOString().slice(0, 10)
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const duration =
          typeof req.query.durationMinutes === 'string' ? Number(req.query.durationMinutes) : 60
        const data = await getTrainerAvailableSlots(prisma, {
          trainerId: req.params.trainerId!,
          dateStr,
          branchId,
          durationMinutes: Number.isFinite(duration) ? duration : 60,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}

export function createTrainersAdminRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/trainers', requireAuth, requirePermission('trainers:manage'), async (_req, res, next) => {
    try {
      const data = await listAdminTrainers(prisma)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.post(
    '/trainers',
    requireAuth,
    requirePermission('trainers:manage'),
    validate({ body: createTrainerProfileSchema }),
    async (req, res, next) => {
      try {
        const data = await createTrainerProfile(prisma, req.body, {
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
    '/trainers/:id',
    requireAuth,
    requirePermission('trainers:manage'),
    validate({ params: idParam, body: updateTrainerProfileSchema }),
    async (req, res, next) => {
      try {
        const data = await updateTrainerProfile(prisma, req.params.id!, req.body, {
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

  router.patch(
    '/trainers/:id/status',
    requireAuth,
    requirePermission('trainers:manage'),
    validate({ params: idParam, body: updateTrainerStatusSchema }),
    async (req, res, next) => {
      try {
        const data = await updateTrainerStatus(prisma, req.params.id!, req.body, {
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

  router.put(
    '/trainers/:id/availability',
    requireAuth,
    requirePermission('trainers:manage'),
    validate({ params: idParam, body: replaceTrainerAvailabilitySchema }),
    async (req, res, next) => {
      try {
        const data = await replaceTrainerAvailability(prisma, req.params.id!, req.body, {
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
    '/trainers/:id/availability-exceptions',
    requireAuth,
    requirePermission('trainers:manage'),
    validate({ params: idParam, body: createTrainerExceptionSchema }),
    async (req, res, next) => {
      try {
        const data = await createTrainerException(prisma, req.params.id!, req.body, {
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

  return router
}

export function createTrainerPortalRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/me/schedule', requireAuth, requirePermission('pt:manage'), async (req, res, next) => {
    try {
      const trainer = await resolveTrainerForStaff(prisma, req.auth!.staff?.id)
      const data = await getTrainerWeeklyAvailability(prisma, trainer.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get('/me/bookings', requireAuth, requirePermission('pt:manage'), async (req, res, next) => {
    try {
      const trainer = await resolveTrainerForStaff(prisma, req.auth!.staff?.id)
      const data = await listTrainerBookings(prisma, trainer.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get('/me/members', requireAuth, requirePermission('pt:manage'), async (req, res, next) => {
    try {
      const trainer = await resolveTrainerForStaff(prisma, req.auth!.staff?.id)
      const data = await listTrainerAssignedMembers(prisma, trainer.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.post(
    '/me/sessions/:id/complete',
    requireAuth,
    requirePermission('pt:manage'),
    validate({ params: idParam, body: completePtSessionSchema }),
    async (req, res, next) => {
      try {
        const trainer = await resolveTrainerForStaff(prisma, req.auth!.staff?.id)
        const data = await completePtSession(prisma, {
          sessionId: req.params.id!,
          trainerId: trainer.id,
          actorStaffId: req.auth!.staff?.id ?? null,
          actorAuthUserId: req.auth!.authUserId,
          input: req.body,
          requestId: req.requestId,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/me/sessions/:id/no-show',
    requireAuth,
    requirePermission('pt:manage'),
    validate({ params: idParam, body: noShowPtSessionSchema }),
    async (req, res, next) => {
      try {
        const trainer = await resolveTrainerForStaff(prisma, req.auth!.staff?.id)
        const data = await markPtNoShow(prisma, {
          sessionId: req.params.id!,
          trainerId: trainer.id,
          actorStaffId: req.auth!.staff?.id ?? null,
          actorAuthUserId: req.auth!.authUserId,
          input: req.body,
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
