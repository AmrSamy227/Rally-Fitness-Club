import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type { ApiResponse, PublicBranchDto } from '@rally/shared'
import { z } from 'zod'

import { listPublicActiveBranches } from './branches.service'

export const listBranchesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export function createBranchesController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit } = req.query as unknown as z.infer<typeof listBranchesQuerySchema>
      const { items, total } = await listPublicActiveBranches(prisma, { page, limit })
      const payload: ApiResponse<PublicBranchDto[]> = {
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
