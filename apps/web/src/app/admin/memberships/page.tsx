'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import type { SubscriptionDto } from '@rally/shared'
import { SUBSCRIPTION_STATUSES } from '@rally/shared'

import { Badge, Button, EmptyState, ErrorState, Select, Skeleton, StatusBadge } from '@/components/ui'
import { fetchAdminSubscriptions, updateAdminSubscriptionStatus } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

function AdminMembershipsContent({ accessToken }: { accessToken: string }) {
  const [subs, setSubs] = useState<SubscriptionDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchAdminSubscriptions(accessToken, statusFilter || undefined)
      if (rows) setSubs(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load subscriptions.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAction(subId: string, action: 'SUSPEND' | 'REACTIVATE') {
    setBusyId(subId)
    setError(null)
    try {
      await updateAdminSubscriptionStatus(accessToken, subId, {
        action,
        reason: `Admin ${action.toLowerCase()} action via /admin/memberships`,
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscription update failed.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      {error && <ErrorState title="Memberships Error" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter subscription status"
            >
              <option value="">All statuses</option>
              {SUBSCRIPTION_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <Button href="/memberships" variant="neutral" size="sm">
            View Public Catalog
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : subs.length === 0 ? (
          <EmptyState title="No subscriptions found" description="Subscriptions and access passes will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-xs uppercase text-text-muted">
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Paid</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Window</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} className="border-b border-ink/5">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-ink">{s.planSnapshot.planName}</div>
                      <Link href={`/admin/members/${s.memberId}`} className="font-mono text-xs text-flame hover:underline">
                        Member {s.memberId.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="py-3 pr-4"><Badge tone="neutral">{s.planType}</Badge></td>
                    <td className="py-3 pr-4 font-semibold">EGP {s.pricePaidEgp}</td>
                    <td className="py-3 pr-4"><StatusBadge status={s.status} /></td>
                    <td className="py-3 pr-4 text-xs text-text-secondary">
                      {s.startsAt ? new Date(s.startsAt).toLocaleDateString() : '—'} →{' '}
                      {s.endsAt ? new Date(s.endsAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3">
                      {s.status === 'ACTIVE' && (
                        <Button
                          variant="neutral"
                          size="sm"
                          loading={busyId === s.id}
                          onClick={() => void handleAction(s.id, 'SUSPEND')}
                        >
                          Suspend
                        </Button>
                      )}
                      {s.status === 'SUSPENDED' && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={busyId === s.id}
                          onClick={() => void handleAction(s.id, 'REACTIVATE')}
                        >
                          Reactivate
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default function AdminMembershipsPage() {
  return (
    <AdminShell title="Memberships & Subscriptions" subtitle="Monitor active plans, access passes, and lifecycle states">
      {({ accessToken }) => <AdminMembershipsContent accessToken={accessToken} />}
    </AdminShell>
  )
}
