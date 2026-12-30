import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type {
  AdminCreateSubscriptionInput,
  AdminSubscriptionStatusInput,
  AdminVisitAdjustmentInput,
  CoachingSelectionInput,
  SubscriptionChangePlanInput,
  SubscriptionCheckoutInput,
  SubscriptionRenewInput,
} from '@rally/shared'

import { extractBearerToken, type AuthContext } from '../../middleware/auth'
import { toVisitLedgerDto } from './access-engine.service'
import { runLifecycleSweep } from './lifecycle.service'
import {
  adminAdjustVisits,
  adminCreateSubscription,
  adminUpdateSubscriptionStatus,
  changeOwnPlan,
  checkoutSubscription,
  listAdminSubscriptions,
  listOwnSubscriptions,
  renewOwnSubscription,
  updateOwnCoachingPreferences,
} from './memberships.service'

export function createCheckoutController(
  prisma: PrismaClient,
  options: { demoModeEnabled: boolean; resolveOptionalAuth?: (token: string) => Promise<AuthContext | undefined> },
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      let auth = req.auth
      if (!auth && options.resolveOptionalAuth) {
        const token = extractBearerToken(req)
        if (token) auth = await options.resolveOptionalAuth(token)
      }
      const data = await checkoutSubscription(prisma, auth, req.body as SubscriptionCheckoutInput, {
        requestId: req.requestId,
        demoModeEnabled: options.demoModeEnabled,
      })
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createListOwnSubscriptionsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listOwnSubscriptions(prisma, req.auth!.member!.id)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createRenewOwnSubscriptionController(
  prisma: PrismaClient,
  demoModeEnabled: boolean,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await renewOwnSubscription(prisma, req.auth!, req.body as SubscriptionRenewInput, {
        requestId: req.requestId,
        demoModeEnabled,
      })
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createChangeOwnPlanController(prisma: PrismaClient, demoModeEnabled: boolean) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await changeOwnPlan(prisma, req.auth!, req.body as SubscriptionChangePlanInput, {
        requestId: req.requestId,
        demoModeEnabled,
      })
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateOwnCoachingController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updateOwnCoachingPreferences(
        prisma,
        req.auth!,
        req.auth!.member!.id,
        req.body as CoachingSelectionInput,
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

export function createListAdminSubscriptionsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined
      const memberId = typeof req.query.memberId === 'string' ? req.query.memberId : undefined
      const data = await listAdminSubscriptions(prisma, status, memberId)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminSubscriptionController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await adminCreateSubscription(
        prisma,
        req.auth!,
        req.body as AdminCreateSubscriptionInput,
        req.requestId,
      )
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminSubscriptionStatusController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await adminUpdateSubscriptionStatus(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as AdminSubscriptionStatusInput,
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

export function createAdminVisitLedgerController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rows = await prisma.visitLedger.findMany({
        where: { subscriptionId: req.params.id! },
        orderBy: { createdAt: 'desc' },
      })
      const data = rows.map(toVisitLedgerDto)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminVisitAdjustController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await adminAdjustVisits(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as AdminVisitAdjustmentInput,
        req.requestId,
      )
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminLifecycleSweepController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await runLifecycleSweep(prisma)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      })
    } catch (error) {
      next(error)
    }
  }
}
