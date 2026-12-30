'use client'

import React from 'react'

import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import { egp, products, sortProducts } from '../../shared/shop/data'
import { SaveButton } from '../../shared/shop/SaveButton'
import { links } from '../../shared/site/links'

/** A finishing order: the winner large, the rest in their places. */
export function BestSellers() {
  const [first, ...chasing] = sortProducts(products, 'popular').slice(0, 6)
  if (!first) return null
  return (
    <Section id="best" tone="ink" edge="paper">
      <SectionHeading sectionId="best" title="Out in front" intro="The best sellers, in order. Rankings are demo data." />
      <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-2 lg:gap-16">
        <article className="group/first relative">
          <div className="relative">
            <BrandedPhoto shot={first.shots[0]} flavour={first.flavours?.[0]} className="lg:aspect-[1/1.08]" />
            <SaveButton product={first} className="absolute top-3 right-3 z-10" />
            <span className="type-display absolute bottom-0 left-0 isolate py-3 pr-9 pl-5 text-6xl text-ink lg:text-8xl">
              <span aria-hidden="true" className="slant absolute inset-y-0 right-3 -left-10 -z-10 bg-flame" />
              <span className="sr-only">Number </span>1
            </span>
          </div>
          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="type-label text-2xl leading-tight">
              <a
                href={links.product(first.id)}
                className="underline-offset-4 group-hover/first:underline after:absolute after:inset-0"
              >
                {first.name}
              </a>
            </h3>
            <p className="type-label text-xl whitespace-nowrap">{egp(first.price)}</p>
          </div>
          <p className="mt-2 max-w-[52ch] text-soft">{first.description}</p>
        </article>

        <ol start={2} className="flex flex-col border-t border-line">
          {chasing.map((p, i) => (
            <li key={p.id} className="group/row relative flex items-center gap-4 border-b border-line py-4 sm:gap-6 lg:flex-1">
              <span aria-hidden="true" className="type-display w-9 shrink-0 text-4xl text-flame sm:w-12 sm:text-5xl">
                {i + 2}
              </span>
              <BrandedPhoto shot={p.shots[0]} flavour={p.flavours?.[0]} className="w-20 shrink-0 sm:w-24" />
              <div className="min-w-0 flex-1">
                <h3 className="type-label text-lg leading-tight sm:text-xl">
                  <a
                    href={links.product(p.id)}
                    className="underline-offset-4 group-hover/row:underline after:absolute after:inset-0"
                  >
                    {p.name}
                  </a>
                </h3>
                <p className="mt-1 text-soft">{egp(p.price)}</p>
              </div>
              <SaveButton product={p} className="relative z-10 shrink-0" />
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
