'use client'

import React from 'react'

import { facilities } from '../../shared/data/facilities'
import { Button } from '../../shared/kit/Button'
import { Container, Section } from '../../shared/kit/Section'
import { links } from '../../shared/site/links'
import { Photo } from './Photo'
import { RoomClasses } from './RoomClasses'
import { ROOM_SCROLL } from './room'

const room = facilities.find((f) => f.id === 'cycling')!

/** A dark room: the picture holds the whole right side, floor to ceiling, behind a leaning wall. */
export function Cycling() {
  return (
    <Section id="cycling" tone="ink" edge="paper" contained={false} className={`pt-0 lg:pt-0 ${ROOM_SCROLL}`}>
      <div className="slant relative h-80 overflow-hidden max-lg:transform-none sm:h-[28rem] lg:absolute lg:inset-y-0 lg:-right-48 lg:left-[52%] lg:h-auto">
        <Photo
          src={room.src}
          alt={room.alt}
          focus={room.focus}
          className="absolute inset-0 lg:-inset-x-44 lg:skew-x-[18deg]"
        />
      </div>
      <Container className="relative">
        <div className="pt-12 lg:flex lg:min-h-[clamp(36rem,84svh,54rem)] lg:w-[35%] lg:flex-col lg:justify-center lg:pt-32">
          <h2 id="cycling-title" className="type-display text-[clamp(2.125rem,5vw,4.5rem)]">
            Cycling room
          </h2>
          <p className="mt-5 max-w-[40ch] text-lg text-soft">{room.about}</p>
          <div className="mt-10">
            <RoomClasses room="cycling" title="On the timetable" />
          </div>
          <Button href={links.classType('cycling')} size="lg" className="mt-8 ml-2 self-start">
            See the class
          </Button>
        </div>
      </Container>
    </Section>
  )
}
