import { Router, type RequestHandler } from 'express'
import type { PrismaClient } from '@prisma/client'
import {
  adminUpdateBranchSchema,
  adminUpdateMemberSchema,
  adminUpdateSettingSchema,
} from '@rally/shared'
import { z } from 'zod'

import { requirePermission } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import {
  adminUpdateMember,
  getAdminMemberDetail,
  getAdminOverview,
  getAdminOverviewTrends,
  listAdminAuditLogs,
  listAdminBranches,
  listAdminMembers,
  listAdminSettings,
  updateAdminBranch,
  updateAdminSetting,
} from './admin.service'
import { buildMemberTimeline } from '../crm/crm.service'

const idParam = z.object({ id: z.string().uuid() })
const keyParam = z.object({ key: z.string().min(1).max(80) })

export function createAdminOperationsRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  // Overview & Trends
  router.get('/overview', requireAuth, requirePermission('reports:read'), async (req, res, next) => {
    try {
      const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
      const data = await getAdminOverview(prisma, { branchId })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get(
    '/overview/trends',
    requireAuth,
    requirePermission('reports:read'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const days = typeof req.query.days === 'string' ? Number(req.query.days) : 14
        const data = await getAdminOverviewTrends(prisma, {
          branchId,
          days: Number.isFinite(days) ? days : 14,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  // Members Directory & Detail
  router.get('/members', requireAuth, requirePermission('members:read'), async (req, res, next) => {
    try {
      const data = await listAdminMembers(prisma, {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        status: typeof req.query.status === 'string' ? (req.query.status as never) : undefined,
        branchId: typeof req.query.branchId === 'string' ? req.query.branchId : undefined,
        limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 50,
      })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.get(
    '/members/:id',
    requireAuth,
    requirePermission('members:read'),
    validate({ params: idParam }),
    async (req, res, next) => {
      try {
        const data = await getAdminMemberDetail(prisma, req.params.id!, req.auth!)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/members/:id/timeline',
    requireAuth,
    requirePermission('members:read'),
    validate({ params: idParam }),
    async (req, res, next) => {
      try {
        const data = await buildMemberTimeline(prisma, req.params.id!, req.auth!)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.patch(
    '/members/:id',
    requireAuth,
    requirePermission('members:update'),
    validate({ params: idParam, body: adminUpdateMemberSchema }),
    async (req, res, next) => {
      try {
        const data = await adminUpdateMember(prisma, req.params.id!, req.body, {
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

  // Operational Branches (strictly separate from marketing_locations)
  router.get('/branches', requireAuth, requirePermission('locations:manage'), async (_req, res, next) => {
    try {
      const data = await listAdminBranches(prisma)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.patch(
    '/branches/:id',
    requireAuth,
    requirePermission('locations:manage'),
    validate({ params: idParam, body: adminUpdateBranchSchema }),
    async (req, res, next) => {
      try {
        const data = await updateAdminBranch(prisma, req.params.id!, req.body, {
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

  // Settings (allowlisted)
  router.get('/settings', requireAuth, requirePermission('settings:manage'), async (_req, res, next) => {
    try {
      const data = await listAdminSettings(prisma)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.patch(
    '/settings/:key',
    requireAuth,
    requirePermission('settings:manage'),
    validate({ params: keyParam, body: adminUpdateSettingSchema }),
    async (req, res, next) => {
      try {
        const data = await updateAdminSetting(
          prisma,
          req.params.key!,
          req.body.valueJson,
          req.body.reason,
          {
            staffId: req.auth!.staff?.id ?? null,
            authUserId: req.auth!.authUserId,
            requestId: req.requestId,
          },
        )
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  // Read-only Audit Center
  router.get('/audit-logs', requireAuth, requirePermission('audit:read'), async (req, res, next) => {
    try {
      const data = await listAdminAuditLogs(prisma, {
        actorId: typeof req.query.actorId === 'string' ? req.query.actorId : undefined,
        action: typeof req.query.action === 'string' ? req.query.action : undefined,
        entityType: typeof req.query.entityType === 'string' ? req.query.entityType : undefined,
        branchId: typeof req.query.branchId === 'string' ? req.query.branchId : undefined,
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : 50,
      })
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  // Reports Domain
  router.get(
    '/reports/overview',
    requireAuth,
    requirePermission('reports:read'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const [overview, trends] = await Promise.all([
          getAdminOverview(prisma, { branchId }),
          getAdminOverviewTrends(prisma, { branchId, days: 14 }),
        ])
        res.json({ data: { overview, trends } })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}
