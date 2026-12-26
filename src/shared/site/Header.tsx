import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll } from 'framer-motion'
import { Menu } from 'lucide-react'

import { club } from '../data/club'
import { Button } from '../kit/Button'
import { useInView } from '../kit/useInView'
import { Wordmark } from '../kit/Wordmark'
import { ClubMenu } from './ClubMenu'
import { homeNav, links, pageNav, type NavItem, type PageName } from './links'
import { MobileMenu } from './MobileMenu'

type Props = {
  startOpen?: boolean
  /** The inner page this is on. Left out, it is the landing page. */
  page?: PageName
}

/**
 * On the landing page: clear over the hero, solid black once the run begins, with the
 * distance covered as an orange line. On inner pages: always solid, with the page marked.
 */
export function Header({ startOpen = false, page }: Props) {
  const [open, setOpen] = useState(startOpen)
  const sentinel = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLElement>(null)
  const nearTop = useInView(sentinel, true)
  const atTop = !page && nearTop
  const section = useCurrentSection()
  const current = page ?? (section === 'membership' ? 'memberships' : section === 'stories' ? 'reviews' : section)
  const nav = page ? pageNav : homeNav
  const { scrollYProgress } = useScroll()

  useEffect(() => setOpen(startOpen), [startOpen])

  const close = (returnFocus = true) => {
    setOpen(false)
    if (returnFocus) toggle.current?.focus()
  }

  const item = (s: NavItem) => (
    <li key={s.id}>
      <a
        href={s.href}
        aria-current={current === s.id ? (page ? 'page' : 'location') : undefined}
        className={`group/nav relative flex min-h-11 items-center px-2 font-display text-[0.8125rem] font-extrabold italic uppercase tracking-[0.06em] whitespace-nowrap transition-colors duration-150 ease-run xl:px-3 xl:text-[0.875rem] ${
          atTop ? 'text-paper drop-shadow-[0_1px_4px_rgba(0,0,0,0.25)] hover:text-ink' : 'text-paper hover:text-flame'
        }`}
      >
        {s.label}
        <span
          aria-hidden="true"
          className={`slant absolute inset-x-2 bottom-1.5 h-[3px] origin-left transition-transform duration-200 ease-run group-hover/nav:scale-x-100 ${atTop ? 'bg-paper' : 'bg-flame'} ${current === s.id ? 'scale-x-100' : 'scale-x-0'}`}
        />
      </a>
    </li>
  )

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute top-0 h-8 w-px" />
      <header
        className={`tone-ink fixed inset-x-0 top-0 z-40 transition-colors duration-200 ease-run ${atTop ? 'bg-transparent' : 'bg-ink'}`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:h-[74px] lg:gap-8 lg:px-10">
          <a
            href={page ? links.home : '#hero'}
            aria-label={page ? `${club.name}, home` : `${club.name}, back to top`}
            className="flex min-h-11 shrink-0 items-center gap-3"
          >
            <Wordmark className="h-5 w-auto" />
            <span aria-hidden="true" className="type-label text-[0.8125rem] leading-[1.05]">
              Fitness
              <br />
              Club
            </span>
          </a>

          <nav aria-label="Main" className="hidden flex-1 justify-center lg:flex">
            <ul className="flex w-full max-w-4xl items-center justify-evenly gap-1">
              {nav.home && item(nav.home)}
              <ClubMenu items={nav.club} current={current} onPage={Boolean(page)} atTop={atTop} />
              {nav.main.map(item)}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-4">
            <Button href="#join" variant={atTop ? 'ink' : 'flame'} className="hidden md:inline-flex">
              Join Rally
            </Button>
            <Button
              ref={toggle}
              variant={atTop ? 'ink' : 'flame'}
              className="w-12 px-0 lg:hidden"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu aria-hidden="true" size={22} strokeWidth={2.5} />
            </Button>
          </div>
        </div>
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className={`absolute inset-x-0 bottom-0 h-[3px] origin-left bg-flame transition-opacity duration-200 ease-run ${atTop ? 'opacity-0' : 'opacity-100'}`}
        />
      </header>
      <AnimatePresence>{open && <MobileMenu page={page} onClose={close} />}</AnimatePresence>
    </>
  )
}

/** The nav item for the section in the middle of the screen. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    const blocks = document.querySelectorAll('main > section[id]')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id)
      },
      { rootMargin: '-45% 0px -54% 0px' },
    )
    blocks.forEach((block) => observer.observe(block))
    return () => observer.disconnect()
  }, [])
  return current
}
