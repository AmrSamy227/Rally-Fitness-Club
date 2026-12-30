'use client'

import React from 'react'
import { MessageCircle } from 'lucide-react'

import { facilities } from '../../shared/data/facilities'
import { whatsappLink } from '../../shared/data/club'
import { Button } from '../../shared/kit/Button'
import { Container, Section } from '../../shared/kit/Section'
import { Photo } from './Photo'
import { ROOM_SCROLL } from './room'
import { Slab } from './Slab'

const room = facilities.find((f) => f.id === 'changing')!

/** The last room, and everything around the workout, in the order a visit needs it. */
export function Changing() {
  return (
    <Section id="changing" tone="ink" edge="flame" contained={false} className={`pt-0 lg:pt-0 ${ROOM_SCROLL}`}>
      <Photo
        src="https://cdn.magicpatterns.com/patterns/generated-images/fc308837-a347-4386-a1de-d0cd42ddd511.jpg"
        alt="A quiet changing room with dark lockers on both sides and a folded towel on the bench between them"
        move="dolly"
        className="h-[22rem] sm:h-[30rem] lg:h-[clamp(30rem,72svh,48rem)]"
      />
      <Container className="relative">
        <Slab className="-mt-10 lg:-mt-20">
          <h2 id="changing-title" className="type-display text-[clamp(2.125rem,6.4vw,5.75rem)]">
            Changing rooms
          </h2>
        </Slab>
        <p className="mt-5 max-w-[46ch] text-lg text-soft">{room.about}</p>

        <div className="mt-14 grid gap-8 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <h3 className="type-display text-[clamp(1.5rem,3vw,2.5rem)]">Around your workout</h3>
            <p className="mt-4 max-w-[56ch] text-soft">
              Placeholder list. The club still has to confirm each of these, so ask before you count on one.
            </p>
          </div>
          <Button
            href={whatsappLink('Hi Rally, which amenities does the club have? I would like to ask about: ')}
            target="_blank"
            rel="noreferrer"
            size="lg"
            variant="line"
            className="mx-2 justify-self-start"
          >
            <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
            Ask on WhatsApp
          </Button>
        </div>

        <ol className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-3 lg:gap-12">
          {VISIT.map((part) => (
            <li key={part.when}>
              <h4 className="type-label text-xl">{part.when}</h4>
              <ul className="mt-3 border-b border-line">
                {part.items.map((item) => (
                  <li key={item} className="flex items-baseline justify-between gap-4 border-t border-line py-3.5">
                    <span className="text-lg">{item}</span>
                    <span className="shrink-0 text-soft italic">To confirm</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  )
}

/** PLACEHOLDER amenities: keep the ones the club has, delete the rest, and drop "To confirm". */
const VISIT = [
  { when: 'On the way in', items: ['Parking', 'Separate changing rooms', 'Lockers'] },
  { when: 'While you train', items: ['Drinking water', 'Towels', 'Prayer space'] },
  { when: 'On the way out', items: ['Showers', 'Hairdryers', 'Café'] },
]
