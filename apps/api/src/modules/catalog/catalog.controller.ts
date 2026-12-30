import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type {
  AddonCatalogDto,
  ApiResponse,
  BenefitDto,
  CreateBenefitInput,
  CreateMembershipPlanInput,
  CreatePlanTermInput,
  CreatePromotionInput,
  MembershipPlanDto,
  MembershipPlanTermDto,
  PlanType,
  PromotionDto,
  PromotionValidationResultDto,
  UpdateBenefitInput,
  UpdateMembershipPlanInput,
  UpdatePlanTermInput,
  UpdatePromotionInput,
  ValidatePromotionInput,
} from '@rally/shared'

import {
  createBenefit,
  createMembershipPlan,
  createPlanTerm,
  createPromotion,
  listActivePromotions,
  listAllAdminMembershipPlans,
  listAllPromotions,
  listBenefits,
  listPublicAddons,
  listPublicMembershipPlans,
  updateBenefit,
  updateMembershipPlan,
  updatePlanTerm,
  updatePromotion,
  validatePromotionCode,
} from './catalog.service'

export function createListPublicPlansController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const planType = req.query.planType as PlanType | undefined
      const data = await listPublicMembershipPlans(prisma, planType)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MembershipPlanDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createListPublicAddonsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listPublicAddons(prisma)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<AddonCatalogDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createListActivePromotionsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listActivePromotions(prisma)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<PromotionDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createValidatePromotionController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await validatePromotionCode(prisma, req.body as ValidatePromotionInput)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<PromotionValidationResultDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createListBenefitsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listBenefits(prisma)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<BenefitDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createBenefitController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await createBenefit(prisma, req.auth!, req.body as CreateBenefitInput, req.requestId)
      res.status(201).json({ data, meta: { ...(req.requestId ? { requestId: req.requestId } : {}) } })
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateBenefitController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updateBenefit(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as UpdateBenefitInput,
        req.requestId,
      )
      res.status(200).json({ data, meta: { ...(req.requestId ? { requestId: req.requestId } : {}) } })
    } catch (error) {
      next(error)
    }
  }
}

export function createListAdminPlansController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listAllAdminMembershipPlans(prisma)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MembershipPlanDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminPlanController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await createMembershipPlan(
        prisma,
        req.auth!,
        req.body as CreateMembershipPlanInput,
        req.requestId,
      )
      res.status(201).json({ data, meta: { ...(req.requestId ? { requestId: req.requestId } : {}) } })
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateAdminPlanController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updateMembershipPlan(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as UpdateMembershipPlanInput,
        req.requestId,
      )
      res.status(200).json({ data, meta: { ...(req.requestId ? { requestId: req.requestId } : {}) } })
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminPlanTermController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await createPlanTerm(
        prisma,
        req.auth!,
        req.params.planId!,
        req.body as CreatePlanTermInput,
        req.requestId,
      )
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MembershipPlanTermDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateAdminPlanTermController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updatePlanTerm(
        prisma,
        req.auth!,
        req.params.planId!,
        req.params.termId!,
        req.body as UpdatePlanTermInput,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MembershipPlanTermDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createListAdminPromotionsController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listAllPromotions(prisma)
      res.status(200).json({
        data,
        meta: { total: data.length, ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<PromotionDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createAdminPromotionController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await createPromotion(
        prisma,
        req.auth!,
        req.body as CreatePromotionInput,
        req.requestId,
      )
      res.status(201).json({ data, meta: { ...(req.requestId ? { requestId: req.requestId } : {}) } })
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateAdminPromotionController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updatePromotion(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as UpdatePromotionInput,
        req.requestId,
      )
      res.status(200).json({ data, meta: { ...(req.requestId ? { requestId: req.requestId } : {}) } })
    } catch (error) {
      next(error)
    }
  }
}
