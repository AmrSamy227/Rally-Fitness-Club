'use client'

import React from 'react'

import { facilities } from '../../shared/data/facilities'
import { Container, Section } from '../../shared/kit/Section'
import { CoachHere } from './CoachHere'
import { Photo } from './Photo'
import { RoomClasses } from './RoomClasses'
import { ROOM_SCROLL } from './room'
import { Slab } from './Slab'

const room = facilities.find((f) => f.id === 'strength')!

/** Wall to wall, then up close: the lift, then the rack. */
export function Strength() {
  return (
    <Section id="strength" tone="ink" edge="paper" contained={false} className={`pt-0 lg:pt-0 ${ROOM_SCROLL}`}>
      <Photo
        src={room.src}
        alt={room.alt}
        focus={room.focus}
        className="h-[24rem] sm:h-[32rem] lg:h-[clamp(32rem,78svh,52rem)]"
      />
      <Container className="relative">
        <Slab className="-mt-10 lg:-mt-20">
          <h2 id="strength-title" className="type-display text-[clamp(2.125rem,6.4vw,5.75rem)]">
            Strength floor
          </h2>
        </Slab>
        <p className="mt-5 max-w-[46ch] text-lg text-soft">{room.about}</p>

        <div className="mt-14 grid gap-12 lg:mt-24 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <div>
            <h3 className="type-label text-xl">Free weights and machines</h3>
            <dl className="mt-3 border-b border-line">
              {KIT.map(([name, use]) => (
                <div
                  key={name}
                  className="grid gap-x-8 gap-y-1 border-t border-line py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline lg:py-5"
                >
                  <dt className="type-display text-[clamp(1.5rem,3vw,2.5rem)]">{name}</dt>
                  <dd className="text-soft">{use}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Photo
            src="https://cdn.magicpatterns.com/patterns/generated-images/773fa9fc-4b10-4b84-984d-8de9884ca635.jpg"
            alt="A hand lifting a dumbbell off the rack in a drift of chalk"
            focus="60% 45%"
            className="aspect-4/5 lg:aspect-auto lg:min-h-full"
          />
        </div>

        <div className="mt-14 grid gap-12 lg:mt-24 lg:grid-cols-2 lg:gap-20">
          <RoomClasses room="strength" />
          <CoachHere
            coach="omar"
            about="Strength Training"
            line="New to the barbell? Start with someone beside you, then come back and own the rack."
          />
        </div>
      </Container>
    </Section>
  )
}

/** SAMPLE equipment: replace with what the club has. */
const KIT = [
  ['Racks', 'Squat, press and pull, with safeties set to your height.'],
  ['Barbells', 'For the big lifts, on a floor made for putting them down.'],
  ['Dumbbells', 'A long wall of them, light to heavy, facing the mirror.'],
  ['Benches', 'Flat or set to an angle, a step from the dumbbells.'],
  ['Machines', 'Guided weight, for a first session or a last set.'],
]
