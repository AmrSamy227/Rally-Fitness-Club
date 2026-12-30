import type { NextFunction, Request, Response } from 'express'

import { AppError } from './errors'

type SchemaIssueLike = {
  path: Array<string | number>
  message: string
}

type ParseableSchema = {
  parse: (input: unknown) => unknown
}

function isZodErrorLike(error: unknown): error is { name: string; issues: SchemaIssueLike[] } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'issues' in error &&
    Array.isArray((error as { issues?: unknown }).issues) &&
    (error as { name?: unknown }).name === 'ZodError'
  )
}

type ValidationSchemas = {
  body?: ParseableSchema
  query?: ParseableSchema
  params?: ParseableSchema
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as Request['params']
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as Request['query']
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body)
      }
      next()
    } catch (error) {
      if (isZodErrorLike(error)) {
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
