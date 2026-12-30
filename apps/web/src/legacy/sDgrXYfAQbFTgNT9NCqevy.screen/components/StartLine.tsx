'use client'

import React from 'react'

import { specialties } from '../../shared/data/coaching'
import { trainers, type Trainer } from '../../shared/data/trainers'
import { Container, Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

type Props = { picked: string; onPick: (id: string) => void; matching: Trainer[] }

/**
 * Five coaches shoulder to shoulder on one black line. Everyone who fits the chosen
 * specialty has an orange lane standing behind them; the rest fade back. On a phone
 * the line is swiped, and holds only the coaches who fit.
 */
export function StartLine({ picked, onPick, matching }: Props) {
  return (
    <Section id="line-up" tone="paper" contained={false} className="pt-8 pb-0 lg:pt-16 lg:pb-0">
      <Container>
        <SectionHeading
          as="h1"
          sectionId="line-up"
          title="Pick your pacer"
          intro="Five coaches, five ways forward. Choose what you want to work on and see who steps up."
        />
        <div
          role="group"
          aria-label="Filter coaches by specialty"
          className="-mx-5 mt-5 flex flex-nowrap gap-3 overflow-x-auto px-6 py-1 [scrollbar-width:none] sm:mx-0 sm:px-2 md:mt-8 md:flex-wrap md:gap-x-4 md:gap-y-2.5 md:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
          {[{ id: 'all', name: 'Everyone' }, ...specialties].map((s) => {
            const on = s.id === picked
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => onPick(s.id)}
                className={`group/pick type-label relative isolate min-h-10 shrink-0 cursor-pointer px-4 text-sm whitespace-nowrap transition-colors duration-150 ease-run md:min-h-11 md:text-base ${on ? 'text-paper' : 'text-ink'}`}
              >
                <span
                  aria-hidden="true"
                  className={`slant absolute inset-0 -z-10 rounded-[3px] transition-colors duration-150 ease-run ${on ? 'bg-ink' : 'bg-ink/8 group-hover/pick:bg-ink/16'}`}
                />
                {s.name}
              </button>
            )
          })}
        </div>
      </Container>

      {/* Multiply drops the white studio background, so the lanes show through behind each coach. */}
      <ul
        aria-label="Coaches"
        className="isolate mx-auto mt-4 flex max-w-[1680px] snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto bg-paper px-5 [scroll-padding-inline:1.25rem] sm:px-8 md:mt-8 md:grid md:grid-cols-5 md:overflow-visible md:px-6 lg:mt-6 lg:px-12 [&::-webkit-scrollbar]:hidden"
      >
        {trainers.map((coach) => (
          <Lane key={coach.id} coach={coach} on={matching.includes(coach)} />
        ))}
      </ul>
    </Section>
  )
}

function Lane({ coach, on }: { coach: Trainer; on: boolean }) {
  return (
    <li className={`w-[68vw] max-w-80 shrink-0 snap-start md:block md:w-auto md:max-w-none md:min-w-0 ${on ? '' : 'hidden'}`}>
      <a href={links.trainer(coach.id)} className="group/lane block focus-visible:-outline-offset-4">
        <span className="relative block overflow-hidden pt-6 md:overflow-x-visible md:overflow-y-clip md:pt-10">
          <span
            aria-hidden="true"
            className={`absolute inset-x-[17%] top-[6%] -bottom-2 transition-[translate] duration-300 ease-run motion-reduce:transition-none ${on ? 'translate-y-0 group-hover/lane:-translate-y-[4%]' : 'translate-y-full'}`}
          >
            <span className="slant block h-[110%] bg-flame" />
          </span>
          <img
            src={coach.photo}
            alt={`Placeholder portrait of ${coach.first} ${coach.last}`}
            width={928}
            height={1152}
            className={`relative block h-auto w-[140%] max-w-none origin-bottom -translate-x-[14.3%] mix-blend-multiply brightness-110 contrast-125 transition-opacity duration-200 ease-run ${on ? 'opacity-100' : 'opacity-35 group-hover/lane:opacity-70 group-focus-visible/lane:opacity-70'}`}
            style={{ scale: String(coach.zoom) }}
          />
        </span>
        <span className="block border-t-8 border-ink pt-4 pr-4 pb-12 lg:pb-16">
          <span className="type-display block text-[1.75rem] md:text-[clamp(1.125rem,2.4vw,2.5rem)]">{coach.first}</span>
          <span className="mt-2 block leading-snug text-soft">{coach.focus}</span>
          <span className="mt-2 inline-block font-semibold underline decoration-flame decoration-2 underline-offset-4 transition-colors duration-150 ease-run group-hover/lane:decoration-ink">
            See profile
          </span>
        </span>
      </a>
    </li>
  )
}
