'use client'

import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react'

import { links } from '../site/links'
import { openCart } from './cart/drawer'
import { categories, collections, productsIn } from './data'
import { ShopSearch } from './ShopSearch'
import { dismissAdded, useShop } from './store'
import type { CategoryId } from './types'

/**
 * Dark RALLY mobile bottom dock pinned flush to the bottom of the screen:
 * Slanted Filter & Shop button · Search · Wishlist · Bag
 */
export function MobileShopDock({ category, onCart }: { category?: CategoryId; onCart?: boolean }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { count, saved } = useShop()

  const activeCategory = categories.find((c) => c.id === category)

  return (
    <div className="lg:hidden">
      {/* Slide-up Search Bar above the bottom dock */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="tone-paper fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-40 border-t-2 border-ink bg-paper shadow-2xl"
          >
            <ShopSearch onClose={() => setSearchOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-up Categories & Filter Sheet */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-ink/70 backdrop-blur-[2px]"
              aria-hidden="true"
            />
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="Shop categories and filters"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="tone-ink fixed inset-x-0 bottom-0 z-50 max-h-[82svh] overflow-y-auto rounded-t-[6px] border-t-2 border-flame bg-ink px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            >
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <span className="type-label text-xs uppercase text-flame">Browse &amp; Filter</span>
                  <h2 className="type-display text-2xl">RALLY Shop</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close categories"
                  className="grid size-11 cursor-pointer place-items-center rounded-[3px] border border-line text-paper hover:border-flame hover:text-flame"
                >
                  <X aria-hidden="true" size={20} />
                </button>
              </div>

              <div className="mt-5">
                <a
                  href={links.shop}
                  onClick={() => setDrawerOpen(false)}
                  className={`type-label flex min-h-11 items-center justify-between rounded-[3px] border px-4 text-sm transition-colors ${
                    !category ? 'border-flame bg-flame text-ink' : 'border-line text-paper hover:border-flame'
                  }`}
                >
                  <span>All Shop</span>
                  <span className="text-xs opacity-80">Full collection</span>
                </a>
              </div>

              <div className="mt-4">
                <p className="type-label mb-2.5 text-xs uppercase text-soft">Categories</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {categories.map((c) => {
                    const active = c.id === category
                    const total = productsIn(c.id).length
                    return (
                      <a
                        key={c.id}
                        href={links.shopCategory(c.id)}
                        onClick={() => setDrawerOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-14 flex-col justify-between rounded-[3px] border p-3 transition-colors ${
                          active
                            ? 'border-flame bg-flame text-ink'
                            : 'border-line bg-ink text-paper hover:border-flame'
                        }`}
                      >
                        <span className="type-label text-sm leading-tight">{c.name}</span>
                        <span className={`text-xs tabular-nums ${active ? 'text-ink/80' : 'text-soft'}`}>
                          {total > 0 ? `${total} items` : 'Explore'}
                        </span>
                      </a>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <p className="type-label mb-2.5 text-xs uppercase text-soft">Collections</p>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => (
                    <a
                      key={col.id}
                      href={links.shopCollection(col.id)}
                      onClick={() => setDrawerOpen(false)}
                      className="type-label inline-flex min-h-10 items-center rounded-[3px] border border-line px-3 text-xs text-paper hover:border-flame hover:text-flame"
                    >
                      {col.name.replace('Rally ', '')}
                    </a>
                  ))}
                </div>
              </div>
            </motion.section>
          </>
        )}
      </AnimatePresence>

      {/* Dark slanted bottom dock pinned flush to the bottom edge */}
      <nav
        aria-label="Mobile shop navigation"
        className="tone-ink fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t-2 border-flame bg-ink px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.35)]"
      >
        <button
          type="button"
          onClick={() => {
            setSearchOpen(false)
            setDrawerOpen((o) => !o)
          }}
          aria-expanded={drawerOpen}
          className="slant flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-flame px-3 text-ink"
        >
          <span className="flex skew-x-[18deg] items-center gap-2 truncate">
            <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={2.5} className="shrink-0" />
            <span className="type-label truncate text-xs uppercase sm:text-sm">
              {activeCategory ? activeCategory.name : 'Filter & Shop'}
            </span>
          </span>
        </button>

        <button
          type="button"
          aria-label={searchOpen ? 'Close search' : 'Search the shop'}
          aria-expanded={searchOpen}
          onClick={() => {
            setDrawerOpen(false)
            setSearchOpen((s) => !s)
          }}
          className={`relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-[2px] transition-colors ${
            searchOpen ? 'bg-paper text-ink' : 'text-paper hover:text-flame'
          }`}
        >
          {searchOpen ? <X aria-hidden="true" size={20} strokeWidth={2.5} /> : <Search aria-hidden="true" size={20} strokeWidth={2.5} />}
        </button>

        <a
          href={links.wishlist}
          aria-label={`Wishlist, ${saved.length} saved`}
          className="relative grid size-11 shrink-0 place-items-center rounded-[2px] text-paper hover:text-flame"
        >
          <Heart aria-hidden="true" size={20} strokeWidth={2.5} />
          {saved.length > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-[2px] bg-flame px-1 text-[10px] font-bold text-ink tabular-nums"
            >
              {saved.length > 99 ? '99' : saved.length}
            </span>
          )}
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
          className="relative grid size-11 shrink-0 place-items-center rounded-[2px] text-paper hover:text-flame"
        >
          <ShoppingBag aria-hidden="true" size={20} strokeWidth={2.5} />
          {count > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-[2px] bg-flame px-1 text-[10px] font-bold text-ink tabular-nums"
            >
              {count > 99 ? '99' : count}
            </span>
          )}
        </a>
      </nav>
    </div>
  )
}
