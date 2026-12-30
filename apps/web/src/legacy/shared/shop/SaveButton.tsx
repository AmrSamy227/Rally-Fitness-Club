'use client'

import React from 'react'
import { Heart } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

import { toggleSaved, useShop } from './store'
import type { Product } from './types'

/** The wishlist heart. White tile, so it reads on any photo. */
export function SaveButton({ product, className }: { product: Product; className?: string }) {
  const saved = useShop().isSaved(product.id)
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${product.name} to wishlist`}
      onClick={() => toggleSaved(product.id)}
      className={twMerge(
        'grid size-11 cursor-pointer place-items-center bg-paper text-ink transition-transform duration-[120ms] ease-run active:scale-[0.94]',
        className,
      )}
    >
      <Heart aria-hidden="true" size={20} strokeWidth={2.5} className={saved ? 'fill-flame' : 'fill-paper'} />
    </button>
  )
}
