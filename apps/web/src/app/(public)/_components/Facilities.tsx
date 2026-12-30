'use client'

import React, { useRef, useState } from 'react'
import { useReducedMotion, useScroll } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'

import { facilities } from '@/legacy/shared/data/facilities'
import { Button } from '@/legacy/shared/kit/Button'
import { Container, Section } from '@/legacy/shared/kit/Section'
import { SectionHeading } from '@/legacy/shared/kit/SectionHeading'
import { FacilityPanel } from './FacilityPanel'

/**
 * One long corridor, walked sideways: swipe, scroll, use the arrows, or jump to a
 * room by name. The seams between rooms lean like the wordmark.
 */
export function Facilities() {
  const track = useRef<HTMLUListElement>(null)
  const [room, setRoom] = useState(0)
  const { scrollXProgress } = useScroll({ container: track })
  const still = useReducedMotion()
  const last = facilities.length - 1

  /** How far the track scrolls to bring each room to the page's left gutter. */
  const stops = () => {
    const items = Array.from(track.current?.children ?? []).slice(0, facilities.length) as HTMLElement[]
    const first = items[0]
    if (!first) return []
    return items.map((item) => item.offsetLeft - first.offsetLeft)
  }

  const walkTo = (i: number) => {
    const left = stops()[Math.max(0, Math.min(last, i))]
    if (left === undefined) return
    track.current?.scrollTo({ left, behavior: still ? 'auto' : 'smooth' })
  }

  const onScroll = () => {
    const list = stops()
    if (list.length === 0) return
    const at = track.current?.scrollLeft ?? 0
    const distances = list.map((left) => Math.abs(left - at))
    setRoom(distances.indexOf(Math.min(...distances)))
  }

  return (
    <Section id="facilities" tone="ink" edge="paper" contained={false}>
      <Container>
        <SectionHeading
          sectionId="facilities"
          title={
            <>
              Walk the <span className="type-outline">floor</span>
            </>
          }
          intro="Six spaces, each with its own pace. Take the tour from the racks to the lockers."
        />
        <div className="mt-8 flex items-center justify-between gap-6 lg:mt-12">
          <div role="group" aria-label="Go to a space" className="-ml-3 hidden flex-wrap lg:flex">
            {facilities.map((f, i) => (
              <button
                key={f.id}
                type="button"
                aria-current={i === room ? 'true' : undefined}
                onClick={() => walkTo(i)}
                className={`group/room type-label relative min-h-11 cursor-pointer px-3 text-base whitespace-nowrap transition-colors duration-150 ease-run hover:text-fg ${i === room ? 'text-fg' : 'text-soft'}`}
              >
                {f.name}
                <span
                  aria-hidden="true"
                  className={`slant absolute inset-x-3 bottom-1 h-[3px] bg-flame transition-opacity duration-150 ease-run ${i === room ? 'opacity-100' : 'opacity-0 group-hover/room:opacity-50'}`}
                />
              </button>
            ))}
          </div>
          <p aria-live="polite" className="type-label text-lg lg:hidden">
            {facilities[room]?.name}
          </p>
          <div className="flex shrink-0 gap-4 px-2">
            <Button
              variant="line"
              className="w-12 px-0"
              aria-label="Previous space"
              disabled={room === 0}
              onClick={() => walkTo(room - 1)}
            >
              <ArrowLeft aria-hidden="true" size={20} strokeWidth={2.5} />
            </Button>
            <Button
              className="w-12 px-0"
              aria-label="Next space"
              disabled={room === last}
              onClick={() => walkTo(room + 1)}
            >
              <ArrowRight aria-hidden="true" size={20} strokeWidth={2.5} />
            </Button>
          </div>
        </div>
      </Container>

      {/* --lean is the panel height times tan(18deg); --room is a panel's width without it. */}
      <ul
        ref={track}
        tabIndex={0}
        aria-label="Spaces in the club, scrolls sideways"
        onScroll={onScroll}
        className="relative mt-6 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto px-(--gutter) [scroll-padding-inline:var(--gutter)] [--gutter:1.25rem] [--h:19rem] [--lean:calc(var(--h)*0.325)] [--room:72vw] focus-visible:-outline-offset-4 sm:[--gutter:2rem] sm:[--h:25rem] sm:[--room:64vw] lg:mt-8 lg:gap-4 lg:[--gutter:max(2.5rem,calc((100vw-1440px)/2+2.5rem))] lg:[--h:clamp(24rem,60svh,38rem)] lg:[--room:56vw] [&::-webkit-scrollbar]:hidden"
      >
        {facilities.map((facility, i) => (
          <FacilityPanel key={facility.id} facility={facility} position={i / last} progress={scrollXProgress} />
        ))}
        {/* The way out: fills the rest of the view, so the last room can reach the gutter too. */}
        <li className="flex w-[calc(100vw-var(--room)-var(--gutter)*2)] min-w-72 shrink-0 flex-col justify-center gap-6 pl-[calc(var(--lean)/2+1.25rem)] lg:pl-[calc(var(--lean)/2+2rem)]">
          <p className="type-display text-[clamp(1.75rem,3vw,2.75rem)]">Better in person</p>
          <Button href="#join" className="ml-2 self-start">
            Plan a visit
          </Button>
        </li>
      </ul>

      <Container className="mt-8">
        <p className="text-soft">Preview images. To be replaced with photographs of the club.</p>
      </Container>
    </Section>
  )
}
