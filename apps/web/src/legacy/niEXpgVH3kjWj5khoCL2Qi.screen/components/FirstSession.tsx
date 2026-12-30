'use client'

import React from 'react'

import { coaching } from '../../shared/data/coaching'
import type { Trainer } from '../../shared/data/trainers'
import { Reveal } from '../../shared/kit/Reveal'
import { Container, Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

/** One hour drawn to scale: each part's bar is as wide as the time it takes. */
export function FirstSession({ coach }: { coach: Trainer }) {
  const { action, move } = coaching[coach.id]
  const parts = [
    { minutes: 10, name: 'Talk', copy: 'Your goal, your week, and anything that hurts.' },
    { minutes: 35, name: 'Move', copy: move },
    { minutes: 15, name: 'Plan', copy: 'What to do next, and when to meet again.' },
  ]
  return (
    <Section id="first-session" tone="ink" contained={false} className="pt-0 lg:pt-0">
      <img
        src={action.src}
        alt={action.alt}
        loading="lazy"
        width={1376}
        height={768}
        style={{ objectPosition: action.focus }}
        className="block aspect-4/3 h-auto w-full object-cover sm:aspect-video lg:aspect-21/9 lg:[clip-path:polygon(0_0,100%_0,86.1%_100%,0_100%)]"
      />
      <Container className="mt-12 lg:mt-16">
        <SectionHeading
          sectionId="first-session"
          title="Your first hour"
          intro={`How a first one-to-one with ${coach.first} could run. A demo outline, not a fixed programme.`}
        />
        <Reveal className="mt-10 lg:mt-14">
          <ol className="grid gap-8 lg:grid-cols-[minmax(0,10fr)_minmax(0,35fr)_minmax(0,15fr)] lg:gap-4">
            {parts.map((part) => (
              <li key={part.name}>
                <span
                  aria-hidden="true"
                  className={`slant ml-1 block h-5 ${part.name === 'Move' ? 'bg-mark' : 'bg-fg'} w-(--share) lg:w-auto`}
                  style={{ '--share': `${(part.minutes / 35) * 96}%` } as React.CSSProperties}
                />
                <h3 className="mt-5 flex flex-wrap items-baseline gap-x-3">
                  <span className="type-display text-3xl">{part.name}</span>
                  <span className="whitespace-nowrap text-soft">{part.minutes} min</span>
                </h3>
                <p className="mt-2 max-w-[44ch] text-lg text-soft">{part.copy}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </Container>
    </Section>
  )
}
