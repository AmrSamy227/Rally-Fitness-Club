'use client'

import React from 'react'

import { classTypes, clock, days, slots, type ClassTypeId } from '@/legacy/shared/data/schedule'

type Props = {
  type: ClassTypeId | null
  day: number
  onType: (type: ClassTypeId | null) => void
  onDay: (day: number) => void
}

/** Wrapping chips on phone and tablet, a standing list on desktop. A chosen class opens its week. */
export function ClassFilter({ type, day, onType, onDay }: Props) {
  const chosen = classTypes.find((t) => t.id === type)
  return (
    <div className="min-w-0">
      <div role="group" aria-label="Class type" className="flex flex-wrap gap-x-4 gap-y-2.5 px-2 lg:flex-col lg:gap-1.5">
        {[{ id: null, name: 'All classes' }, ...classTypes].map((t) => {
          const on = t.id === type
          return (
            <button
              key={t.name}
              type="button"
              aria-pressed={on}
              onClick={() => onType(t.id)}
              className="group/type type-label relative isolate flex min-h-11 cursor-pointer items-center px-3.5 text-left text-base whitespace-nowrap lg:px-5 lg:text-lg"
            >
              <span
                aria-hidden="true"
                className={`slant absolute inset-0 -z-10 rounded-[3px] transition-colors duration-150 ease-run ${on ? 'bg-flame' : 'bg-ink/8 group-hover/type:bg-ink/16 lg:bg-transparent'}`}
              />
              {t.name}
            </button>
          )
        })}
      </div>

      {chosen && (
        <div className="mt-6 lg:border-t lg:border-line lg:pt-6">
          <p className="max-w-[46ch] text-soft">{chosen.about}</p>
          <ul aria-label={`${chosen.name} this week`} className="mt-3 flex flex-wrap gap-x-6 lg:block">
            {slots
              .filter((s) => s.type === chosen.id)
              .map((s) => (
                <li key={`${s.day}-${s.start}`}>
                  <button
                    type="button"
                    aria-pressed={s.day === day}
                    aria-label={`${days[s.day]?.name}, ${clock(s.start)}`}
                    onClick={() => onDay(s.day)}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 tabular-nums underline-offset-4 hover:underline ${s.day === day ? 'font-bold' : ''}`}
                  >
                    <span className="lg:w-10">{days[s.day]?.short}</span>
                    {clock(s.start)}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  )
}
