'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import type { AdminMemberDetailDto } from '@rally/shared'

import { Badge, Button, ErrorState, Skeleton, StatusBadge } from '@/components/ui'
import { fetchAdminMemberDetail, updateAdminMember } from '@/lib/api/admin'
import { AdminShell } from '../../_components/AdminShell'

function MemberDetailContent({ accessToken, memberId }: { accessToken: string; memberId: string }) {
  const [detail, setDetail] = useState<AdminMemberDetailDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAdminMemberDetail(accessToken, memberId)
      if (res) setDetail(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load member detail.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, memberId])

  useEffect(() => {
    void load()
  }, [load])

  async function toggleStatus() {
    if (!detail) return
    setBusy(true)
    setError(null)
    const next = detail.member.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    try {
      await updateAdminMember(accessToken, detail.member.id, {
        status: next,
        reason: `Status updated to ${next} via Admin Member 360`,
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update member.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Skeleton className="h-64 w-full" />
  if (!detail) return <ErrorState title="Member Not Found" description={error ?? 'Unable to load member.'} />

  const { member } = detail

  return (
    <div className="space-y-6">
      {error && <ErrorState title="Update Failed" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-ink">{member.fullName}</h2>
              <StatusBadge status={member.status} />
              <StatusBadge status={member.identityStatus} />
            </div>
            <p className="mt-1 font-mono text-xs text-text-secondary">
              {member.memberNumber} &bull; {member.email} &bull; {member.phone ?? 'No phone'}
            </p>
          </div>

          <Button variant="neutral" size="sm" loading={busy} onClick={toggleStatus}>
            {member.status === 'ACTIVE' ? 'Suspend Member' : 'Reactivate Member'}
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h3 className="text-base font-bold text-ink">Subscriptions ({detail.subscriptions.length})</h3>
          <div className="mt-3 space-y-2.5">
            {detail.subscriptions.map((s) => (
              <div key={s.id} className="rounded-lg border border-ink/10 bg-canvas p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{s.planSnapshot.planName}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-1 text-xs text-text-secondary">
                  EGP {s.pricePaidEgp} &bull; {s.planType}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h3 className="text-base font-bold text-ink">PT Packages &amp; Coaches</h3>
          <div className="mt-3 space-y-2.5">
            {detail.ptPackages.map((p) => (
              <div key={p.id} className="rounded-lg border border-ink/10 bg-canvas p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{p.planName}</span>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-xs text-text-secondary">
                  Remaining: {p.sessionsRemaining} / {p.sessionsTotal}
                </p>
              </div>
            ))}
            {detail.trainerAssignments.map((a) => (
              <div key={a.id} className="rounded-lg border border-ink/10 bg-canvas p-3 text-xs">
                <span className="font-semibold text-ink">{a.trainerName}</span> ({a.assignmentType}) &bull;{' '}
                {a.isActive ? 'Active' : 'Ended'}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <h3 className="text-base font-bold text-ink">Chronological 360° Timeline</h3>
        {detail.timeline.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No timeline events recorded yet.</p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {detail.timeline.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{ev.category}</Badge>
                    <span className="font-semibold text-ink">{ev.title}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-text-secondary">{ev.detail}</p>
                </div>
                <span className="text-xs text-text-muted">{new Date(ev.occurredAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function AdminMemberDetailPage() {
  const params = useParams<{ id: string }>()
  return (
    <AdminShell title="Member 360° Profile" subtitle="Subscriptions, attendance, PT packages, and CRM timeline">
      {({ accessToken }) => <MemberDetailContent accessToken={accessToken} memberId={params.id} />}
    </AdminShell>
  )
}
