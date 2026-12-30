'use client'

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

import { classTypes, clock, days, slots, today, type ClassTypeId } from '@/legacy/shared/data/schedule'
import { Button } from '@/legacy/shared/kit/Button'
import { Section } from '@/legacy/shared/kit/Section'
import { SectionHeading } from '@/legacy/shared/kit/SectionHeading'
import { ClassFilter } from './ClassFilter'
import { ClassRow } from './ClassRow'

/** One day at a time. The class filter recounts every day, so a whole week reads at a glance. */
export function Classes() {
  const [todayIdx, setTodayIdx] = useState(0)
  const [day, setDay] = useState(0)
  const [type, setType] = useState<ClassTypeId | null>(null)

  useEffect(() => {
    const idx = today()
    setTodayIdx(idx)
    setDay(idx)
  }, [])

  const matching = slots.filter((s) => !type || s.type === type)
  const shown = matching.filter((s) => s.day === day)
  const typeName = classTypes.find((t) => t.id === type)?.name
  const next = shown.length ? undefined : (matching.find((s) => s.day > day) ?? matching[0])

  return (
    <Section id="classes" tone="paper" edge="flame">
      <SectionHeading
        sectionId="classes"
        title="Find your hour"
        intro="Pick a day, or pick a class and see where it lands in the week. Found one? Ask us about it."
      />

      <div className="mt-10 grid gap-10 lg:mt-16 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[19rem_minmax(0,1fr)] xl:gap-20">
        <ClassFilter type={type} day={day} onType={setType} onDay={setDay} />

        <div className="min-w-0">
          <div role="group" aria-label="Day of the week" className="flex gap-1 px-2.5 sm:gap-1.5">
            {days.map((d, i) => {
              const count = matching.filter((s) => s.day === i).length
              const on = i === day
              return (
                <button
                  key={d.name}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${d.name}${i === todayIdx ? ', today' : ''}, ${count} ${count === 1 ? 'class' : 'classes'}`}
                  onClick={() => setDay(i)}
                  className={`group/day relative isolate flex min-h-16 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center transition-colors duration-150 ease-run ${on ? 'text-paper' : 'text-ink'}`}
                >
                  <span
                    aria-hidden="true"
                    className={`slant absolute inset-0 -z-10 rounded-[3px] transition-colors duration-150 ease-run ${on ? 'bg-ink' : 'bg-ink/8 group-hover/day:bg-ink/16'}`}
                  />
                  <span className="type-label text-base leading-tight">
                    <span className="xl:hidden">{d.short}</span>
                    <span className="hidden xl:inline">{d.name}</span>
                  </span>
                  <span className="text-sm leading-tight tabular-nums">{count || '–'}</span>
                  {i === todayIdx && (
                    <span aria-hidden="true" className="slant absolute inset-x-2 -bottom-2 h-1 bg-flame" />
                  )}
                </button>
              )
            })}
          </div>

          <p aria-live="polite" className="mt-8 text-soft">
            <strong className="font-semibold text-fg">
              {days[day]?.name}
              {day === todayIdx && ', today'}
            </strong>
            {' · '}
            {shown.length} {typeName ?? ''} {shown.length === 1 ? 'class' : 'classes'}
          </p>

          <div className="mt-3 lg:min-h-[31rem]">
            <motion.div
              key={`${day}-${type}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              {shown.length > 0 ? (
                <ol className="border-t-2 border-fg">
                  {shown.map((s) => (
                    <ClassRow key={s.start + s.type} slot={s} />
                  ))}
                </ol>
              ) : (
                next && (
                  <div className="border-t-2 border-fg py-10">
                    <p className="type-display text-[clamp(1.5rem,3.4vw,2.5rem)]">Rest day for this one</p>
                    <p className="mt-3 text-lg text-soft">
                      The next {typeName} class is {days[next.day]?.name} at {clock(next.start)}.
                    </p>
                    <Button className="mt-6 ml-2" onClick={() => setDay(next.day)}>
                      Go to {days[next.day]?.name}
                    </Button>
                  </div>
                )
              )}
            </motion.div>
          </div>
          <p className="mt-6 text-soft">Demo timetable. Real classes, times and coaches to be confirmed by the club.</p>
        </div>
      </div>
    </Section>
  )
}
