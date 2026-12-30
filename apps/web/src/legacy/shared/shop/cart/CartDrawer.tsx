'use client'

import React, { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

import { Button } from '../../kit/Button'
import { links } from '../../site/links'
import { egp } from '../data'
import { setQty, useShop } from '../store'
import { BagLines } from './BagLines'
import { closeCart, useCartOpen } from './drawer'

/** The bag, over the page. Open it with `openCart()`. */
export function CartDrawer() {
  const open = useCartOpen()
  // Leaving the page closes it.
  useEffect(() => closeCart, [])
  return <AnimatePresence>{open && <Panel />}</AnimatePresence>
}

function Panel() {
  const { lines, count, subtotal } = useShop()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => {
      document.body.style.overflow = before
      opener?.focus?.({ preventScroll: true })
    }
  }, [])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') closeCart()
    if (event.key !== 'Tab' || !panel.current) return
    const stops = panel.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')
    const first = stops[0]
    const last = stops[stops.length - 1]
    const at = document.activeElement
    if (event.shiftKey && (at === first || at === panel.current)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && at === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const change = (key: string, qty: number) => {
    setQty(key, qty)
    // The button that was pressed is about to go.
    if (!qty) panel.current?.focus()
  }

  return (
    <div className="fixed inset-0 z-50">
      <motion.div
        aria-hidden="true"
        onClick={closeCart}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: EASE }}
        className="absolute inset-0 bg-ink/70"
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.25, ease: EASE }}
        className="tone-paper absolute inset-y-0 right-0 flex w-full flex-col bg-ground outline-none sm:max-w-md"
      >
        <div className="flex h-18 shrink-0 items-center justify-between border-b border-line pr-3 pl-5">
          <h2 id="cart-drawer-title" className="type-display text-2xl">
            Your bag{count > 0 && <span className="tabular-nums"> ({count})</span>}
          </h2>
          <button type="button" aria-label="Close bag" onClick={closeCart} className="grid size-11 cursor-pointer place-items-center">
            <X aria-hidden="true" size={24} strokeWidth={2.5} />
          </button>
        </div>

        {lines.length ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
              <BagLines lines={lines} onQty={change} onFollow={closeCart} />
            </div>
            <div className="shrink-0 border-t-2 border-fg px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <p className="type-label flex items-baseline justify-between text-xl">
                <span>Subtotal</span>
                <span aria-live="polite">{egp(subtotal)}</span>
              </p>
              <p className="mt-1 text-sm text-soft">Demo prices. Nothing here can be ordered yet.</p>
              <div className="mt-4 flex gap-5 px-2">
                <Button href={links.cart} variant="line" onClick={closeCart} className="min-h-13 flex-1 px-3">
                  View bag
                </Button>
                <Button href={links.checkout} onClick={closeCart} className="min-h-13 flex-1 px-3">
                  Try checkout
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="grid flex-1 content-center justify-items-start gap-5 px-7">
            <p className="type-display text-4xl">Nothing in here yet</p>
            <p className="text-lg text-soft">Add a piece and it waits for you on this device.</p>
            <Button href={links.shop} onClick={closeCart} size="lg">
              Go to the shop
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  )
}

const EASE = [0.23, 1, 0.32, 1] as const
