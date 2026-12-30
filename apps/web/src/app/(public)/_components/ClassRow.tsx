'use client'

import React from 'react'

import { classType, clock, coachOf, roomOf, whenOf, type Slot } from '@/legacy/shared/data/schedule'
import { Button } from '@/legacy/shared/kit/Button'
import { useJoin } from '@/legacy/shared/kit/join'

/** Time, class, action. On a phone the time sits over the name, so nothing is squeezed. */
export function ClassRow({ slot }: { slot: Slot }) {
  const { joinWith } = useJoin()
  const name = classType(slot.type).name
  const [time, half] = clock(slot.start).split(' ')
  const when = whenOf(slot)
  return (
    <li className="grid gap-x-6 gap-y-4 border-b border-line py-6 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:items-center xl:grid-cols-[10rem_minmax(0,1fr)_auto]">
      <div className="flex items-center gap-4 sm:block">
        <p className="type-display text-[1.75rem] whitespace-nowrap tabular-nums xl:text-[2rem]">
          {time} <span className="type-label text-base normal-case">{half}</span>
        </p>
        <div className="flex items-center gap-2.5 pl-1 sm:mt-2.5">
          {/* The bar is as long as the class. */}
          <span aria-hidden="true" className="slant h-2 bg-flame" style={{ width: slot.minutes * 0.8 }} />
          <span className="text-sm whitespace-nowrap">{slot.minutes} min</span>
        </div>
      </div>
      <div className="min-w-0">
        <h3 className="type-label text-xl leading-tight xl:text-2xl">{name}</h3>
        <p className="mt-1 text-soft">
          With {coachOf(slot).first}, {roomOf(slot).name.toLowerCase()}
        </p>
      </div>
      <Button
        variant="line"
        className="mx-2 justify-self-start sm:justify-self-end"
        aria-label={`Ask about ${name}, ${when}`}
        onClick={() => joinWith({ about: `${name}, ${when}` })}
      >
        Ask about it
      </Button>
    </li>
  )
}
