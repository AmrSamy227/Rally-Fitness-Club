'use client'

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'

import { club, routes } from '@/data/club'
import { BrandButton } from '../brand/BrandButton'
import { useTransitionNav } from './PageTransition'

/** Phones only: waits on home until past the hero; hides when #join form is visible. */
export function MobileBar() {
  const pathname = usePathname()
  const navigate = useTransitionNav()
  const isHome = pathname === '/'
  const [visible, setVisible] = useState(!isHome)

  useEffect(() => {
    const update = () => {
      const hero = isHome ? document.getElementById('hero') : null
      const join = document.getElementById('join')
      const heroRect = hero?.getBoundingClientRect()
      const joinRect = join?.getBoundingClientRect()
      const onHero = Boolean(heroRect && heroRect.bottom > 120)
      const onJoin = Boolean(joinRect && joinRect.top < window.innerHeight - 60 && joinRect.bottom > 60)
      setVisible(!onHero && !onJoin)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [isHome, pathname])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="tone-ink fixed inset-x-0 bottom-0 z-30 flex gap-5 border-t border-line bg-ink px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <BrandButton
            href={routes.join}
            onClick={(e) => {
              e.preventDefault()
              navigate(routes.join)
            }}
            className="min-h-12 flex-1"
          >
            Join Rally
          </BrandButton>
          <BrandButton href={club.whatsappHref} target="_blank" rel="noreferrer" variant="line" className="min-h-12 flex-1 px-4">
            <MessageCircle aria-hidden="true" size={18} strokeWidth={2.5} />
            WhatsApp
          </BrandButton>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
