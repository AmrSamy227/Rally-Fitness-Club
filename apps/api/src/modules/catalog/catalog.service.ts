import type {
  AddonCatalog,
  Benefit,
  MembershipPlan,
  MembershipPlanTerm,
  PlanEntitlement,
  PrismaClient,
  Promotion,
} from '@prisma/client'
import type {
  AddonCatalogDto,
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

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'
import { egpToPiasters, evaluatePromotionForPlan, piastersToEgp } from './pricing'

type PlanWithRelations = MembershipPlan & {
  terms: MembershipPlanTerm[]
  entitlements: Array<PlanEntitlement & { benefit: Benefit }>
}

export function toBenefitDto(b: Benefit): BenefitDto {
  return {
    id: b.id,
    code: b.code,
    name: b.name,
    groupName: b.groupName,
    description: b.description,
    requiresAmenity: b.requiresAmenity,
    isActive: b.isActive,
    sortOrder: b.sortOrder,
  }
}

export function toPlanTermDto(t: MembershipPlanTerm): MembershipPlanTermDto {
  return {
    id: t.id,
    planId: t.planId,
    termCode: t.termCode,
    label: t.label,
    billingPeriod: t.billingPeriod,
    durationDays: t.durationDays,
    includedVisits: t.includedVisits,
    priceEgp: t.priceEgp !== null ? piastersToEgp(egpToPiasters(t.priceEgp)) : null,
    promoPriceEgp: t.promoPriceEgp !== null ? piastersToEgp(egpToPiasters(t.promoPriceEgp)) : null,
    isActive: t.isActive,
    isPublic: t.isPublic,
    isDemo: t.isDemo,
    sortOrder: t.sortOrder,
  }
}

export function toMembershipPlanDto(p: PlanWithRelations): MembershipPlanDto {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    planType: p.planType,
    catalogStatus: p.catalogStatus,
    dailyValidityMode: p.dailyValidityMode,
    activationPolicy: p.activationPolicy,
    classEligibilityMode: p.classEligibilityMode,
    autoRenewAllowed: p.autoRenewAllowed,
    sameDayReentryAllowed: p.sameDayReentryAllowed,
    allowedBranchIds: p.allowedBranchIds,
    isFeatured: p.isFeatured,
    isPublic: p.isPublic,
    isActive: p.isActive,
    isDemo: p.isDemo,
    sortOrder: p.sortOrder,
    terms: p.terms.map(toPlanTermDto),
    entitlements: p.entitlements.map((e) => ({
      benefitId: e.benefitId,
      benefitCode: e.benefit.code,
      benefitName: e.benefit.name,
      groupName: e.benefit.groupName,
      isIncluded: e.isIncluded,
      valueLabel: e.valueLabel,
      quotaPerMonth: e.quotaPerMonth,
      requiresAmenity: e.benefit.requiresAmenity,
    })),
  }
}

export function toAddonDto(a: AddonCatalog): AddonCatalogDto {
  return {
    id: a.id,
    code: a.code,
    name: a.name,
    description: a.description,
    priceEgp: piastersToEgp(egpToPiasters(a.priceEgp)),
    perLabel: a.perLabel,
    requiresAmenity: a.requiresAmenity,
    isActive: a.isActive,
    isDemo: a.isDemo,
    sortOrder: a.sortOrder,
  }
}

export function toPromotionDto(p: Promotion): PromotionDto {
  return {
    id: p.id,
    code: p.code,
    category: p.category,
    title: p.title,
    badge: p.badge,
    summary: p.summary,
    terms: p.terms,
    discountLabel: p.discountLabel,
    scope: p.scope,
    discountType: p.discountType,
    discountValue: piastersToEgp(egpToPiasters(p.discountValue)),
    minPurchaseEgp: p.minPurchaseEgp !== null ? piastersToEgp(egpToPiasters(p.minPurchaseEgp)) : null,
    maxDiscountEgp: p.maxDiscountEgp !== null ? piastersToEgp(egpToPiasters(p.maxDiscountEgp)) : null,
    applicablePlanTypes: p.applicablePlanTypes as PlanType[],
    applicablePlanCodes: p.applicablePlanCodes,
    maxRedemptions: p.maxRedemptions,
    redemptionsCount: p.redemptionsCount,
    startsAt: p.startsAt.toISOString(),
    endsAt: p.endsAt.toISOString(),
    isActive: p.isActive,
    isDemo: p.isDemo,
  }
}

export async function listPublicMembershipPlans(
  prisma: PrismaClient,
  planType?: PlanType,
): Promise<MembershipPlanDto[]> {
  const rows = await prisma.membershipPlan.findMany({
    where: {
      isPublic: true,
      isActive: true,
      catalogStatus: 'ACTIVE',
      ...(planType ? { planType } : {}),
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      terms: {
        where: { isPublic: true, isActive: true, priceEgp: { not: null } },
        orderBy: { sortOrder: 'asc' },
      },
      entitlements: {
        include: { benefit: true },
        orderBy: { benefit: { sortOrder: 'asc' } },
      },
    },
  })
  return rows.filter((p) => p.terms.length > 0).map(toMembershipPlanDto)
}

export async function listAllAdminMembershipPlans(prisma: PrismaClient): Promise<MembershipPlanDto[]> {
  const rows = await prisma.membershipPlan.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      terms: { orderBy: { sortOrder: 'asc' } },
      entitlements: {
        include: { benefit: true },
        orderBy: { benefit: { sortOrder: 'asc' } },
      },
    },
  })
  return rows.map(toMembershipPlanDto)
}

export async function listPublicAddons(prisma: PrismaClient): Promise<AddonCatalogDto[]> {
  const rows = await prisma.addonCatalog.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  })
  return rows.map(toAddonDto)
}

export async function listBenefits(prisma: PrismaClient): Promise<BenefitDto[]> {
  const rows = await prisma.benefit.findMany({
    orderBy: { sortOrder: 'asc' },
  })
  return rows.map(toBenefitDto)
}

export async function createBenefit(
  prisma: PrismaClient,
  auth: AuthContext,
  input: CreateBenefitInput,
  requestId?: string,
): Promise<BenefitDto> {
  const created = await prisma.benefit.create({ data: input })
  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:benefit_created',
    entityType: 'benefits',
    entityId: created.id,
    requestId,
    metadata: { code: created.code },
  })
  return toBenefitDto(created)
}

export async function updateBenefit(
  prisma: PrismaClient,
  auth: AuthContext,
  id: string,
  input: UpdateBenefitInput,
  requestId?: string,
): Promise<BenefitDto> {
  const existing = await prisma.benefit.findUnique({ where: { id } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Benefit not found.')
  const updated = await prisma.benefit.update({ where: { id }, data: input })
  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:benefit_updated',
    entityType: 'benefits',
    entityId: updated.id,
    requestId,
  })
  return toBenefitDto(updated)
}

export async function createMembershipPlan(
  prisma: PrismaClient,
  auth: AuthContext,
  input: CreateMembershipPlanInput,
  requestId?: string,
): Promise<MembershipPlanDto> {
  if (input.isActive && input.catalogStatus !== 'ACTIVE') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Set catalogStatus to ACTIVE before activating a plan.')
  }
  const created = await prisma.membershipPlan.create({
    data: {
      ...input,
      dailyValidityMode: input.dailyValidityMode ?? (input.planType === 'DAILY_PASS' ? 'BUSINESS_DAY' : null),
      autoRenewAllowed:
        input.planType === 'DAILY_PASS' || input.planType === 'WEEKLY_PASS'
          ? false
          : input.autoRenewAllowed,
    },
    include: {
      terms: true,
      entitlements: { include: { benefit: true } },
    },
  })
  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:plan_created',
    entityType: 'membership_plans',
    entityId: created.id,
    requestId,
    metadata: { code: created.code, planType: created.planType, catalogStatus: created.catalogStatus },
  })
  return toMembershipPlanDto(created)
}

export async function updateMembershipPlan(
  prisma: PrismaClient,
  auth: AuthContext,
  id: string,
  input: UpdateMembershipPlanInput,
  requestId?: string,
): Promise<MembershipPlanDto> {
  const existing = await prisma.membershipPlan.findUnique({
    where: { id },
    include: { terms: true },
  })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Membership plan not found.')

  const nextStatus = input.catalogStatus ?? existing.catalogStatus
  const nextActive = input.isActive ?? existing.isActive

  if (nextActive && nextStatus === 'ACTIVE') {
    const hasPricedActiveTerm = existing.terms.some((t) => t.isActive && t.priceEgp !== null)
    if (!hasPricedActiveTerm) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Cannot activate a plan without at least one active priced term.',
      )
    }
  }

  const updated = await prisma.membershipPlan.update({
    where: { id },
    data: {
      ...input,
      ...(existing.planType === 'DAILY_PASS' || existing.planType === 'WEEKLY_PASS'
        ? { autoRenewAllowed: false }
        : {}),
    },
    include: {
      terms: { orderBy: { sortOrder: 'asc' } },
      entitlements: {
        include: { benefit: true },
        orderBy: { benefit: { sortOrder: 'asc' } },
      },
    },
  })

  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:plan_updated',
    entityType: 'membership_plans',
    entityId: updated.id,
    requestId,
    metadata: { code: updated.code, catalogStatus: updated.catalogStatus, isActive: updated.isActive },
  })

  return toMembershipPlanDto(updated)
}

export async function createPlanTerm(
  prisma: PrismaClient,
  auth: AuthContext,
  planId: string,
  input: CreatePlanTermInput,
  requestId?: string,
): Promise<MembershipPlanTermDto> {
  const plan = await prisma.membershipPlan.findUnique({ where: { id: planId } })
  if (!plan) throw new AppError(404, 'NOT_FOUND', 'Membership plan not found.')

  if (input.isActive && (input.priceEgp === null || input.priceEgp === undefined)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Set a valid priceEgp before activating a term.')
  }
  if (plan.planType === 'VISIT_BASED' && !input.includedVisits) {
    throw new AppError(400, 'VALIDATION_ERROR', 'VISIT_BASED terms require includedVisits > 0.')
  }

  const created = await prisma.membershipPlanTerm.create({
    data: {
      planId,
      ...input,
    },
  })

  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:term_created',
    entityType: 'membership_plan_terms',
    entityId: created.id,
    requestId,
    metadata: { planCode: plan.code, termCode: created.termCode },
  })

  return toPlanTermDto(created)
}

export async function updatePlanTerm(
  prisma: PrismaClient,
  auth: AuthContext,
  planId: string,
  termId: string,
  input: UpdatePlanTermInput,
  requestId?: string,
): Promise<MembershipPlanTermDto> {
  const existing = await prisma.membershipPlanTerm.findFirst({ where: { id: termId, planId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Membership plan term not found.')

  const nextActive = input.isActive ?? existing.isActive
  const nextPrice = input.priceEgp !== undefined ? input.priceEgp : existing.priceEgp
  if (nextActive && nextPrice === null) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Set a valid priceEgp before activating a term.')
  }

  const updated = await prisma.membershipPlanTerm.update({
    where: { id: termId },
    data: input,
  })

  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:term_updated',
    entityType: 'membership_plan_terms',
    entityId: updated.id,
    requestId,
    metadata: { termCode: updated.termCode, priceEgp: updated.priceEgp?.toString() ?? null },
  })

  return toPlanTermDto(updated)
}

export async function listActivePromotions(prisma: PrismaClient): Promise<PromotionDto[]> {
  const now = new Date()
  const rows = await prisma.promotion.findMany({
    where: {
      isActive: true,
      startsAt: { lte: now },
      endsAt: { gte: now },
    },
    orderBy: { createdAt: 'asc' },
  })
  return rows.map(toPromotionDto)
}

export async function listAllPromotions(prisma: PrismaClient): Promise<PromotionDto[]> {
  const rows = await prisma.promotion.findMany({ orderBy: { createdAt: 'desc' } })
  return rows.map(toPromotionDto)
}

export async function createPromotion(
  prisma: PrismaClient,
  auth: AuthContext,
  input: CreatePromotionInput,
  requestId?: string,
): Promise<PromotionDto> {
  if (
    input.discountType === 'BONUS_MONTHS' &&
    input.applicablePlanTypes.some((t) => t !== 'TIME_BASED')
  ) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'BONUS_MONTHS promotions may only apply to TIME_BASED memberships.',
    )
  }
  const created = await prisma.promotion.create({
    data: {
      ...input,
      code: input.code.toUpperCase(),
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
    },
  })
  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:promotion_created',
    entityType: 'promotions',
    entityId: created.id,
    requestId,
    metadata: { code: created.code, discountType: created.discountType },
  })
  return toPromotionDto(created)
}

export async function updatePromotion(
  prisma: PrismaClient,
  auth: AuthContext,
  id: string,
  input: UpdatePromotionInput,
  requestId?: string,
): Promise<PromotionDto> {
  const existing = await prisma.promotion.findUnique({ where: { id } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Promotion not found.')
  const nextType = input.discountType ?? existing.discountType
  const nextTypes = input.applicablePlanTypes ?? existing.applicablePlanTypes
  if (nextType === 'BONUS_MONTHS' && nextTypes.some((t) => t !== 'TIME_BASED')) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'BONUS_MONTHS promotions may only apply to TIME_BASED memberships.',
    )
  }
  const updated = await prisma.promotion.update({
    where: { id },
    data: {
      ...input,
      ...(input.startsAt ? { startsAt: new Date(input.startsAt) } : {}),
      ...(input.endsAt ? { endsAt: new Date(input.endsAt) } : {}),
    },
  })
  await recordAuditLog(prisma, {
    actorId: auth.authUserId,
    actorRole: auth.roles.join(','),
    action: 'catalog:promotion_updated',
    entityType: 'promotions',
    entityId: updated.id,
    requestId,
  })
  return toPromotionDto(updated)
}

export async function validatePromotionCode(
  prisma: PrismaClient,
  input: ValidatePromotionInput,
): Promise<PromotionValidationResultDto> {
  const plan = await prisma.membershipPlan.findUnique({
    where: { code: input.planCode },
    include: {
      terms: { where: { termCode: input.termCode } },
    },
  })
  const term = plan?.terms[0]
  if (!plan || !term || !plan.isActive || plan.catalogStatus !== 'ACTIVE' || !term.isActive || term.priceEgp === null) {
    throw new AppError(404, 'NOT_FOUND', 'Selected active plan/term was not found.')
  }

  const basePrice = term.promoPriceEgp ?? term.priceEgp
  const basePiasters = egpToPiasters(basePrice)

  const promo = await prisma.promotion.findUnique({
    where: { code: input.code.trim().toUpperCase() },
  })
  if (!promo) {
    return {
      valid: false,
      promotion: null,
      discountEgp: '0.00',
      bonusDays: 0,
      finalAmountEgp: piastersToEgp(basePiasters),
      reason: 'Promotion code was not found.',
    }
  }

  const evalResult = evaluatePromotionForPlan({
    promotion: promo,
    planCode: plan.code,
    planType: plan.planType,
    baseAmountPiasters: basePiasters,
  })

  if (!evalResult.valid) {
    return {
      valid: false,
      promotion: toPromotionDto(promo),
      discountEgp: '0.00',
      bonusDays: 0,
      finalAmountEgp: piastersToEgp(basePiasters),
      reason: evalResult.reason,
    }
  }

  return {
    valid: true,
    promotion: toPromotionDto(promo),
    discountEgp: piastersToEgp(evalResult.discountPiasters),
    bonusDays: evalResult.bonusDays,
    finalAmountEgp: piastersToEgp(evalResult.finalPiasters),
    reason: null,
  }
}
