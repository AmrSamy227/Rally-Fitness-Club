'use client'

import React from 'react'
import { motion } from 'framer-motion'

import { hours } from '../../shared/data/hours'
import { days, slots, today } from '../../shared/data/schedule'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

/** The week as seven lanes, with class start times marked on each. */
export function OpeningHours() {
  const now = today()
  return (
    <Section id="hours" tone="flame" edge="ink">
      <SectionHeading
        sectionId="hours"
        title="When we’re open"
        intro={
          <>
            Demo hours until the club confirms them. White marks are class start times;{' '}
            <a href={links.classes} className="font-semibold underline decoration-2 underline-offset-4 hover:no-underline">
              see the full week
            </a>
            .
          </>
        }
      />
      <div className="mt-10 lg:mt-14">
        <div aria-hidden="true" className={`${ROW} pb-2 text-sm max-md:hidden`}>
          <div className="relative col-start-2 h-6">
            {MARKS.map((mark) => (
              <span key={mark.label} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${across(mark.hour)}%` }}>
                {mark.label}
              </span>
            ))}
          </div>
        </div>
        <ul>
          {days.map((day, i) => {
            const row = hours.find((h) => h.days.includes((i + 6) % 7))
            const isToday = i === now
            const [open, close] = row ? row.time.split(' to ').map(hourOf) : [0, 0]
            return (
              <li key={day.name} aria-current={isToday ? 'date' : undefined} className={`${ROW} border-t border-line py-3.5 md:py-3`}>
                <span className={`text-lg ${isToday ? 'type-label' : ''}`}>
                  {day.name}
                  {isToday && ', today'}
                </span>
                <span className={`text-right tabular-nums md:order-3 ${isToday ? 'font-bold' : ''}`}>{row?.time ?? 'Closed'}</span>
                <div aria-hidden="true" className="relative max-md:col-span-2 max-md:h-5 md:order-2 md:h-9">
                  <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
                  {row && (
                    <motion.div
                      initial={{ scaleX: 0.4, opacity: 0 }}
                      whileInView={{ scaleX: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: Math.min(i, 5) * 0.04 }}
                      className="absolute inset-y-0 origin-left"
                      style={{ left: `${across(open)}%`, width: `${across(close) - across(open)}%` }}
                    >
                      <div className={`slant h-full rounded-[3px] ${isToday ? 'bg-ink' : 'bg-ink/55'}`} />
                    </motion.div>
                  )}
                  {slots
                    .filter((slot) => slot.day === i)
                    .map((slot) => (
                      <span
                        key={slot.id}
                        className="slant absolute inset-y-1 w-1 bg-paper md:inset-y-2 md:w-1.5"
                        style={{ left: `${across(clockHour(slot.start))}%` }}
                      />
                    ))}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}

const ROW = 'grid grid-cols-2 items-center gap-x-6 gap-y-2.5 md:grid-cols-[11rem_minmax(0,1fr)_9rem] md:gap-x-10'

/** The lanes run from 6 am to midnight. */
const across = (hour: number) => ((hour - 6) / 18) * 100

const MARKS = [
  { hour: 6, label: '6 am' },
  { hour: 12, label: 'Noon' },
  { hour: 18, label: '6 pm' },
  { hour: 24, label: 'Midnight' },
]

/** "1 pm" becomes 13, and midnight, as a closing time, 24. */
function hourOf(text: string) {
  const [, hour, minute, half] = text.match(/^(\d+)(?::(\d+))? (am|pm)$/) ?? []
  const value = (Number(hour) % 12) + (half === 'pm' ? 12 : 0) + Number(minute ?? 0) / 60
  return value || 24
}

function clockHour(start: string) {
  const [hour, minute] = start.split(':').map(Number)
  return hour + minute / 60
}
