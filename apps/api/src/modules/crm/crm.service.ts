import type { PrismaClient } from '@prisma/client'
import type {
  AssignLeadInput,
  ConvertLeadInput,
  CreateCrmActivityInput,
  CreateLeadInput,
  CrmActivityDto,
  LeadDto,
  NoteVisibility,
  TimelineEventDto,
  UpdateLeadInput,
} from '@rally/shared'
import { normalizeEgyptianMobile, normalizeEmail } from '@rally/shared'

import type { AuthContext } from '../../middleware/auth'
import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'

function getAllowedVisibilities(auth: AuthContext): NoteVisibility[] {
  const roles = new Set(auth.roles)
  if (roles.has('OWNER_SUPER_ADMIN') || roles.has('GYM_MANAGER') || roles.has('ADMIN') || roles.has('FINANCE')) {
    return ['ALL_STAFF', 'CRM_ADMIN', 'ADMIN_FINANCE']
  }
  if (roles.has('CRM_SALES')) {
    return ['ALL_STAFF', 'CRM_ADMIN']
  }
  return ['ALL_STAFF']
}

function toLeadDto(row: {
  id: string
  fullName: string
  emailNormalized: string | null
  phoneNormalized: string | null
  source: LeadDto['source']
  interestedBranchId: string | null
  interestedService: string | null
  assignedStaffId: string | null
  status: LeadDto['status']
  priority: LeadDto['priority']
  notes: string | null
  lostReason: string | null
  nextFollowUpAt: Date | null
  convertedMemberId: string | null
  convertedAt: Date | null
  createdAt: Date
  updatedAt: Date
  interestedBranch?: { name: string } | null
  assignedStaff?: { fullName: string } | null
}): LeadDto {
  return {
    id: row.id,
    fullName: row.fullName,
    emailNormalized: row.emailNormalized,
    phoneNormalized: row.phoneNormalized,
    source: row.source,
    interestedBranchId: row.interestedBranchId,
    ...(row.interestedBranch !== undefined ? { interestedBranchName: row.interestedBranch?.name ?? null } : {}),
    interestedService: row.interestedService,
    assignedStaffId: row.assignedStaffId,
    ...(row.assignedStaff !== undefined ? { assignedStaffName: row.assignedStaff?.fullName ?? null } : {}),
    status: row.status,
    priority: row.priority,
    notes: row.notes,
    lostReason: row.lostReason,
    nextFollowUpAt: row.nextFollowUpAt ? row.nextFollowUpAt.toISOString() : null,
    convertedMemberId: row.convertedMemberId,
    convertedAt: row.convertedAt ? row.convertedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function toActivityDto(row: {
  id: string
  leadId: string | null
  memberId: string | null
  branchId: string | null
  actorStaffId: string | null
  activityType: CrmActivityDto['activityType']
  visibility: CrmActivityDto['visibility']
  description: string
  outcome: string | null
  followUpAt: Date | null
  followUpCompletedAt: Date | null
  createdAt: Date
  actorStaff?: { fullName: string } | null
}): CrmActivityDto {
  return {
    id: row.id,
    leadId: row.leadId,
    memberId: row.memberId,
    branchId: row.branchId,
    actorStaffId: row.actorStaffId,
    ...(row.actorStaff !== undefined ? { actorStaffName: row.actorStaff?.fullName ?? null } : {}),
    activityType: row.activityType,
    visibility: row.visibility,
    description: row.description,
    outcome: row.outcome,
    followUpAt: row.followUpAt ? row.followUpAt.toISOString() : null,
    followUpCompletedAt: row.followUpCompletedAt ? row.followUpCompletedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function listLeads(
  prisma: PrismaClient,
  filters: {
    status?: LeadDto['status']
    source?: LeadDto['source']
    branchId?: string
    assignedStaffId?: string
    q?: string
    overdueOnly?: boolean
    limit?: number
  },
): Promise<LeadDto[]> {
  const q = filters.q?.trim()
  const now = new Date()
  const rows = await prisma.lead.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.source ? { source: filters.source } : {}),
      ...(filters.branchId ? { interestedBranchId: filters.branchId } : {}),
      ...(filters.assignedStaffId ? { assignedStaffId: filters.assignedStaffId } : {}),
      ...(filters.overdueOnly
        ? {
            status: { notIn: ['CONVERTED', 'LOST'] },
            nextFollowUpAt: { lt: now },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' } },
              { emailNormalized: { contains: q.toLowerCase(), mode: 'insensitive' } },
              { phoneNormalized: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      interestedBranch: { select: { name: true } },
      assignedStaff: { select: { fullName: true } },
    },
    orderBy: [{ createdAt: 'desc' }],
    take: Math.min(Math.max(filters.limit ?? 50, 1), 200),
  })
  return rows.map(toLeadDto)
}

export async function createLead(
  prisma: PrismaClient,
  input: CreateLeadInput,
  actor?: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<LeadDto> {
  const emailNormalized = input.email ? normalizeEmail(input.email) : null
  const phoneNormalized = input.phone ? normalizeEgyptianMobile(input.phone) : null

  if (input.interestedBranchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: input.interestedBranchId },
      select: { id: true },
    })
    if (!branch) throw new AppError(404, 'NOT_FOUND', 'Interested branch not found.')
  }

  const created = await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.create({
      data: {
        fullName: input.fullName,
        emailNormalized,
        phoneNormalized,
        source: input.source,
        interestedBranchId: input.interestedBranchId ?? null,
        interestedService: input.interestedService ?? null,
        assignedStaffId: input.assignedStaffId ?? null,
        priority: input.priority,
        notes: input.notes ?? null,
        nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null,
      },
      include: {
        interestedBranch: { select: { name: true } },
        assignedStaff: { select: { fullName: true } },
      },
    })

    if (actor) {
      await recordAuditLog(tx, {
        actorRole: 'STAFF',
        actorId: actor.staffId ?? actor.authUserId,
        action: 'CRM_LEAD_CREATED',
        entityType: 'leads',
        entityId: lead.id,
        branchId: lead.interestedBranchId,
        metadata: { source: lead.source, priority: lead.priority },
        requestId: actor.requestId,
      })
    }

    return lead
  })

  return toLeadDto(created)
}

export async function getLeadDetail(
  prisma: PrismaClient,
  leadId: string,
  auth: AuthContext,
): Promise<{ lead: LeadDto; activities: CrmActivityDto[] }> {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      interestedBranch: { select: { name: true } },
      assignedStaff: { select: { fullName: true } },
    },
  })
  if (!lead) throw new AppError(404, 'NOT_FOUND', 'Lead not found.')

  const allowedVisibilities = getAllowedVisibilities(auth)
  const activities = await prisma.crmActivity.findMany({
    where: {
      leadId,
      visibility: { in: allowedVisibilities },
    },
    include: {
      actorStaff: { select: { fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return {
    lead: toLeadDto(lead),
    activities: activities.map(toActivityDto),
  }
}

export async function updateLead(
  prisma: PrismaClient,
  leadId: string,
  input: UpdateLeadInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<LeadDto> {
  const existing = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Lead not found.')
  if (input.status === 'CONVERTED') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Use POST /admin/crm/leads/:id/convert to convert a lead.')
  }
  if (input.status === 'LOST' && !input.lostReason && !existing.lostReason) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Provide lostReason when marking a lead as LOST.')
  }

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.lead.update({
      where: { id: leadId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.email !== undefined
          ? { emailNormalized: input.email ? normalizeEmail(input.email) : null }
          : {}),
        ...(input.phone !== undefined
          ? { phoneNormalized: input.phone ? normalizeEgyptianMobile(input.phone) : null }
          : {}),
        ...(input.source !== undefined ? { source: input.source } : {}),
        ...(input.interestedBranchId !== undefined ? { interestedBranchId: input.interestedBranchId } : {}),
        ...(input.interestedService !== undefined ? { interestedService: input.interestedService } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.lostReason !== undefined ? { lostReason: input.lostReason } : {}),
        ...(input.nextFollowUpAt !== undefined
          ? { nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null }
          : {}),
      },
      include: {
        interestedBranch: { select: { name: true } },
        assignedStaff: { select: { fullName: true } },
      },
    })

    if (input.status && input.status !== existing.status) {
      await tx.crmActivity.create({
        data: {
          leadId,
          branchId: row.interestedBranchId,
          actorStaffId: actor.staffId,
          activityType: 'STATUS_CHANGE',
          visibility: 'ALL_STAFF',
          description: `Status changed from ${existing.status} to ${input.status}${input.lostReason ? ` (${input.lostReason})` : ''}`,
        },
      })
    }

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'CRM_LEAD_UPDATED',
      entityType: 'leads',
      entityId: row.id,
      branchId: row.interestedBranchId,
      metadata: { fields: Object.keys(input) },
      requestId: actor.requestId,
    })

    return row
  })

  return toLeadDto(updated)
}

export async function assignLead(
  prisma: PrismaClient,
  leadId: string,
  input: AssignLeadInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<LeadDto> {
  const existing = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Lead not found.')

  if (input.assignedStaffId) {
    const staff = await prisma.staffProfile.findUnique({
      where: { id: input.assignedStaffId },
      select: { id: true, status: true },
    })
    if (!staff || staff.status !== 'ACTIVE') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Target staff member must be ACTIVE.')
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.lead.update({
      where: { id: leadId },
      data: { assignedStaffId: input.assignedStaffId },
      include: {
        interestedBranch: { select: { name: true } },
        assignedStaff: { select: { fullName: true } },
      },
    })

    await tx.crmActivity.create({
      data: {
        leadId,
        branchId: row.interestedBranchId,
        actorStaffId: actor.staffId,
        activityType: 'ASSIGNMENT_CHANGE',
        visibility: 'ALL_STAFF',
        description: input.assignedStaffId
          ? `Assigned to ${row.assignedStaff?.fullName ?? input.assignedStaffId}`
          : 'Unassigned lead',
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'CRM_LEAD_ASSIGNED',
      entityType: 'leads',
      entityId: row.id,
      metadata: { assignedStaffId: input.assignedStaffId, reason: input.reason ?? null },
      requestId: actor.requestId,
    })

    return row
  })

  return toLeadDto(updated)
}

export async function addLeadActivity(
  prisma: PrismaClient,
  leadId: string,
  input: CreateCrmActivityInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<CrmActivityDto> {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) throw new AppError(404, 'NOT_FOUND', 'Lead not found.')

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.crmActivity.create({
      data: {
        leadId,
        memberId: lead.convertedMemberId,
        branchId: lead.interestedBranchId,
        actorStaffId: actor.staffId,
        activityType: input.activityType,
        visibility: input.visibility,
        description: input.description,
        outcome: input.outcome ?? null,
        followUpAt: input.followUpAt ? new Date(input.followUpAt) : null,
      },
      include: {
        actorStaff: { select: { fullName: true } },
      },
    })

    if (input.followUpAt) {
      await tx.lead.update({
        where: { id: leadId },
        data: {
          nextFollowUpAt: new Date(input.followUpAt),
          ...(lead.status === 'NEW' ? { status: 'FOLLOW_UP' } : {}),
        },
      })
    }

    return row
  })

  return toActivityDto(created)
}

export async function convertLeadToMember(
  prisma: PrismaClient,
  leadId: string,
  input: ConvertLeadInput,
  actor: { staffId: string | null; authUserId: string; requestId?: string },
): Promise<{ lead: LeadDto; memberId: string; memberNumber: string; reusedExistingMember: boolean }> {
  const now = new Date()

  const result = await prisma.$transaction(async (tx) => {
    const lockedLeads = await tx.$queryRaw<
      Array<{
        id: string
        full_name: string
        email_normalized: string | null
        phone_normalized: string | null
        interested_branch_id: string | null
        status: string
        converted_member_id: string | null
      }>
    >`
      SELECT id, full_name, email_normalized, phone_normalized, interested_branch_id, status::text, converted_member_id
      FROM public.leads
      WHERE id = ${leadId}::uuid
      FOR UPDATE
    `
    const lead = lockedLeads[0]
    if (!lead) throw new AppError(404, 'NOT_FOUND', 'Lead not found.')

    // Idempotent replay if already converted
    if (lead.status === 'CONVERTED' && lead.converted_member_id) {
      const existingMember = await tx.memberProfile.findUniqueOrThrow({
        where: { id: lead.converted_member_id },
      })
      const fullLead = await tx.lead.findUniqueOrThrow({
        where: { id: lead.id },
        include: {
          interestedBranch: { select: { name: true } },
          assignedStaff: { select: { fullName: true } },
        },
      })
      return {
        lead: toLeadDto(fullLead),
        memberId: existingMember.id,
        memberNumber: existingMember.memberNumber,
        reusedExistingMember: true,
      }
    }

    // Check existing member by normalized email or phone to prevent duplicates
    const orFilters: Array<{ emailNormalized?: string; phoneNormalized?: string }> = []
    if (lead.email_normalized) orFilters.push({ emailNormalized: lead.email_normalized })
    if (lead.phone_normalized) orFilters.push({ phoneNormalized: lead.phone_normalized })

    let member =
      orFilters.length > 0
        ? await tx.memberProfile.findFirst({ where: { OR: orFilters } })
        : null

    let reusedExistingMember = false
    if (member) {
      reusedExistingMember = true
    } else {
      const suffix = String(Math.floor(10000 + Math.random() * 89999))
      const memberNumber = `RLY-${now.getUTCFullYear()}-${suffix}`
      member = await tx.memberProfile.create({
        data: {
          memberNumber,
          identityStatus: 'PROVISIONAL',
          fullName: lead.full_name,
          emailNormalized: lead.email_normalized ?? `lead-${lead.id.slice(0, 8)}@provisional.rally.invalid`,
          phoneNormalized: lead.phone_normalized,
          homeBranchId: input.homeBranchId ?? lead.interested_branch_id ?? null,
          status: 'ACTIVE',
        },
      })
    }

    const updatedLead = await tx.lead.update({
      where: { id: lead.id },
      data: {
        status: 'CONVERTED',
        convertedMemberId: member.id,
        convertedByStaffId: actor.staffId,
        convertedAt: now,
      },
      include: {
        interestedBranch: { select: { name: true } },
        assignedStaff: { select: { fullName: true } },
      },
    })

    await tx.crmActivity.create({
      data: {
        leadId: lead.id,
        memberId: member.id,
        branchId: updatedLead.interestedBranchId,
        actorStaffId: actor.staffId,
        activityType: 'CONVERSION',
        visibility: 'ALL_STAFF',
        description: `Converted lead to member ${member.memberNumber}${reusedExistingMember ? ' (linked existing profile)' : ''}${input.notes ? `: ${input.notes}` : ''}`,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: actor.staffId ?? actor.authUserId,
      action: 'CRM_LEAD_CONVERTED',
      entityType: 'leads',
      entityId: lead.id,
      branchId: updatedLead.interestedBranchId,
      metadata: {
        memberId: member.id,
        memberNumber: member.memberNumber,
        reusedExistingMember,
      },
      requestId: actor.requestId,
    })

    return {
      lead: toLeadDto(updatedLead),
      memberId: member.id,
      memberNumber: member.memberNumber,
      reusedExistingMember,
    }
  })

  return result
}

export async function listCrmActivities(
  prisma: PrismaClient,
  auth: AuthContext,
  filters: { branchId?: string; limit?: number },
): Promise<CrmActivityDto[]> {
  const allowedVisibilities = getAllowedVisibilities(auth)
  const rows = await prisma.crmActivity.findMany({
    where: {
      visibility: { in: allowedVisibilities },
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
    },
    include: { actorStaff: { select: { fullName: true } } },
    orderBy: { createdAt: 'desc' },
    take: Math.min(Math.max(filters.limit ?? 50, 1), 200),
  })
  return rows.map(toActivityDto)
}

export async function listCrmFollowUps(
  prisma: PrismaClient,
  auth: AuthContext,
  filters: { branchId?: string },
): Promise<CrmActivityDto[]> {
  const allowedVisibilities = getAllowedVisibilities(auth)
  const rows = await prisma.crmActivity.findMany({
    where: {
      visibility: { in: allowedVisibilities },
      followUpAt: { not: null },
      followUpCompletedAt: null,
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
    },
    include: { actorStaff: { select: { fullName: true } } },
    orderBy: { followUpAt: 'asc' },
    take: 100,
  })
  return rows.map(toActivityDto)
}

export async function buildMemberTimeline(
  prisma: PrismaClient,
  memberId: string,
  auth: AuthContext,
): Promise<TimelineEventDto[]> {
  const allowedVisibilities = getAllowedVisibilities(auth)
  const canReadPayments = auth.effectivePermissions.has('payments:read')

  const [crmRows, subs, payments, attendance, ptSessions] = await Promise.all([
    prisma.crmActivity.findMany({
      where: {
        memberId,
        visibility: { in: allowedVisibilities },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.subscription.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    canReadPayments
      ? prisma.paymentTransaction.findMany({
          where: { memberId },
          orderBy: { createdAt: 'desc' },
          take: 20,
        })
      : Promise.resolve([]),
    prisma.attendanceRecord.findMany({
      where: { memberId },
      include: { branch: { select: { name: true } } },
      orderBy: { checkedInAt: 'desc' },
      take: 20,
    }),
    prisma.ptSession.findMany({
      where: { memberId },
      include: { trainer: { select: { displayName: true } } },
      orderBy: { scheduledStart: 'desc' },
      take: 20,
    }),
  ])

  const events: TimelineEventDto[] = [
    ...crmRows.map((c) => ({
      id: `crm-${c.id}`,
      category: 'CRM' as const,
      title: `CRM ${c.activityType}`,
      detail: c.description,
      occurredAt: c.createdAt.toISOString(),
      visibility: c.visibility,
    })),
    ...subs.map((s) => ({
      id: `sub-${s.id}`,
      category: 'SUBSCRIPTION' as const,
      title: `Subscription ${s.status}`,
      detail: `${s.planType} • EGP ${s.pricePaidEgp.toFixed(2)}`,
      occurredAt: s.createdAt.toISOString(),
    })),
    ...payments.map((p) => ({
      id: `pay-${p.id}`,
      category: 'PAYMENT' as const,
      title: `Payment ${p.status}`,
      detail: `${p.reference} • ${p.provider} • EGP ${p.amountEgp.toFixed(2)}`,
      occurredAt: p.createdAt.toISOString(),
    })),
    ...attendance.map((a) => ({
      id: `att-${a.id}`,
      category: 'ATTENDANCE' as const,
      title: `Check-In (${a.credentialType})`,
      detail: `${a.branch.name}${a.checkedOutAt ? ' • Checked out' : ' • Open session'}`,
      occurredAt: a.checkedInAt.toISOString(),
    })),
    ...ptSessions.map((pt) => ({
      id: `pt-${pt.id}`,
      category: 'PT' as const,
      title: `PT Session ${pt.status}`,
      detail: `Coach ${pt.trainer.displayName}`,
      occurredAt: pt.scheduledStart.toISOString(),
    })),
  ]

  events.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
  return events.slice(0, 60)
}
