/**
 * Centralized browser-safe API configuration.
 * NEVER read or expose server-only secrets (SUPABASE_SECRET_KEY, DATABASE_URL, etc.) here.
 */
export function getApiBaseUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim()
  if (!raw) return null
  return raw.replace(/\/+$/, '')
}

export function isApiConfigured(): boolean {
  return getApiBaseUrl() !== null
}
