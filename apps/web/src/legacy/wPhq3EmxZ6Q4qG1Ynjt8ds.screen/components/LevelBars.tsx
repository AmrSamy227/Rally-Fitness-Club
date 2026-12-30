'use client'

import React from 'react'

/** One, two or three rising bars. Always beside, or labelled with, the level in words. */
export function LevelBars({ rank }: { rank: number }) {
  return (
    <span aria-hidden="true" className="slant inline-flex h-3.5 shrink-0 items-end gap-[3px]">
      {['h-1.5', 'h-2.5', 'h-3.5'].map((height, i) => (
        <span key={height} className={`w-1 bg-current ${height} ${i < rank ? '' : 'opacity-30'}`} />
      ))}
    </span>
  )
}
