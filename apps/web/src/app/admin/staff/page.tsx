'use client'

import React, { useEffect, useState } from 'react'
import type { RoleWithPermissionsDto, StaffProfileDto } from '@rally/shared'

import { Badge, EmptyState, ErrorState, Skeleton, StatusBadge } from '@/components/ui'
import { fetchAdminRolesList, fetchAdminStaffList } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

function StaffContent({ accessToken }: { accessToken: string }) {
  const [staff, setStaff] = useState<StaffProfileDto[]>([])
  const [roles, setRoles] = useState<RoleWithPermissionsDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([fetchAdminStaffList(accessToken), fetchAdminRolesList(accessToken)])
      .then(([st, rl]) => {
        if (!active) return
        if (st) setStaff(st)
        if (rl) setRoles(rl)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load staff directory.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [accessToken])

  if (loading) return <Skeleton className="h-56 w-full" />
  if (error) return <ErrorState title="Staff Directory Unavailable" description={error} />

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <h2 className="text-base font-bold text-ink">Staff Directory ({staff.length})</h2>
        {staff.length === 0 ? (
          <EmptyState title="No staff profiles" description="Staff accounts will appear here." />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-xs uppercase text-text-muted">
                  <th className="py-2 pr-4">Staff Member</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Roles</th>
                  <th className="py-2">Overrides</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id} className="border-b border-ink/5">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-ink">{s.fullName}</div>
                      <div className="text-xs text-text-secondary">{s.email}</div>
                    </td>
                    <td className="py-3 pr-4"><StatusBadge status={s.status} /></td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {s.roles.map((r) => (
                          <Badge key={r.id} tone={r.key === 'OWNER_SUPER_ADMIN' ? 'flame' : 'neutral'}>
                            {r.key}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 text-xs text-text-secondary">
                      {s.overrides.length > 0 ? `${s.overrides.length} override(s)` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <h2 className="text-base font-bold text-ink">RBAC Roles Catalog ({roles.length})</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {roles.map((r) => (
            <div key={r.id} className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink">{r.key}</span>
                <Badge tone="neutral">{r.permissions.length} perms</Badge>
              </div>
              <p className="mt-1 text-xs text-text-secondary">{r.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default function AdminStaffPage() {
  return (
    <AdminShell title="Staff & RBAC Administration" subtitle="Staff statuses, role assignments, and effective permission catalog">
      {({ accessToken }) => <StaffContent accessToken={accessToken} />}
    </AdminShell>
  )
}
