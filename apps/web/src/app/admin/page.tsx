'use client'

import React, { useEffect, useState } from 'react'
import type { AdminOverviewDto, AdminOverviewTrendPointDto } from '@rally/shared'

import { Badge, Button, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { fetchAdminOverview, fetchAdminOverviewTrends } from '@/lib/api/admin'
import { AdminShell } from './_components/AdminShell'
import { TrendChart } from './_components/TrendChart'

function OverviewContent({ accessToken }: { accessToken: string }) {
  const [overview, setOverview] = useState<AdminOverviewDto | null>(null)
  const [trends, setTrends] = useState<AdminOverviewTrendPointDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAdminOverview(accessToken),
      fetchAdminOverviewTrends(accessToken, 14),
    ])
      .then(([ov, tr]) => {
        if (!active) return
        if (ov) setOverview(ov)
        if (tr) setTrends(tr)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load Club Pulse.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [accessToken])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (error) return <ErrorState title="Overview Unavailable" description={error} />
  if (!overview) return <EmptyState title="No overview data" description="Connect API to view live metrics." />

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Active Members</div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{overview.members.active}</div>
          <p className="mt-1 text-xs text-text-secondary">
            {overview.members.total} total &bull; {overview.members.newLast30Days} new (30d)
          </p>
        </div>

        <div data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Today&apos;s Check-Ins</div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{overview.attendance.todayCheckIns}</div>
          <p className="mt-1 text-xs text-text-secondary">
            {overview.attendance.currentlyCheckedIn} currently inside club
          </p>
        </div>

        <div data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Recorded Revenue</div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
            EGP {overview.revenue.recordedEgp}
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            Refunded: EGP {overview.revenue.refundedEgp}
          </p>
        </div>

        <div data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Open CRM Leads</div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{overview.crm.openLeads}</div>
          <p className="mt-1 text-xs text-text-secondary">
            {overview.crm.conversionRatePct}% conversion &bull; {overview.crm.newLeads} new
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">14-Day Attendance &amp; Revenue Pulse</h2>
              <p className="text-xs text-text-secondary">Cairo timezone (Africa/Cairo) daily aggregates</p>
            </div>
            <Badge tone="neutral">{overview.timezone}</Badge>
          </div>
          <TrendChart points={trends} />
        </section>

        <section data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-6">
          <h2 className="text-base font-bold text-ink">Action Center</h2>
          <p className="mt-1 text-xs text-text-secondary">Operational items requiring attention</p>

          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-ink/10 bg-canvas p-3">
              <div>
                <div className="font-semibold text-ink">Overdue CRM Follow-ups</div>
                <div className="text-xs text-text-secondary">Scheduled past due</div>
              </div>
              <Badge tone={overview.crm.overdueFollowUps > 0 ? 'warning' : 'neutral'}>
                {overview.crm.overdueFollowUps}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-ink/10 bg-canvas p-3">
              <div>
                <div className="font-semibold text-ink">Pending Manual Transfers</div>
                <div className="text-xs text-text-secondary">Awaiting finance verification</div>
              </div>
              <Badge tone={overview.revenue.pendingVerificationCount > 0 ? 'warning' : 'neutral'}>
                {overview.revenue.pendingVerificationCount}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-ink/10 bg-canvas p-3">
              <div>
                <div className="font-semibold text-ink">Expiring Within 7 Days</div>
                <div className="text-xs text-text-secondary">Active subscriptions ending soon</div>
              </div>
              <Badge tone={overview.subscriptions.expiringSoon > 0 ? 'flame' : 'neutral'}>
                {overview.subscriptions.expiringSoon}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-ink/10 bg-canvas p-3">
              <div>
                <div className="font-semibold text-ink">Upcoming PT Sessions</div>
                <div className="text-xs text-text-secondary">{overview.pt.activeTrainers} bookable coaches</div>
              </div>
              <Badge tone="neutral">{overview.pt.upcomingSessions}</Badge>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button href="/admin/crm/leads" variant="primary" size="sm">
              Open CRM Leads
            </Button>
            <Button href="/admin/members" variant="neutral" size="sm">
              Member Directory
            </Button>
          </div>
        </section>
      </div>

      <section data-pulse-item className="rounded-xl border border-ink/10 bg-surface p-6">
        <h2 className="text-base font-bold text-ink">Active Subscriptions by Plan</h2>
        {overview.subscriptions.byPlan.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No active subscriptions recorded yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {overview.subscriptions.byPlan.map((p) => (
              <div key={p.planName} className="rounded-lg border border-ink/10 bg-canvas p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  {p.planName}
                </div>
                <div className="mt-1 text-2xl font-bold text-ink">{p.count}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function AdminDashboardPage() {
  return (
    <AdminShell
      title="Club Pulse Overview"
      subtitle="Live operational metrics, revenue aggregates, and CRM action queue"
    >
      {({ accessToken }) => <OverviewContent accessToken={accessToken} />}
    </AdminShell>
  )
}
