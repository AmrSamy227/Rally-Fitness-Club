'use client'

import React, { useEffect, useState } from 'react'
import type { AdminOverviewDto } from '@rally/shared'

import { ErrorState, Skeleton } from '@/components/ui'
import { fetchAdminOverview } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

function ReportsContent({ accessToken }: { accessToken: string }) {
  const [overview, setOverview] = useState<AdminOverviewDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchAdminOverview(accessToken)
      .then((ov) => {
        if (active && ov) setOverview(ov)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load reports.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [accessToken])

  if (loading) return <Skeleton className="h-56 w-full" />
  if (error || !overview) return <ErrorState title="Reports Unavailable" description={error ?? 'No data'} />

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-text-muted">Memberships</h2>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt>Active</dt><dd className="font-bold">{overview.subscriptions.active}</dd></div>
          <div className="flex justify-between"><dt>Pending Payment</dt><dd className="font-bold">{overview.subscriptions.pendingPayment}</dd></div>
          <div className="flex justify-between"><dt>Scheduled</dt><dd className="font-bold">{overview.subscriptions.scheduled}</dd></div>
          <div className="flex justify-between"><dt>Expired</dt><dd className="font-bold">{overview.subscriptions.expired}</dd></div>
        </dl>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-text-muted">PT &amp; Attendance</h2>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt>Today Check-Ins</dt><dd className="font-bold">{overview.attendance.todayCheckIns}</dd></div>
          <div className="flex justify-between"><dt>Inside Now</dt><dd className="font-bold">{overview.attendance.currentlyCheckedIn}</dd></div>
          <div className="flex justify-between"><dt>Upcoming PT</dt><dd className="font-bold">{overview.pt.upcomingSessions}</dd></div>
          <div className="flex justify-between"><dt>Completed PT</dt><dd className="font-bold">{overview.pt.completedSessions}</dd></div>
        </dl>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-text-muted">Revenue &amp; CRM</h2>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt>Recorded Revenue</dt><dd className="font-bold">EGP {overview.revenue.recordedEgp}</dd></div>
          <div className="flex justify-between"><dt>Refunded</dt><dd className="font-bold">EGP {overview.revenue.refundedEgp}</dd></div>
          <div className="flex justify-between"><dt>Open Leads</dt><dd className="font-bold">{overview.crm.openLeads}</dd></div>
          <div className="flex justify-between"><dt>Lead Conversion</dt><dd className="font-bold">{overview.crm.conversionRatePct}%</dd></div>
        </dl>
      </section>
    </div>
  )
}

export default function AdminReportsPage() {
  return (
    <AdminShell title="Operations Reports" subtitle="Verified database aggregates across memberships, attendance, PT, CRM, and revenue">
      {({ accessToken }) => <ReportsContent accessToken={accessToken} />}
    </AdminShell>
  )
}
