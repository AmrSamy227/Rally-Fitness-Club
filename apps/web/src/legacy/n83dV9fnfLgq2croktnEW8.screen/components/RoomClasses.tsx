'use client'

import React from 'react'

import type { FacilityId } from '../../shared/data/facilities'
import { classTypes, clock, coachesOfClass, days, slots } from '../../shared/data/schedule'
import { links } from '../../shared/site/links'

/** What runs in a room and when, read off the club's one timetable. */
export function RoomClasses({ room, title = 'Classes in this room' }: { room: FacilityId; title?: string }) {
  const here = slots.filter((s) => s.room === room)
  const types = classTypes.filter((t) => here.some((s) => s.type === t.id))
  return (
    <div>
      <h3 className="type-label text-xl">{title}</h3>
      <ul className="mt-3 border-b border-line">
        {types.map((type) => (
          <li key={type.id} className="border-t border-line py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <a
                href={links.classType(type.id)}
                className="type-label inline-flex min-h-11 items-center text-lg underline decoration-2 underline-offset-4 hover:decoration-4"
              >
                {type.name}
              </a>
              <p>
                with{' '}
                {coachesOfClass(type.id).map((coach, i) => (
                  <React.Fragment key={coach.id}>
                    {i > 0 && ' and '}
                    <a
                      href={links.trainer(coach.id)}
                      className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:decoration-2"
                    >
                      {coach.first}
                    </a>
                  </React.Fragment>
                ))}
              </p>
            </div>
            <ul aria-label={`${type.name} times`} className="flex flex-wrap gap-x-5 gap-y-1 text-soft tabular-nums">
              {here
                .filter((s) => s.type === type.id)
                .map((s) => (
                  <li key={s.id} className="whitespace-nowrap">
                    {days[s.day].short} {clock(s.start)}
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  )
}
