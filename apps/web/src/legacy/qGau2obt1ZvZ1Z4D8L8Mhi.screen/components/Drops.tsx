'use client'

import React from 'react'

import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import { collections, productsOf, sortProducts } from '../../shared/shop/data'
import { ProductCard } from '../../shared/shop/ProductCard'
import { links } from '../../shared/site/links'

/** The page's one orange block after the campaign. Without a drop yet, it says so. */
export function Drops() {
  const drop = sortProducts(productsOf('limited'), 'newest').slice(0, 3)
  const campaign = collections.find((c) => c.id === 'limited')?.campaign
  return (
    <Section id="drops" tone="flame" edge="paper">
      <SectionHeading
        sectionId="drops"
        title={
          <>
            Made <span className="type-outline">once</span>
          </>
        }
        intro={
          drop.length
            ? 'Limited drops come in small runs. When a run ends, it is not made again.'
            : 'Limited drops come in small runs. The first one is still being made.'
        }
        action={
          drop.length > 0 && (
            <Button href={links.shopCategory('limited')} size="lg" className="mx-2">
              See every drop
            </Button>
          )
        }
      />
      {campaign && <BrandedPhoto shot={campaign} className="mt-10 sm:aspect-[16/9] lg:mt-14 lg:aspect-[21/9]" />}
      {drop.length > 0 && (
        <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {drop.map((p, i) => (
            <li key={p.id} className={i === 1 ? 'lg:mt-16' : i === 2 ? 'hidden lg:mt-32 lg:block' : ''}>
              <ProductCard product={p} className="h-auto" />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
