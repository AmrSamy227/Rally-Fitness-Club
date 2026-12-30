import type {
  AddonCatalogDto,
  AuthMeDto,
  CheckoutResultDto,
  CoachingSelectionDto,
  CoachingSelectionInput,
  MemberProfileDto,
  MembershipPlanDto,
  PaymentTransactionDto,
  PromotionDto,
  PromotionValidationResultDto,
  PublicBranchDto,
  SubscriptionCheckoutInput,
  SubscriptionDto,
  UpdateOwnMemberProfileInput,
  VisitLedgerEntryDto,
} from '@rally/shared'

import { apiFetch } from './client'
import { getApiBaseUrl } from './config'

function resolveApiV1Base(): string | null {
  const raw = getApiBaseUrl()
  if (!raw) return null
  const clean = raw.replace(/\/+$/, '')
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`
}

export function makeIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
  return `${prefix}-${rand}`
}

export async function fetchPublicPlans() {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<MembershipPlanDto[]>('/membership-plans', { baseUrl })
  return res.data
}

export async function fetchPublicAddons() {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<AddonCatalogDto[]>('/addons', { baseUrl })
  return res.data
}

export async function fetchActivePromotions() {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<PromotionDto[]>('/promotions/active', { baseUrl })
  return res.data
}

export async function fetchOperationalBranches() {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<PublicBranchDto[]>('/branches', { baseUrl })
  return res.data
}

export async function validatePromoRemote(params: {
  code: string
  planCode: string
  termCode: string
}) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const res = await apiFetch<PromotionValidationResultDto>('/promotions/validate', {
    baseUrl,
    method: 'POST',
    body: params,
  })
  return res.data
}

export async function submitSubscriptionCheckout(
  input: SubscriptionCheckoutInput,
  accessToken?: string,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const res = await apiFetch<CheckoutResultDto>('/subscriptions/checkout', {
    baseUrl,
    method: 'POST',
    idempotencyKey: makeIdempotencyKey('checkout'),
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    body: input,
  })
  return res.data
}

export async function completeMockPaymentRemote(params: {
  paymentId: string
  outcome: 'SUCCEEDED' | 'FAILED' | 'CANCELLED'
  checkoutToken?: string
  accessToken?: string
}) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const headers: Record<string, string> = {}
  if (params.accessToken) headers.Authorization = `Bearer ${params.accessToken}`
  if (params.checkoutToken) headers['X-Checkout-Token'] = params.checkoutToken
  const res = await apiFetch<PaymentTransactionDto>(`/payments/${params.paymentId}/mock-complete`, {
    baseUrl,
    method: 'POST',
    idempotencyKey: makeIdempotencyKey('mockpay'),
    headers,
    body: { outcome: params.outcome, checkoutToken: params.checkoutToken },
  })
  return res.data
}

export async function uploadManualReceiptRemote(params: {
  paymentId: string
  receiptStoragePath: string
  transferReference?: string
  checkoutToken?: string
  accessToken?: string
}) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const headers: Record<string, string> = {}
  if (params.accessToken) headers.Authorization = `Bearer ${params.accessToken}`
  if (params.checkoutToken) headers['X-Checkout-Token'] = params.checkoutToken
  const res = await apiFetch<PaymentTransactionDto>(`/payments/${params.paymentId}/receipt`, {
    baseUrl,
    method: 'POST',
    headers,
    body: {
      receiptStoragePath: params.receiptStoragePath,
      transferReference: params.transferReference,
      checkoutToken: params.checkoutToken,
    },
  })
  return res.data
}

export async function fetchOwnSubscriptions(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<{
    subscriptions: SubscriptionDto[]
    visitLedger: VisitLedgerEntryDto[]
  }>('/subscriptions/me', {
    baseUrl,
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return res.data
}

export async function fetchOwnPayments(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<PaymentTransactionDto[]>('/payments/me', {
    baseUrl,
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return res.data
}

export async function fetchAuthMe(accessToken: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) return null
  const res = await apiFetch<AuthMeDto>('/auth/me', {
    baseUrl,
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return res.data
}

export async function claimProvisionalRemote(accessToken: string, email?: string) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const res = await apiFetch<MemberProfileDto>('/auth/claim-provisional', {
    baseUrl,
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: email ? { email } : {},
  })
  return res.data
}

export async function pollPaymentStatusRemote(params: {
  paymentId: string
  checkoutToken?: string
  accessToken?: string
}) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const headers: Record<string, string> = {}
  if (params.accessToken) headers.Authorization = `Bearer ${params.accessToken}`
  if (params.checkoutToken) headers['X-Checkout-Token'] = params.checkoutToken
  const res = await apiFetch<PaymentTransactionDto>(`/payments/${params.paymentId}/status`, {
    baseUrl,
    headers,
  })
  return res.data
}

export async function updateOwnMemberProfile(
  accessToken: string,
  input: UpdateOwnMemberProfileInput,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const res = await apiFetch<MemberProfileDto>('/members/me', {
    baseUrl,
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: input,
  })
  return res.data
}

export async function updateOwnCoachingPreferencesRemote(
  accessToken: string,
  input: CoachingSelectionInput,
) {
  const baseUrl = resolveApiV1Base()
  if (!baseUrl) throw new Error('API URL is not configured.')
  const res = await apiFetch<{ coachingSelection: CoachingSelectionDto }>(
    '/subscriptions/me/coaching',
    {
      baseUrl,
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: input,
    },
  )
  return res.data
}
