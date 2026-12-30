'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'

import { whatsappLink } from '../../shared/data/club'
import { classType, clock, coachOf, days, roomOf, slots, whenOf, type Slot } from '../../shared/data/schedule'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { links } from '../../shared/site/links'
import { guide, levelOf, rank } from './guide'
import { LevelBars } from './LevelBars'

type Props = { id: string; slot: Slot; onMoveTo: (slot: Slot) => void; onClose: () => void }

/** One class at one time: what happens, who coaches it, where, and how to ask for it. */
export function ClassDetail({ id, slot, onMoveTo, onClose }: Props) {
  const { joinWith } = useJoin()
  const type = classType(slot.type)
  const coach = coachOf(slot)
  const room = roomOf(slot)
  const when = whenOf(slot)
  const others = slots.filter((s) => s.type === slot.type && s.id !== slot.id)
  return (
    <motion.div
      id={id}
      role="region"
      aria-label={`${type.name}, ${when}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      className="tone-paper relative grid gap-x-10 gap-y-7 bg-paper p-5 pb-8 sm:rounded-[3px] sm:p-8 md:grid-cols-[minmax(0,1fr)_17rem] min-[74rem]:grid-cols-[11rem_minmax(0,1fr)_18rem]"
    >
      <button
        type="button"
        aria-label={`Close ${type.name}`}
        onClick={onClose}
        className="absolute top-2 right-2 z-10 flex size-11 cursor-pointer items-center justify-center"
      >
        <X aria-hidden="true" size={22} strokeWidth={2.5} />
      </button>

      <a
        href={links.trainer(coach.id)}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden overflow-hidden bg-flame [clip-path:polygon(22%_0,100%_0,78%_100%,0_100%)] min-[74rem]:block"
      >
        <img src={coach.photo} alt="" className="h-full min-h-60 w-full object-cover object-top" />
      </a>

      <div className="min-w-0">
        <h4 className="type-display pr-10 text-[clamp(1.5rem,2.6vw,2.25rem)]">{type.name}</h4>
        <p className="mt-2 text-lg font-semibold">
          {when}, {slot.minutes} minutes
        </p>
        <p className="mt-4 max-w-[58ch]">
          {type.about} {guide[slot.type].plan}
        </p>
        <dl className="mt-5 grid grid-cols-[5rem_minmax(0,1fr)] gap-y-1">
          <Fact term="Coach">
            <TextLink href={links.trainer(coach.id)}>
              {coach.first} {coach.last}
            </TextLink>
          </Fact>
          <Fact term="Where">
            <TextLink href={links.facility(room.id)}>{room.name}</TextLink>
          </Fact>
          <Fact term="Level">
            <span className="inline-flex min-h-8 items-center gap-2">
              <LevelBars rank={rank(levelOf(slot))} />
              {levelOf(slot)}
            </span>
          </Fact>
        </dl>
      </div>

      <div className="flex min-w-0 flex-col gap-5 min-[74rem]:pt-9">
        <div>
          <div className="px-2">
            <Button size="lg" className="w-full" onClick={() => joinWith({ about: `${type.name}, ${when}` })}>
              Ask to book this
            </Button>
          </div>
          <p className="mt-3 text-sm text-soft">
            Opens the inquiry form with this class, day and time filled in. Booking is a demo: no place is held and
            nothing is sent.
          </p>
          <TextLink
            href={whatsappLink(`Hi Rally, I would like to ask about ${type.name}, ${when}.`)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 min-h-11"
          >
            Ask on WhatsApp
          </TextLink>
        </div>
        {others.length > 0 && (
          <div>
            <p className="font-semibold">Also this week</p>
            <ul className="flex flex-wrap gap-x-5">
              {others.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-label={`${type.name}, ${whenOf(s)}`}
                    onClick={() => onMoveTo(s)}
                    className="min-h-11 cursor-pointer underline underline-offset-4 tabular-nums hover:decoration-2 min-[74rem]:min-h-8"
                  >
                    {days[s.day].short} {clock(s.start)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </motion.div>
  )
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="flex min-h-8 items-center text-soft">{term}</dt>
      <dd className="flex min-h-8 items-center">{children}</dd>
    </>
  )
}

function TextLink({ className = '', ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      className={`inline-flex min-h-8 items-center font-semibold underline underline-offset-4 hover:decoration-2 ${className}`}
    />
  )
}
