import { randomBytes } from 'node:crypto'

import { AppError } from '../../../middleware/errors'
import { verifyHmacSignature } from './mock-sandbox.provider'
import type { PaymentProviderAdapter, WebhookVerificationResult } from './types'

function headerString(headers: Record<string, string | string[] | undefined>, name: string): string {
  const raw = headers[name.toLowerCase()]
  if (Array.isArray(raw)) return raw[0] ?? ''
  return typeof raw === 'string' ? raw : ''
}

function parseJsonObject(rawBody: Buffer): Record<string, unknown> {
  try {
    const parsed = JSON.parse(rawBody.toString('utf8'))
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export function createPaymobStubProvider(hmacSecret: string): PaymentProviderAdapter {
  return {
    key: 'PAYMOB',
    isSimulated: false,
    async createCheckout() {
      throw new AppError(501, 'INTERNAL_ERROR', 'Paymob live checkout is not enabled yet.')
    },
    verifyWebhook(rawBody, headers): WebhookVerificationResult {
      const payload = parseJsonObject(rawBody)
      const sig = headerString(headers, 'x-paymob-hmac')
      const valid = verifyHmacSignature(rawBody, hmacSecret, sig, 'sha512')
      return {
        valid,
        providerEventId: String(payload.id ?? `paymob_${randomBytes(4).toString('hex')}`),
        paymentReference: typeof payload.reference === 'string' ? payload.reference : null,
        nextStatus: payload.success === true ? 'SUCCEEDED' : payload.success === false ? 'FAILED' : 'PENDING',
        rawPayload: payload,
      }
    },
    async refund() {
      throw new AppError(501, 'INTERNAL_ERROR', 'Paymob live refund is not enabled yet.')
    },
  }
}

export function createKashierStubProvider(apiKey: string): PaymentProviderAdapter {
  return {
    key: 'KASHIER',
    isSimulated: false,
    async createCheckout() {
      throw new AppError(501, 'INTERNAL_ERROR', 'Kashier live checkout is not enabled yet.')
    },
    verifyWebhook(rawBody, headers): WebhookVerificationResult {
      const payload = parseJsonObject(rawBody)
      const sig = headerString(headers, 'x-kashier-signature')
      const valid = verifyHmacSignature(rawBody, apiKey, sig, 'sha256')
      return {
        valid,
        providerEventId: String(payload.eventId ?? payload.id ?? `kashier_${randomBytes(4).toString('hex')}`),
        paymentReference: typeof payload.merchantOrderId === 'string' ? payload.merchantOrderId : null,
        nextStatus: String(payload.paymentStatus ?? '').toUpperCase() === 'SUCCESS' ? 'SUCCEEDED' : 'FAILED',
        rawPayload: payload,
      }
    },
    async refund() {
      throw new AppError(501, 'INTERNAL_ERROR', 'Kashier live refund is not enabled yet.')
    },
  }
}
