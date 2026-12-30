'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

import { classType, clock, coachOf, days, roomOf, today, whenOf } from '../../shared/data/schedule'
import { Button } from '../../shared/kit/Button'
import { ClassDetail } from './ClassDetail'
import { categoryOf, levelOf, PAINT, rank, type Board } from './guide'
import { LevelBars } from './LevelBars'

type Props = Board & { day: number; onDay: (day: number) => void; onClear: () => void }

/** Phone and tablet: one day at a time. The days stay in reach under the header while you scroll. */
export function DayLanes({ matching, open, onToggle, onMoveTo, onClose, day, onDay, onClear }: Props) {
  const shown = matching.filter((s) => s.day === day)
  const next = matching.find((s) => s.day > day) ?? matching.find((s) => s.day !== day)
  return (
    <div className="mt-2 min-[74rem]:hidden">
      <div
        role="group"
        aria-label="Day of the week"
        className="sticky top-16 z-20 -mx-5 flex gap-1 bg-ink px-7 py-3 sm:-mx-8 sm:gap-1.5 sm:px-10 lg:top-[72px]"
      >
        {days.map((d, i) => {
          const count = matching.filter((s) => s.day === i).length
          const on = i === day
          return (
            <button
              key={d.name}
              type="button"
              aria-pressed={on}
              aria-label={`${d.name}${i === today() ? ', today' : ''}, ${count} ${count === 1 ? 'class' : 'classes'}`}
              onClick={() => onDay(i)}
              className={`relative isolate flex min-h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center transition-colors duration-150 ease-run ${on ? 'text-ink' : 'text-paper'}`}
            >
              <span
                aria-hidden="true"
                className={`slant absolute inset-0 -z-10 rounded-[3px] transition-colors duration-150 ease-run ${on ? 'bg-paper' : 'bg-paper/12'}`}
              />
              <span className="type-label text-[0.9375rem] leading-tight">{d.short}</span>
              <span className="text-sm leading-tight tabular-nums">{count || '–'}</span>
              {i === today() && <span aria-hidden="true" className="slant absolute inset-x-1.5 -bottom-1.5 h-1 bg-flame" />}
            </button>
          )
        })}
      </div>

      <h3 className="type-display mt-5 text-[clamp(1.75rem,8vw,2.75rem)]">
        {days[day].name}
        {day === today() && <span className="type-label ml-3 text-base text-mark normal-case">Today</span>}
      </h3>

      <motion.div
        key={day}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className="mt-4"
      >
        {shown.length > 0 ? (
          <ol className="border-b border-line">
            {shown.map((slot) => {
              const on = open?.id === slot.id
              const paint = PAINT[categoryOf(slot)]
              const name = classType(slot.type).name
              const [time, half] = clock(slot.start).split(' ')
              return (
                <li key={slot.id} className="border-t border-line py-2.5">
                  <button
                    type="button"
                    data-slot={slot.id}
                    aria-expanded={on}
                    aria-controls={on ? `day-${slot.id}` : undefined}
                    aria-label={`${name}, ${whenOf(slot)}, ${slot.minutes} minutes, with ${coachOf(slot).first}, ${levelOf(slot)}`}
                    onClick={(event) => onToggle(slot, event.currentTarget)}
                    className="grid w-full scroll-mt-40 cursor-pointer grid-cols-[4.75rem_minmax(0,1fr)] items-stretch text-left sm:grid-cols-[7rem_minmax(0,1fr)]"
                  >
                    <span className="flex flex-col justify-center">
                      <span className="type-display text-[1.375rem] tabular-nums sm:text-[1.75rem]">{time}</span>
                      <span className="mt-1 text-sm text-soft">
                        {half}, {slot.minutes} min
                      </span>
                    </span>
                    {/* The lane runs on past the edge of the screen. */}
                    <span
                      className={`relative isolate -mr-5 flex min-h-20 items-center gap-3 py-3 pr-5 pl-7 sm:-mr-8 sm:pr-8 ${on ? 'text-ink' : paint.text}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`slant absolute inset-y-0 -right-8 left-3 -z-10 rounded-[3px] ${on ? 'bg-paper' : paint.box}`}
                      />
                      <span className="min-w-0 grow">
                        <span className="type-label block text-lg leading-tight sm:text-xl">{name}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
                          <LevelBars rank={rank(levelOf(slot))} />
                          {levelOf(slot)}, {coachOf(slot).first}
                          <span className="hidden sm:inline">in the {roomOf(slot).name.toLowerCase()}</span>
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        size={22}
                        strokeWidth={2.5}
                        className={`shrink-0 transition-transform duration-150 ease-run ${on ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>
                  {on && (
                    <div className="-mx-5 mt-2.5 sm:mx-0">
                      <ClassDetail id={`day-${slot.id}`} slot={slot} onMoveTo={onMoveTo} onClose={onClose} />
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        ) : next ? (
          <div className="border-y border-line py-8">
            <p className="text-lg">
              No match on {days[day].name}. The next is {classType(next.type).name}, {whenOf(next)}.
            </p>
            <Button className="mt-5 ml-2" onClick={() => onDay(next.day)}>
              Go to {days[next.day].name}
            </Button>
          </div>
        ) : (
          <div className="border-y border-line py-8">
            <p className="text-lg">No class in the week matches those filters.</p>
            <Button className="mt-5 ml-2" onClick={onClear}>
              Clear the filters
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  )
}
