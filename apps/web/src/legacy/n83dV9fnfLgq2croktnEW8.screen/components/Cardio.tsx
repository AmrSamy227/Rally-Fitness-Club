'use client'

import React from 'react'

import { facilities } from '../../shared/data/facilities'
import { Reveal } from '../../shared/kit/Reveal'
import { Container, Section } from '../../shared/kit/Section'
import { CoachHere } from './CoachHere'
import { Photo } from './Photo'
import { ROOM_SCROLL } from './room'

const room = facilities.find((f) => f.id === 'cardio')!

/** A long line of treadmills running off the left of the page, and one rower going the other way. */
export function Cardio() {
  return (
    <Section id="cardio" tone="paper" edge="flame" contained={false} className={ROOM_SCROLL}>
      <Container>
        <Reveal className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-end lg:gap-12">
          <h2 id="cardio-title" className="type-display text-[clamp(2.125rem,6.4vw,5.75rem)]">
            Cardio deck
          </h2>
          <p className="max-w-[46ch] text-lg text-soft">{room.about}</p>
        </Reveal>
      </Container>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_min(30vw,27rem)] lg:gap-0">
        <Photo
          src={room.src}
          alt={room.alt}
          focus={room.focus}
          className="h-(--h) [--h:17rem] [clip-path:polygon(0_0,100%_0,calc(100%-var(--h)*0.325)_100%,0_100%)] sm:[--h:26rem] lg:[--h:clamp(28rem,44vw,42rem)]"
        />
        <Photo
          src="https://cdn.magicpatterns.com/patterns/generated-images/e822cd2e-5122-4595-b100-4b4844b48e5f.jpg"
          alt="A woman pulling on a rowing machine in low orange light"
          focus="60% 50%"
          className="hidden lg:-ml-20 lg:mt-24 lg:mr-10 lg:block lg:h-[clamp(28rem,44vw,42rem)] lg:[clip-path:polygon(27%_0,100%_0,100%_100%,0_100%)]"
        />
      </div>

      <Container className="mt-4 lg:mt-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <div>
            <h3 className="type-label text-xl">Pick your machine</h3>
            <table className="mt-3 w-full border-b border-line text-left">
              <thead className="sr-only">
                <tr>
                  <th scope="col">Machine</th>
                  <th scope="col">Feels like</th>
                  <th scope="col">Good for</th>
                </tr>
              </thead>
              <tbody>
                {MACHINES.map(([name, feel, good]) => (
                  <tr key={name} className="grid gap-x-6 border-t border-line py-4 sm:table-row sm:py-0">
                    <th scope="row" className="type-label text-lg sm:w-1/4 sm:py-5 sm:pr-6 sm:align-top">
                      {name}
                    </th>
                    <td className="sm:py-5 sm:pr-6 sm:align-top">{feel}</td>
                    <td className="text-soft sm:py-5 sm:align-top">{good}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-5 max-w-[56ch]">
              No timetable up here. Come whenever the club is open and take the pace you want.
            </p>
          </div>
          <CoachHere
            coach="karim"
            about="Cardio & Endurance"
            line="Training for a distance, or just for the stairs? He can set the pace with you."
          />
        </div>
      </Container>
    </Section>
  )
}

/** SAMPLE equipment: replace with what the club has. */
const MACHINES = [
  ['Treadmills', 'A steady run, or a hill whenever you ask for one', 'Finding a rhythm and keeping it'],
  ['Rowers', 'Legs, back and arms on every pull', 'Whole-body work without the impact'],
  ['Bikes', 'Sit down, settle in, turn it up', 'Warming up, or an easy day'],
]
