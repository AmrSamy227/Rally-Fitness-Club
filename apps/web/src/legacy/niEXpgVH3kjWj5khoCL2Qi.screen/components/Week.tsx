'use client'

import React from 'react'

import { classType, clock, days, roomOf, slotsOfCoach } from '../../shared/data/schedule'
import type { Trainer } from '../../shared/data/trainers'
import { Button } from '../../shared/kit/Button'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

/** The coach's week: seven columns on a desktop, only the working days on smaller screens. */
export function Week({ coach }: { coach: Trainer }) {
  const mine = slotsOfCoach(coach.id)
  return (
    <Section id="week" tone="paper" edge="flame">
      <SectionHeading
        sectionId="week"
        title={`Catch ${coach.first} in class`}
        intro="Want to try a group session first? Pick one to see what it involves."
        action={
          <Button href={links.classes} variant="line" className="mx-2">
            Full timetable
          </Button>
        }
      />
      <Reveal className="mt-10 lg:mt-14">
        <ol className="grid border-t-2 border-fg lg:grid-cols-7">
          {days.map((day, i) => {
            const today = mine.filter((s) => s.day === i)
            return (
              <li
                key={day.name}
                className={`grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-b border-line py-4 lg:block lg:border-b-0 lg:border-l lg:px-3 lg:py-5 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0 ${today.length ? 'grid' : 'hidden'}`}
              >
                <h3 className={`type-label pt-2 text-base lg:pt-0 ${today.length ? '' : 'text-soft'}`}>{day.name}</h3>
                {today.length ? (
                  <ul className="grid gap-4 lg:mt-5">
                    {today.map((slot) => {
                      const type = classType(slot.type)
                      return (
                        <li key={slot.id}>
                          <a href={links.classType(type.id)} className="group/slot block py-2 lg:py-0">
                            <span aria-hidden="true" className="slant mb-3 ml-1 block h-2 w-10 bg-flame" />
                            <span className="type-label block text-xl whitespace-nowrap tabular-nums">{clock(slot.start)}</span>
                            <span className="mt-1 block leading-snug font-semibold underline decoration-line decoration-2 underline-offset-4 transition-colors duration-150 ease-run group-hover/slot:decoration-ink">
                              {type.name}
                            </span>
                            <span className="mt-1 block text-sm text-soft">
                              {slot.minutes} min, {roomOf(slot).name.toLowerCase()}
                            </span>
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="mt-5 text-soft">No classes</p>
                )}
              </li>
            )
          })}
        </ol>
        <p className="mt-6 text-soft">
          Demo timetable, to be confirmed by the club. See the{' '}
          {[...new Set(mine.map((s) => s.room))].map((room, i) => {
            const slot = mine.find((s) => s.room === room)!
            return (
              <React.Fragment key={room}>
                {i > 0 && ' and the '}
                <a href={links.facility(room)} className="text-fg underline underline-offset-4">
                  {roomOf(slot).name.toLowerCase()}
                </a>
              </React.Fragment>
            )
          })}{' '}
          where {coach.first} teaches.
        </p>
      </Reveal>
    </Section>
  )
}
