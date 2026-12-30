import type { Request, Response } from 'express'
import type { ApiErrorResponse } from '@rally/shared'

export function notFoundHandler(req: Request, res: Response): void {
  const payload: ApiErrorResponse = {
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      ...(req.requestId ? { requestId: req.requestId } : {}),
    },
  }
  res.status(404).json(payload)
}
