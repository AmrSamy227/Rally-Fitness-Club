'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Button, FormField, Input } from '@/components/ui'
import { createSupabaseBrowserClient, isSupabasePublicConfigured } from '@/lib/supabase/browser'

export default function SetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [updated, setUpdated] = useState(false)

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
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const supabase = createSupabaseBrowserClient()
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      setUpdated(true)
      setTimeout(() => {
        router.replace('/portal')
        router.refresh()
      }, 1000)
    } catch {
      setError('Unable to update password. Please reopen the invite or reset link.')
    } finally {
      setLoading(false)
    }
  }

  if (updated) {
    return (
      <div className="space-y-3 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Password updated</h1>
        <p className="text-sm text-text-secondary">Redirecting you to your RALLY portal…</p>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Set your password</h1>
      <p className="mt-1.5 text-sm text-text-secondary">
        Choose a strong password for your invited or recovered RALLY account.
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
        <FormField label="New password" htmlFor="new-password" hint="Minimum 8 characters." required>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />
        </FormField>

        <FormField label="Confirm password" htmlFor="confirm-password" required>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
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
          Save password
        </Button>
      </form>
    </div>
  )
}
