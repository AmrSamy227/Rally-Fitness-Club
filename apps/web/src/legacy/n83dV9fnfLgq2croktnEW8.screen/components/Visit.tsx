'use client'

import React from 'react'

import { hours } from '../../shared/data/hours'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { links } from '../../shared/site/links'

/** The way out of the tour is the way in to the club. */
export function Visit() {
  const { joinWith } = useJoin()
  return (
    <Section id="visit" tone="flame" edge="ink">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-end lg:gap-20">
        <Reveal>
          <h2 id="visit-title" className="type-display text-[clamp(2.25rem,7.6vw,7rem)]">
            Now walk it for real
          </h2>
          <p className="mt-6 max-w-[46ch] text-lg">
            Leave your name and number, and the club calls you back to arrange a visit. Joining can wait until you have
            seen it.
          </p>
          <div className="mt-8 flex flex-col gap-3 px-2 sm:flex-row sm:gap-5">
            <Button size="lg" onClick={() => joinWith({ about: 'Visiting the club' })}>
              Plan a visit
            </Button>
            <Button href={links.memberships} size="lg" variant="line">
              Compare plans
            </Button>
          </div>
        </Reveal>
        <div>
          <h3 className="type-label text-xl">When the doors are open</h3>
          <dl className="mt-3 border-b border-line">
            {hours.map((h) => (
              <div key={h.label} className="flex flex-wrap justify-between gap-x-6 border-t border-line py-3.5">
                <dt>{h.label}</dt>
                <dd className="font-semibold tabular-nums">{h.time}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3">Sample hours, to be confirmed by the club.</p>
        </div>
      </div>
    </Section>
  )
}
