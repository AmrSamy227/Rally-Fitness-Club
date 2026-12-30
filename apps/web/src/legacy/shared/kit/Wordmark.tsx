'use client'

import React from 'react'

/** The hero's RALLY letters, traced, so the logo is the same drawing at every size. */
export function Wordmark({ outline = false, className }: { outline?: boolean; className?: string }) {
  return (
    <svg
      viewBox="48 374 2484 428"
      role="img"
      aria-label="Rally"
      className={className}
      fill={outline ? 'none' : 'currentColor'}
      stroke={outline ? 'currentColor' : 'none'}
      strokeWidth={outline ? 5 : undefined}
    >
      {LETTERS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

export const LETTERS = [
  'M197 384H498C570 384 608 424 608 482C608 566 540 640 450 652L530 792H387L317 661H227L182 792H58L139 553H432C458 553 475 538 475 515C475 499 463 490 442 490H161Z',
  'M549 792L876 384H1032L1102 792H969L920 513L694 792Z',
  'M1133 792L1269 384H1397L1296 688H1550L1515 792Z',
  'M1574 792L1708 384H1837L1733 688H1996L1961 792Z',
  'M2023 384H2166L2216 524L2361 384H2515L2245 637L2193 792H2069L2122 633Z',
]
