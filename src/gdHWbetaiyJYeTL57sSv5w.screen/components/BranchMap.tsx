import React from 'react'
import { ArrowUpRight, Clock, Phone } from 'lucide-react'

import { RallyInteractiveMap } from '../../shared/contact/RallyInteractiveMap'
import { branches, type Branch, type BranchId } from '../../shared/data/locations'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { useGo } from '../../shared/site/go'
import { links } from '../../shared/site/links'

type Props = {
  selectedId: BranchId
  onSelect: (id: BranchId) => void
}

const toMapId = (id: BranchId): string => (id === 'sheikh-zayed-october' ? 'zayed-october' : id)
const fromMapId = (id: string): BranchId => (id === 'zayed-october' ? 'sheikh-zayed-october' : (id as BranchId))

/** Interactive Google-Maps-style dark map of RALLY's proposed Egypt branches + active branch preview card. */
export function BranchMap({ selectedId, onSelect }: Props) {
  const { joinWith, setInterest } = useJoin()
  const go = useGo()
  const active: Branch = branches.find((b) => b.id === selectedId) ?? branches[0]

  return (
    <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch">
      <div className="tone-ink flex min-h-[360px] flex-col overflow-hidden rounded-[3px] border-2 border-fg bg-ink sm:min-h-[440px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
          <span className="type-label text-sm uppercase tracking-wider text-flame">RALLY Network · Proposed Areas</span>
          <span className="text-xs text-soft">Pan, zoom, or click a pin</span>
        </div>
        <RallyInteractiveMap
          selectedId={toMapId(selectedId)}
          onSelect={(id) => onSelect(fromMapId(id))}
          className="min-h-[320px] flex-1 sm:min-h-[390px]"
        />
      </div>

      <article
        aria-live="polite"
        className="tone-paper flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="type-label text-sm uppercase">{active.city}</span>
            <span className="border border-fg px-2.5 py-0.5 text-xs font-semibold">Proposed Area</span>
          </div>
          <h2 className="type-display mt-3 text-3xl sm:text-4xl">{active.name}</h2>
          <p className="mt-2 text-soft">{active.address}</p>

          <dl className="mt-6 grid gap-3 border-t border-line pt-5 text-sm">
            <div className="flex items-start gap-2.5">
              <Clock aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
              <div>
                <dt className="sr-only">Opening hours</dt>
                <dd className="font-semibold">{active.hours}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
              <div>
                <dt className="sr-only">Phone</dt>
                <dd className="font-semibold">{active.phone}</dd>
              </div>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            {active.highlights.map((item) => (
              <span key={item} className="border border-line px-2.5 py-1 text-xs font-semibold">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            variant="flame"
            onClick={() => joinWith({ branch: active.id, about: `Tour at ${active.name}` })}
            className="min-h-11"
          >
            Book a Tour
          </Button>
          <Button
            variant="ink"
            onClick={() => {
              setInterest({ branch: active.id })
              go(links.memberships)
            }}
            className="min-h-11"
          >
            Join Here
          </Button>
          <a
            href={active.directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="type-label inline-flex min-h-11 items-center gap-1.5 px-3 text-sm underline decoration-2 underline-offset-4 hover:opacity-80"
          >
            Get Directions
            <ArrowUpRight aria-hidden="true" size={16} />
          </a>
        </div>
      </article>
    </div>
  )
}
