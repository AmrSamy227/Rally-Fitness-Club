import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose'

import type { AppEnv } from '../config/env'

export type VerifiedTokenIdentity = {
  authUserId: string
  email: string
  emailVerified: boolean
}

export type AccessTokenVerifier = (token: string) => Promise<VerifiedTokenIdentity | null>

function extractVerifiedIdentity(payload: JWTPayload): VerifiedTokenIdentity | null {
  const authUserId = typeof payload.sub === 'string' ? payload.sub.trim() : ''
  const rawEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  if (!authUserId || !rawEmail) return null

  // SECURITY: Never read user_metadata / raw_user_meta_data for roles or permissions!
  // Only rely on verified email claim (`email_verified` boolean or confirmed timestamp in payload).
  const emailVerified =
    payload.email_verified === true ||
    payload.email_confirmed === true ||
    (typeof payload.email_confirmed_at === 'string' && payload.email_confirmed_at.length > 0)

  return {
    authUserId,
    email: rawEmail,
    emailVerified,
  }
}

/**
 * Verifies Supabase Auth JWTs via the project's public JWKS endpoint.
 * Never trusts user_metadata for authorization — roles/permissions are resolved live from PostgreSQL.
 */
export function createJwksTokenVerifier(env: AppEnv): AccessTokenVerifier {
  const jwksUrl =
    env.SUPABASE_JWKS_URL?.trim() ||
    (env.SUPABASE_URL?.trim()
      ? `${env.SUPABASE_URL.trim().replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json`
      : '')

  if (!jwksUrl) {
    return async () => null
  }

  const jwks = createRemoteJWKSet(new URL(jwksUrl))
  const expectedIssuer = env.SUPABASE_URL?.trim()
    ? `${env.SUPABASE_URL.trim().replace(/\/+$/, '')}/auth/v1`
    : undefined

  return async (token: string) => {
    try {
      const { payload } = await jwtVerify(token, jwks, {
        ...(expectedIssuer ? { issuer: expectedIssuer } : {}),
      })
      return extractVerifiedIdentity(payload)
    } catch {
      return null
    }
  }
}
