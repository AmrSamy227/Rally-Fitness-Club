'use client'

import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

import { links } from '../site/links'
import { BrandedPhoto } from './BrandedPhoto'
import { COLOUR_NAMES, shotsFor } from './data'
import { dismissAdded, useShop } from './store'

/** Says what just went in the bag, then leaves. */
export function Added() {
  const { added, lines } = useShop()
  const line = added && lines.find((l) => l.key === added.key)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(dismissAdded, 5000)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end p-4 sm:p-6">
      <AnimatePresence>
        {line && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="tone-ink pointer-events-auto flex w-full max-w-md items-center gap-4 border border-line bg-ground p-3"
          >
            <BrandedPhoto shot={shotsFor(line.product, line.colour)[0]} flavour={line.flavour} eager className="w-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="type-label leading-tight">Added: {line.product.name}</p>
              <p className="text-sm text-soft">
                {[line.colour && COLOUR_NAMES[line.colour], line.size, line.flavour, `${line.qty} in bag`]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <a href={links.cart} onClick={dismissAdded} className="type-label inline-flex min-h-11 items-center underline underline-offset-4">
                View bag
              </a>
            </div>
            <button type="button" aria-label="Dismiss" onClick={dismissAdded} className="grid size-11 shrink-0 cursor-pointer place-items-center self-start">
              <X aria-hidden="true" size={20} strokeWidth={2.5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
