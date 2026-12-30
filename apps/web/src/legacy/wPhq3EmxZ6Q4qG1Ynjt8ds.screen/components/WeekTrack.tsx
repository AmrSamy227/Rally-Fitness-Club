'use client'

import React from 'react'
import { motion } from 'framer-motion'

import { classType, clock, coachOf, days, slots, today, whenOf, type Slot } from '../../shared/data/schedule'
import { ClassDetail } from './ClassDetail'
import { categoryOf, levelOf, PAINT, rank, type Board } from './guide'
import { LevelBars } from './LevelBars'
import { laneRows, ticks, trackTotal, trackX, BLOCK } from './track'

const ROW = 76

/** Desktop: every day is a lane and every class sits at its hour. Classes that are filtered out leave their outline. */
export function WeekTrack({ matching, open, onToggle, onMoveTo, onClose }: Board) {
  return (
    <div className="mt-2 hidden min-[74rem]:block">
      <div aria-hidden="true" className="sticky top-[72px] z-20 flex h-10 items-center bg-ink">
        <span className="w-21 shrink-0" />
        <div className="relative h-full grow">
          {ticks.map((hour) => (
            <span
              key={hour}
              style={{ left: `${(trackX(hour) / trackTotal) * 100}%` }}
              className="absolute inset-y-0 flex items-center pl-2 text-sm whitespace-nowrap text-soft tabular-nums"
            >
              {clock(`${hour}:00`).replace(':00', '')}
            </span>
          ))}
        </div>
      </div>

      <ol className="border-b border-line">
        {days.map((d, i) => {
          const { rows, placed } = laneRows(slots.filter((s) => s.day === i))
          const isToday = i === today()
          return (
            <motion.li
              key={d.name}
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: i * 0.04 }}
              className="border-t border-line"
            >
              <div className="flex" style={{ height: rows * ROW }}>
                <h3 className={`flex w-21 shrink-0 flex-col justify-center ${isToday ? 'text-mark' : ''}`}>
                  <span aria-hidden="true" className="type-display text-[1.5rem]">
                    {d.short}
                  </span>
                  <span className="sr-only">{d.name}</span>
                  {isToday && <span className="mt-1 text-sm leading-none font-semibold">Today</span>}
                </h3>
                <ul className="relative grow">
                  {placed.map(({ slot, row }) => (
                    <li
                      key={slot.id}
                      className="absolute h-16"
                      style={{
                        left: `${(trackX(slot.start) / trackTotal) * 100}%`,
                        width: `calc(${(BLOCK / trackTotal) * 100}% - 8px)`,
                        top: row * ROW + 6,
                      }}
                    >
                      {matching.includes(slot) ? (
                        <Block
                          slot={slot}
                          on={open?.id === slot.id}
                          reach={(rows - 1 - row) * ROW + 7}
                          onToggle={onToggle}
                        />
                      ) : (
                        <span aria-hidden="true" className="slant block h-full rounded-[3px] bg-paper/6" />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              {open?.day === i && (
                <ClassDetail key={open.id} id={`week-${open.id}`} slot={open} onMoveTo={onMoveTo} onClose={onClose} />
              )}
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}

type BlockProps = {
  slot: Slot
  on: boolean
  /** Pixels from the block's foot to the detail it opens. */
  reach: number
  onToggle: Board['onToggle']
}

function Block({ slot, on, reach, onToggle }: BlockProps) {
  const name = classType(slot.type).name
  const paint = PAINT[categoryOf(slot)]
  const coach = coachOf(slot).first
  return (
    <button
      type="button"
      data-slot={slot.id}
      aria-expanded={on}
      aria-controls={on ? `week-${slot.id}` : undefined}
      aria-label={`${name}, ${whenOf(slot)}, ${slot.minutes} minutes, with ${coach}, ${levelOf(slot)}`}
      onClick={(event) => onToggle(slot, event.currentTarget)}
      className="group/block block h-full w-full scroll-mt-32 cursor-pointer text-left"
    >
      {/* The box leans; each line stands back up, so the text follows the leaning edge. */}
      <span
        className={`slant relative flex h-full flex-col justify-center gap-0.5 rounded-[3px] px-2.5 transition-[translate] duration-150 ease-run ${on ? 'bg-paper text-ink' : `${paint.box} ${paint.text} group-hover/block:translate-x-1`}`}
      >
        <span className="flex skew-x-[18deg] items-center gap-1.5 text-sm leading-4 tabular-nums">
          <strong>{clock(slot.start).split(' ')[0]}</strong>
          <span className="min-w-0 truncate">{coach}</span>
          <span className="ml-auto">
            <LevelBars rank={rank(levelOf(slot))} />
          </span>
        </span>
        <span className="type-label skew-x-[18deg] text-[0.9375rem] leading-[1.1]">{name}</span>
        {on && <span aria-hidden="true" className="absolute inset-x-0 top-full bg-paper" style={{ height: reach, transform: `translateY(-1px)` }} />}
      </span>
    </button>
  )
}
