'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import type {
  AccessLogDto,
  AccessPointDto,
  CheckInResultDto,
  PtSessionDto,
  PublicBranchDto,
  ReceptionLookupItemDto,
} from '@rally/shared'

import { Wordmark } from '@/components/brand/Wordmark'
import { Badge, Button, ErrorState, Input, Select, StatusBadge } from '@/components/ui'
import { fetchOperationalBranches } from '@/lib/api/memberships'
import { checkInReceptionPtBookingRemote, fetchReceptionPtBookings } from '@/lib/api/pt'
import {
  fetchReceptionAccessPoints,
  receptionCheckIn,
  receptionCheckOut,
  receptionFeed,
  receptionLookup,
} from '@/lib/api/reception'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

export function ReceptionClient() {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [branches, setBranches] = useState<PublicBranchDto[]>([])
  const [selectedBranchId, setSelectedBranchId] = useState<string>('')
  const [accessPoints, setAccessPoints] = useState<AccessPointDto[]>([])
  const [selectedGateId, setSelectedGateId] = useState<string>('')
  const [credentialType, setCredentialType] = useState<'QR' | 'BARCODE' | 'MANUAL'>('QR')
  const [credentialValue, setCredentialValue] = useState('')
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupResults, setLookupResults] = useState<ReceptionLookupItemDto[]>([])
  const [feed, setFeed] = useState<AccessLogDto[]>([])
  const [ptBookings, setPtBookings] = useState<PtSessionDto[]>([])
  const [lastResult, setLastResult] = useState<CheckInResultDto | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshFeed = useCallback(async (token: string, branchId?: string) => {
    const [items, ptItems] = await Promise.all([
      receptionFeed(token, branchId).catch(() => null),
      fetchReceptionPtBookings(token, branchId).catch(() => null),
    ])
    if (items) setFeed(items)
    if (ptItems) setPtBookings(ptItems)
  }, [])

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const supabase = createSupabaseBrowserClient()
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session?.access_token) {
          if (active) setError('Session unavailable. Please sign in again.')
          return
        }
        if (active) setAccessToken(session.access_token)

        const [branchList, gates] = await Promise.all([
          fetchOperationalBranches().catch(() => null),
          fetchReceptionAccessPoints(session.access_token).catch(() => null),
        ])

        if (!active) return
        const firstBranchId = branchList?.[0]?.id ?? ''
        if (branchList) {
          setBranches(branchList)
          setSelectedBranchId(firstBranchId)
        }
        if (gates) {
          setAccessPoints(gates)
          const firstGate = gates.find((g: AccessPointDto) => g.branchId === firstBranchId) ?? gates[0]
          if (firstGate) setSelectedGateId(firstGate.id)
        }
        await refreshFeed(session.access_token, firstBranchId || undefined)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load reception desk.')
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [refreshFeed])

  async function handleScanSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!accessToken || !selectedBranchId || !credentialValue.trim()) return
    setBusy(true)
    setError(null)
    try {
      const result = await receptionCheckIn(accessToken, {
        branchId: selectedBranchId,
        accessPointId: selectedGateId || undefined,
        credentialType,
        credentialValue: credentialValue.trim(),
      })
      setLastResult(result)
      setCredentialValue('')
      await refreshFeed(accessToken, selectedBranchId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in request failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handleManualCheckIn(memberId: string) {
    if (!accessToken || !selectedBranchId) return
    setBusy(true)
    setError(null)
    try {
      const result = await receptionCheckIn(accessToken, {
        branchId: selectedBranchId,
        accessPointId: selectedGateId || undefined,
        credentialType: 'MANUAL',
        memberId,
      })
      setLastResult(result)
      await refreshFeed(accessToken, selectedBranchId)
      if (lookupQuery.trim()) {
        const refreshed = await receptionLookup(accessToken, lookupQuery.trim()).catch(() => null)
        if (refreshed) setLookupResults(refreshed)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Manual check-in failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCheckOut(attendanceId: string) {
    if (!accessToken) return
    setBusy(true)
    setError(null)
    try {
      await receptionCheckOut(accessToken, attendanceId)
      setLastResult(null)
      await refreshFeed(accessToken, selectedBranchId || undefined)
      if (lookupQuery.trim()) {
        const refreshed = await receptionLookup(accessToken, lookupQuery.trim()).catch(() => null)
        if (refreshed) setLookupResults(refreshed)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-out failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handlePtCheckIn(bookingId: string) {
    if (!accessToken) return
    setBusy(true)
    setError(null)
    try {
      await checkInReceptionPtBookingRemote(accessToken, bookingId)
      await refreshFeed(accessToken, selectedBranchId || undefined)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PT check-in failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault()
    if (!accessToken || !lookupQuery.trim()) return
    setError(null)
    try {
      const rows = await receptionLookup(accessToken, lookupQuery.trim())
      setLookupResults(rows ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Member lookup failed.')
    }
  }

  const branchGates = accessPoints.filter((g) => !selectedBranchId || g.branchId === selectedBranchId)

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-ink/10 bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-3 text-ink">
            <Wordmark className="h-6 w-auto text-flame" />
            <span className="border-l border-ink/20 pl-3 text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Reception Desk
            </span>
          </Link>
          <Button href="/portal" variant="neutral" size="sm">
            Back to Portal
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {error && <ErrorState title="Reception Error" description={error} />}

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h1 className="text-xl font-bold tracking-tight text-ink">Front-Desk Check-In Scanner</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Scan QR / barcode or look up a member by name, phone, or member number.
          </p>

          <form onSubmit={handleScanSubmit} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              aria-label="Operational branch"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>

            <Select
              value={selectedGateId}
              onChange={(e) => setSelectedGateId(e.target.value)}
              aria-label="Access point"
            >
              {branchGates.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>

            <Select
              value={credentialType}
              onChange={(e) => setCredentialType(e.target.value as 'QR' | 'BARCODE' | 'MANUAL')}
              aria-label="Credential type"
            >
              <option value="QR">QR Payload</option>
              <option value="BARCODE">Barcode</option>
              <option value="MANUAL">Member Number / Phone</option>
            </Select>

            <Button type="submit" variant="primary" loading={busy}>
              Check In
            </Button>

            <div className="sm:col-span-4">
              <Input
                value={credentialValue}
                onChange={(e) => setCredentialValue(e.target.value)}
                placeholder="Paste RLY1:... QR token, 12-digit barcode, or RLY-2026-... member number"
              />
            </div>
          </form>

          {lastResult && (
            <div className="mt-4 rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={lastResult.decision} />
                  {lastResult.member && (
                    <span className="font-semibold text-ink">
                      {lastResult.member.fullName} ({lastResult.member.memberNumber})
                    </span>
                  )}
                </div>
                {lastResult.attendance && !lastResult.attendance.checkedOutAt && (
                  <Button
                    variant="neutral"
                    size="sm"
                    loading={busy}
                    onClick={() => handleCheckOut(lastResult.attendance!.id)}
                  >
                    Check Out Now
                  </Button>
                )}
              </div>
              {lastResult.reason && <p className="mt-1.5 text-xs text-text-secondary">{lastResult.reason}</p>}
              {lastResult.visitsRemaining !== null && (
                <p className="mt-1 text-xs font-semibold text-ink">
                  Visits remaining: {lastResult.visitsRemaining}
                </p>
              )}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h2 className="text-base font-bold text-ink">Quick Member Lookup</h2>
          <form onSubmit={handleLookup} className="mt-3 flex gap-2">
            <Input
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Search name, 010..., or RLY-..."
            />
            <Button type="submit" variant="neutral">
              Search
            </Button>
          </form>

          {lookupResults.length > 0 && (
            <div className="mt-4 space-y-2.5">
              {lookupResults.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{m.fullName}</span>
                      <code className="font-mono text-xs text-text-secondary">{m.memberNumber}</code>
                      <StatusBadge status={m.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {m.activeSubscription
                        ? `${m.activeSubscription.planName} (${m.activeSubscription.status})`
                        : 'No active subscription'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.openAttendanceId ? (
                      <Button
                        variant="neutral"
                        size="sm"
                        loading={busy}
                        onClick={() => handleCheckOut(m.openAttendanceId!)}
                      >
                        Check Out
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={busy}
                        onClick={() => handleManualCheckIn(m.id)}
                      >
                        Manual Check-In
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">PT Bookings (Branch)</h2>
          </div>
          {ptBookings.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">No PT sessions scheduled.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {ptBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{b.memberName ?? 'Member'}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      Coach: {b.trainerName ?? 'Trainer'} &bull; {new Date(b.scheduledStart).toLocaleString()}
                      {b.checkedInAt ? ' • Checked in' : ''}
                    </p>
                  </div>
                  {b.status === 'CONFIRMED' && !b.checkedInAt && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={busy}
                      onClick={() => handlePtCheckIn(b.id)}
                    >
                      Check In PT
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Live Access Feed</h2>
            <Button
              variant="neutral"
              size="sm"
              onClick={() => accessToken && void refreshFeed(accessToken, selectedBranchId || undefined)}
            >
              Refresh
            </Button>
          </div>
          {feed.length === 0 ? (
            <p className="mt-4 text-sm text-text-secondary">No scan events yet.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {feed.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={ev.decision} />
                      <Badge tone="neutral">{ev.rawMethod}</Badge>
                      <span className="font-medium text-ink">
                        {ev.memberName ?? 'Unrecognized Credential'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {ev.accessPointName ?? 'Gate'} &bull; {new Date(ev.createdAt).toLocaleString()}
                      {ev.denialReason ? ` • ${ev.denialReason}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
