'use client'

import React, { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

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

function RegisterForm() {
  const searchParams = useSearchParams()
  const nextPath = sanitizeNext(searchParams.get('next'))

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const configured = isSupabasePublicConfigured()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!configured) {
      setError('Authentication service is not configured.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const supabase = createSupabaseBrowserClient()
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            // Non-authoritative display hint only; server ignores user_metadata for all roles/permissions.
            display_name: fullName.trim(),
          },
        },
      })
      if (signUpError) {
        setError(signUpError.message)
        return
      }
      setSubmitted(true)
    } catch {
      setError('Unexpected error while creating your account.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Check your email</h1>
        <p className="text-sm text-text-secondary">
          We sent a verification link to <strong className="text-ink">{email}</strong>. Verify your
          email address to activate your RALLY identity and claim any prior guest profile.
        </p>
        <div className="pt-2">
          <Button href="/auth/login" variant="neutral" className="w-full">
            Back to sign in
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Create your account</h1>
      <p className="mt-1.5 text-sm text-text-secondary">
        Register with a verified email to link your RALLY member profile.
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
        <FormField label="Full name" htmlFor="register-name" required>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={loading}
          />
        </FormField>

        <FormField label="Email" htmlFor="register-email" required>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="register-password"
          hint="Minimum 8 characters."
          required
        >
          <Input
            id="register-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />
        </FormField>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={loading}
          disabled={!configured}
        >
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-secondary">
        Already have an account?{' '}
        <Link href="/auth/login" className="font-semibold text-ink hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-10 text-center text-sm text-text-muted">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  )
}
