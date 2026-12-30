'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { AuthMeDto } from '@rally/shared'

import { Wordmark } from '@/components/brand/Wordmark'
import { Badge, Button, ErrorState, Skeleton, StatusBadge } from '@/components/ui'
import { apiFetch, isApiConfigured } from '@/lib/api'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

type PortalClientProps = {
  authUserId: string
  email: string
  emailVerified: boolean
}

export function PortalClient({ authUserId, email, emailVerified }: PortalClientProps) {
  const router = useRouter()
  const [me, setMe] = useState<AuthMeDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true

    async function loadIdentity() {
      if (!isApiConfigured()) {
        if (active) {
          setError('NEXT_PUBLIC_API_URL is not configured. Showing Supabase session only.')
          setLoading(false)
        }
        return
      }

      try {
        const supabase = createSupabaseBrowserClient()
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.access_token) {
          if (active) {
            setError('Session access token is unavailable. Please sign in again.')
            setLoading(false)
          }
          return
        }

        const res = await apiFetch<AuthMeDto>('/api/v1/auth/me', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
        if (active) {
          setMe(res.data)
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to reach RALLY API.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadIdentity()
    return () => {
      active = false
    }
  }, [])

  async function handleSignOut() {
    setSigningOut(true)
    try {
      const supabase = createSupabaseBrowserClient()
      await supabase.auth.signOut()
      router.replace('/auth/login')
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-ink/10 bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-3 text-ink">
            <Wordmark className="h-6 w-auto text-flame" />
            <span className="border-l border-ink/20 pl-3 text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Portal
            </span>
          </Link>

          <Button variant="neutral" size="sm" onClick={handleSignOut} loading={signingOut}>
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink">Identity Shell</h1>
              <p className="mt-1 text-sm text-text-secondary">
                Phase 03 verified session view. Business modules (memberships, payments, bookings)
                will arrive in upcoming phases.
              </p>
            </div>
            <StatusBadge status={emailVerified ? 'VERIFIED' : 'PENDING_VERIFICATION'} />
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-ink/10 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Email</dt>
              <dd className="mt-1 font-medium text-ink">{email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Auth User ID
              </dt>
              <dd className="mt-1 break-all font-mono text-xs text-text-secondary">{authUserId}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h2 className="text-base font-bold text-ink">Backend RBAC &amp; Profile Resolution</h2>
          <p className="mt-1 text-xs text-text-muted">
            Live response from <code>GET /api/v1/auth/me</code> (JWT verified via JWKS; roles and
            overrides resolved from PostgreSQL).
          </p>

          <div className="mt-4">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-72" />
                <Skeleton className="h-5 w-60" />
              </div>
            ) : error ? (
              <ErrorState title="Could not load API identity" description={error} />
            ) : me ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                    Roles:
                  </span>
                  {me.roles.length > 0 ? (
                    me.roles.map((role) => (
                      <Badge key={role} tone={role === 'OWNER_SUPER_ADMIN' ? 'flame' : 'ink'}>
                        {role}
                      </Badge>
                    ))
                  ) : (
                    <Badge tone="neutral">No profiles linked yet</Badge>
                  )}
                </div>

                {me.member && (
                  <div className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">Member Profile</span>
                      <StatusBadge status={me.member.identityStatus} />
                    </div>
                    <p className="mt-1 text-text-secondary">
                      {me.member.fullName} &bull;{' '}
                      <span className="font-mono text-xs">{me.member.memberNumber}</span>
                    </p>
                  </div>
                )}

                {me.staff && (
                  <div className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">Staff Profile</span>
                      <StatusBadge status={me.staff.status} />
                    </div>
                    <p className="mt-1 text-text-secondary">{me.staff.fullName}</p>
                    <div className="mt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                        Effective Permissions ({me.effectivePermissions.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {me.effectivePermissions.map((perm) => (
                          <Badge key={perm} tone="neutral">
                            {perm}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  )
}
