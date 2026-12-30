'use client'

import React from 'react'

import { Section, type Tone } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import type { NutritionInfo } from '../../shared/shop/types'

/** Every figure here is a placeholder, and the section says so first. */
export function Nutrition({ info, edge }: { info: NutritionInfo; edge?: Tone }) {
  return (
    <Section id="label" tone="ink" edge={edge}>
      <SectionHeading
        sectionId="label"
        title="On the label"
        intro="A product concept with illustrative content. A qualified professional must review all of it before any real sale."
      />
      <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-20">
        <div className="tone-paper self-start bg-ground p-5 sm:p-7">
          <h3 className="type-display text-3xl">Nutrition</h3>
          <dl className="mt-4 border-t-8 border-fg">
            {[
              { label: 'Pack size', amount: info.packSize },
              { label: 'Servings per pack', amount: String(info.servings) },
            ].map((row) => (
              <Row key={row.label} {...row} />
            ))}
          </dl>
          <p className="type-label mt-5 text-right">Per serving</p>
          <dl className="mt-1 border-t-4 border-fg">
            {info.facts.map((row) => (
              <Row key={row.label} {...row} />
            ))}
          </dl>
          <p className="mt-4 text-sm">“XX” marks a placeholder, not a measured value.</p>
        </div>

        <div className="grid content-start">
          <Block title="Ingredients">{info.ingredients}</Block>
          <Block title="How to use">{info.usage}</Block>
          <Block title="Safety">{info.safety}</Block>
        </div>
      </div>
    </Section>
  )
}

function Row({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2.5">
      <dt>{label}</dt>
      <dd className="type-label text-right">{amount}</dd>
    </div>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line py-7 first:pt-0 last:border-0">
      <h3 className="type-label text-2xl">{title}</h3>
      <p className="mt-2 max-w-[60ch] text-lg text-soft">{children}</p>
    </div>
  )
}
