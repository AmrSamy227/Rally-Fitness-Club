'use client'

import React, { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useScroll } from 'framer-motion'
import { Menu } from 'lucide-react'

import { club, clubNavItems, mainNavItems, routes, type NavItem } from '@/data/club'
import { BrandButton } from '../brand/BrandButton'
import { Wordmark } from '../brand/Wordmark'
import { ClubMenu } from './ClubMenu'
import { MobileMenu } from './MobileMenu'
import { useTransitionNav } from './PageTransition'

export function Header() {
  const pathname = usePathname()
  const isHome = pathname === '/'
  const navigate = useTransitionNav()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const { scrollYProgress } = useScroll()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const atTop = isHome && !scrolled
  const current = pathname === '/' ? 'home' : pathname.replace(/^\//, '').split('/')[0] ?? ''

  const close = (returnFocus = true) => {
    setOpen(false)
    if (returnFocus) toggle.current?.focus()
  }

  const renderItem = (s: NavItem) => (
    <li key={s.id}>
      <a
        href={s.href}
        aria-current={current === s.id ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault()
          navigate(s.href)
        }}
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
      <header
        className={`tone-ink fixed inset-x-0 top-0 z-40 transition-colors duration-200 ease-run ${atTop ? 'bg-transparent' : 'bg-ink'}`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:h-[74px] lg:gap-8 lg:px-10">
          <a
            href={routes.home}
            aria-label={`${club.name}, home`}
            onClick={(e) => {
              e.preventDefault()
              navigate(routes.home)
            }}
            className="flex min-h-11 shrink-0 items-center gap-3 text-paper"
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
              {!isHome && renderItem({ id: 'home', label: 'Home', href: routes.home })}
              <ClubMenu items={clubNavItems} current={current} atTop={atTop} />
              {mainNavItems.map(renderItem)}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-4">
            <BrandButton
              href={routes.join}
              variant={atTop ? 'ink' : 'flame'}
              onClick={(e) => {
                e.preventDefault()
                navigate(routes.join)
              }}
              className="hidden md:inline-flex"
            >
              Join Rally
            </BrandButton>
            <BrandButton
              ref={toggle}
              variant={atTop ? 'ink' : 'flame'}
              className="w-12 px-0 lg:hidden"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu aria-hidden="true" size={22} strokeWidth={2.5} />
            </BrandButton>
          </div>
        </div>
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className={`absolute inset-x-0 bottom-0 h-[3px] origin-left bg-flame transition-opacity duration-200 ease-run ${atTop ? 'opacity-0' : 'opacity-100'}`}
        />
      </header>
      <AnimatePresence>{open && <MobileMenu current={current} onClose={close} />}</AnimatePresence>
    </>
  )
}
