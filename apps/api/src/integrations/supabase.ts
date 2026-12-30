import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { AppEnv } from '../config/env'

let adminClient: SupabaseClient | null = null

export function resolveSupabaseAdminKey(env: AppEnv): string | null {
  const key = env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  return key ? key : null
}

export function isSupabaseConfigured(env: AppEnv): boolean {
  return Boolean(env.SUPABASE_URL && resolveSupabaseAdminKey(env))
}

export function getSupabaseConfigSummary(env: AppEnv): {
  urlConfigured: boolean
  publishableKeyConfigured: boolean
  adminKeyConfigured: boolean
  jwksUrlConfigured: boolean
} {
  return {
    urlConfigured: Boolean(env.SUPABASE_URL),
    publishableKeyConfigured: Boolean(env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY),
    adminKeyConfigured: Boolean(resolveSupabaseAdminKey(env)),
    jwksUrlConfigured: Boolean(env.SUPABASE_JWKS_URL),
  }
}

/**
 * Lazy server-only Supabase admin client boundary (Phase 03 Auth / Storage / Realtime).
 * Supports both modern `SUPABASE_SECRET_KEY` and legacy `SUPABASE_SERVICE_ROLE_KEY`.
 * Never exposed to frontend bundles and never throws at startup if env vars are absent.
 */
export function getSupabaseAdminClient(env: AppEnv): SupabaseClient | null {
  const adminKey = resolveSupabaseAdminKey(env)
  if (!env.SUPABASE_URL || !adminKey) return null
  if (!adminClient) {
    adminClient = createClient(env.SUPABASE_URL, adminKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  }
  return adminClient
}
