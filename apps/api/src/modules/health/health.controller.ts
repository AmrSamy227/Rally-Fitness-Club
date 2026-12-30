import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type { ApiResponse, HealthDto } from '@rally/shared'

import { getHealthStatus } from './health.service'

export function createHealthController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const health = await getHealthStatus(prisma)
      const statusCode = health.database.status === 'up' ? 200 : 503
      const payload: ApiResponse<HealthDto> = {
        data: health,
        meta: {
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      }
      res.status(statusCode).json(payload)
    } catch (error) {
      next(error)
    }
  }
}
