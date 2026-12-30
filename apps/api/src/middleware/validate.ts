import type { NextFunction, Request, Response } from 'express'
import { type ZodTypeAny, ZodError } from 'zod'

import { AppError } from './errors'

type ValidationSchemas = {
  body?: ZodTypeAny
  query?: ZodTypeAny
  params?: ZodTypeAny
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params)
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query)
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body)
      }
      next()
    } catch (error) {
      if (error instanceof ZodError) {
        const issues = error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
        next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request input.', { issues }))
        return
      }
      next(error)
    }
  }
}
