import { createBrowserClient } from '@supabase/ssr'

/**
 * Browser-side Supabase client for public Auth flows.
 * Uses ONLY non-secret NEXT_PUBLIC_* keys.
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !publishableKey) {
    throw new Error('Supabase public environment variables are not configured.')
  }

  return createBrowserClient(url, publishableKey)
}

export function isSupabasePublicConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
  )
}
