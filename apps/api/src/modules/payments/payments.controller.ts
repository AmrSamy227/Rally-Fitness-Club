import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type {
  MockCompletePaymentInput,
  RefundPaymentInput,
  UploadReceiptInput,
  VerifyManualPaymentInput,
} from '@rally/shared'

import { extractBearerToken, type AuthContext } from '../../middleware/auth'
import {
  completeMockPayment,
  getPaymentStatusReadOnly,
  handleProviderWebhook,
  listAdminPayments,
  listOwnPayments,
  refundPayment,
  uploadManualReceipt,
  verifyManualPayment,
  type PaymentsRuntimeConfig,
} from './payments.service'

async function resolveOptionalAuth(
  req: Request,
  resolver?: (token: string) => Promise<AuthContext | undefined>,
): Promise<AuthContext | undefined> {
  if (req.auth) return req.auth
  if (!resolver) return undefined
  const token = extractBearerToken(req)
  if (!token) return undefined
  return resolver(token)
}

export function createListOwnPaymentsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listOwnPayments(prisma, req.auth!.member!.id)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createPaymentStatusController(
  prisma: PrismaClient,
  optionalAuthResolver?: (token: string) => Promise<AuthContext | undefined>,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = await resolveOptionalAuth(req, optionalAuthResolver)
      const checkoutToken = req.header('x-checkout-token')?.trim() || undefined
      const data = await getPaymentStatusReadOnly(prisma, req.params.id!, auth, checkoutToken)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createMockCompletePaymentController(
  prisma: PrismaClient,
  config: PaymentsRuntimeConfig,
  optionalAuthResolver?: (token: string) => Promise<AuthContext | undefined>,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = await resolveOptionalAuth(req, optionalAuthResolver)
      const checkoutToken = req.header('x-checkout-token')?.trim() || undefined
      const data = await completeMockPayment(
        prisma,
        req.params.id!,
        req.body as MockCompletePaymentInput,
        auth,
        checkoutToken,
        config,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createUploadReceiptController(
  prisma: PrismaClient,
  optionalAuthResolver?: (token: string) => Promise<AuthContext | undefined>,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = await resolveOptionalAuth(req, optionalAuthResolver)
      const checkoutToken = req.header('x-checkout-token')?.trim() || undefined
      const data = await uploadManualReceipt(
        prisma,
        req.params.id!,
        req.body as UploadReceiptInput,
        auth,
        checkoutToken,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createWebhookController(prisma: PrismaClient, config: PaymentsRuntimeConfig) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}), 'utf8')
      const result = await handleProviderWebhook(
        prisma,
        req.params.provider!,
        rawBody,
        req.headers,
        config,
        req.requestId,
      )
      res.status(200).json({
        data: result,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createListAdminPaymentsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const isSimulated =
        req.query.isSimulated === 'true'
          ? true
          : req.query.isSimulated === 'false'
            ? false
            : undefined
      const data = await listAdminPayments(prisma, {
        purpose: typeof req.query.purpose === 'string' ? req.query.purpose : undefined,
        provider: typeof req.query.provider === 'string' ? req.query.provider : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        branchId: typeof req.query.branchId === 'string' ? req.query.branchId : undefined,
        isSimulated,
      })
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createVerifyManualPaymentController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await verifyManualPayment(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as VerifyManualPaymentInput,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createRefundPaymentController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await refundPayment(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as RefundPaymentInput,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}
