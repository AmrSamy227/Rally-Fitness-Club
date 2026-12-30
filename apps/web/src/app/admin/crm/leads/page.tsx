'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import type { LeadDto } from '@rally/shared'
import { LEAD_SOURCES, LEAD_STATUSES } from '@rally/shared'

import { Badge, Button, EmptyState, ErrorState, Input, Select, Skeleton, StatusBadge } from '@/components/ui'
import { createAdminLead, fetchAdminLeads } from '@/lib/api/admin'
import { AdminShell } from '../../_components/AdminShell'

function LeadsContent({ accessToken }: { accessToken: string }) {
  const [leads, setLeads] = useState<LeadDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [source, setSource] = useState('WALK_IN')
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchAdminLeads(accessToken, {
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(sourceFilter ? { source: sourceFilter } : {}),
      })
      if (rows) setLeads(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leads.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, q, statusFilter, sourceFilter])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) return
    setCreating(true)
    setError(null)
    try {
      await createAdminLead(accessToken, {
        fullName: fullName.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        source,
      })
      setFullName('')
      setEmail('')
      setPhone('')
      setShowCreate(false)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create lead.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      {error && <ErrorState title="CRM Leads Error" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-56"
            />
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
              <option value="">All statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
            <Select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} aria-label="Filter source">
              <option value="">All sources</option>
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>

          <Button variant="primary" size="sm" onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? 'Cancel' : 'New Lead'}
          </Button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-3 border-t border-ink/10 pt-4 sm:grid-cols-4">
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name *" required />
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" />
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01012345678" />
            <div className="flex gap-2">
              <Select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Lead source">
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Button type="submit" variant="primary" size="sm" loading={creating}>
                Save
              </Button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-5">
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : leads.length === 0 ? (
          <EmptyState title="No leads found" description="Create a new lead or adjust your filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-xs uppercase text-text-muted">
                  <th className="py-2.5 pr-4">Prospect</th>
                  <th className="py-2.5 pr-4">Source</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Priority</th>
                  <th className="py-2.5 pr-4">Follow-Up</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id} className="border-b border-ink/5">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-ink">{l.fullName}</div>
                      <div className="text-xs text-text-secondary">
                        {l.emailNormalized ?? '—'} &bull; {l.phoneNormalized ?? '—'}
                      </div>
                    </td>
                    <td className="py-3 pr-4"><Badge tone="neutral">{l.source}</Badge></td>
                    <td className="py-3 pr-4"><StatusBadge status={l.status} /></td>
                    <td className="py-3 pr-4"><Badge tone={l.priority === 'URGENT' || l.priority === 'HIGH' ? 'warning' : 'neutral'}>{l.priority}</Badge></td>
                    <td className="py-3 pr-4 text-xs text-text-secondary">
                      {l.nextFollowUpAt ? new Date(l.nextFollowUpAt).toLocaleString() : '—'}
                    </td>
                    <td className="py-3">
                      <Link href={`/admin/crm/leads/${l.id}`} className="text-xs font-semibold text-flame hover:underline">
                        Open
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

export default function AdminLeadsPage() {
  return (
    <AdminShell title="CRM Leads Pipeline" subtitle="Capture, assign, follow up, and convert prospective members">
      {({ accessToken }) => <LeadsContent accessToken={accessToken} />}
    </AdminShell>
  )
}
