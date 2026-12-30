'use client'

import React from 'react'
import { motion } from 'framer-motion'

import { coaching, specialties, specialtyNames } from '../../shared/data/coaching'
import { classesOfCoach } from '../../shared/data/schedule'
import type { Trainer } from '../../shared/data/trainers'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

type Props = { picked: string; onClear: () => void; matching: Trainer[] }

/** The same team, to read and compare. Follows the filter above. */
export function StartList({ picked, onClear, matching }: Props) {
  const specialty = specialties.find((s) => s.id === picked)
  return (
    <Section id="start-list" tone="ink" edge="flame">
      <SectionHeading
        sectionId="start-list"
        title="The start list"
        intro="Placeholder team: names, photos, years and bios are demo content until the club adds its own coaches."
      />
      <div className="mt-10 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-2 lg:mt-14">
        <p aria-live="polite" className="type-label text-lg">
          {specialty
            ? `${matching.length} ${matching.length === 1 ? 'coach' : 'coaches'} for ${specialty.name.toLowerCase()}`
            : `All ${matching.length} coaches`}
        </p>
        {specialty && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 cursor-pointer underline decoration-mark decoration-2 underline-offset-4 transition-colors duration-150 ease-run hover:text-mark"
          >
            Show everyone
          </button>
        )}
      </div>
      <motion.ol
        key={picked}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className="mt-3 border-t-2 border-fg"
      >
        {matching.map((coach) => (
          <Entry key={coach.id} coach={coach} />
        ))}
      </motion.ol>
    </Section>
  )
}

function Entry({ coach }: { coach: Trainer }) {
  const { joinWith } = useJoin()
  return (
    <li className="grid gap-x-10 gap-y-6 border-b border-line py-10 md:grid-cols-2 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-x-14 lg:py-14">
      <div>
        <h3 className="type-display text-[clamp(2rem,4vw,3.5rem)]">
          <a href={links.trainer(coach.id)} className="transition-colors duration-150 ease-run hover:text-mark">
            {coach.first}
            <br />
            {coach.last}
          </a>
        </h3>
        <p className="type-label mt-4 text-lg">{coach.focus}</p>
      </div>

      <div>
        <p className="max-w-[50ch] text-lg">{coach.intro}</p>
        <p className="mt-4 text-soft">
          <span className="sr-only">Specialties: </span>
          {specialtyNames(coach.id).join(', ')}
        </p>
      </div>

      <div className="flex flex-col gap-6 md:col-span-2 lg:col-span-1">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <dt className="text-soft">Coaching</dt>
            <dd className="font-semibold">{coaching[coach.id].years} years (demo)</dd>
          </div>
          <div>
            <dt className="text-soft">Leads</dt>
            <dd className="flex flex-wrap gap-x-5">
              {classesOfCoach(coach.id).map((c) => (
                <a
                  key={c.id}
                  href={links.classType(c.id)}
                  className="flex min-h-11 items-center font-semibold underline decoration-mark decoration-2 underline-offset-4 transition-colors duration-150 ease-run hover:text-mark"
                >
                  {c.name}
                </a>
              ))}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-5 px-2 lg:mt-auto">
          <Button onClick={() => joinWith({ about: `Training with ${coach.first}` })}>Train with {coach.first}</Button>
          <Button href={links.trainer(coach.id)} variant="line" aria-label={`${coach.first} ${coach.last}, full profile`}>
            Profile
          </Button>
        </div>
      </div>
    </li>
  )
}
