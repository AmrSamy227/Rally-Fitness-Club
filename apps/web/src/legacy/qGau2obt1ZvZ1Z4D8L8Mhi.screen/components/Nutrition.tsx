'use client'

import React from 'react'
import { ArrowRight } from 'lucide-react'

import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import { categories, collections, productsIn } from '../../shared/shop/data'
import { links } from '../../shared/site/links'
import { mostPopular, pictureOf } from '../scope'

const AISLES = categories.filter((c) => ['nutrition', 'drinks', 'snacks'].includes(c.id))

/** The way into Shop Nutrition: one large picture, then its three aisles. */
export function Nutrition() {
  const picture = pictureOf(collections.find((c) => c.id === 'nutrition')!)
  return (
    <Section id="fuel" tone="ink" edge="paper">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:items-center lg:gap-16">
        <div>
          <SectionHeading
            sectionId="fuel"
            layout="stack"
            title={
              <>
                Rally <span className="block">Nutrition</span>
              </>
            }
            intro="Protein, creatine, training mixes, cold drinks and snacks, all in one black and orange line."
            action={
              <Button href={links.shopNutrition} size="lg" className="mx-2">
                Shop nutrition
              </Button>
            }
            className="[&_h2]:text-[clamp(2.125rem,8.6vw,4rem)] lg:[&_h2]:text-[clamp(2.75rem,4.3vw,4.25rem)]"
          />
          <p className="mt-8 max-w-[44ch] text-sm text-soft">
            Product concepts, not supplements on sale. Pack information is illustrative and needs professional review
            before any real sale.
          </p>
        </div>
        {picture && <BrandedPhoto shot={picture} flavour="Chocolate" className="aspect-[4/3]" />}
      </div>

      <ul className="mt-12 grid border-t border-line lg:mt-16 lg:grid-cols-3">
        {AISLES.map((aisle) => {
          const star = mostPopular(productsIn(aisle.id))
          return (
            <li key={aisle.id} className="border-b border-line lg:border-r lg:border-b-0 lg:last:border-r-0">
              <a
                href={links.shopCategory(aisle.id)}
                className="group/aisle flex h-full items-center gap-5 py-5 lg:px-6 lg:py-8 lg:group-first:pl-0"
              >
                {star && <BrandedPhoto shot={star.shots[0]} flavour={star.flavours?.[0]} className="w-20 shrink-0 lg:w-24" />}
                <span className="min-w-0 flex-1">
                  <span className="type-label block text-xl leading-tight underline-offset-4 group-hover/aisle:underline">
                    {aisle.name}
                  </span>
                  <span className="mt-1 block text-soft">{aisle.line}</span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  size={24}
                  strokeWidth={2.5}
                  className="shrink-0 text-flame transition-transform duration-150 ease-run group-hover/aisle:translate-x-1"
                />
              </a>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
