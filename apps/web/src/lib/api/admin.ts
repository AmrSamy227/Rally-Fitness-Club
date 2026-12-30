import type {
  AdminBranchSummaryDto,
  AdminMemberDetailDto,
  AdminOverviewDto,
  AdminOverviewTrendPointDto,
  AuditLogDto,
  CrmActivityDto,
  LeadDto,
  MemberProfileDto,
  RoleWithPermissionsDto,
  SiteSettingDto,
  StaffProfileDto,
  SubscriptionDto,
} from '@rally/shared'

import { apiFetch } from './client'
import { getApiBaseUrl } from './config'

function resolveApiV1Base(): string | null {
  const raw = getApiBaseUrl()
  if (!raw) return null
  const clean = raw.replace(/\/+$/, '')
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`
}

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` }
}

export async function fetchAdminOverview(accessToken: string, branchId?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''
  const res = await apiFetch<AdminOverviewDto>(`/admin/overview${qs}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchAdminOverviewTrends(accessToken: string, days = 14, branchId?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const params = new URLSearchParams({ days: String(days) })
  if (branchId) params.set('branchId', branchId)
  const res = await apiFetch<AdminOverviewTrendPointDto[]>(
    `/admin/overview/trends?${params.toString()}`,
    { baseUrl, headers: authHeaders(accessToken) },
  )
  return res.data
}

export async function fetchAdminLeads(
  accessToken: string,
  filters?: { status?: string; source?: string; q?: string; overdueOnly?: boolean },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const params = new URLSearchParams()
  if (filters?.status) params.set('status', filters.status)
  if (filters?.source) params.set('source', filters.source)
  if (filters?.q) params.set('q', filters.q)
  if (filters?.overdueOnly) params.set('overdueOnly', 'true')
  const qs = params.toString()
  const res = await apiFetch<LeadDto[]>(`/admin/crm/leads${qs ? `?${qs}` : ''}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function createAdminLead(
  accessToken: string,
  payload: Record<string, unknown>,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<LeadDto>('/admin/crm/leads', {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function fetchAdminLeadDetail(accessToken: string, leadId: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<{ lead: LeadDto; activities: CrmActivityDto[] }>(
    `/admin/crm/leads/${leadId}`,
    { baseUrl, headers: authHeaders(accessToken) },
  )
  return res.data
}

export async function updateAdminLead(
  accessToken: string,
  leadId: string,
  payload: Record<string, unknown>,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<LeadDto>(`/admin/crm/leads/${leadId}`, {
    baseUrl,
    method: 'PATCH',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function assignAdminLead(
  accessToken: string,
  leadId: string,
  payload: { assignedStaffId: string | null; reason?: string },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<LeadDto>(`/admin/crm/leads/${leadId}/assign`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function addAdminLeadActivity(
  accessToken: string,
  leadId: string,
  payload: Record<string, unknown>,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<CrmActivityDto>(`/admin/crm/leads/${leadId}/activities`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function convertAdminLead(
  accessToken: string,
  leadId: string,
  payload: { homeBranchId?: string; notes?: string } = {},
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<{
    lead: LeadDto
    memberId: string
    memberNumber: string
    reusedExistingMember: boolean
  }>(`/admin/crm/leads/${leadId}/convert`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function fetchAdminMembers(
  accessToken: string,
  filters?: { q?: string; status?: string },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const params = new URLSearchParams()
  if (filters?.q) params.set('q', filters.q)
  if (filters?.status) params.set('status', filters.status)
  const qs = params.toString()
  const res = await apiFetch<
    Array<MemberProfileDto & { homeBranchName: string | null; latestSubscriptionStatus: string | null }>
  >(`/admin/members${qs ? `?${qs}` : ''}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchAdminMemberDetail(accessToken: string, memberId: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<AdminMemberDetailDto>(`/admin/members/${memberId}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function updateAdminMember(
  accessToken: string,
  memberId: string,
  payload: Record<string, unknown>,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<MemberProfileDto>(`/admin/members/${memberId}`, {
    baseUrl,
    method: 'PATCH',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function fetchAdminStaffList(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<StaffProfileDto[]>('/admin/staff', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchAdminRolesList(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<RoleWithPermissionsDto[]>('/admin/roles', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchAdminBranches(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<AdminBranchSummaryDto[]>('/admin/branches', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function updateAdminBranch(
  accessToken: string,
  branchId: string,
  payload: { name?: string; address?: string; phone?: string; isActive?: boolean },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<AdminBranchSummaryDto>(`/admin/branches/${branchId}`, {
    baseUrl,
    method: 'PATCH',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function fetchAdminSettings(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<SiteSettingDto[]>('/admin/settings', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function updateAdminSetting(
  accessToken: string,
  key: string,
  payload: { valueJson: unknown; reason: string },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<SiteSettingDto>(`/admin/settings/${encodeURIComponent(key)}`, {
    baseUrl,
    method: 'PATCH',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function fetchAdminAuditLogs(
  accessToken: string,
  filters?: { action?: string; entityType?: string; q?: string },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const params = new URLSearchParams()
  if (filters?.action) params.set('action', filters.action)
  if (filters?.entityType) params.set('entityType', filters.entityType)
  if (filters?.q) params.set('q', filters.q)
  const qs = params.toString()
  const res = await apiFetch<AuditLogDto[]>(`/admin/audit-logs${qs ? `?${qs}` : ''}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchAdminSubscriptions(accessToken: string, status?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  const res = await apiFetch<SubscriptionDto[]>(`/admin/subscriptions${qs}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function updateAdminSubscriptionStatus(
  accessToken: string,
  subscriptionId: string,
  payload: { action: 'SUSPEND' | 'REACTIVATE' | 'CANCEL' | 'EXTEND'; reason: string; extendDays?: number },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<SubscriptionDto>(`/admin/subscriptions/${subscriptionId}/status`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}
