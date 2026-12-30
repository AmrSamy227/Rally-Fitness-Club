import type {
  AccessLogDto,
  AccessPointDto,
  AttendanceRecordDto,
  CheckInResultDto,
  DigitalCardDto,
  ReceptionLookupItemDto,
} from '@rally/shared'

import { apiFetch } from './client'
import { getApiBaseUrl } from './config'
import { makeIdempotencyKey } from './memberships'

function resolveApiV1Base(): string | null {
  const raw = getApiBaseUrl()
  if (!raw) return null
  const clean = raw.replace(/\/+$/, '')
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`
}

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` }
}

export async function fetchOwnCard(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<DigitalCardDto>('/cards/me', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function rotateOwnCard(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<DigitalCardDto>('/cards/me/rotate', {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchOwnAttendance(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<AttendanceRecordDto[]>('/attendance/me', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchReceptionAccessPoints(accessToken: string, branchId?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''
  const res = await apiFetch<AccessPointDto[]>(`/reception/access-points${query}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function receptionCheckIn(
  accessToken: string,
  payload: {
    branchId: string
    accessPointId?: string
    credentialType: 'QR' | 'BARCODE' | 'MANUAL'
    credentialValue?: string
    memberId?: string
  },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<CheckInResultDto>('/reception/check-in', {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    idempotencyKey: makeIdempotencyKey('checkin'),
    body: payload,
  })
  return res.data
}

export async function receptionCheckOut(accessToken: string, attendanceId: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<AttendanceRecordDto>(`/reception/check-out/${attendanceId}`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function receptionLookup(accessToken: string, q: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<ReceptionLookupItemDto[]>(
    `/reception/lookup?q=${encodeURIComponent(q)}`,
    {
      baseUrl,
      headers: authHeaders(accessToken),
    },
  )
  return res.data
}

export async function receptionFeed(accessToken: string, branchId?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''
  const res = await apiFetch<AccessLogDto[]>(`/reception/feed${query}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}
