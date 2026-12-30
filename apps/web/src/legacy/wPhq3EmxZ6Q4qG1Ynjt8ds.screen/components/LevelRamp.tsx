'use client'

import React from 'react'

import { slots } from '../../shared/data/schedule'
import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'
import { levelOf, levels, type Level } from './guide'

/** Three steps up. Each one opens its classes in the timetable. */
export function LevelRamp({ onShow }: { onShow: (level: Level) => void }) {
  return (
    <Section id="levels" tone="flame" edge="ink">
      <SectionHeading
        sectionId="levels"
        title="Which level?"
        intro="Start lower than you think. You can move up whenever it feels easy, and every coach can scale a move for you."
      />
      <ol className="mt-12 grid gap-10 lg:mt-6 lg:grid-cols-3 lg:gap-0">
        {levels.map((level, i) => {
          const count = slots.filter((s) => levelOf(s) === level).length
          return (
            <li key={level} className="flex flex-col lg:justify-end">
              <span aria-hidden="true" className={`slant origin-bottom bg-ink ${STEPS[i].height}`} />
              <div className="flex flex-col items-start pt-5 lg:min-h-56 lg:pr-10">
                <h3 className="type-display text-[clamp(1.5rem,2.3vw,2rem)]">{level}</h3>
                <p className="mt-3 mb-5 max-w-[40ch]">{STEPS[i].about}</p>
                <button
                  type="button"
                  aria-label={`See ${count} ${level.toLowerCase()} classes in the week`}
                  onClick={() => onShow(level)}
                  className="mt-auto min-h-11 cursor-pointer font-semibold underline underline-offset-4 tabular-nums hover:decoration-2"
                >
                  See {count} classes
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-12 flex flex-col items-start gap-6 border-t border-line pt-8 lg:flex-row lg:items-center lg:justify-between">
        <p className="max-w-[52ch] text-lg">Still not sure? Tell us how you train now and ask where to begin.</p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pl-2">
          <Button href={links.join} size="lg">
            Ask us
          </Button>
          <a
            href={links.memberships}
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:decoration-2"
          >
            Compare memberships
          </a>
        </div>
      </div>
    </Section>
  )
}

const STEPS = [
  { height: 'h-4 w-1/3 lg:h-10 lg:w-full', about: 'New to the class, or back after a break. Moves are taught from the start and rests are long.' },
  { height: 'h-4 w-2/3 lg:h-20 lg:w-full', about: 'You know the basic moves and can keep going for a whole session. The pace picks up.' },
  { height: 'h-4 w-full lg:h-32 lg:w-full', about: 'You train most weeks and want to be pushed. Heavier, faster, shorter rests.' },
]
