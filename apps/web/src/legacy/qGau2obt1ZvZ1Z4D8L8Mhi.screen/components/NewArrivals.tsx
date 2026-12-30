'use client'

import React, { useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '../../shared/kit/Button'
import { Container, Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { products, sortProducts } from '../../shared/shop/data'
import { ProductCard } from '../../shared/shop/ProductCard'

/** One lane that runs off the right of the screen. */
export function NewArrivals() {
  const lane = useRef<HTMLUListElement>(null)
  const newest = sortProducts(products, 'newest').slice(0, 10)

  const move = (way: 1 | -1) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    lane.current?.scrollBy({ left: way * lane.current.clientWidth * 0.7, behavior: still ? 'auto' : 'smooth' })
  }

  return (
    <Section id="new" tone="paper" edge="ink" contained={false}>
      <Container>
        <SectionHeading
          sectionId="new"
          title="Just landed"
          intro="The latest pieces on the rail, newest first."
          action={
            newest.length > 4 && (
              <div className="flex gap-4 px-2">
                <Button variant="line" className="w-12 px-0" aria-label="Back along the rail" onClick={() => move(-1)}>
                  <ArrowLeft aria-hidden="true" size={20} strokeWidth={2.5} />
                </Button>
                <Button variant="line" className="w-12 px-0" aria-label="Further along the rail" onClick={() => move(1)}>
                  <ArrowRight aria-hidden="true" size={20} strokeWidth={2.5} />
                </Button>
              </div>
            )
          }
        />
      </Container>
      <ul
        ref={lane}
        className="mx-auto mt-10 flex max-w-[1440px] snap-x gap-5 overflow-x-auto scroll-px-5 px-5 pb-6 [scrollbar-color:var(--color-flame)_transparent] [scrollbar-width:thin] sm:scroll-px-8 sm:px-8 lg:mt-14 lg:gap-6 lg:scroll-px-10 lg:px-10"
      >
        {newest.map((p) => (
          <li key={p.id} className="w-[76vw] max-w-[380px] shrink-0 snap-start sm:w-[340px] lg:w-[380px]">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </Section>
  )
}
