'use client'

import React from 'react'

import { trainerById, type TrainerId } from '../../shared/data/trainers'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { links } from '../../shared/site/links'

type Props = {
  coach: TrainerId
  /** What the coach helps with on this floor, in a sentence. */
  line: string
  /** Carried to the inquiry form, e.g. "Strength Training". */
  about: string
}

/** The person to ask on this floor: their page, and a way to ask for coaching. */
export function CoachHere({ coach: id, line, about }: Props) {
  const { joinWith } = useJoin()
  const coach = trainerById(id)
  if (!coach) return null
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-5 gap-y-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <img
        src={coach.photo}
        alt=""
        loading="lazy"
        className="aspect-4/5 w-full rounded-[3px] bg-ink object-cover object-top"
      />
      <div>
        <h3 className="type-label text-xl">Coached by {coach.first}</h3>
        <p className="mt-1 max-w-[40ch] text-soft">{line}</p>
        <a
          href={links.trainer(coach.id)}
          className="type-label mt-1 inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:decoration-4"
        >
          Meet {coach.first}
        </a>
      </div>
      <div className="col-span-2 px-2">
        <Button onClick={() => joinWith({ about })}>Ask about coaching</Button>
      </div>
    </div>
  )
}
