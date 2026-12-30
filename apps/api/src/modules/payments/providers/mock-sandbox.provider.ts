import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

import type { PaymentProviderAdapter, WebhookVerificationResult } from './types'

function headerString(headers: Record<string, string | string[] | undefined>, name: string): string {
  const raw = headers[name.toLowerCase()]
  if (Array.isArray(raw)) return raw[0] ?? ''
  return typeof raw === 'string' ? raw : ''
}

function safeEqualHex(a: string, b: string): boolean {
  const cleanA = a.trim().toLowerCase()
  const cleanB = b.trim().toLowerCase()
  if (!cleanA || !cleanB || cleanA.length !== cleanB.length) return false
  try {
    return timingSafeEqual(Buffer.from(cleanA, 'hex'), Buffer.from(cleanB, 'hex'))
  } catch {
    return false
  }
}

export function verifyHmacSignature(
  rawBody: Buffer,
  secret: string,
  signature: string,
  algorithm: 'sha256' | 'sha512' = 'sha256',
): boolean {
  if (!secret || !signature) return false
  const digest = createHmac(algorithm, secret).update(rawBody).digest('hex')
  return safeEqualHex(digest, signature)
}

function parseWebhookPayload(rawBody: Buffer): Record<string, unknown> {
  try {
    const parsed = JSON.parse(rawBody.toString('utf8'))
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function normalizeWebhookStatus(raw: unknown): 'SUCCEEDED' | 'FAILED' | 'PENDING' | 'CANCELLED' {
  const str = String(raw ?? '').toUpperCase()
  if (str === 'SUCCEEDED' || str === 'PAID' || str === 'SUCCESS') return 'SUCCEEDED'
  if (str === 'FAILED' || str === 'DECLINED') return 'FAILED'
  if (str === 'CANCELLED' || str === 'VOIDED') return 'CANCELLED'
  return 'PENDING'
}

export function createMockSandboxProvider(webhookSecret: string): PaymentProviderAdapter {
  return {
    key: 'MOCK_SANDBOX',
    isSimulated: true,
    async createCheckout(input) {
      return {
        checkoutId: `mock_${input.reference}`,
        checkoutUrl: null,
      }
    },
    verifyWebhook(rawBody, headers): WebhookVerificationResult {
      const payload = parseWebhookPayload(rawBody)
      const sig = headerString(headers, 'x-rally-signature')
      const valid = verifyHmacSignature(rawBody, webhookSecret, sig, 'sha256')
      return {
        valid,
        providerEventId: String(payload.eventId ?? payload.id ?? `unknown_${randomBytes(4).toString('hex')}`),
        paymentReference: typeof payload.reference === 'string' ? payload.reference : null,
        nextStatus: normalizeWebhookStatus(payload.status),
        rawPayload: payload,
      }
    },
    async refund() {
      return {
        providerRefundId: `mock_ref_${randomBytes(6).toString('hex')}`,
        status: 'SUCCEEDED',
      }
    },
  }
}
