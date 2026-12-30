'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import type { PtSessionDto, TrainerAvailabilityDto } from '@rally/shared'

import { Wordmark } from '@/components/brand/Wordmark'
import { Badge, Button, ErrorState, Skeleton, StatusBadge } from '@/components/ui'
import {
  completeTrainerSessionRemote,
  fetchTrainerPortalBookings,
  fetchTrainerPortalMembers,
  fetchTrainerPortalSchedule,
  markTrainerNoShowRemote,
} from '@/lib/api/pt'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function TrainerClient() {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [schedule, setSchedule] = useState<TrainerAvailabilityDto[]>([])
  const [bookings, setBookings] = useState<PtSessionDto[]>([])
  const [members, setMembers] = useState<
    Array<{
      assignmentId: string
      assignmentType: string
      startedAt: string
      member: {
        id: string
        memberNumber: string
        fullName: string
        status: string
        trainingMode: string
      }
    }>
  >([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (token: string) => {
    const [sched, bks, mems] = await Promise.all([
      fetchTrainerPortalSchedule(token),
      fetchTrainerPortalBookings(token),
      fetchTrainerPortalMembers(token),
    ])
    if (sched) setSchedule(sched)
    if (bks) setBookings(bks)
    if (mems) setMembers(mems)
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
        await refresh(session.access_token)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load trainer portal.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [refresh])

  async function handleComplete(sessionId: string) {
    if (!accessToken) return
    setBusyId(sessionId)
    setError(null)
    try {
      await completeTrainerSessionRemote(accessToken, sessionId, {
        sessionNotes: 'Completed via Trainer Portal',
      })
      await refresh(accessToken)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete session.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleNoShow(sessionId: string) {
    if (!accessToken) return
    setBusyId(sessionId)
    setError(null)
    try {
      await markTrainerNoShowRemote(accessToken, sessionId, 'Member did not attend scheduled PT session.')
      await refresh(accessToken)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark no-show.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-ink/10 bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-3 text-ink">
            <Wordmark className="h-6 w-auto text-flame" />
            <span className="border-l border-ink/20 pl-3 text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Trainer Portal
            </span>
          </Link>
          <Button href="/portal" variant="neutral" size="sm">
            Back to Portal
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {error && <ErrorState title="Trainer Portal Error" description={error} />}

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h1 className="text-xl font-bold tracking-tight text-ink">My Weekly Schedule</h1>
          {loading ? (
            <Skeleton className="mt-4 h-16 w-full" />
          ) : schedule.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">No weekly availability windows configured.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {schedule.map((slot) => (
                <div key={slot.id} className="rounded-lg border border-ink/10 bg-canvas p-3 text-sm">
                  <div className="font-semibold text-ink">{DAY_NAMES[slot.dayOfWeek] ?? slot.dayOfWeek}</div>
                  <p className="text-xs text-text-secondary">
                    {slot.startTime} – {slot.endTime}
                    {slot.branchName ? ` • ${slot.branchName}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h2 className="text-base font-bold text-ink">PT Sessions</h2>
          {loading ? (
            <Skeleton className="mt-4 h-20 w-full" />
          ) : bookings.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">No PT sessions booked yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/10 bg-canvas p-4 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">
                        {b.memberName ?? 'Member'} ({b.memberNumber ?? '—'})
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      {new Date(b.scheduledStart).toLocaleString()} &bull; {b.branchName ?? 'Branch'}
                      {b.checkedInAt ? ' • Checked in' : ''}
                    </p>
                  </div>
                  {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        loading={busyId === b.id}
                        onClick={() => handleComplete(b.id)}
                      >
                        Complete Session
                      </Button>
                      <Button
                        variant="neutral"
                        size="sm"
                        loading={busyId === b.id}
                        onClick={() => handleNoShow(b.id)}
                      >
                        No-Show
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h2 className="text-base font-bold text-ink">Assigned Members</h2>
          {loading ? (
            <Skeleton className="mt-4 h-16 w-full" />
          ) : members.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">No members currently assigned.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {members.map((m) => (
                <div
                  key={m.assignmentId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                >
                  <div>
                    <span className="font-semibold text-ink">{m.member.fullName}</span>{' '}
                    <code className="font-mono text-xs text-text-secondary">{m.member.memberNumber}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{m.assignmentType}</Badge>
                    <StatusBadge status={m.member.status} />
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
