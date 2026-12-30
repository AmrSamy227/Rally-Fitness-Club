import { Router, type RequestHandler } from 'express'
import type { PrismaClient } from '@prisma/client'
import { attendanceCorrectionSchema, receptionCheckInSchema } from '@rally/shared'
import { z } from 'zod'

import { requireMember, requirePermission } from '../../middleware/auth'
import { createIdempotencyMiddleware } from '../../middleware/idempotency'
import { validate } from '../../middleware/validate'
import {
  correctAttendance,
  exportAdminAttendanceCsv,
  getReceptionFeed,
  listAdminAccessLogs,
  listAdminAttendance,
  listBranchAccessPoints,
  listOwnAttendance,
  lookupMembersForReception,
  performCheckIn,
  performCheckOut,
} from './reception.service'

const attendanceIdParam = z.object({ attendanceId: z.string().uuid() })
const idParam = z.object({ id: z.string().uuid() })

export function createReceptionRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()
  const idempotency = createIdempotencyMiddleware(prisma, { scope: 'reception-checkin' })

  router.get(
    '/access-points',
    requireAuth,
    requirePermission('reception:checkin'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const data = await listBranchAccessPoints(prisma, branchId)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/check-in',
    requireAuth,
    requirePermission('reception:checkin'),
    idempotency,
    validate({ body: receptionCheckInSchema }),
    async (req, res, next) => {
      try {
        const idempotencyKey = req.header('Idempotency-Key') ?? undefined
        const data = await performCheckIn(prisma, {
          branchId: req.body.branchId,
          accessPointId: req.body.accessPointId,
          credentialType: req.body.credentialType,
          credentialValue: req.body.credentialValue,
          memberId: req.body.memberId,
          receptionStaffId: req.auth!.staff?.id ?? null,
          idempotencyKey,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/check-out/:attendanceId',
    requireAuth,
    requirePermission('reception:checkin'),
    validate({ params: attendanceIdParam }),
    async (req, res, next) => {
      try {
        const data = await performCheckOut(prisma, {
          attendanceId: req.params.attendanceId!,
          actorAuthUserId: req.auth!.authUserId,
          actorStaffId: req.auth!.staff?.id ?? null,
          requestId: req.requestId,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/lookup',
    requireAuth,
    requirePermission('reception:checkin'),
    async (req, res, next) => {
      try {
        const q = typeof req.query.q === 'string' ? req.query.q : ''
        const data = await lookupMembersForReception(prisma, q)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/feed',
    requireAuth,
    requirePermission('reception:checkin'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 25
        const data = await getReceptionFeed(prisma, branchId, Number.isFinite(limit) ? limit : 25)
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}

export function createAttendanceSelfRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get('/me', requireAuth, requireMember, async (req, res, next) => {
    try {
      const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 30
      const data = await listOwnAttendance(
        prisma,
        req.auth!.member!.id,
        Number.isFinite(limit) ? limit : 30,
      )
      res.json({ data })
    } catch (err) {
      next(err)
    }
  })

  return router
}

export function createAttendanceAdminRouter(prisma: PrismaClient, requireAuth: RequestHandler): Router {
  const router = Router()

  router.get(
    '/attendance',
    requireAuth,
    requirePermission('attendance:read'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const memberId = typeof req.query.memberId === 'string' ? req.query.memberId : undefined
        const openOnly = req.query.openOnly === 'true'
        const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 50
        const data = await listAdminAttendance(prisma, {
          branchId,
          memberId,
          openOnly,
          limit: Number.isFinite(limit) ? limit : 50,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/attendance/export',
    requireAuth,
    requirePermission('attendance:read'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const memberId = typeof req.query.memberId === 'string' ? req.query.memberId : undefined
        const openOnly = req.query.openOnly === 'true'
        const csv = await exportAdminAttendanceCsv(prisma, { branchId, memberId, openOnly })
        res.setHeader('Content-Type', 'text/csv; charset=utf-8')
        res.setHeader('Content-Disposition', 'attachment; filename="rally-attendance.csv"')
        res.send(csv)
      } catch (err) {
        next(err)
      }
    },
  )

  router.post(
    '/attendance/:id/correct',
    requireAuth,
    requirePermission('attendance:correct'),
    validate({ params: idParam, body: attendanceCorrectionSchema }),
    async (req, res, next) => {
      try {
        const data = await correctAttendance(prisma, {
          attendanceId: req.params.id!,
          correctionNote: req.body.correctionNote,
          checkedOutAt: req.body.checkedOutAt,
          actorAuthUserId: req.auth!.authUserId,
          actorStaffId: req.auth!.staff?.id ?? null,
          requestId: req.requestId,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  router.get(
    '/access-logs',
    requireAuth,
    requirePermission('access_logs:read'),
    async (req, res, next) => {
      try {
        const branchId = typeof req.query.branchId === 'string' ? req.query.branchId : undefined
        const memberId = typeof req.query.memberId === 'string' ? req.query.memberId : undefined
        const decisionRaw = typeof req.query.decision === 'string' ? req.query.decision : undefined
        const decision =
          decisionRaw === 'GRANTED' || decisionRaw === 'ALREADY_CHECKED_IN' || decisionRaw === 'DENIED'
            ? decisionRaw
            : undefined
        const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 50
        const data = await listAdminAccessLogs(prisma, {
          branchId,
          memberId,
          decision,
          limit: Number.isFinite(limit) ? limit : 50,
        })
        res.json({ data })
      } catch (err) {
        next(err)
      }
    },
  )

  return router
}
