import type {
  MemberPtPackageDto,
  PtPlanDto,
  PtSessionDto,
  PtSlotDto,
  TrainerAvailabilityDto,
  TrainerProfileDto,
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

export async function fetchPublicTrainers() {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<TrainerProfileDto[]>('/trainers', { baseUrl })
  return res.data
}

export async function fetchTrainerSlots(trainerId: string, date: string, branchId?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const qs = new URLSearchParams({ date })
  if (branchId) qs.set('branchId', branchId)
  const res = await apiFetch<PtSlotDto[]>(`/trainers/${trainerId}/available-slots?${qs.toString()}`, {
    baseUrl,
  })
  return res.data
}

export async function fetchPublicPtPlans() {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<PtPlanDto[]>('/personal-training/packages', { baseUrl })
  return res.data
}

export async function fetchOwnPtPackages(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<MemberPtPackageDto[]>('/personal-training/packages/me', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchOwnPtBookings(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<PtSessionDto[]>('/personal-training/bookings/me', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function createPtBookingRemote(
  accessToken: string,
  payload: {
    trainerId: string
    ptPackageId: string
    branchId: string
    scheduledStart: string
    durationMinutes?: number
    sessionNotes?: string
  },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<PtSessionDto>('/personal-training/bookings', {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    idempotencyKey: makeIdempotencyKey('ptbook'),
    body: payload,
  })
  return res.data
}

export async function cancelPtBookingRemote(
  accessToken: string,
  bookingId: string,
  reason: string,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<PtSessionDto>(`/personal-training/bookings/${bookingId}/cancel`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: { reason },
  })
  return res.data
}

export async function fetchTrainerPortalSchedule(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<TrainerAvailabilityDto[]>('/trainer/me/schedule', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchTrainerPortalBookings(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<PtSessionDto[]>('/trainer/me/bookings', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function fetchTrainerPortalMembers(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<
    Array<{
      assignmentId: string
      assignmentType: string
      startedAt: string
      member: {
        id: string
        memberNumber: string
        fullName: string
        status: string
        trainingMode: string
      }
    }>
  >('/trainer/me/members', {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function completeTrainerSessionRemote(
  accessToken: string,
  sessionId: string,
  payload: { sessionNotes?: string; progressNotes?: string },
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<PtSessionDto>(`/trainer/me/sessions/${sessionId}/complete`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: payload,
  })
  return res.data
}

export async function markTrainerNoShowRemote(
  accessToken: string,
  sessionId: string,
  reason: string,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<PtSessionDto>(`/trainer/me/sessions/${sessionId}/no-show`, {
    baseUrl,
    method: 'POST',
    headers: authHeaders(accessToken),
    body: { reason },
  })
  return res.data
}

export async function fetchReceptionPtBookings(accessToken: string, branchId?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''
  const res = await apiFetch<PtSessionDto[]>(`/reception/personal-training/bookings${qs}`, {
    baseUrl,
    headers: authHeaders(accessToken),
  })
  return res.data
}

export async function checkInReceptionPtBookingRemote(accessToken: string, bookingId: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('NEXT_PUBLIC_API_URL is not configured.')
  const res = await apiFetch<PtSessionDto>(
    `/reception/personal-training/bookings/${bookingId}/check-in`,
    {
      baseUrl,
      method: 'POST',
      headers: authHeaders(accessToken),
    },
  )
  return res.data
}
