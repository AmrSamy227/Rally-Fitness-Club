import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PROTECTED_PREFIXES = ['/portal', '/admin', '/reception', '/trainer']

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = request.nextUrl.clone()
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`
  loginUrl.pathname = '/auth/login'
  loginUrl.search = ''
  loginUrl.searchParams.set('next', nextPath)
  return NextResponse.redirect(loginUrl)
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const protectedRoute = isProtectedPath(pathname)

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!supabaseUrl || !supabaseKey) {
    if (protectedRoute) {
      return redirectToLogin(request)
    }
    return NextResponse.next({ request })
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  // Validate session with Supabase Auth server on every matched request
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (protectedRoute && !user) {
    return redirectToLogin(request)
  }

  return response
}

export const config = {
  matcher: [
    '/portal/:path*',
    '/admin/:path*',
    '/reception/:path*',
    '/trainer/:path*',
    '/auth/:path*',
  ],
}
