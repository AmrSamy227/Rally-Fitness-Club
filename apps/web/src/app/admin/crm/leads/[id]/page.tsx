'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import type { CrmActivityDto, LeadDto, StaffProfileDto } from '@rally/shared'
import { CRM_ACTIVITY_TYPES, LEAD_STATUSES, NOTE_VISIBILITIES } from '@rally/shared'

import { Badge, Button, ErrorState, Input, Select, Skeleton, StatusBadge, Textarea } from '@/components/ui'
import {
  addAdminLeadActivity,
  assignAdminLead,
  convertAdminLead,
  fetchAdminLeadDetail,
  fetchAdminStaffList,
  updateAdminLead,
} from '@/lib/api/admin'
import { AdminShell } from '../../../_components/AdminShell'

function LeadDetailContent({ accessToken, leadId }: { accessToken: string; leadId: string }) {
  const [lead, setLead] = useState<LeadDto | null>(null)
  const [activities, setActivities] = useState<CrmActivityDto[]>([])
  const [staffList, setStaffList] = useState<StaffProfileDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [activityType, setActivityType] = useState('CALL')
  const [visibility, setVisibility] = useState('ALL_STAFF')
  const [description, setDescription] = useState('')
  const [followUpAt, setFollowUpAt] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, staff] = await Promise.all([
        fetchAdminLeadDetail(accessToken, leadId),
        fetchAdminStaffList(accessToken).catch(() => null),
      ])
      if (res) {
        setLead(res.lead)
        setActivities(res.activities)
      }
      if (staff) setStaffList(staff.filter((s) => s.status === 'ACTIVE'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lead.')
    } finally {
      setLoading(false)
    }
  }, [accessToken, leadId])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAssignChange(staffId: string) {
    if (!lead) return
    setBusy(true)
    setError(null)
    try {
      await assignAdminLead(accessToken, lead.id, {
        assignedStaffId: staffId || null,
        reason: 'Assigned from Admin CRM lead detail',
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign lead.')
    } finally {
      setBusy(false)
    }
  }

  async function handleStatusChange(nextStatus: string) {
    if (!lead) return
    setBusy(true)
    setError(null)
    try {
      await updateAdminLead(accessToken, lead.id, {
        status: nextStatus,
        ...(nextStatus === 'LOST' ? { lostReason: 'Marked lost from Admin CRM' } : {}),
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.')
    } finally {
      setBusy(false)
    }
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault()
    if (!lead || !description.trim()) return
    setBusy(true)
    setError(null)
    try {
      await addAdminLeadActivity(accessToken, lead.id, {
        activityType,
        visibility,
        description: description.trim(),
        ...(followUpAt ? { followUpAt: new Date(followUpAt).toISOString() } : {}),
      })
      setDescription('')
      setFollowUpAt('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log activity.')
    } finally {
      setBusy(false)
    }
  }

  async function handleConvert() {
    if (!lead) return
    setBusy(true)
    setError(null)
    try {
      await convertAdminLead(accessToken, lead.id, {})
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert lead.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Skeleton className="h-64 w-full" />
  if (!lead) return <ErrorState title="Lead Not Found" description={error ?? 'Unable to load lead.'} />

  return (
    <div className="space-y-6">
      {error && <ErrorState title="Action Failed" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-ink">{lead.fullName}</h2>
              <StatusBadge status={lead.status} />
              <Badge tone="neutral">{lead.source}</Badge>
            </div>
            <p className="mt-1 text-sm text-text-secondary">
              {lead.emailNormalized ?? 'No email'} &bull; {lead.phoneNormalized ?? 'No phone'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {staffList.length > 0 && (
              <Select
                value={lead.assignedStaffId ?? ''}
                onChange={(e) => void handleAssignChange(e.target.value)}
                disabled={busy}
                aria-label="Assigned staff"
              >
                <option value="">Unassigned</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName}</option>
                ))}
              </Select>
            )}
            {lead.status !== 'CONVERTED' && (
              <>
                <Select
                  value={lead.status}
                  onChange={(e) => void handleStatusChange(e.target.value)}
                  disabled={busy}
                  aria-label="Lead status"
                >
                  {LEAD_STATUSES.filter((s) => s !== 'CONVERTED').map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
                <Button variant="primary" size="sm" loading={busy} onClick={handleConvert}>
                  Convert to Member
                </Button>
              </>
            )}
            {lead.convertedMemberId && (
              <Button href={`/admin/members/${lead.convertedMemberId}`} variant="neutral" size="sm">
                View Member Profile
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <h3 className="text-base font-bold text-ink">Log Interaction / Schedule Follow-Up</h3>
        <form onSubmit={handleAddActivity} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select value={activityType} onChange={(e) => setActivityType(e.target.value)} aria-label="Activity type">
              {CRM_ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
            <Select value={visibility} onChange={(e) => setVisibility(e.target.value)} aria-label="Visibility">
              {NOTE_VISIBILITIES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </Select>
            <Input
              type="datetime-local"
              value={followUpAt}
              onChange={(e) => setFollowUpAt(e.target.value)}
              aria-label="Follow-up date"
            />
          </div>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summary of call, visit, or next step..."
            rows={3}
          />
          <Button type="submit" variant="primary" size="sm" loading={busy}>
            Record Activity
          </Button>
        </form>
      </section>

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <h3 className="text-base font-bold text-ink">Activity Timeline</h3>
        {activities.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No activities recorded yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {activities.map((a) => (
              <div key={a.id} className="rounded-lg border border-ink/10 bg-canvas p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{a.activityType}</Badge>
                    <Badge tone="neutral">{a.visibility}</Badge>
                    <span className="text-xs font-semibold text-ink">{a.actorStaffName ?? 'System'}</span>
                  </div>
                  <span className="text-xs text-text-muted">{new Date(a.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-1.5 text-sm text-ink">{a.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function AdminLeadDetailPage() {
  const params = useParams<{ id: string }>()
  return (
    <AdminShell title="Lead Detail & Timeline" subtitle="Interactions, follow-up schedule, and member conversion">
      {({ accessToken }) => <LeadDetailContent accessToken={accessToken} leadId={params.id} />}
    </AdminShell>
  )
}
