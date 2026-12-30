'use client'

import React from 'react'
import { twMerge } from 'tailwind-merge'

/** A block of the section's own colour, run in from the left page edge over the foot of a photo, to hold its heading. */
export function Slab({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={twMerge('relative isolate w-fit max-w-full pt-5 pr-10 lg:pt-8 lg:pr-20', className)}>
      <span aria-hidden="true" className="slant absolute inset-y-0 right-0 -left-[100vw] -z-10 bg-ground" />
      {children}
    </div>
  )
}
