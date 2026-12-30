'use client'

import React from 'react'

import { facilities } from '../../shared/data/facilities'
import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { links } from '../../shared/site/links'
import { Photo } from './Photo'
import { RoomClasses } from './RoomClasses'
import { ROOM_SCROLL } from './room'

const room = facilities.find((f) => f.id === 'studio')!

/** The one room that stands still: no lean, no drift, plenty of air around the picture. */
export function Studio() {
  return (
    <Section id="studio" tone="paper" edge="ink" className={ROOM_SCROLL}>
      <Photo
        src={room.src}
        alt={room.alt}
        focus={room.focus}
        move="still"
        className="aspect-4/3 sm:aspect-video lg:mx-auto lg:w-10/12"
      />
      <div className="mt-10 grid gap-10 lg:mx-auto lg:mt-16 lg:w-10/12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 id="studio-title" className="type-display text-[clamp(2.125rem,6.4vw,5.75rem)]">
            Studio
          </h2>
          <p className="mt-5 max-w-[40ch] text-lg text-soft">{room.about}</p>
          <p className="mt-4 max-w-[40ch] text-lg">
            This is the quiet room for group classes. The loud ones run in the functional zone, the climbs in the
            cycling room, and barbell sessions on the strength floor.
          </p>
          <Button href={links.classes} size="lg" className="mt-8 ml-2">
            See every class
          </Button>
        </div>
        <RoomClasses room="studio" />
      </div>
    </Section>
  )
}
