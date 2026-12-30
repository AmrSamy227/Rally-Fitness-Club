'use client'

import React from 'react'
import { motion, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'

import type { Facility } from '@/legacy/shared/data/facilities'

type Props = {
  facility: Facility
  /** Where this room sits along the corridor, 0 to 1. */
  position: number
  progress: MotionValue<number>
}

/** The picture drifts against the walk, so the room has depth behind its leaning frame. */
export function FacilityPanel({ facility, position, progress }: Props) {
  const still = useReducedMotion()
  const x = useTransform(progress, [position - 0.25, position + 0.25], ['4%', '-4%'])
  const isDuotone = 'duotone' in facility && Boolean(facility.duotone)

  return (
    // Rooms overlap by the lean, so the slanted sides run parallel with an even gap.
    <li className="mr-[calc(var(--lean)*-1)] w-[calc(var(--room)+var(--lean))] shrink-0 snap-start">
      <div className="relative h-(--h) overflow-hidden bg-flame [clip-path:polygon(var(--lean)_0,100%_0,calc(100%-var(--lean))_100%,0_100%)]">
        <motion.img
          src={facility.src}
          alt={facility.alt}
          loading="lazy"
          width={1376}
          height={768}
          draggable={false}
          style={{ x: still ? 0 : x, objectPosition: facility.focus }}
          className={`absolute inset-y-0 -left-[6%] h-full w-[112%] max-w-none object-cover ${isDuotone ? 'mix-blend-multiply brightness-125 contrast-125 grayscale' : ''}`}
        />
      </div>
      <div className="w-(--room) pt-5 pr-6 lg:flex lg:items-baseline lg:gap-8">
        <h3 className="type-display shrink-0 text-[clamp(1.375rem,2.4vw,2.25rem)]">{facility.name}</h3>
        <p className="mt-2 max-w-[44ch] text-soft lg:mt-0">{facility.about}</p>
      </div>
    </li>
  )
}
