import { Router, type RequestHandler } from 'express'
import type { PrismaClient } from '@prisma/client'
import { revokeCardSchema } from '@rally/shared'
import { z } from 'zod'

import { requireMember, requirePermission } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { adminRevokeMemberCard, getOrIssueOwnCard, rotateOwnCard } from './cards.service'

const memberIdParam = z.object({ id: z.string().uuid() })

export function createCardsRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/me', requireAuth, requireMember, async (req, res, next) => {
    try {
      const data = await getOrIssueOwnCard(prisma, req.auth!.member!.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  router.post('/me/rotate', requireAuth, requireMember, async (req, res, next) => {
    try {
      const data = await rotateOwnCard(prisma, req.auth!.member!.id)
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  return router
}

export function createCardsAdminRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.post(
    '/members/:id/card/revoke',
    requireAuth,
    requirePermission('cards:manage'),
    validate({ params: memberIdParam, body: revokeCardSchema }),
    async (req, res, next) => {
      try {
        const data = await adminRevokeMemberCard(prisma, {
          memberId: req.params.id!,
          actorAuthUserId: req.auth!.authUserId,
          actorStaffId: req.auth!.staff?.id ?? null,
          reason: req.body.reason,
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
