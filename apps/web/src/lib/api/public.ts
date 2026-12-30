import type {
  HealthDto,
  LocationStatus,
  PublicBranchDto,
  PublicMarketingLocationDto,
} from '@rally/shared'

import { apiFetch, type ApiFetchOptions } from './client'

export function fetchHealth(options?: ApiFetchOptions) {
  return apiFetch<HealthDto>('/health', options)
}

export function fetchActiveBranches(
  params?: { page?: number; limit?: number },
  options?: ApiFetchOptions,
) {
  const qs = new URLSearchParams()
  if (params?.page) qs.set('page', String(params.page))
  if (params?.limit) qs.set('limit', String(params.limit))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiFetch<PublicBranchDto[]>(`/branches${suffix}`, options)
}

export function fetchMarketingLocations(
  params?: { region?: string; status?: LocationStatus; page?: number; limit?: number },
  options?: ApiFetchOptions,
) {
  const qs = new URLSearchParams()
  if (params?.region) qs.set('region', params.region)
  if (params?.status) qs.set('status', params.status)
  if (params?.page) qs.set('page', String(params.page))
  if (params?.limit) qs.set('limit', String(params.limit))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiFetch<PublicMarketingLocationDto[]>(`/marketing-locations${suffix}`, options)
}
