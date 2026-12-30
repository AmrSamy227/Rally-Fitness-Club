import { Router } from 'express'
import type { PrismaClient } from '@prisma/client'

import { createHealthController } from './health.controller'

export function createHealthRouter(prisma: PrismaClient): Router {
  const router = Router()
  router.get('/', createHealthController(prisma))
  return router
}
