import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { MessageCircle, X } from 'lucide-react'

import { club } from '../data/club'
import { Button } from '../kit/Button'
import { Wordmark } from '../kit/Wordmark'
import { useGo } from './go'
import { homeNav, links, pageNav, type PageName } from './links'

const EASE = [0.23, 1, 0.32, 1] as const

type Props = { page?: PageName; onClose: (returnFocus?: boolean) => void }

export function MobileMenu({ page, onClose }: Props) {
  const go = useGo()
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
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const nav = page ? pageNav : homeNav

  const pick = (href: string) => (event: React.MouseEvent) => {
    event.preventDefault()
    document.body.style.overflow = ''
    onClose(false)
    go(href)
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
      className="tone-flame fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ground lg:hidden"
    >
      <div className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-8">
        <Wordmark className="h-5 w-auto" />
        <Button variant="ink" className="w-12 px-0" aria-label="Close menu" onClick={() => onClose()}>
          <X aria-hidden="true" size={22} strokeWidth={2.5} />
        </Button>
      </div>

      <nav aria-label="Menu" className="flex grow flex-col justify-center px-5 py-6 sm:px-8">
        <ul>
          {[...(nav.home ? [nav.home] : []), ...nav.main].map((s) => (
            <li key={s.id} className="border-b-2 border-line last:border-0">
              <a
                href={s.href}
                aria-current={page === s.id ? 'page' : undefined}
                onClick={pick(s.href)}
                className="type-display flex min-h-14 items-center py-2 text-[clamp(1.75rem,8.5vw,3rem)]"
              >
                {s.label}
                {page === s.id && <span aria-hidden="true" className="slant ml-4 h-4 w-6 shrink-0 bg-ink" />}
              </a>
            </li>
          ))}
        </ul>
        <h2 id="menu-club" className="mt-6 border-t-2 border-fg pt-4">
          The club
        </h2>
        <ul aria-labelledby="menu-club" className="mt-1 grid grid-cols-2 gap-x-5">
          {nav.club.map((s) => (
            <li key={s.id}>
              <a
                href={s.href}
                aria-current={page === s.id ? 'page' : undefined}
                onClick={pick(s.href)}
                className={`type-label flex min-h-12 items-center text-lg whitespace-nowrap ${page === s.id ? 'underline decoration-[3px] underline-offset-4' : ''}`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex shrink-0 flex-col gap-3 px-7 pt-2 pb-8 sm:flex-row sm:gap-5 sm:px-10">
        <Button href={links.join} size="lg" onClick={pick(links.join)} className="sm:flex-1">
          Join Rally
        </Button>
        <Button href={club.whatsappHref} target="_blank" rel="noreferrer" size="lg" variant="line" className="sm:flex-1">
          <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
          WhatsApp
        </Button>
      </div>
    </motion.div>
  )
}
