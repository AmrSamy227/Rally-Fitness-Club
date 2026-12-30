'use client'

import React, { useCallback, useEffect, useState } from 'react'
import type { AuditLogDto } from '@rally/shared'

import { Badge, EmptyState, ErrorState, Input, Skeleton } from '@/components/ui'
import { fetchAdminAuditLogs } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

function AuditContent({ accessToken }: { accessToken: string }) {
  const [logs, setLogs] = useState<AuditLogDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [actionFilter, setActionFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchAdminAuditLogs(accessToken, {
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(actionFilter.trim() ? { action: actionFilter.trim() } : {}),
      })
      if (rows) setLogs(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, q, actionFilter])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-6">
      {error && <ErrorState title="Audit Center Error" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search entity, reason, action..."
            className="w-64"
          />
          <Input
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. CRM_LEAD)"
            className="w-64"
          />
          <Badge tone="neutral">Read-Only Append-Only Log</Badge>
        </div>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : logs.length === 0 ? (
          <EmptyState title="No audit events" description="No matching events found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 uppercase text-text-muted">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Entity</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2">Reason / Metadata</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-ink/5 align-top">
                    <td className="py-2.5 pr-3 font-mono text-text-secondary">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone="neutral">{l.action}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-ink">
                      {l.entityType}:{l.entityId.slice(0, 12)}
                    </td>
                    <td className="py-2.5 pr-3 text-text-secondary">
                      {l.actorRole ?? '—'} ({l.actorId ? l.actorId.slice(0, 8) : 'system'})
                    </td>
                    <td className="py-2.5 text-text-secondary">
                      {l.reason ? <div className="font-medium text-ink">{l.reason}</div> : null}
                      <code className="font-mono text-[11px]">{JSON.stringify(l.metadataJson)}</code>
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

export default function AdminAuditPage() {
  return (
    <AdminShell title="Audit Center" subtitle="Immutable read-only security and operational audit trail">
      {({ accessToken }) => <AuditContent accessToken={accessToken} />}
    </AdminShell>
  )
}
