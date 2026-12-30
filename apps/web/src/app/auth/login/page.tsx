'use client'

import React, { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

import { Button, FormField, Input } from '@/components/ui'
import { createSupabaseBrowserClient, isSupabasePublicConfigured } from '@/lib/supabase/browser'

function sanitizeNext(raw: string | null): string {
  if (!raw) return '/portal'
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/portal'
  }
  return trimmed
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const nextPath = sanitizeNext(searchParams.get('next'))
  const urlError = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState(false)
  const [error, setError] = useState<string | null>(
    urlError === 'callback'
      ? 'Could not complete sign-in link. Please try again.'
      : urlError === 'config'
        ? 'Authentication service is not configured in this environment.'
        : null,
  )

  const configured = isSupabasePublicConfigured()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!configured) {
      setError('Authentication service is not configured.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const supabase = createSupabaseBrowserClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) {
        setError(signInError.message)
        return
      }
      router.replace(nextPath)
      router.refresh()
    } catch {
      setError('Unexpected error while signing in.')
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleLogin() {
    if (!configured) {
      setError('Authentication service is not configured.')
      return
    }
    setError(null)
    setOauthLoading(true)
    try {
      const supabase = createSupabaseBrowserClient()
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      })
      if (oauthError) {
        setError(oauthError.message)
        setOauthLoading(false)
      }
    } catch {
      setError('Unable to start Google sign-in.')
      setOauthLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Sign in to RALLY</h1>
      <p className="mt-1.5 text-sm text-text-secondary">
        Access your member profile or staff portal.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <FormField label="Email" htmlFor="login-email" required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading || oauthLoading}
          />
        </FormField>

        <FormField label="Password" htmlFor="login-password" required>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading || oauthLoading}
          />
        </FormField>

        <div className="flex justify-end">
          <Link
            href="/auth/forgot-password"
            className="text-xs font-medium text-text-secondary hover:text-ink hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={loading}
          disabled={!configured || oauthLoading}
        >
          Sign in
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-text-muted">
        <span className="h-px flex-1 bg-ink/10" />
        <span>or</span>
        <span className="h-px flex-1 bg-ink/10" />
      </div>

      <Button
        type="button"
        variant="neutral"
        className="w-full"
        onClick={handleGoogleLogin}
        loading={oauthLoading}
        disabled={!configured || loading}
      >
        Continue with Google
      </Button>

      <p className="mt-6 text-center text-sm text-text-secondary">
        New to RALLY?{' '}
        <Link
          href={`/auth/register${nextPath !== '/portal' ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
          className="font-semibold text-ink hover:underline"
        >
          Create account
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-10 text-center text-sm text-text-muted">Loading...</div>}>
      <LoginForm />
    </Suspense>
  )
}
