import { Router, type RequestHandler } from 'express'
import type { PrismaClient } from '@prisma/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createStaffSchema, updateStaffSchema } from '@rally/shared'
import { z } from 'zod'

import { requirePermission } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import {
  createListRolesController,
  createListStaffController,
  createStaffController,
  createUpdateStaffController,
} from './staff.controller'

const staffIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export function createStaffAdminRouter(
  prisma: PrismaClient,
  requireAuth: RequestHandler,
  supabaseAdmin?: SupabaseClient | null,
): Router {
  const router = Router()

  router.get('/roles', requireAuth, requirePermission('staff:manage'), createListRolesController(prisma))
  router.get('/staff', requireAuth, requirePermission('staff:manage'), createListStaffController(prisma))
  router.post(
    '/staff',
    requireAuth,
    requirePermission('staff:manage'),
    validate({ body: createStaffSchema }),
    createStaffController(prisma),
  )
  router.patch(
    '/staff/:id',
    requireAuth,
    requirePermission('staff:manage'),
    validate({ params: staffIdParamsSchema, body: updateStaffSchema }),
    createUpdateStaffController(prisma, supabaseAdmin),
  )

  return router
}
