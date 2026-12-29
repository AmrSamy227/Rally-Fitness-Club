'use client'

import React from 'react'
import { ArrowUpRight } from 'lucide-react'

import { BrandButton } from '@/components/brand/BrandButton'
import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { useTransitionNav } from '@/components/site/PageTransition'
import { routes } from '@/data/club'
import { classHighlights } from '@/data/landing'

export function Classes() {
  const navigate = useTransitionNav()

  return (
    <Section id="classes" tone="paper" edge="flame">
      <SectionHeading
        sectionId="classes"
        title={
          <>
            Classes that <span className="type-outline">carry you</span>
          </>
        }
        intro="Pick a room, show up on time, and let the coach and group handle the pacing."
        action={
          <BrandButton
            href={routes.classes}
            variant="ink"
            onClick={(e) => {
              e.preventDefault()
              navigate(routes.classes)
            }}
          >
            Full timetable
          </BrandButton>
        }
      />

      <Reveal className="mt-10 border-t-2 border-fg lg:mt-14">
        {classHighlights.map((cls, i) => (
          <a
            key={cls.id}
            href={routes.classes}
            onClick={(e) => {
              e.preventDefault()
              navigate(routes.classes)
            }}
            className="group grid items-center gap-3 border-b border-line py-5 transition-colors hover:bg-flame/10 sm:grid-cols-[3rem_1.2fr_1.4fr_auto] sm:gap-6 sm:px-3"
          >
            <span className="type-label text-sm text-soft tabular-nums">0{i + 1}</span>
            <h3 className="type-display text-2xl sm:text-3xl">{cls.name}</h3>
            <p className="text-soft">{cls.line}</p>
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold tabular-nums">
                {cls.duration} · Coach {cls.coach}
              </span>
              <ArrowUpRight aria-hidden="true" size={18} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </a>
        ))}
      </Reveal>
    </Section>
  )
}
