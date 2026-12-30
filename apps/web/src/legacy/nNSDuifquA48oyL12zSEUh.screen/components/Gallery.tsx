'use client'

import React, { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import type { Shot } from '../../shared/shop/types'

type Props = { name: string; shots: Shot[]; flavour?: string }

/** Swipe it, use the arrows, or pick a thumbnail. */
export function Gallery({ name, shots, flavour }: Props) {
  const all = withDetail(shots)
  const track = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)

  const show = (i: number) => {
    const el = track.current
    if (!el) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: i * el.clientWidth, behavior: still ? 'auto' : 'smooth' })
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 self-start lg:flex-row-reverse lg:gap-4">
      <div className="relative -mx-5 min-w-0 flex-1 sm:mx-0">
        <div
          ref={track}
          role="group"
          aria-label={`${name}, ${all.length} photos`}
          tabIndex={0}
          onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        >
          {all.map((shot, i) => (
            <BrandedPhoto key={i} shot={shot} flavour={flavour} eager={i === 0} className="w-full shrink-0 snap-start snap-always" />
          ))}
        </div>
        {all.length > 1 && (
          <div className="absolute right-0 bottom-0 flex bg-paper text-ink">
            <button type="button" aria-label="Previous photo" disabled={at === 0} onClick={() => show(at - 1)} className={ARROW}>
              <ChevronLeft aria-hidden="true" size={24} strokeWidth={2.5} />
            </button>
            <button type="button" aria-label="Next photo" disabled={at === all.length - 1} onClick={() => show(at + 1)} className={ARROW}>
              <ChevronRight aria-hidden="true" size={24} strokeWidth={2.5} />
            </button>
          </div>
        )}
      </div>

      {all.length > 1 && (
        <ul className="flex shrink-0 gap-2 overflow-x-auto p-1 lg:w-22 lg:flex-col lg:overflow-visible">
          {all.map((shot, i) => (
            <li key={i} className="shrink-0">
              <button
                type="button"
                aria-label={`Photo ${i + 1}: ${ROLE[shot.role]}`}
                aria-current={i === at ? 'true' : undefined}
                onClick={() => show(i)}
                className={`block w-16 cursor-pointer outline-2 lg:w-20 ${i === at ? 'outline-fg' : 'outline-transparent'} focus-visible:outline-3 focus-visible:outline-fg`}
              >
                <BrandedPhoto shot={shot} flavour={flavour} eager />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** With no close-up of its own, the main photo's logo gets one. */
function withDetail(shots: Shot[]): Shot[] {
  const main = shots[0]
  const logo = main?.marks.find((m) => 'finish' in m)
  if (!main || !logo || shots.some((s) => s.role === 'detail')) return shots
  const detail: Shot = { ...main, role: 'detail', alt: `Close-up: ${main.alt}`, zoom: { x: logo.x, y: logo.y, scale: 2.2 } }
  return [main, detail, ...shots.slice(1)]
}

const ROLE: Record<Shot['role'], string> = { main: 'front', angle: 'another angle', detail: 'close-up', lifestyle: 'in use' }
const ARROW = 'grid size-12 cursor-pointer place-items-center focus-visible:-outline-offset-3 disabled:cursor-default disabled:opacity-35'
