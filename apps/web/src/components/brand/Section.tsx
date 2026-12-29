import React from 'react'
import { twMerge } from 'tailwind-merge'

import { SpeedEdge, type Tone } from './SpeedEdge'

export type { Tone }

type Props = {
  id: string
  tone: Tone
  edge?: Tone
  contained?: boolean
  labelledBy?: string
  className?: string
  children: React.ReactNode
}

const TONES: Record<Tone, string> = {
  ink: 'tone-ink',
  paper: 'tone-paper',
  flame: 'tone-flame',
}

/** One full-width colour block of the public marketing page. */
export function Section({ id, tone, edge, contained = true, labelledBy, className, children }: Props) {
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={labelledBy ?? `${id}-title`}
      className={twMerge(
        TONES[tone],
        'relative scroll-mt-16 overflow-x-clip bg-ground pt-20 outline-none lg:scroll-mt-[72px] lg:pt-32',
        edge ? 'pb-32 lg:pb-48' : 'pb-20 lg:pb-32',
        className,
      )}
    >
      {contained ? <Container>{children}</Container> : children}
      {edge && <SpeedEdge to={edge} />}
    </section>
  )
}

/** The page's gutters and maximum width. */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={twMerge('mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-10', className)}>{children}</div>
}
