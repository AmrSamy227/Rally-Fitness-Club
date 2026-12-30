import { randomUUID } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId?: string
    }
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header('x-request-id')
  const safeIncoming = incoming && /^[a-zA-Z0-9._-]{1,128}$/.test(incoming) ? incoming : null
  const id = safeIncoming ?? `req_${randomUUID().replace(/-/g, '')}`
  req.requestId = id
  res.setHeader('X-Request-Id', id)
  next()
}
