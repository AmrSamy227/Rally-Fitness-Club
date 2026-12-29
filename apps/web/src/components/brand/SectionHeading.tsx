import React from 'react'
import { twMerge } from 'tailwind-merge'

import { Reveal } from './Reveal'

type Props = {
  sectionId: string
  title: React.ReactNode
  intro?: React.ReactNode
  action?: React.ReactNode
  layout?: 'split' | 'stack'
  as?: 'h1' | 'h2'
  className?: string
}

export function SectionHeading({ sectionId, title, intro, action, layout = 'split', as: Heading = 'h2', className }: Props) {
  const split = layout === 'split' && Boolean(intro || action)
  return (
    <Reveal
      className={twMerge(
        'grid gap-6 lg:gap-12',
        split && 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-end',
        className,
      )}
    >
      <Heading id={`${sectionId}-title`} className="type-display text-[clamp(2.125rem,5.6vw,5rem)]">
        {title}
      </Heading>
      {(intro || action) && (
        <div className="grid justify-items-start gap-6">
          {intro && <p className="max-w-[52ch] text-lg text-soft">{intro}</p>}
          {action}
        </div>
      )}
    </Reveal>
  )
}
