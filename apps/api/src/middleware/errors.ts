import type { NextFunction, Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import type { ApiErrorResponse, ErrorCode } from '@rally/shared'
import type { Logger } from 'pino'

export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: ErrorCode
  public readonly details?: Record<string, unknown>

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export function createErrorHandler(logger: Logger, isProduction: boolean) {
  return (error: unknown, req: Request, res: Response, _next: NextFunction): void => {
    const requestId = req.requestId

    if (error instanceof AppError) {
      const payload: ApiErrorResponse = {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
          ...(requestId ? { requestId } : {}),
        },
      }
      res.status(error.statusCode).json(payload)
      return
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        res.status(409).json({
          error: {
            code: 'CONFLICT',
            message: 'A record with the same unique identifier already exists.',
            ...(requestId ? { requestId } : {}),
          },
        } satisfies ApiErrorResponse)
        return
      }
      if (error.code === 'P2025') {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'The requested record was not found.',
            ...(requestId ? { requestId } : {}),
          },
        } satisfies ApiErrorResponse)
        return
      }
    }

    if (error instanceof SyntaxError && 'body' in error) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Malformed JSON request body.',
          ...(requestId ? { requestId } : {}),
        },
      } satisfies ApiErrorResponse)
      return
    }

    logger.error({ err: error, requestId }, 'Unhandled API error')

    const payload: ApiErrorResponse = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred.',
        ...(!isProduction && error instanceof Error && error.stack ? { details: { stack: error.stack } } : {}),
        ...(requestId ? { requestId } : {}),
      },
    }
    res.status(500).json(payload)
  }
}
