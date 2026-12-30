'use client'

import React, { useState } from 'react'
import Link from 'next/link'

import { Button, FormField, Input } from '@/components/ui'
import { createSupabaseBrowserClient, isSupabasePublicConfigured } from '@/lib/supabase/browser'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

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
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent('/auth/set-password')}`
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      })
      if (resetError) {
        setError(resetError.message)
        return
      }
      setSent(true)
    } catch {
      setError('Unable to send reset email. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Reset link sent</h1>
        <p className="text-sm text-text-secondary">
          If an account exists for <strong className="text-ink">{email}</strong>, a password reset
          link has been sent to your inbox.
        </p>
        <Button href="/auth/login" variant="neutral" className="w-full">
          Return to sign in
        </Button>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Reset password</h1>
      <p className="mt-1.5 text-sm text-text-secondary">
        Enter your account email and we will send you a secure reset link.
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
        <FormField label="Email" htmlFor="reset-email" required>
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-secondary">
        Remembered your password?{' '}
        <Link href="/auth/login" className="font-semibold text-ink hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
