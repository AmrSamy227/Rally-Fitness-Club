import type { NextFunction, Request, Response } from 'express'
import type { PrismaClient } from '@prisma/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  ApiResponse,
  CreateStaffInput,
  RoleWithPermissionsDto,
  StaffProfileDto,
  UpdateStaffInput,
} from '@rally/shared'

import {
  createStaffProfile,
  listRolesWithPermissions,
  listStaffProfiles,
  updateStaffProfile,
} from './staff.service'

export function createListRolesController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listRolesWithPermissions(prisma)
      res.status(200).json({
        data,
        meta: {
          total: data.length,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      } satisfies ApiResponse<RoleWithPermissionsDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createListStaffController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await listStaffProfiles(prisma)
      res.status(200).json({
        data,
        meta: {
          total: data.length,
          ...(req.requestId ? { requestId: req.requestId } : {}),
        },
      } satisfies ApiResponse<StaffProfileDto[]>)
    } catch (error) {
      next(error)
    }
  }
}

export function createStaffController(prisma: PrismaClient) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await createStaffProfile(
        prisma,
        req.auth!,
        req.body as CreateStaffInput,
        req.requestId,
      )
      res.status(201).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<StaffProfileDto>)
    } catch (error) {
      next(error)
    }
  }
}

export function createUpdateStaffController(
  prisma: PrismaClient,
  supabaseAdmin?: SupabaseClient | null,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await updateStaffProfile(
        prisma,
        req.auth!,
        req.params.id!,
        req.body as UpdateStaffInput,
        { requestId: req.requestId, supabaseAdmin },
      )
      res.status(200).json({
        data,
        meta: { ...(req.requestId ? { requestId: req.requestId } : {}) },
      } satisfies ApiResponse<StaffProfileDto>)
    } catch (error) {
      next(error)
    }
  }
}
