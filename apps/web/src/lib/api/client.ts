import type { ApiErrorResponse, ApiMeta, ApiResponse, ErrorCode } from '@rally/shared'

import { getApiBaseUrl } from './config'

export class ApiClientError extends Error {
  public readonly status: number
  public readonly code: ErrorCode
  public readonly details?: Record<string, unknown>
  public readonly requestId?: string

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>,
    requestId?: string,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.details = details
    this.requestId = requestId
  }
}

export type ApiFetchOptions = Omit<RequestInit, 'headers' | 'body'> & {
  headers?: Record<string, string>
  body?: unknown
  idempotencyKey?: string
  timeoutMs?: number
  baseUrl?: string
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<{ data: T; meta?: ApiMeta }> {
  const baseUrl = (options.baseUrl ?? getApiBaseUrl())?.replace(/\/+$/, '')
  if (!baseUrl) {
    throw new ApiClientError(0, 'INTERNAL_ERROR', 'NEXT_PUBLIC_API_URL is not configured.')
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${baseUrl}${normalizedPath}`

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey
  }

  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? 10_000
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal ?? controller.signal,
    })

    const requestId = response.headers.get('x-request-id') ?? undefined
    const json = (await response.json().catch(() => null)) as ApiResponse<T> | ApiErrorResponse | null

    if (!response.ok) {
      if (json && 'error' in json) {
        throw new ApiClientError(
          response.status,
          json.error.code,
          json.error.message,
          json.error.details,
          json.error.requestId ?? requestId,
        )
      }
      throw new ApiClientError(
        response.status,
        response.status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR',
        `API request failed with status ${response.status}.`,
        undefined,
        requestId,
      )
    }

    if (!json || !('data' in json)) {
      throw new ApiClientError(
        response.status,
        'INTERNAL_ERROR',
        'Unexpected API response envelope.',
        undefined,
        requestId,
      )
    }

    return json
  } catch (error) {
    if (error instanceof ApiClientError) throw error
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiClientError(408, 'INTERNAL_ERROR', 'API request timed out.')
    }
    throw new ApiClientError(
      0,
      'INTERNAL_ERROR',
      error instanceof Error ? error.message : 'Network error while calling RALLY API.',
    )
  } finally {
    clearTimeout(timeout)
  }
}
