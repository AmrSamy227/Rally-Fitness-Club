'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

import { facilities } from '../../shared/data/facilities'

/** Sticks under the header and always knows which room you are in. On a phone it swipes, and brings the current room to the middle. */
export function Wayfinder() {
  const [room, setRoom] = useState<string>(facilities[0].id)
  const list = useRef<HTMLUListElement>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setRoom(entry.target.id)
      },
      { rootMargin: '-40% 0px -59% 0px' },
    )
    facilities.forEach((f) => {
      const section = document.getElementById(f.id)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const track = list.current
    const item = track?.children[facilities.findIndex((f) => f.id === room)] as HTMLElement | undefined
    if (!track || !item) return
    // Scrolls the strip alone: scrollIntoView would fight the page's own scroll.
    track.scrollTo({
      left: item.offsetLeft - (track.clientWidth - item.offsetWidth) / 2,
      behavior: still ? 'auto' : 'smooth',
    })
  }, [room, still])

  return (
    <nav
      aria-label="Rooms in the club"
      className="tone-ink sticky top-16 z-20 border-y border-line bg-ink lg:top-[72px]"
    >
      <ul
        ref={list}
        className="relative mx-auto flex h-14 max-w-[1440px] items-center gap-1 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none] sm:px-8 lg:h-16 lg:gap-2 lg:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {facilities.map((f) => {
          const here = f.id === room
          return (
            <li key={f.id} className="shrink-0 lg:flex-1">
              <a
                href={`#${f.id}`}
                aria-current={here ? 'location' : undefined}
                className={`type-label relative isolate flex min-h-11 items-center justify-center px-4 whitespace-nowrap transition-colors duration-150 ease-run focus-visible:-outline-offset-2 lg:px-2 ${here ? 'text-ink' : 'text-soft hover:text-fg'}`}
              >
                <span
                  aria-hidden="true"
                  className={`slant absolute inset-x-1 inset-y-1 -z-10 rounded-[3px] bg-flame transition-opacity duration-150 ease-run ${here ? 'opacity-100' : 'opacity-0'}`}
                />
                {f.name}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
