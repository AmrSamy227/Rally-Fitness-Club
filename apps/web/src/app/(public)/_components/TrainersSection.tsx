'use client'

import React from 'react'

import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { TrainerCarousel } from '@/components/trainers/TrainerCarousel'

export function TrainersSection() {
  return (
    <Section id="trainers" tone="flame" edge="ink">
      <SectionHeading
        sectionId="trainers"
        title="Coaches in your corner"
        intro="Every coach has a different way of getting you there. Pick one to meet them."
      />
      <TrainerCarousel />
    </Section>
  )
}
