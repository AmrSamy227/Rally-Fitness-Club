'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Heart, Search, ShoppingBag, X } from 'lucide-react'

import { links } from '../site/links'
import { openCart } from './cart/drawer'
import { categories } from './data'
import { ShopSearch } from './ShopSearch'
import { dismissAdded, useShop } from './store'
import type { CategoryId } from './types'

/** Under the site header on every shop page: the categories, search, wishlist and bag. */
export function ShopBar({ category, onCart }: { category?: CategoryId; onCart?: boolean }) {
  const [searching, setSearching] = useState(false)
  const { count, saved } = useShop()
  const row = useRef<HTMLUListElement>(null)
  const searchToggle = useRef<HTMLButtonElement>(null)

  // On narrow screens the row scrolls: bring the open category into it.
  useEffect(() => {
    const here = row.current?.querySelector<HTMLElement>('[aria-current]')
    if (here && row.current) row.current.scrollLeft = here.offsetLeft - 20
  }, [category])

  const closeSearch = (returnFocus = true) => {
    setSearching(false)
    if (returnFocus) searchToggle.current?.focus()
  }

  return (
    <div className="tone-paper sticky top-16 z-30 hidden border-b border-line bg-ground lg:top-[72px] lg:block">
      <div className="mx-auto flex h-14 max-w-[1440px] items-stretch pr-2 sm:pr-5 lg:pr-7">
        <nav aria-label="Shop categories" className="min-w-0 flex-1">
          <ul
            ref={row}
            className="relative flex h-full items-stretch overflow-x-auto pl-2.5 [scrollbar-width:none] sm:pl-5.5 lg:pl-7.5"
          >
            {categories.map((c) => (
              <li key={c.id} className="shrink-0">
                <a
                  href={links.shopCategory(c.id)}
                  aria-current={c.id === category ? 'page' : undefined}
                  className="group/cat type-label relative flex h-full items-center px-2.5 text-[0.9375rem] whitespace-nowrap focus-visible:-outline-offset-4 xl:px-2 xl:text-[0.8125rem] min-[1440px]:px-2.5 min-[1440px]:text-[0.9375rem]"
                >
                  {c.name}
                  <span
                    aria-hidden="true"
                    className={`slant absolute inset-x-2.5 bottom-2.5 h-[3px] bg-flame transition-opacity duration-150 ease-run group-hover/cat:opacity-100 ${c.id === category ? 'opacity-100' : 'opacity-0'}`}
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center border-l border-line pl-1">
          <button
            ref={searchToggle}
            type="button"
            aria-label={searching ? 'Close search' : 'Search the shop'}
            aria-expanded={searching}
            onClick={() => (searching ? closeSearch() : setSearching(true))}
            className={ICON}
          >
            {searching ? <X {...GLYPH} /> : <Search {...GLYPH} />}
          </button>
          <a href={links.wishlist} aria-label={`Wishlist, ${saved.length} saved`} className={ICON}>
            <Heart {...GLYPH} />
            <Count n={saved.length} />
          </a>
          <a
            href={links.cart}
            aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}
            aria-haspopup={onCart ? undefined : 'dialog'}
            aria-current={onCart ? 'page' : undefined}
            onClick={(e) => {
              if (onCart || e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              dismissAdded()
              openCart()
            }}
            className={ICON}
          >
            <ShoppingBag {...GLYPH} />
            <Count n={count} />
          </a>
        </div>
      </div>
      {searching && <ShopSearch onClose={closeSearch} />}
    </div>
  )
}

function Count({ n }: { n: number }) {
  if (!n) return null
  return (
    <span aria-hidden="true" className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center bg-flame px-1 text-xs font-bold tabular-nums">
      {n > 99 ? '99' : n}
    </span>
  )
}

const ICON = 'relative grid size-11 cursor-pointer place-items-center focus-visible:-outline-offset-2'
const GLYPH = { 'aria-hidden': true, size: 20, strokeWidth: 2.5 } as const
