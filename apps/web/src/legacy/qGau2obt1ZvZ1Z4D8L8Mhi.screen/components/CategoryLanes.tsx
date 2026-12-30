'use client'

import React, { useState } from 'react'

import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import { categories, productsIn } from '../../shared/shop/data'
import { links } from '../../shared/site/links'
import { mostPopular } from '../scope'

/** Eight lanes of type. On wide screens the lane you are on shows its best piece alongside. */
export function CategoryLanes() {
  const [on, setOn] = useState(() => categories.find((c) => productsIn(c.id).length)?.id)
  return (
    <Section id="by-category" tone="paper" edge="flame">
      <SectionHeading sectionId="by-category" title="Shop by category" />
      <div className="mt-8 grid gap-16 lg:mt-12 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:items-center">
        <ul className="border-t-2 border-fg">
          {categories.map((c) => {
            const list = productsIn(c.id)
            const star = mostPopular(list)
            return (
              <li key={c.id} className="border-b border-line">
                <a
                  href={links.shopCategory(c.id)}
                  onMouseEnter={() => setOn(c.id)}
                  onFocus={() => setOn(c.id)}
                  className="group/lane relative isolate flex min-h-16 items-center gap-4 overflow-hidden py-2.5 lg:min-h-[72px]"
                >
                  <span
                    aria-hidden="true"
                    className="slant absolute inset-y-0 right-8 -left-8 -z-10 origin-left -translate-x-[105%] bg-flame transition-transform duration-200 ease-run group-hover/lane:translate-x-0 group-focus-visible/lane:translate-x-0"
                  />
                  <span className="w-12 shrink-0 lg:hidden">
                    {star && <BrandedPhoto shot={star.shots[0]} flavour={star.flavours?.[0]} />}
                  </span>
                  <span className="type-display min-w-0 flex-1 text-[clamp(1.125rem,5vw,1.75rem)] transition-transform duration-200 ease-run group-hover/lane:translate-x-4 lg:text-[clamp(1.75rem,2.9vw,2.75rem)]">
                    {c.name}
                  </span>
                  {list.length > 0 && (
                    <span className="shrink-0 text-soft tabular-nums">
                      {list.length}
                      <span className="sr-only"> pieces</span>
                    </span>
                  )}
                </a>
              </li>
            )
          })}
        </ul>

        <div aria-hidden="true" className="relative hidden aspect-[4/5] overflow-hidden lg:block">
          {categories.map((c) => {
            const star = mostPopular(productsIn(c.id))
            return (
              star && (
                <BrandedPhoto
                  key={c.id}
                  shot={star.shots[0]}
                  flavour={star.flavours?.[0]}
                  className={`absolute inset-0 transition-opacity duration-200 ease-run ${on === c.id ? 'opacity-100' : 'opacity-0'}`}
                />
              )
            )
          })}
        </div>
      </div>
    </Section>
  )
}
