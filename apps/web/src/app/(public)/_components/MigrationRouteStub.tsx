import React from 'react'
import { ArrowLeft, Layers } from 'lucide-react'

import { BrandButton } from '@/components/brand/BrandButton'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { Badge } from '@/components/ui/Badge'
import { routes } from '@/data/club'

export function MigrationRouteStub({
  title,
  description,
  phaseNote = 'Full page migration queued after Phase 01 pilot verification',
}: {
  title: string
  description: string
  phaseNote?: string
}) {
  return (
    <Section id="route-stub" tone="ink" className="min-h-[70svh] pt-32 pb-24 lg:pt-40">
      <div className="mb-5">
        <Badge tone="flame">
          <Layers aria-hidden="true" size={12} />
          Phase 01 Route Placeholder
        </Badge>
      </div>
      <SectionHeading as="h1" sectionId="route-stub" title={title} intro={description} />
      <div className="mt-10 rounded-lg border border-line bg-graphite-card p-6 sm:p-8">
        <p className="text-sm text-soft">{phaseNote}</p>
        <p className="mt-2 text-xs text-text-muted">
          The legacy Vite implementation remains intact at the repository root while Next.js routes migrate incrementally.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <BrandButton href={routes.home} variant="flame">
            <ArrowLeft aria-hidden="true" size={16} />
            Back to Home
          </BrandButton>
          <BrandButton href={routes.locations} variant="line">
            View Locations Pilot
          </BrandButton>
          <BrandButton href={routes.designSystem} variant="line">
            Design System
          </BrandButton>
        </div>
      </div>
    </Section>
  )
}
