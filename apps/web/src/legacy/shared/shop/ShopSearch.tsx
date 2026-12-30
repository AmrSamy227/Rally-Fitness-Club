'use client'

import React, { useState } from 'react'

import { links } from '../site/links'
import { BrandedPhoto } from './BrandedPhoto'
import { egp, searchProducts, sortProducts } from './data'

/** Opens under the shop bar. Before anything is typed it offers the most popular pieces. */
export function ShopSearch({ onClose }: { onClose: (returnFocus?: boolean) => void }) {
  const [query, setQuery] = useState('')
  const found = searchProducts(query)
  const shown = sortProducts(found, 'popular').slice(0, 6)

  return (
    <div
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="absolute inset-x-0 top-full max-h-[calc(100dvh-120px)] overflow-y-auto border-b border-line bg-ground"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8 lg:px-10">
        <label htmlFor="shop-search" className="type-label">
          Search the shop
        </label>
        <input
          id="shop-search"
          type="search"
          autoFocus
          autoComplete="off"
          placeholder="Hoodie, creatine, bottle"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="mt-2 min-h-14 w-full border-2 border-fg bg-ground px-4 text-lg placeholder:text-soft"
        />
        <p role="status" className="mt-4 text-soft">
          {!query.trim()
            ? 'Popular right now'
            : found.length
              ? `${found.length} ${found.length === 1 ? 'match' : 'matches'}`
              : `Nothing matches “${query.trim()}”. Try a shorter word.`}
        </p>
        <ul className="mt-2 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id} className="border-t border-line">
              <a
                href={links.product(p.id)}
                onClick={() => onClose(false)}
                className="flex items-center gap-4 py-3 underline-offset-4 hover:underline"
              >
                <BrandedPhoto shot={p.shots[0]} flavour={p.flavours?.[0]} className="w-16 shrink-0" />
                <span className="min-w-0">
                  <span className="type-label block leading-tight">{p.name}</span>
                  <span className="mt-1 block text-soft">{egp(p.price)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
