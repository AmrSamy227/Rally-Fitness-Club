'use client'

import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import { Button } from '../../shared/kit/Button'
import { egp } from '../../shared/shop/data'

type Props = {
  show: boolean
  name: string
  price: number
  action: string
  disabled: boolean
  onAction: () => void
}

/** Phones only: keeps the price and the button in reach while the page's own are off screen. */
export function BuyBar({ show, name, price, action, disabled, onAction }: Props) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="tone-ink fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-5 border-t border-line bg-ground py-3 pr-7 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-5 md:hidden"
        >
          <div className="min-w-0">
            <p className="truncate text-sm text-soft">{name}</p>
            <p className="type-label text-lg">{egp(price)}</p>
          </div>
          <Button disabled={disabled} onClick={onAction} className="min-h-12 shrink-0">
            {action}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
