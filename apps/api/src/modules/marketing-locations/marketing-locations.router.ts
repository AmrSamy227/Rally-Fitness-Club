import { Router } from 'express'
import type { PrismaClient } from '@prisma/client'

import { validate } from '../../middleware/validate'
import {
  createMarketingLocationsController,
  listMarketingLocationsQuerySchema,
} from './marketing-locations.controller'

export function createMarketingLocationsRouter(prisma: PrismaClient): Router {
  const router = Router()
  router.get(
    '/',
    validate({ query: listMarketingLocationsQuerySchema }),
    createMarketingLocationsController(prisma),
  )
  return router
}
