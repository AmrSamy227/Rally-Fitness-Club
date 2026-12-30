'use client'

import React from 'react'

import { features, plans } from '../../shared/data/plans'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

/** How much one-to-one time each plan holds, drawn as one block per session. */
export function OneToOne() {
  const { joinWith } = useJoin()
  const row = features.find((f) => f.label === 'Personal training')
  return (
    <Section id="one-to-one" tone="flame" edge="ink">
      <SectionHeading
        sectionId="one-to-one"
        title="Just you and a coach"
        intro="Personal training is an hour on your goal, at your level. Not sure who fits? Tell us the goal and we will suggest someone."
        action={
          <Button size="lg" className="mx-2" onClick={() => joinWith({ about: 'Personal Training' })}>
            Ask for a trainer
          </Button>
        }
      />
      <Reveal className="mt-12 lg:mt-16">
        <h3 className="type-label text-xl">Personal training in each plan</h3>
        <dl className="mt-4 border-t-2 border-fg">
          {plans.map((plan, i) => {
            const value = row?.values[i]
            const sessions = typeof value === 'string' ? parseInt(value, 10) || 0 : 0
            return (
              <div
                key={plan.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-4 border-b border-line py-5 md:grid-cols-[12rem_minmax(0,1fr)_12rem]"
              >
                <dt className="type-display text-3xl">{plan.name}</dt>
                <dd className="text-right font-semibold md:order-3">{value || 'Not included'}</dd>
                <dd aria-hidden="true" className="col-span-2 grid h-8 grid-cols-4 gap-2 px-2 md:order-2 md:col-span-1">
                  {Array.from({ length: 4 }, (_, n) => (
                    <span key={n} className={`slant ${n < sessions ? 'bg-ink' : 'border-2 border-line'}`} />
                  ))}
                </dd>
              </div>
            )
          })}
        </dl>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
          <p>Demo plans. Every one starts with a first session with a trainer.</p>
          <Button href={links.memberships} variant="line" className="mx-2">
            Compare plans
          </Button>
        </div>
      </Reveal>
    </Section>
  )
}
