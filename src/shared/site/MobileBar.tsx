import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'

import { club } from '../data/club'
import { Button } from '../kit/Button'
import { useInView } from '../kit/useInView'

/** Phones only. On the landing page it waits until the hero's own actions are gone. Everywhere it steps aside for the form. */
export function MobileBar({ home = false }: { home?: boolean }) {
  const onHero = useInView('hero', home)
  const onForm = useInView('join')
  return (
    <AnimatePresence>
      {!onHero && !onForm && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="tone-ink fixed inset-x-0 bottom-0 z-30 flex gap-5 border-t border-line bg-ink px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <Button href="#join" className="min-h-12 flex-1">
            Join Rally
          </Button>
          <Button href={club.whatsappHref} target="_blank" rel="noreferrer" variant="line" className="min-h-12 flex-1 px-4">
            <MessageCircle aria-hidden="true" size={18} strokeWidth={2.5} />
            WhatsApp
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
