'use client'

import React from 'react'

import { Button } from '../../shared/kit/Button'
import { Container, Section } from '../../shared/kit/Section'
import { links } from '../../shared/site/links'
import { Photo } from './Photo'
import { Slab } from './Slab'

/** The view from the front door. Scrolling walks you in. */
export function Arrival() {
  return (
    <Section id="facilities" tone="ink" contained={false} className="pt-0 pb-14 lg:pt-0 lg:pb-20">
      <Photo
        src="https://cdn.magicpatterns.com/patterns/generated-images/7dd6f8d9-c6c0-4ed3-ad6b-cfaa2ec96102.jpg"
        alt="Looking down the length of the gym from the entrance: racks on the left, dumbbells on the right, orange light overhead"
        move="dolly"
        eager
        className="h-[clamp(20rem,58svh,30rem)] lg:h-[clamp(26rem,64svh,46rem)]"
      />
      <Container className="relative">
        <Slab className="-mt-12 lg:-mt-24">
          <h1 id="facilities-title" className="type-display text-[clamp(2.5rem,8vw,7rem)]">
            <span className="sr-only">Facilities. </span>
            Step inside
          </h1>
        </Slab>
        <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
          <div className="max-w-[58ch]">
            <p className="text-lg">
              Six spaces, from the racks to the lockers. Walk the whole floor, or go straight to the room you came for.
            </p>
            <p className="mt-3 text-soft">
              This is a preview: the pictures, equipment and timetable are samples until the club adds its own.
            </p>
          </div>
          <div className="flex flex-col gap-3 px-2 sm:flex-row sm:gap-5">
            <Button href="#strength" size="lg">
              Start the walk
            </Button>
            <Button href={links.join} size="lg" variant="line">
              Plan a visit
            </Button>
          </div>
        </div>
      </Container>
    </Section>
  )
}
