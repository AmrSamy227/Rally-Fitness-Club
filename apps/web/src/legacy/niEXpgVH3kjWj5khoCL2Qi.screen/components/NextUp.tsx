'use client'

import React from 'react'

import { trainers, type Trainer } from '../../shared/data/trainers'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

/** The ask, then the rest of the team for anyone still looking. */
export function NextUp({ coach }: { coach: Trainer }) {
  const { joinWith } = useJoin()
  return (
    <Section id="next-up" tone="flame" edge="ink">
      <SectionHeading
        sectionId="next-up"
        title={`Start with ${coach.first}`}
        intro={`Leave a name and a number. Your request goes to the form with ${coach.first}’s name on it.`}
        action={
          <div className="flex flex-wrap gap-5 px-2.5">
            <Button size="lg" onClick={() => joinWith({ about: `Training with ${coach.first}` })}>
              Train with {coach.first}
            </Button>
            <Button href={links.memberships} size="lg" variant="line">
              See plans
            </Button>
          </div>
        }
      />
      <h3 className="type-label mt-16 text-2xl lg:mt-24">Or meet the others</h3>
      <ul className="isolate mt-2 grid grid-cols-2 gap-x-4 gap-y-8 bg-flame md:grid-cols-4">
        {trainers
          .filter((t) => t.id !== coach.id)
          .map((t) => (
            <li key={t.id} className="min-w-0">
              <a href={links.trainer(t.id)} className="group/next block">
                <span className="block h-44 overflow-hidden sm:h-64">
                  <img
                    src={t.photo}
                    alt=""
                    loading="lazy"
                    width={928}
                    height={1152}
                    className="mx-auto h-auto w-full max-w-80 opacity-75 mix-blend-multiply brightness-110 contrast-125 transition-opacity duration-150 ease-run group-hover/next:opacity-100"
                  />
                </span>
                <span className="block border-t-4 border-fg pt-3">
                  <span className="type-label block text-xl underline-offset-4 group-hover/next:underline">{t.first}</span>
                  <span className="mt-1 block leading-snug">{t.focus}</span>
                </span>
              </a>
            </li>
          ))}
      </ul>
    </Section>
  )
}
