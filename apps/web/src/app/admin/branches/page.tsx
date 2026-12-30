'use client'

import React, { useCallback, useEffect, useState } from 'react'
import type { AdminBranchSummaryDto } from '@rally/shared'

import { Badge, Button, ErrorState, Input, Skeleton, StatusBadge } from '@/components/ui'
import { fetchAdminBranches, updateAdminBranch } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

function BranchesContent({ accessToken }: { accessToken: string }) {
  const [branches, setBranches] = useState<AdminBranchSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPhone, setEditPhone] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchAdminBranches(accessToken)
      if (rows) setBranches(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load operational branches.')
    } finally {
      setLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    void load()
  }, [load])

  async function saveBranch(branchId: string) {
    if (!editPhone.trim()) return
    setBusy(true)
    setError(null)
    try {
      await updateAdminBranch(accessToken, branchId, { phone: editPhone.trim() })
      setEditingId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update branch.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Skeleton className="h-48 w-full" />

  return (
    <div className="space-y-6">
      {error && <ErrorState title="Branches Error" description={error} />}

      <div className="rounded-xl border border-info/25 bg-info-bg p-4 text-xs text-ink">
        <strong>Operational Separation:</strong> Only live operational branches appear here. Proposed and coming-soon marketing locations remain strictly separate on the public <code>/locations</code> map.
      </div>

      <div className="grid grid-cols-1 gap-4">
        {branches.map((b) => (
          <section key={b.id} className="rounded-xl border border-ink/10 bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-ink">{b.name}</h2>
                  <StatusBadge status={b.isActive ? 'ACTIVE' : 'SUSPENDED'} />
                  <Badge tone="neutral">{b.code}</Badge>
                </div>
                <p className="mt-1 text-sm text-text-secondary">
                  {b.address} &bull; {b.city} &bull; {b.phone}
                </p>
              </div>
              <Button
                variant="neutral"
                size="sm"
                onClick={() => {
                  setEditingId(editingId === b.id ? null : b.id)
                  setEditPhone(b.phone)
                }}
              >
                {editingId === b.id ? 'Cancel' : 'Edit Phone'}
              </Button>
            </div>

            {editingId === b.id && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
                <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-60" />
                <Button variant="primary" size="sm" loading={busy} onClick={() => void saveBranch(b.id)}>
                  Save
                </Button>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-ink/10 bg-canvas p-3">
                <div className="text-xs text-text-muted">Active Members</div>
                <div className="mt-1 text-xl font-bold text-ink">{b.activeMembersCount}</div>
              </div>
              <div className="rounded-lg border border-ink/10 bg-canvas p-3">
                <div className="text-xs text-text-muted">Active Staff</div>
                <div className="mt-1 text-xl font-bold text-ink">{b.activeStaffCount}</div>
              </div>
              <div className="rounded-lg border border-ink/10 bg-canvas p-3">
                <div className="text-xs text-text-muted">Today Check-Ins</div>
                <div className="mt-1 text-xl font-bold text-ink">{b.todayCheckIns}</div>
              </div>
              <div className="rounded-lg border border-ink/10 bg-canvas p-3">
                <div className="text-xs text-text-muted">Active Subs</div>
                <div className="mt-1 text-xl font-bold text-ink">{b.activeSubscriptionsCount}</div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

export default function AdminBranchesPage() {
  return (
    <AdminShell title="Operational Branches" subtitle="Manage live operational gym branches (separate from marketing locations)">
      {({ accessToken }) => <BranchesContent accessToken={accessToken} />}
    </AdminShell>
  )
}
