'use client'

import React from 'react'

import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import { collections } from '../../shared/shop/data'
import type { Collection, CollectionId } from '../../shared/shop/types'
import { links } from '../../shared/site/links'
import { pictureOf } from '../scope'

/** Nutrition and Limited Drops have blocks of their own. */
const ORDER: CollectionId[] = ['performance', 'women', 'essentials', 'accessories', 'lifestyle']

/** Two large campaigns, then three smaller ones. A collection joins once it has a picture. */
export function Collections() {
  const ready = ORDER.map((id) => collections.find((c) => c.id === id)!).filter(pictureOf)
  if (!ready.length) return null
  const lead = ready.length > 3 ? ready.slice(0, 2) : ready.slice(0, 1)
  const rest = ready.slice(lead.length)
  return (
    <Section id="collections" tone="paper" edge="ink">
      <SectionHeading
        sectionId="collections"
        title="Pick a side"
        intro="Each collection is built for a different part of your day. All of them carry the same name."
      />
      <div
        className={`mt-10 grid gap-5 lg:mt-14 lg:gap-6 ${lead.length > 1 ? 'lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]' : ''}`}
      >
        {lead.map((c) => (
          <Tile key={c.id} collection={c} className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto lg:h-[600px]" />
        ))}
      </div>
      {rest.length > 0 && (
        <div className={`mt-5 grid gap-5 lg:mt-6 lg:gap-6 ${rest.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {rest.map((c) => (
            <Tile key={c.id} collection={c} small className="aspect-[4/5]" />
          ))}
        </div>
      )}
    </Section>
  )
}

function Tile({ collection, small, className }: { collection: Collection; small?: boolean; className: string }) {
  return (
    <a href={links.shopCollection(collection.id)} className="group/tile relative block min-w-0 overflow-hidden">
      <BrandedPhoto shot={pictureOf(collection)!} className={className} />
      {/* The name sits on a black lane, so it reads over any picture. */}
      <span className="tone-ink absolute bottom-0 left-0 isolate block max-w-full py-4 pr-10 pl-5">
        <span
          aria-hidden="true"
          className="slant absolute inset-y-0 right-3 -left-10 -z-10 bg-ink transition-transform duration-200 ease-run group-hover/tile:translate-x-2"
        />
        <span
          className={`block leading-tight ${small ? 'type-label text-lg lg:text-xl' : 'type-display text-[clamp(1.375rem,2.4vw,2.25rem)]'}`}
        >
          {collection.name}
        </span>
        <span className={`mt-1 block text-soft ${small ? 'sm:hidden lg:block' : ''}`}>{collection.line}</span>
      </span>
    </a>
  )
}
