import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import { LOCATION_STATUSES, type ApiResponse, type PublicMarketingLocationDto } from '@rally/shared'
import { z } from 'zod'

import { listPublicMarketingLocations } from './marketing-locations.service'

export const listMarketingLocationsQuerySchema = z.object({
  region: z.string().trim().min(1).max(60).optional(),
  status: z.enum(LOCATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export function createMarketingLocationsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { region, status, page, limit } = req.query as unknown as z.infer<
        typeof listMarketingLocationsQuerySchema
      >
      const { items, total } = await listPublicMarketingLocations(prisma, {
        region,
        status,
        page,
        limit,
      })

      const payload: ApiResponse<PublicMarketingLocationDto[]> = {
        data: items,
        meta: {
          page,
          limit,
          total,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      }
      res.status(200).json(payload)
    } catch (error) {
      next(error)
    }
  }
}
