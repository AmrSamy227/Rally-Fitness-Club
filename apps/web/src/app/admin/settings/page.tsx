'use client'

import React, { useCallback, useEffect, useState } from 'react'
import type { SiteSettingDto } from '@rally/shared'

import { Badge, Button, ErrorState, Input, Skeleton } from '@/components/ui'
import { fetchAdminSettings, updateAdminSetting } from '@/lib/api/admin'
import { AdminShell } from '../_components/AdminShell'

function SettingsContent({ accessToken }: { accessToken: string }) {
  const [settings, setSettings] = useState<SiteSettingDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [draftVal, setDraftVal] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchAdminSettings(accessToken)
      if (rows) setSettings(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings.')
    } finally {
      setLoading(false)
    }
  }, [accessToken])

  useEffect(() => {
    void load()
  }, [load])

  async function handleSave(s: SiteSettingDto) {
    if (!reason.trim()) return
    setBusy(true)
    setError(null)
    try {
      let parsed: unknown = draftVal
      if (typeof s.valueJson === 'boolean') {
        parsed = draftVal.trim().toLowerCase() === 'true'
      } else if (typeof s.valueJson === 'number') {
        parsed = Number(draftVal)
      } else {
        parsed = JSON.parse(draftVal)
      }
      await updateAdminSetting(accessToken, s.key, {
        valueJson: parsed,
        reason: reason.trim(),
      })
      setEditingKey(null)
      setReason('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update setting.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Skeleton className="h-56 w-full" />

  return (
    <div className="space-y-4">
      {error && <ErrorState title="Settings Error" description={error} />}

      <section className="rounded-xl border border-ink/10 bg-surface p-6">
        <h2 className="text-base font-bold text-ink">Allowlisted Policy Settings</h2>
        <p className="mt-1 text-xs text-text-secondary">
          Protected system keys are locked; every policy change requires an audited reason.
        </p>

        <div className="mt-4 space-y-3">
          {settings.map((s) => (
            <div key={s.key} className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-xs font-bold text-ink">{s.key}</code>
                    <Badge tone={s.editable ? 'flame' : 'neutral'}>
                      {s.editable ? 'Editable' : 'Protected'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">{s.description}</p>
                  <p className="mt-1 font-mono text-xs text-ink">
                    Current: {JSON.stringify(s.valueJson)}
                  </p>
                </div>

                {s.editable && (
                  <Button
                    variant="neutral"
                    size="sm"
                    onClick={() => {
                      setEditingKey(editingKey === s.key ? null : s.key)
                      setDraftVal(
                        typeof s.valueJson === 'object'
                          ? JSON.stringify(s.valueJson)
                          : String(s.valueJson),
                      )
                    }}
                  >
                    {editingKey === s.key ? 'Cancel' : 'Edit'}
                  </Button>
                )}
              </div>

              {editingKey === s.key && (
                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-ink/10 pt-3 sm:grid-cols-3">
                  <Input
                    value={draftVal}
                    onChange={(e) => setDraftVal(e.target.value)}
                    placeholder="New value"
                  />
                  <Input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Audit reason (required)"
                  />
                  <Button variant="primary" size="sm" loading={busy} onClick={() => void handleSave(s)}>
                    Save Policy
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default function AdminSettingsPage() {
  return (
    <AdminShell title="Settings & Policies" subtitle="Controlled policy configuration with mandatory audit trail">
      {({ accessToken }) => <SettingsContent accessToken={accessToken} />}
    </AdminShell>
  )
}
