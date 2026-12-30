import type { PaymentProviderKey } from '@rally/shared'

export type WebhookVerificationResult = {
  valid: boolean
  providerEventId: string
  paymentReference: string | null
  nextStatus: 'SUCCEEDED' | 'FAILED' | 'PENDING' | 'CANCELLED'
  rawPayload: unknown
}

export type CreateProviderCheckoutInput = {
  paymentId: string
  reference: string
  amountEgp: string
  currency: 'EGP'
  customerEmail?: string
  customerName?: string
}

export interface PaymentProviderAdapter {
  readonly key: PaymentProviderKey
  readonly isSimulated: boolean
  createCheckout(input: CreateProviderCheckoutInput): Promise<{ checkoutId: string; checkoutUrl: string | null }>
  verifyWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): WebhookVerificationResult
  refund(params: {
    paymentId: string
    amountEgp: string
    reason: string
  }): Promise<{ providerRefundId: string; status: 'SUCCEEDED' | 'FAILED' }>
}
