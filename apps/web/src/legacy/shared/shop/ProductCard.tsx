'use client'

import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus, X } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

import { links } from '../site/links'
import { BrandedPhoto } from './BrandedPhoto'
import { COLOUR_NAMES, egp, isLimited, shotsFor } from './data'
import { SaveButton } from './SaveButton'
import { addToBag, type Choice } from './store'
import { Swatches } from './Swatches'
import type { Product } from './types'

type Props = {
  product: Product
  /** Loads the photo at once: for cards in the first view. */
  eager?: boolean
  /** Reshapes the photo, e.g. "aspect-square". */
  photoClassName?: string
  layout?: 'grid' | 'list'
  className?: string
}

/** One product in a list. Takes its colours from the block it sits in. */
export function ProductCard({ product, eager, photoClassName, layout = 'grid', className }: Props) {
  const [colour, setColour] = useState(product.colours?.[0])
  const [picking, setPicking] = useState(false)
  const options = product.sizes ?? product.flavours
  const soldOut = product.stock === 0
  const [front, other] = shotsFor(product, colour)

  const add = (choice: Choice = {}) => {
    addToBag(product.id, { colour, ...choice })
    setPicking(false)
  }

  if (layout === 'list') {
    return (
      <article className={twMerge('group/card relative flex items-center gap-4 border-b border-line pb-4', className)}>
        <div className="relative w-24 shrink-0 overflow-hidden sm:w-28">
          <BrandedPhoto shot={front} flavour={product.flavours?.[0]} eager={eager} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="type-label text-base leading-tight sm:text-lg">
            <a
              href={links.product(product.id)}
              className="underline-offset-4 after:absolute after:inset-0 group-hover/card:underline"
            >
              {product.name}
            </a>
          </h3>
          <p className="mt-0.5 truncate text-xs text-soft sm:text-sm">
            {isLimited(product) ? 'Limited drop' : product.kind}
          </p>
          <p className="type-label mt-1.5 flex flex-wrap items-baseline gap-x-2 text-base">
            <span className="whitespace-nowrap">{egp(product.price)}</span>
            {product.was && (
              <s className="text-xs font-normal whitespace-nowrap text-soft">
                <span className="sr-only">was </span>
                {egp(product.was)}
              </s>
            )}
          </p>
          {picking && options && (
            <ul className="relative z-10 mt-2 flex flex-wrap gap-1.5">
              {options.map((option) => (
                <li key={option}>
                  <button
                    type="button"
                    onClick={() => add(product.sizes ? { size: option } : { flavour: option })}
                    className="type-label min-h-8 cursor-pointer border border-fg px-2 text-xs hover:bg-flame"
                  >
                    {option}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1">
          <SaveButton product={product} />
          {!soldOut && (
            <button
              type="button"
              aria-label={`Add ${product.name} to bag`}
              onClick={() => (options ? setPicking(!picking) : add())}
              className="relative isolate grid size-10 cursor-pointer place-items-center text-on-mark active:scale-[0.94]"
            >
              <span aria-hidden="true" className="slant absolute inset-x-1 inset-y-0.5 -z-10 rounded-[3px] bg-mark" />
              <Plus aria-hidden="true" size={20} strokeWidth={3} />
            </button>
          )}
        </div>
      </article>
    )
  }

  return (
    <article className={twMerge('group/card relative flex h-full min-w-0 flex-col', className)}>
      <div className="relative overflow-hidden">
        <BrandedPhoto shot={front} flavour={product.flavours?.[0]} eager={eager} className={photoClassName} />
        {other && (
          <BrandedPhoto
            shot={other}
            flavour={product.flavours?.[0]}
            className={twMerge(
              'absolute inset-0 aspect-auto h-full opacity-0 transition-opacity duration-200 ease-run [@media(hover:hover)]:group-hover/card:opacity-100',
              photoClassName && 'aspect-auto',
            )}
          />
        )}
        <SaveButton product={product} className="absolute top-3 right-3 z-10" />
        <AnimatePresence>
          {picking && options && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="tone-paper absolute inset-x-0 bottom-0 z-10 bg-ground p-3"
              onKeyDown={(e) => e.key === 'Escape' && setPicking(false)}
            >
              <div className="flex items-center justify-between">
                <p className="type-label">{product.sizes ? 'Pick a size' : 'Pick a flavour'}</p>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setPicking(false)}
                  className="grid size-11 cursor-pointer place-items-center"
                >
                  <X aria-hidden="true" size={20} strokeWidth={2.5} />
                </button>
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {options.map((option, i) => (
                  <li key={option}>
                    <button
                      type="button"
                      autoFocus={i === 0}
                      onClick={() => add(product.sizes ? { size: option } : { flavour: option })}
                      className="type-label min-h-11 min-w-11 cursor-pointer border-2 border-fg px-2.5 text-sm whitespace-nowrap transition-colors duration-150 ease-run hover:bg-flame"
                    >
                      {option}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <h3 className="type-label mt-2.5 text-sm leading-tight sm:mt-4 sm:text-lg">
        {/* The whole card is the link. Buttons sit above it. */}
        <a
          href={links.product(product.id)}
          className="underline-offset-4 after:absolute after:inset-0 group-hover/card:underline"
        >
          {product.name}
        </a>
      </h3>
      <p className="mt-1 mb-2 truncate text-xs text-soft sm:mb-3 sm:text-base">
        {isLimited(product) ? 'Limited drop' : product.kind}
      </p>

      <div className="mt-auto">
        {product.colours && product.colours.length > 0 && (
          <Swatches
            label={`${product.name} colour`}
            colours={product.colours}
            value={colour}
            onChange={setColour}
            className="relative z-10 -ml-2.5"
          />
        )}
        {product.flavours && <p className="flex min-h-9 items-center text-xs text-soft sm:min-h-11 sm:text-base">{product.flavours.length} flavours</p>}
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
          <p className="type-label flex flex-wrap items-baseline gap-x-2 text-sm sm:text-lg">
            <span className="whitespace-nowrap">{egp(product.price)}</span>
            {product.was && (
              <s className="text-xs font-normal whitespace-nowrap text-soft sm:text-sm">
                <span className="sr-only">was </span>
                {egp(product.was)}
              </s>
            )}
          </p>
          {soldOut ? (
            <p className="flex min-h-10 shrink-0 items-center text-xs text-soft sm:min-h-11 sm:text-base">Sold out</p>
          ) : (
            <button
              type="button"
              aria-label={`Add ${product.name}${colour ? ` in ${COLOUR_NAMES[colour].toLowerCase()}` : ''} to bag`}
              aria-expanded={options ? picking : undefined}
              onClick={() => (options ? setPicking(!picking) : add())}
              className="relative z-10 isolate grid size-9 shrink-0 cursor-pointer place-items-center text-on-mark transition-transform duration-[120ms] ease-run active:scale-[0.94] sm:size-11"
            >
              <span aria-hidden="true" className="slant absolute inset-x-1 inset-y-0.5 -z-10 rounded-[3px] bg-mark" />
              <Plus aria-hidden="true" size={20} strokeWidth={3} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
