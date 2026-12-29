export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SIGN_IN_REQUIRED'
  | 'INSUFFICIENT_STOCK'
  | 'SUBSCRIPTION_EXPIRED'
  | 'PAYMENT_PENDING'
  | 'NO_REMAINING_VISITS'
  | 'MEMBERSHIP_SUSPENDED'
  | 'CREDENTIAL_INVALID_OR_REVOKED'
  | 'ACCESS_NOT_INCLUDED'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'

export type ApiMeta = {
  page?: number
  limit?: number
  total?: number
  requestId?: string
}

export type ApiResponse<T> = {
  data: T
  meta?: ApiMeta
}

export type ApiErrorResponse = {
  error: {
    code: ErrorCode
    message: string
    details?: Record<string, unknown>
    requestId?: string
  }
}
