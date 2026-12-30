'use client'

import React, { useState } from 'react'
import dynamic from 'next/dynamic'
import { ArrowUpRight } from 'lucide-react'

import { branches, directionsTo } from '../data/branches'
import { links } from '../site/links'

const RallyInteractiveMap = dynamic(
  () => import('./RallyInteractiveMap').then((mod) => mod.RallyInteractiveMap),
  { ssr: false, loading: () => <div className="min-h-[22rem] grow bg-ink lg:min-h-[27rem]" /> },
)

/** Real interactive dark-themed RALLY branch map for Contact & Home sections. */
export function MapPlaceholder() {
  const [selectedId, setSelectedId] = useState<string>('fifth-settlement')
  const active = branches.find((b) => b.id === selectedId) ?? branches[0]

  return (
    <figure className="flex min-h-[28rem] flex-col overflow-hidden rounded-[3px] border border-line bg-ink lg:min-h-[34rem]">
      <RallyInteractiveMap
        selectedId={selectedId}
        onSelect={setSelectedId}
        className="min-h-[22rem] grow lg:min-h-[27rem]"
      />

      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line bg-ink p-5">
        <div>
          <span className="type-label block text-xl text-paper">
            {active.name} · {active.city}
          </span>
          <span className="mt-0.5 block text-xs text-soft">
            Proposed area — exact street address to be confirmed
          </span>
        </div>
        <div className="flex items-center gap-4">
          <a
            href={links.location(active.id)}
            className="type-label text-xs uppercase text-flame underline underline-offset-4 hover:text-paper"
          >
            Branch Details
          </a>
          <a
            href={directionsTo(active)}
            target="_blank"
            rel="noreferrer"
            className="type-label inline-flex items-center gap-1 text-xs uppercase text-paper underline underline-offset-4 hover:text-flame"
          >
            Directions
            <ArrowUpRight aria-hidden="true" size={14} />
          </a>
        </div>
      </figcaption>
    </figure>
  )
}
