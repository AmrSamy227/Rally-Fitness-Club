'use client'

import React, { useEffect, useState } from 'react'
import type { TrainerProfileDto } from '@rally/shared'

import { Section } from '@/components/brand/Section'
import { TrainerCarousel } from '@/components/trainers/TrainerCarousel'
import { Badge, Button, Skeleton } from '@/components/ui'
import { fetchPublicTrainers } from '@/lib/api/pt'

export function TrainersClient() {
  const [liveTrainers, setLiveTrainers] = useState<TrainerProfileDto[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchPublicTrainers()
      .then((data) => {
        if (active && data) setLiveTrainers(data)
      })
      .catch(() => null)
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <Section id="coaches" tone="flame">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="type-display text-4xl sm:text-5xl">Coaches &amp; Trainers</h1>
            <p className="mt-3 text-base text-soft">
              Meet the RALLY coaching roster across strength, conditioning, cycling, mobility, and personal training.
            </p>
          </div>
          <Button href="/portal" variant="neutral" size="sm">
            Book PT in Portal
          </Button>
        </div>

        <TrainerCarousel />
      </Section>

      <Section id="roster" tone="ink">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Live Coaching Availability</h2>
            <p className="mt-1 text-sm text-soft">
              Real-time trainer statuses, specialties, and weekly branch schedules.
            </p>
          </div>
          <Badge tone="flame">LIVE API</Badge>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : liveTrainers && liveTrainers.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {liveTrainers.map((t) => (
              <div key={t.id} className="rounded-lg border border-paper/15 bg-paper/5 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold">{t.displayName}</h3>
                    <p className="text-xs text-soft">{t.focus}</p>
                  </div>
                  <Badge tone={t.isBookable ? 'flame' : 'neutral'}>
                    {t.isBookable ? 'Bookable' : 'Roster'}
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-soft">{t.bio}</p>
                {t.specialties.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {t.specialties.map((s) => (
                      <Badge key={s} tone="neutral">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-sm text-soft">
            Live coaching roster is currently unavailable offline; interactive preview above remains active.
          </p>
        )}
      </Section>
    </>
  )
}
