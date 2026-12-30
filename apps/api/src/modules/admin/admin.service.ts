import type { PrismaClient } from '@prisma/client'
import type {
  AdminBranchSummaryDto,
  AdminMemberDetailDto,
  AdminOverviewDto,
  AdminOverviewTrendPointDto,
  AdminUpdateBranchInput,
  AdminUpdateMemberInput,
  AuditLogDto,
  MemberProfileDto,
  SiteSettingDto,
} from '@rally/shared'
import { normalizeEgyptianMobile } from '@rally/shared'
import { z } from 'zod'

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'
import { buildMemberTimeline } from '../crm/crm.service'
import { toSubscriptionDto } from '../memberships/memberships.service'
import { getCairoDateParts, cairoLocalToUtc } from '../trainers/trainers.service'

const SETTINGS_ALLOWLIST: Record<string, z.ZodTypeAny> = {
  pt_cancel_cutoff_hours: z.number().int().min(0).max(168),
  same_day_reentry_consumes_visit: z.boolean(),
  demo_mode_enabled: z.boolean(),
  provisional_claim_ttl_hours: z.number().int().min(1).max(720),
  club_hours_cairo: z.object({ open: z.string().min(4).max(10), close: z.string().min(4).max(10) }),
}

const REDACTED_KEYS = new Set([
  'token',
  'secret',
  'password',
  'hash',
  'tokenhash',
  'tokenencrypted',
  'checkouttokenhash',
  'apikey',
  'authorization',
])

function redactMetadata(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {}
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const lower = k.toLowerCase()
    if (
      REDACTED_KEYS.has(lower) ||
      lower.includes('secret') ||
      lower.includes('password') ||
      lower.includes('token')
    ) {
      out[k] = '[REDACTED]'
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = redactMetadata(v)
    } else {
      out[k] = v
    }
  }
  return out
}

function toMemberDto(m: {
  id: string
  authUserId: string | null
  memberNumber: string
  identityStatus: MemberProfileDto['identityStatus']
  emailNormalized: string
  emailVerifiedAt: Date | null
  fullName: string
  phoneNormalized: string | null
  avatarUrl: string | null
  homeBranchId: string | null
  trainingMode: MemberProfileDto['trainingMode']
  dateOfBirth: Date | null
  emergencyContact: string | null
  status: MemberProfileDto['status']
  marketingConsent: boolean
  createdAt: Date
  updatedAt: Date
}): MemberProfileDto {
  return {
    id: m.id,
    authUserId: m.authUserId,
    memberNumber: m.memberNumber,
    identityStatus: m.identityStatus,
    email: m.emailNormalized,
    emailVerifiedAt: m.emailVerifiedAt ? m.emailVerifiedAt.toISOString() : null,
    fullName: m.fullName,
    phone: m.phoneNormalized,
    avatarUrl: m.avatarUrl,
    homeBranchId: m.homeBranchId,
    trainingMode: m.trainingMode,
    dateOfBirth: m.dateOfBirth ? m.dateOfBirth.toISOString().slice(0, 10) : null,
    emergencyContact: m.emergencyContact,
    status: m.status,
    marketingConsent: m.marketingConsent,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  }
}

export async function getAdminOverview(
  prisma: PrismaClient,
  params?: { branchId?: string; now?: Date },
): Promise<AdminOverviewDto> {
  const now = params?.now ?? new Date()
  const branchId = params?.branchId
  const { dateStr } = getCairoDateParts(now)
  const todayStart = cairoLocalToUtc(dateStr, 0)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000)
  const sevenDaysAhead = new Date(now.getTime() + 7 * 86_400_000)

  const memberBranchWhere = branchId ? { homeBranchId: branchId } : {}
  const subBranchWhere = branchId ? { homeBranchId: branchId } : {}
  const branchWhere = branchId ? { branchId } : {}

  const [
    totalMembers,
    activeMembers,
    suspendedMembers,
    newMembers,
    activeSubs,
    pendingSubs,
    scheduledSubs,
    expiringSubs,
    expiredSubs,
    subsByPlanRaw,
    todayCheckIns,
    currentlyCheckedIn,
    upcomingPt,
    completedPt,
    cancelledPt,
    activeTrainers,
    openLeads,
    newLeads,
    followUpsDue,
    overdueFollowUps,
    convertedLeads,
    totalLeads,
    succeededPaymentsAgg,
    pendingVerificationCount,
    refundedAgg,
  ] = await Promise.all([
    prisma.memberProfile.count({ where: memberBranchWhere }),
    prisma.memberProfile.count({ where: { ...memberBranchWhere, status: 'ACTIVE' } }),
    prisma.memberProfile.count({ where: { ...memberBranchWhere, status: 'SUSPENDED' } }),
    prisma.memberProfile.count({
      where: { ...memberBranchWhere, createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.subscription.count({ where: { ...subBranchWhere, status: 'ACTIVE' } }),
    prisma.subscription.count({ where: { ...subBranchWhere, status: 'PENDING_PAYMENT' } }),
    prisma.subscription.count({ where: { ...subBranchWhere, status: 'SCHEDULED' } }),
    prisma.subscription.count({
      where: { ...subBranchWhere, status: 'ACTIVE', endsAt: { gte: now, lte: sevenDaysAhead } },
    }),
    prisma.subscription.count({ where: { ...subBranchWhere, status: 'EXPIRED' } }),
    prisma.subscription.groupBy({
      by: ['planId'],
      where: { ...subBranchWhere, status: 'ACTIVE' },
      _count: { _all: true },
    }),
    prisma.attendanceRecord.count({ where: { ...branchWhere, checkedInAt: { gte: todayStart } } }),
    prisma.attendanceRecord.count({ where: { ...branchWhere, checkedOutAt: null } }),
    prisma.ptSession.count({
      where: { ...branchWhere, status: { in: ['PENDING', 'CONFIRMED'] }, scheduledStart: { gte: now } },
    }),
    prisma.ptSession.count({ where: { ...branchWhere, status: 'COMPLETED' } }),
    prisma.ptSession.count({
      where: { ...branchWhere, status: { in: ['CANCELLED_FREE', 'CANCELLED_LATE'] } },
    }),
    prisma.trainerProfile.count({
      where: {
        status: 'ACTIVE',
        isBookable: true,
        ...(branchId ? { assignedBranchIds: { has: branchId } } : {}),
      },
    }),
    prisma.lead.count({
      where: {
        ...(branchId ? { interestedBranchId: branchId } : {}),
        status: { notIn: ['CONVERTED', 'LOST'] },
      },
    }),
    prisma.lead.count({
      where: {
        ...(branchId ? { interestedBranchId: branchId } : {}),
        status: 'NEW',
      },
    }),
    prisma.lead.count({
      where: {
        ...(branchId ? { interestedBranchId: branchId } : {}),
        status: { notIn: ['CONVERTED', 'LOST'] },
        nextFollowUpAt: { not: null },
      },
    }),
    prisma.lead.count({
      where: {
        ...(branchId ? { interestedBranchId: branchId } : {}),
        status: { notIn: ['CONVERTED', 'LOST'] },
        nextFollowUpAt: { lt: now },
      },
    }),
    prisma.lead.count({
      where: {
        ...(branchId ? { interestedBranchId: branchId } : {}),
        status: 'CONVERTED',
      },
    }),
    prisma.lead.count({
      where: branchId ? { interestedBranchId: branchId } : {},
    }),
    prisma.paymentTransaction.aggregate({
      where: {
        ...branchWhere,
        status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] },
      },
      _sum: { amountEgp: true },
    }),
    prisma.paymentTransaction.count({
      where: { ...branchWhere, status: 'PENDING_VERIFICATION' },
    }),
    prisma.refund.aggregate({
      where: {
        status: 'SUCCEEDED',
        ...(branchId ? { payment: { branchId } } : {}),
      },
      _sum: { amountEgp: true },
    }),
  ])

  const planIds = subsByPlanRaw.map((r) => r.planId)
  const plans =
    planIds.length > 0
      ? await prisma.membershipPlan.findMany({
          where: { id: { in: planIds } },
          select: { id: true, name: true },
        })
      : []
  const planNameMap = new Map(plans.map((p) => [p.id, p.name]))

  const grossRevenue = Number(succeededPaymentsAgg._sum.amountEgp ?? 0)
  const refundedTotal = Number(refundedAgg._sum.amountEgp ?? 0)
  const conversionRatePct = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0

  return {
    generatedAt: now.toISOString(),
    timezone: 'Africa/Cairo',
    members: {
      total: totalMembers,
      active: activeMembers,
      suspended: suspendedMembers,
      newLast30Days: newMembers,
    },
    subscriptions: {
      active: activeSubs,
      pendingPayment: pendingSubs,
      scheduled: scheduledSubs,
      expiringSoon: expiringSubs,
      expired: expiredSubs,
      byPlan: subsByPlanRaw.map((r) => ({
        planName: planNameMap.get(r.planId) ?? 'Plan',
        count: r._count._all,
      })),
    },
    attendance: {
      todayCheckIns,
      currentlyCheckedIn,
    },
    pt: {
      upcomingSessions: upcomingPt,
      completedSessions: completedPt,
      cancelledSessions: cancelledPt,
      activeTrainers,
    },
    crm: {
      openLeads,
      newLeads,
      followUpsDue,
      overdueFollowUps,
      conversionRatePct,
    },
    revenue: {
      recordedEgp: Math.max(0, grossRevenue - refundedTotal).toFixed(2),
      pendingVerificationCount,
      refundedEgp: refundedTotal.toFixed(2),
    },
  }
}

export async function getAdminOverviewTrends(
  prisma: PrismaClient,
  params?: { branchId?: string; days?: number; now?: Date },
): Promise<AdminOverviewTrendPointDto[]> {
  const now = params?.now ?? new Date()
  const days = Math.min(Math.max(params?.days ?? 14, 1), 30)
  const branchId = params?.branchId
  const { dateStr: todayCairo } = getCairoDateParts(now)
  const todayStart = cairoLocalToUtc(todayCairo, 0)
  const windowStart = new Date(todayStart.getTime() - (days - 1) * 86_400_000)

  const [attendanceRows, paymentRows, leadRows] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        checkedInAt: { gte: windowStart },
      },
      select: { checkedInAt: true },
    }),
    prisma.paymentTransaction.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] },
        paidAt: { gte: windowStart },
      },
      select: { paidAt: true, amountEgp: true },
    }),
    prisma.lead.findMany({
      where: {
        ...(branchId ? { interestedBranchId: branchId } : {}),
        createdAt: { gte: windowStart },
      },
      select: { createdAt: true },
    }),
  ])

  const buckets = new Map<string, { checkIns: number; revenue: number; newLeads: number }>()
  for (let i = 0; i < days; i += 1) {
    const d = new Date(windowStart.getTime() + i * 86_400_000 + 12 * 3_600_000)
    const { dateStr } = getCairoDateParts(d)
    buckets.set(dateStr, { checkIns: 0, revenue: 0, newLeads: 0 })
  }

  for (const a of attendanceRows) {
    const { dateStr } = getCairoDateParts(a.checkedInAt)
    const b = buckets.get(dateStr)
    if (b) b.checkIns += 1
  }
  for (const p of paymentRows) {
    if (!p.paidAt) continue
    const { dateStr } = getCairoDateParts(p.paidAt)
    const b = buckets.get(dateStr)
    if (b) b.revenue += Number(p.amountEgp)
  }
  for (const l of leadRows) {
    const { dateStr } = getCairoDateParts(l.createdAt)
    const b = buckets.get(dateStr)
    if (b) b.newLeads += 1
  }

  return [...buckets.entries()].map(([date, val]) => ({
    date,
    checkIns: val.checkIns,
    revenueEgp: val.revenue.toFixed(2),
    newLeads: val.newLeads,
  }))
}

export async function listAdminMembers(
  prisma: PrismaClient,
  filters: {
    q?: string
    status?: MemberProfileDto['status']
    branchId?: string
    limit?: number
  },
) {
  const q = filters.q?.trim()
  const maybePhone = q ? normalizeEgyptianMobile(q) : null
  const rows = await prisma.memberProfile.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.branchId ? { homeBranchId: filters.branchId } : {}),
      ...(q
        ? {
            OR: [
              { memberNumber: { contains: q, mode: 'insensitive' } },
              { fullName: { contains: q, mode: 'insensitive' } },
              { emailNormalized: { contains: q.toLowerCase(), mode: 'insensitive' } },
              ...(maybePhone ? [{ phoneNormalized: maybePhone }] : [{ phoneNormalized: { contains: q } }]),
            ],
          }
        : {}),
    },
    include: {
      homeBranch: { select: { name: true } },
      subscriptions: {
        where: { status: { in: ['ACTIVE', 'SCHEDULED', 'PENDING_PAYMENT'] } },
        take: 1,
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(filters.limit ?? 50, 1), 200),
  })

  return rows.map((m) => ({
    ...toMemberDto(m),
    homeBranchName: m.homeBranch?.name ?? null,
    latestSubscriptionStatus: m.subscriptions[0]?.status ?? null,
  }))
}

export async function getAdminMemberDetail(
  prisma: PrismaClient,
  memberId: string,
  auth: AuthContext,
): Promise<AdminMemberDetailDto> {
  const member = await prisma.memberProfile.findUnique({
    where: { id: memberId },
    include: { homeBranch: { select: { name: true } } },
  })
  if (!member) throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')

  const canReadPayments = auth.effectivePermissions.has('payments:read')

  const [subs, payments, attendance, ptPackages, assignments, timeline] = await Promise.all([
    prisma.subscription.findMany({
      where: { memberId },
      include: { visitBalance: true },
      orderBy: { createdAt: 'desc' },
    }),
    canReadPayments
      ? prisma.paymentTransaction.findMany({
          where: { memberId },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
    prisma.attendanceRecord.findMany({
      where: { memberId },
      include: {
        branch: { select: { name: true } },
        accessPoint: { select: { name: true } },
      },
      orderBy: { checkedInAt: 'desc' },
      take: 30,
    }),
    prisma.memberPtPackage.findMany({
      where: { memberId },
      include: {
        ptPlan: { select: { code: true, name: true } },
        assignedTrainer: { select: { displayName: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.trainerAssignment.findMany({
      where: { memberId },
      include: { trainer: { select: { displayName: true, slug: true } } },
      orderBy: { startedAt: 'desc' },
    }),
    buildMemberTimeline(prisma, memberId, auth),
  ])

  return {
    member: {
      ...toMemberDto(member),
      homeBranchName: member.homeBranch?.name ?? null,
    },
    subscriptions: subs.map(toSubscriptionDto),
    payments: payments.map((p) => ({
      id: p.id,
      reference: p.reference,
      purpose: p.purpose,
      subscriptionId: p.subscriptionId,
      addonPurchaseId: p.addonPurchaseId,
      ptPackageId: p.ptPackageId,
      orderId: p.orderId,
      memberId: p.memberId,
      branchId: p.branchId,
      provider: p.provider,
      method: p.method,
      amountEgp: p.amountEgp.toFixed(2),
      currency: p.currency,
      status: p.status,
      isSimulated: p.isSimulated,
      receiptStoragePath: p.receiptStoragePath,
      verifiedByStaffId: p.verifiedByStaffId,
      verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    })),
    attendance: attendance.map((a) => ({
      id: a.id,
      memberId: a.memberId,
      subscriptionId: a.subscriptionId,
      branchId: a.branchId,
      branchName: a.branch.name,
      accessPointId: a.accessPointId,
      accessPointName: a.accessPoint.name,
      credentialType: a.credentialType,
      checkedInAt: a.checkedInAt.toISOString(),
      checkedOutAt: a.checkedOutAt ? a.checkedOutAt.toISOString() : null,
      receptionStaffId: a.receptionStaffId,
      isCorrected: a.isCorrected,
      correctionNote: a.correctionNote,
    })),
    ptPackages: ptPackages.map((p) => ({
      id: p.id,
      memberId: p.memberId,
      ptPlanId: p.ptPlanId,
      planCode: p.ptPlan.code,
      planName: p.ptPlan.name,
      branchId: p.branchId,
      assignedTrainerId: p.assignedTrainerId,
      assignedTrainerName: p.assignedTrainer?.displayName ?? null,
      sessionsTotal: p.sessionsTotal,
      sessionsUsed: p.sessionsUsed,
      sessionsRemaining: p.sessionsRemaining,
      startsAt: p.startsAt ? p.startsAt.toISOString() : null,
      expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
      status: p.status,
    })),
    trainerAssignments: assignments.map((a) => ({
      id: a.id,
      memberId: a.memberId,
      trainerId: a.trainerId,
      trainerName: a.trainer.displayName,
      trainerSlug: a.trainer.slug,
      assignmentType: a.assignmentType,
      branchId: a.branchId,
      isActive: a.isActive,
      startedAt: a.startedAt.toISOString(),
      endedAt: a.endedAt ? a.endedAt.toISOString() : null,
      endedReason: a.endedReason,
    })),
    timeline,
  }
}

export async function adminUpdateMember(
  prisma: PrismaClient,
  memberId: string,
  input: AdminUpdateMemberInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<MemberProfileDto> {
  const existing = await prisma.memberProfile.findUnique({ where: { id: memberId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')

  const phoneNormalized =
    input.phone !== undefined ? (input.phone ? normalizeEgyptianMobile(input.phone) : null) : undefined

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.memberProfile.update({
      where: { id: memberId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(phoneNormalized !== undefined ? { phoneNormalized } : {}),
        ...(input.homeBranchId !== undefined ? { homeBranchId: input.homeBranchId } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.trainingMode !== undefined ? { trainingMode: input.trainingMode } : {}),
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'ADMIN_MEMBER_UPDATED',
      entityType: 'member_profiles',
      entityId: row.id,
      reason: input.reason ?? null,
      metadata: {
        fields: Object.keys(input),
        previousStatus: existing.status,
        nextStatus: row.status,
      },
      requestId: actor.requestId,
    })

    return row
  })

  return toMemberDto(updated)
}

export async function listAdminBranches(prisma: PrismaClient): Promise<AdminBranchSummaryDto[]> {
  const branches = await prisma.branch.findMany({ orderBy: { createdAt: 'asc' } })
  const { dateStr } = getCairoDateParts(new Date())
  const todayStart = cairoLocalToUtc(dateStr, 0)

  const summaries = await Promise.all(
    branches.map(async (b) => {
      const [activeMembersCount, activeStaffCount, todayCheckIns, activeSubscriptionsCount] =
        await Promise.all([
          prisma.memberProfile.count({ where: { homeBranchId: b.id, status: 'ACTIVE' } }),
          prisma.staffProfile.count({ where: { defaultBranchId: b.id, status: 'ACTIVE' } }),
          prisma.attendanceRecord.count({ where: { branchId: b.id, checkedInAt: { gte: todayStart } } }),
          prisma.subscription.count({ where: { homeBranchId: b.id, status: 'ACTIVE' } }),
        ])
      return {
        id: b.id,
        code: b.code,
        name: b.name,
        city: b.city,
        address: b.address,
        phone: b.phone,
        hours: (b.hoursJson as Record<string, string>) ?? {},
        amenities: Array.isArray(b.amenitiesJson) ? (b.amenitiesJson as string[]) : [],
        isActive: b.isActive,
        isDemo: b.isDemo,
        activeMembersCount,
        activeStaffCount,
        todayCheckIns,
        activeSubscriptionsCount,
      }
    }),
  )
  return summaries
}

export async function updateAdminBranch(
  prisma: PrismaClient,
  branchId: string,
  input: AdminUpdateBranchInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<AdminBranchSummaryDto> {
  const existing = await prisma.branch.findUnique({ where: { id: branchId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Operational branch not found.')

  await prisma.$transaction(async (tx) => {
    await tx.branch.update({
      where: { id: branchId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'BRANCH_UPDATED',
      entityType: 'branches',
      entityId: branchId,
      branchId,
      metadata: { fields: Object.keys(input) },
      requestId: actor.requestId,
    })
  })

  const all = await listAdminBranches(prisma)
  return all.find((b) => b.id === branchId)!
}

export async function listAdminSettings(prisma: PrismaClient): Promise<SiteSettingDto[]> {
  const rows = await prisma.siteSetting.findMany({ orderBy: { key: 'asc' } })
  return rows.map((r) => ({
    key: r.key,
    valueJson: r.valueJson,
    description: r.description,
    isPublic: r.isPublic,
    editable: Boolean(SETTINGS_ALLOWLIST[r.key]),
    updatedByActorId: r.updatedByActorId,
    updatedAt: r.updatedAt.toISOString(),
  }))
}

export async function updateAdminSetting(
  prisma: PrismaClient,
  key: string,
  valueJson: unknown,
  reason: string,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<SiteSettingDto> {
  const schema = SETTINGS_ALLOWLIST[key]
  if (!schema) {
    throw new AppError(
      403,
      'FORBIDDEN',
      `Setting "${key}" is protected and cannot be modified via the settings editor.`,
    )
  }

  const parsed = schema.safeParse(valueJson)
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', `Invalid value for setting "${key}".`)
  }

  const existing = await prisma.siteSetting.findUnique({ where: { key } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', `Setting "${key}" not found.`)

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.siteSetting.update({
      where: { key },
      data: {
        valueJson: parsed.data as never,
        updatedByActorId: actor.staffId ?? actor.authUserId,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'SITE_SETTING_UPDATED',
      entityType: 'site_settings',
      entityId: key,
      reason,
      metadata: {
        before: existing.valueJson as never,
        after: parsed.data as never,
      },
      requestId: actor.requestId,
    })

    return row
  })

  return {
    key: updated.key,
    valueJson: updated.valueJson,
    description: updated.description,
    isPublic: updated.isPublic,
    editable: true,
    updatedByActorId: updated.updatedByActorId,
    updatedAt: updated.updatedAt.toISOString(),
  }
}

export async function listAdminAuditLogs(
  prisma: PrismaClient,
  filters: {
    actorId?: string
    action?: string
    entityType?: string
    branchId?: string
    q?: string
    limit?: number
  },
): Promise<AuditLogDto[]> {
  const q = filters.q?.trim()
  const rows = await prisma.auditLog.findMany({
    where: {
      ...(filters.actorId ? { actorId: filters.actorId } : {}),
      ...(filters.action ? { action: { contains: filters.action, mode: 'insensitive' } } : {}),
      ...(filters.entityType ? { entityType: filters.entityType } : {}),
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
      ...(q
        ? {
            OR: [
              { action: { contains: q, mode: 'insensitive' } },
              { entityType: { contains: q, mode: 'insensitive' } },
              { entityId: { contains: q, mode: 'insensitive' } },
              { reason: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(filters.limit ?? 50, 1), 200),
  })

  return rows.map((r) => ({
    id: r.id,
    actorId: r.actorId,
    actorRole: r.actorRole,
    action: r.action,
    entityType: r.entityType,
    entityId: r.entityId,
    branchId: r.branchId,
    requestId: r.requestId,
    reason: r.reason,
    metadataJson: redactMetadata(r.metadataJson),
    createdAt: r.createdAt.toISOString(),
  }))
}
