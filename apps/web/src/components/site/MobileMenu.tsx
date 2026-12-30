'use client'

import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { MessageCircle, X } from 'lucide-react'

import { club, clubNavItems, mainNavItems, routes } from '@/data/club'
import { BrandButton } from '../brand/BrandButton'
import Grainient from '../brand/Grainient'
import { Wordmark } from '../brand/Wordmark'
import { useTransitionNav } from './PageTransition'
import type { SiteAuthState } from './ProfileMenu'

const EASE = [0.23, 1, 0.32, 1] as const

type Props = { current: string; auth?: SiteAuthState; onClose: (returnFocus?: boolean) => void }

export function MobileMenu({ current, auth, onClose }: Props) {
  const navigate = useTransitionNav()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.querySelector<HTMLElement>('button')?.focus()
    return () => {
      document.body.style.overflow = before
    }
  }, [])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') onClose()
    if (event.key !== 'Tab' || !panel.current) return
    const stops = panel.current.querySelectorAll<HTMLElement>('a[href], button')
    const first = stops[0]
    const last = stops[stops.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const pick = (href: string) => (event: React.MouseEvent) => {
    event.preventDefault()
    document.body.style.overflow = ''
    onClose(false)
    navigate(href)
  }

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      onKeyDown={onKeyDown}
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.25, ease: EASE }}
      className="tone-ink fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink lg:hidden"
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <Grainient
          colors={['#120f17', '#2a0f0a', '#9a3412', '#f97316', '#fed7aa']}
          angle={55}
          flow={0.8}
          silk={0.35}
          grainAmount={0.08}
          type="linear"
          bands={1}
          softness={1}
          scale={1}
          speed={1}
          grainSize={1.2}
          grainAnimated
          contrast={1}
          saturation={1}
          variation={0}
          interactive
          stir={1}
          clickSwirl
          intro
          lightMode={false}
        />
      </div>

      <div className="relative z-10 flex h-16 shrink-0 items-center justify-between px-5 sm:px-8">
        <Wordmark className="h-5 w-auto text-paper" />
        <BrandButton variant="ink" className="w-12 border border-paper/25 px-0" aria-label="Close menu" onClick={() => onClose()}>
          <X aria-hidden="true" size={22} strokeWidth={2.5} />
        </BrandButton>
      </div>

      <nav aria-label="Menu" className="relative z-10 flex grow flex-col justify-center px-5 py-6 sm:px-8">
        <ul>
          {[{ id: 'home', label: 'Home', href: routes.home }, ...mainNavItems].map((s) => (
            <li key={s.id} className="border-b-2 border-paper/20 last:border-0">
              <a
                href={s.href}
                aria-current={current === s.id ? 'page' : undefined}
                onClick={pick(s.href)}
                className="type-display flex min-h-14 items-center py-2 text-[clamp(1.75rem,8.5vw,3rem)] text-paper drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
              >
                {s.label}
                {current === s.id && <span aria-hidden="true" className="slant ml-4 h-4 w-6 shrink-0 bg-flame" />}
              </a>
            </li>
          ))}
        </ul>
        <h2 id="menu-club" className="mt-6 border-t-2 border-paper/40 pt-4 text-sm font-bold uppercase tracking-wider text-paper/80">
          The club
        </h2>
        <ul aria-labelledby="menu-club" className="mt-1 grid grid-cols-2 gap-x-5">
          {clubNavItems.map((s) => (
            <li key={s.id}>
              <a
                href={s.href}
                aria-current={current === s.id ? 'page' : undefined}
                onClick={pick(s.href)}
                className={`type-label flex min-h-12 items-center text-lg whitespace-nowrap text-paper ${current === s.id ? 'underline decoration-flame decoration-[3px] underline-offset-4' : ''}`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="relative z-10 flex shrink-0 flex-col gap-3 px-7 pt-2 pb-8 sm:flex-row sm:gap-5 sm:px-10">
        {auth?.signedIn ? (
          <>
            <BrandButton href="/portal" size="lg" variant="flame" onClick={pick('/portal')} className="sm:flex-1">
              Member Portal
            </BrandButton>
            <BrandButton
              size="lg"
              variant="line"
              onClick={() => {
                document.body.style.overflow = ''
                onClose(false)
                void auth.signOut()
              }}
              className="sm:flex-1"
            >
              Sign Out
            </BrandButton>
          </>
        ) : (
          <>
            <BrandButton href={routes.join} size="lg" variant="flame" onClick={pick(routes.join)} className="sm:flex-1">
              Join Rally
            </BrandButton>
            <BrandButton href="/auth/login" size="lg" variant="line" onClick={pick('/auth/login')} className="sm:flex-1">
              Sign In
            </BrandButton>
          </>
        )}
        <BrandButton href={club.whatsappHref} target="_blank" rel="noreferrer" size="lg" variant="line" className="sm:flex-1">
          <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
          WhatsApp
        </BrandButton>
      </div>
    </motion.div>
  )
}
