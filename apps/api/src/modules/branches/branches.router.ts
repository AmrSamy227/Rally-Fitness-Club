import { Router } from 'express'
import type { PrismaClient } from '@prisma/client'

import { validate } from '../../middleware/validate'
import { createBranchesController, listBranchesQuerySchema } from './branches.controller'

export function createBranchesRouter(prisma: PrismaClient): Router {
  const router = Router()
  router.get('/', validate({ query: listBranchesQuerySchema }), createBranchesController(prisma))
  return router
}
