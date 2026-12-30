'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import type { MemberProfileDto } from '@rally/shared'

import { EmptyState, ErrorState, Input, Select, Skeleton, StatusBadge } from '@/components/ui'
import { fetchAdminMembers } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

type MemberRow = MemberProfileDto & {
  homeBranchName: string | null
  latestSubscriptionStatus: string | null
}

function MembersContent({ accessToken }: { accessToken: string }) {
  const [members, setMembers] = useState<MemberRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchAdminMembers(accessToken, {
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(status ? { status } : {}),
      })
      if (rows) setMembers(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load members.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, q, status])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-6">
      {error && <ErrorState title="Members Error" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search RLY-..., name, email, 010..."
            className="w-72"
          />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Member status">
            <option value="">All statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </Select>
        </div>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : members.length === 0 ? (
          <EmptyState title="No members found" description="Try adjusting your search query." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-xs uppercase text-text-muted">
                  <th className="py-2.5 pr-4">Member</th>
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Branch</th>
                  <th className="py-2.5 pr-4">Account</th>
                  <th className="py-2.5 pr-4">Subscription</th>
                  <th className="py-2.5">Detail</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id} className="border-b border-ink/5">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-ink">{m.fullName}</div>
                      <div className="text-xs text-text-secondary">{m.email}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs">{m.memberNumber}</td>
                    <td className="py-3 pr-4 text-xs text-text-secondary">{m.homeBranchName ?? '—'}</td>
                    <td className="py-3 pr-4"><StatusBadge status={m.status} /></td>
                    <td className="py-3 pr-4">
                      {m.latestSubscriptionStatus ? (
                        <StatusBadge status={m.latestSubscriptionStatus} />
                      ) : (
                        <span className="text-xs text-text-muted">None</span>
                      )}
                    </td>
                    <td className="py-3">
                      <Link href={`/admin/members/${m.id}`} className="text-xs font-semibold text-flame hover:underline">
                        Open 360°
                      </Link>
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

export default function AdminMembersPage() {
  return (
    <AdminShell title="Members Directory" subtitle="Search profiles, check membership health, and open member timelines">
      {({ accessToken }) => <MembersContent accessToken={accessToken} />}
    </AdminShell>
  )
}
