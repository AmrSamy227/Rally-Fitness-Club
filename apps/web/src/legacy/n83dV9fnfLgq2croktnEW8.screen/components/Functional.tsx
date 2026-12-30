'use client'

import React from 'react'

import { facilities } from '../../shared/data/facilities'
import { Reveal } from '../../shared/kit/Reveal'
import { Container, Section } from '../../shared/kit/Section'
import { CoachHere } from './CoachHere'
import { Photo } from './Photo'
import { RoomClasses } from './RoomClasses'
import { ROOM_SCROLL } from './room'

const room = facilities.find((f) => f.id === 'functional')!

/** The loud room: the equipment is the headline, and the section takes the colour of its light. */
export function Functional() {
  return (
    <Section id="functional" tone="flame" edge="ink" contained={false} className={ROOM_SCROLL}>
      <Container>
        <Reveal>
          <h2 id="functional-title" className="type-display text-[clamp(2.125rem,6.4vw,5.75rem)]">
            Functional zone
          </h2>
          <p className="mt-5 max-w-[46ch] text-lg">{room.about}</p>
        </Reveal>
      </Container>

      <Photo
        src="https://cdn.magicpatterns.com/patterns/generated-images/1a9abcf4-e95d-4ba8-bd53-433b5924d9b6.jpg"
        alt="A man whipping a heavy rope beside a black rig hung with rings, kettlebells lined up along the turf"
        focus="84% 50%"
        className="mt-10 ml-5 h-(--h) bg-flame [--h:22rem] [clip-path:polygon(calc(var(--h)*0.325)_0,100%_0,100%_100%,0_100%)] sm:ml-8 sm:[--h:32rem] lg:mt-16 lg:ml-10 lg:[--h:clamp(34rem,52vw,50rem)]"
      />

      <Container>
        <h3 className="sr-only">What you will move</h3>
        <ul className="type-display mt-10 flex flex-wrap gap-x-[0.7em] gap-y-2 text-[clamp(1.625rem,4.4vw,4rem)] lg:mt-14">
          {KIT.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>

        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <RoomClasses room="functional" />
          <div className="grid content-start gap-12">
            <Photo
              src={room.src}
              alt={room.alt}
              focus={room.focus}
              duotone
              className="aspect-3/2 [clip-path:polygon(21.7%_0,100%_0,78.3%_100%,0_100%)]"
            />
            <CoachHere
              coach="youssef"
              about="Functional Training"
              line="Not sure what to do with a sled? He will show you, then stand back."
            />
          </div>
        </div>
      </Container>
    </Section>
  )
}

/** SAMPLE equipment: replace with what the club has. */
const KIT = ['Turf', 'Sleds', 'Kettlebells', 'Ropes', 'Rings', 'The rig']
