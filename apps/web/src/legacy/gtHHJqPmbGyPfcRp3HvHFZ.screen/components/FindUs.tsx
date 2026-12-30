'use client'

import React from 'react'

import { MapPlaceholder } from '../../shared/contact/MapPlaceholder'
import { club } from '../../shared/data/club'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

export function FindUs() {
  return (
    <Section id="find-us" tone="ink">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
        <div className="flex flex-col">
          <SectionHeading
            sectionId="find-us"
            layout="stack"
            title="Come and find us"
            intro="These details are placeholders until the club adds its own."
          />
          <dl className="mt-10 border-b border-line lg:mt-auto lg:pt-10">
            {[
              ['Address', club.address],
              ['Phone', club.phone],
              ['Email', club.email],
            ].map(([label, value]) => (
              <div key={label} className="border-t border-line py-4">
                <dt className="text-soft">{label}</dt>
                <dd className="type-label mt-0.5 text-xl break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <MapPlaceholder />
      </div>
    </Section>
  )
}
