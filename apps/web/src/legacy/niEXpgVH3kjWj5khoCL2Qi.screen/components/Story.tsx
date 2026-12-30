'use client'

import React from 'react'

import { coaching, specialtyNames } from '../../shared/data/coaching'
import type { Trainer } from '../../shared/data/trainers'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

export function Story({ coach }: { coach: Trainer }) {
  const { bio, expertise, years } = coaching[coach.id]
  return (
    <Section id="story" tone="paper" edge="ink">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <SectionHeading sectionId="story" layout="stack" title={`How ${coach.first} coaches`} />
          <div className="mt-8 grid max-w-[58ch] gap-5 text-lg lg:text-xl">
            {bio.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <h3 className="type-label mt-12 text-2xl">Come to {coach.first} for</h3>
          <ul className="mt-4 grid border-t-2 border-fg sm:grid-cols-2 sm:gap-x-10">
            {expertise.map((item) => (
              <li key={item} className="border-b border-line py-4 text-lg">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <Reveal className="lg:pt-3">
          <dl className="grid gap-8">
            <div>
              <dt className="text-soft">Experience, demo figure</dt>
              <dd className="mt-1">
                <span className="type-display text-7xl tabular-nums lg:text-8xl">{years}</span>{' '}
                <span className="type-label text-xl">years coaching</span>
              </dd>
            </div>
            <div className="border-t border-line pt-6">
              <dt className="text-soft">Specialties</dt>
              <dd className="mt-1 text-lg font-semibold">{specialtyNames(coach.id).join(', ')}</dd>
            </div>
            <div className="border-t border-line pt-6">
              <dt className="text-soft">Good for</dt>
              <dd className="mt-1 text-lg font-semibold">{coach.goodFor}</dd>
            </div>
            <div className="border-t border-line pt-6">
              <dt className="text-soft">Qualifications</dt>
              <dd className="mt-1 text-lg font-semibold">To be added by the club</dd>
            </div>
          </dl>
          <p className="mt-8 border-t border-line pt-6 text-soft">
            {coach.first} is a placeholder coach. The name, photos, years and bio are demo content.
          </p>
        </Reveal>
      </div>
    </Section>
  )
}
