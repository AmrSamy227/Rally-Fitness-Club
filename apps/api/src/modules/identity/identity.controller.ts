import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type {
  ApiResponse,
  AuthMeDto,
  ClaimProvisionalInput,
  MemberProfileDto,
  OnboardingCompleteInput,
  ProvisionalGuestInput,
  ProvisionalGuestResultDto,
  UpdateOwnMemberProfileInput,
} from '@rally/shared'

import {
  claimProvisionalProfile,
  completeOnboarding,
  getAuthMe,
  getOwnMemberProfile,
  resolveOrCreateProvisionalGuest,
  updateOwnMemberProfile,
} from './identity.service'

export function createAuthMeController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await getAuthMe(prisma, req.auth!)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<AuthMeDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createProvisionalGuestController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await resolveOrCreateProvisionalGuest(
        prisma,
        req.body as ProvisionalGuestInput,
        req.requestId,
      )
      res.status(data.reusedExisting ? 200 : 201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<ProvisionalGuestResultDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createClaimProvisionalController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = (req.body ?? {}) as ClaimProvisionalInput
      const data = await claimProvisionalProfile(prisma, req.auth!, body.email, req.requestId)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MemberProfileDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createOnboardingCompleteController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await completeOnboarding(
        prisma,
        req.auth!,
        req.body as OnboardingCompleteInput,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MemberProfileDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createGetOwnMemberController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await getOwnMemberProfile(prisma, req.auth!.member!.id)
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MemberProfileDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateOwnMemberController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updateOwnMemberProfile(
        prisma,
        req.auth!,
        req.auth!.member!.id,
        req.body as UpdateOwnMemberProfileInput,
        req.requestId,
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<MemberProfileDto>)
    } catch (error) {
      next(error)
    }
  }
}
