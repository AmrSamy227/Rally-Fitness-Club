import { NextResponse, type NextRequest } from 'next/server'

import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server'

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return '/portal'
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/portal'
  }
  return trimmed
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = sanitizeNextPath(searchParams.get('next'))

  if (!isSupabaseServerConfigured()) {
    return NextResponse.redirect(`${origin}/auth/login?error=config`)
  }

  if (code) {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=callback`)
}
