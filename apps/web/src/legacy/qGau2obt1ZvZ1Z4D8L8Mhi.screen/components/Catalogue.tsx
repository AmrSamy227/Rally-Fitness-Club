'use client'

import React, { useState } from 'react'
import { LayoutGrid, List, SlidersHorizontal } from 'lucide-react'

import { Button } from '../../shared/kit/Button'
import { Section, type Tone } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { products, searchProducts, sortProducts, sorts, type SortId } from '../../shared/shop/data'
import { ProductCard } from '../../shared/shop/ProductCard'
import type { Product } from '../../shared/shop/types'
import { matching, type Picked } from '../filters'
import { FilterFields } from './FilterFields'
import { FilterSheet } from './FilterSheet'

const PAGE = 12

type Props = {
  id: string
  title: string
  intro?: string
  /** What there is to look through. Everything, unless said. */
  list?: Product[]
  edge?: Tone
  /** 'h1' when this list is the page. */
  as?: 'h1' | 'h2'
  className?: string
}

export function Catalogue({ id, title, intro, list = products, edge, as, className }: Props) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortId>('popular')
  const [picked, setPicked] = useState<Picked>({})
  const [shown, setShown] = useState(PAGE)
  const [sheet, setSheet] = useState(false)
  const [view, setView] = useState<'grid' | 'list'>('grid')

  const found = sortProducts(searchProducts(query, matching(list, picked)), sort)
  const active = Object.values(picked).flat().length

  const pick = (next: Picked) => {
    setPicked(next)
    setShown(PAGE)
  }
  const clear = () => {
    pick({})
    setQuery('')
  }
  const fields = <FilterFields list={list} picked={picked} onChange={pick} />

  return (
    <Section id={id} tone="paper" edge={edge} className={className}>
      <SectionHeading as={as} sectionId={id} title={title} intro={intro} />

      <div className="mt-10 flex flex-wrap items-end gap-x-5 gap-y-4 border-b-2 border-fg pb-5">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <label htmlFor={`${id}-search`} className="type-label">
            Search
          </label>
          <input
            id={`${id}-search`}
            type="search"
            autoComplete="off"
            value={query}
            placeholder="Name, colour or category"
            onChange={(e) => {
              setQuery(e.target.value)
              setShown(PAGE)
            }}
            className="mt-1.5 block min-h-12 w-full max-w-lg rounded-[3px] border border-fg bg-ground px-4 placeholder:text-soft"
          />
        </div>
        <Button variant="line" className="mx-2 min-h-12 px-5 lg:hidden" aria-haspopup="dialog" onClick={() => setSheet(true)}>
          <SlidersHorizontal aria-hidden="true" size={18} strokeWidth={2.5} />
          Filter{active > 0 && ` (${active})`}
        </Button>
        <div className="min-w-0 flex-1 sm:flex-none">
          <label htmlFor={`${id}-sort`} className="type-label sr-only sm:not-sr-only">
            Sort by
          </label>
          <select
            id={`${id}-sort`}
            value={sort}
            onChange={(e) => setSort(e.target.value as SortId)}
            className="block min-h-12 w-full cursor-pointer rounded-[3px] border border-fg bg-ground px-3 sm:mt-1.5"
          >
            {sorts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-12">
        <aside aria-label="Filters" className="hidden lg:block">
          {fields}
        </aside>
        <div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p role="status" className="text-soft">
              {found.length} {found.length === 1 ? 'piece' : 'pieces'}, demo prices
            </p>
            <div className="flex items-center gap-3">
              {(active > 0 || query) && (
                <button type="button" onClick={clear} className="type-label min-h-11 cursor-pointer underline underline-offset-4">
                  Clear all
                </button>
              )}
              <div role="group" aria-label="Layout view" className="flex items-center rounded-[3px] border border-fg">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  aria-pressed={view === 'grid'}
                  aria-label="Grid view"
                  className={`grid size-9 cursor-pointer place-items-center ${view === 'grid' ? 'bg-ink text-paper' : 'bg-ground text-ink'}`}
                >
                  <LayoutGrid aria-hidden="true" size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  aria-pressed={view === 'list'}
                  aria-label="List view"
                  className={`grid size-9 cursor-pointer place-items-center ${view === 'list' ? 'bg-ink text-paper' : 'bg-ground text-ink'}`}
                >
                  <List aria-hidden="true" size={16} />
                </button>
              </div>
            </div>
          </div>
          {found.length > 0 ? (
            <ul
              className={
                view === 'list'
                  ? 'mt-4 grid grid-cols-1 gap-4'
                  : 'mt-4 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 sm:gap-y-12 xl:grid-cols-3'
              }
            >
              {found.slice(0, shown).map((p) => (
                <li key={p.id} className="min-w-0">
                  <ProductCard product={p} layout={view} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 max-w-[44ch] text-xl">Nothing fits all of that. Clear a filter or try a shorter word.</p>
          )}
          {found.length > shown && (
            <div className="mt-12 flex flex-wrap items-center gap-6 px-2">
              <Button variant="line" size="lg" onClick={() => setShown(shown + PAGE)}>
                Show more
              </Button>
              <p className="text-soft">
                {shown} of {found.length}
              </p>
            </div>
          )}
        </div>
      </div>

      <FilterSheet open={sheet} onClose={() => setSheet(false)} count={found.length} onClear={active ? () => pick({}) : undefined}>
        {fields}
      </FilterSheet>
    </Section>
  )
}
