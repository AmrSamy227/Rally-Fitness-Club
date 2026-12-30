import { Router, type RequestHandler } from 'express'
import rateLimit from 'express-rate-limit'
import type { PrismaClient } from '@prisma/client'
import {
  assignLeadSchema,
  convertLeadSchema,
  createCrmActivitySchema,
  createLeadSchema,
  updateLeadSchema,
  type ApiErrorResponse,
} from '@rally/shared'
import { z } from 'zod'

import { requirePermission } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import {
  addLeadActivity,
  assignLead,
  buildMemberTimeline,
  convertLeadToMember,
  createLead,
  getLeadDetail,
  listCrmActivities,
  listCrmFollowUps,
  listLeads,
  updateLead,
} from './crm.service'

const idParam = z.object({ id: z.string().uuid() })
const timelineParam = z.object({
  entityType: z.enum(['lead', 'member']),
  entityId: z.string().uuid(),
})

export function createPublicLeadsRouter(prisma: PrismaClient): Router {
  const router = Router()
  const limiter = rateLimit({
    windowMs: 60_000,
    max: 15,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      const payload: ApiErrorResponse = {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a minute.',
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      }
      res.status(429).json(payload)
    },
  })

  router.post('/public', limiter, validate({ body: createLeadSchema }), async (req, res, next) => {
    try {
      const data = await createLead(prisma, req.body)
      res.status(201).json({ data })
    } catch (err) {
      next(err)
    }
  })

  return router
}

export function createCrmAdminRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/crm/leads', requireAuth, requirePermission('crm:read'), async (req, res, next) => {
    try {
      const data = await listLeads(prisma, {
        status: typeof req.query.status === 'string' ? (req.query.status as never) : undefined,
        source: typeof req.query.source === 'string' ? (req.query.source as never) : undefined,
        branchId: typeof req.query.branchId === 'string' ? req.query.branchId : undefined,
        assignedStaffId:
          typeof req.query.assignedStaffId === 'string' ? req.query.assignedStaffId : undefined,
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        overdueOnly: req.query.overdueOnly === 'true',
        limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 50,
      })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.post(
    '/crm/leads',
    requireAuth,
    requirePermission('crm:leads'),
    validate({ body: createLeadSchema }),
    async (req, res, next) => {
      try {
        const data = await createLead(prisma, req.body, {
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
    '/crm/leads/:id',
    requireAuth,
    requirePermission('crm:read'),
    validate({ params: idParam }),
    async (req, res, next) => {
      try {
        const data = await getLeadDetail(prisma, req.params.id!, req.auth!)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.patch(
    '/crm/leads/:id',
    requireAuth,
    requirePermission('crm:write'),
    validate({ params: idParam, body: updateLeadSchema }),
    async (req, res, next) => {
      try {
        const data = await updateLead(prisma, req.params.id!, req.body, {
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
    '/crm/leads/:id/assign',
    requireAuth,
    requirePermission('crm:write'),
    validate({ params: idParam, body: assignLeadSchema }),
    async (req, res, next) => {
      try {
        const data = await assignLead(prisma, req.params.id!, req.body, {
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
    '/crm/leads/:id/activities',
    requireAuth,
    requirePermission('crm:write'),
    validate({ params: idParam, body: createCrmActivitySchema }),
    async (req, res, next) => {
      try {
        const data = await addLeadActivity(prisma, req.params.id!, req.body, {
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
    '/crm/leads/:id/convert',
    requireAuth,
    requirePermission('crm:write'),
    validate({ params: idParam, body: convertLeadSchema }),
    async (req, res, next) => {
      try {
        const data = await convertLeadToMember(prisma, req.params.id!, req.body, {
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

  router.get('/crm/activities', requireAuth, requirePermission('crm:read'), async (req, res, next) => {
    try {
      const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
      const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 50
      const data = await listCrmActivities(prisma, req.auth!, { branchId, limit })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get('/crm/follow-ups', requireAuth, requirePermission('crm:read'), async (req, res, next) => {
    try {
      const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
      const data = await listCrmFollowUps(prisma, req.auth!, { branchId })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get(
    '/crm/timeline/:entityType/:entityId',
    requireAuth,
    requirePermission('crm:read'),
    validate({ params: timelineParam }),
    async (req, res, next) => {
      try {
        if (req.params.entityType === 'lead') {
          const detail = await getLeadDetail(prisma, req.params.entityId!, req.auth!)
          res.json({
            data: detail.activities.map((a) => ({
              id: `crm-${a.id}`,
              category: 'CRM',
              title: `CRM ${a.activityType}`,
              detail: a.description,
              occurredAt: a.createdAt,
              visibility: a.visibility,
            })),
          })
          return
        }
        const data = await buildMemberTimeline(prisma, req.params.entityId!, req.auth!)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}
