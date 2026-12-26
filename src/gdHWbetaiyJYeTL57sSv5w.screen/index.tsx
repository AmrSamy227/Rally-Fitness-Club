import React, { useMemo, useState } from 'react'
import { ArrowUpRight, MapPin, Search } from 'lucide-react'

import { branches, type BranchId } from '../shared/data/locations'
import { classTypes } from '../shared/data/schedule'
import { Button } from '../shared/kit/Button'
import { useJoin } from '../shared/kit/join'
import { Reveal } from '../shared/kit/Reveal'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { useGo } from '../shared/site/go'
import { links } from '../shared/site/links'
import { Page } from '../shared/site/Page'
import { BranchCompare } from './components/BranchCompare'
import { BranchMap } from './components/BranchMap'

type Props = { onNavigate?: (href: string) => void }

const CITIES = ['All', 'Cairo', 'New Cairo', 'Giza', 'Alexandria'] as const

export default function OurLocations({ onNavigate }: Props) {
  const [selectedId, setSelectedId] = useState<BranchId>('fifth-settlement')
  const [city, setCity] = useState<(typeof CITIES)[number]>('All')
  const [query, setQuery] = useState('')
  const { joinWith, setInterest } = useJoin()
  const go = useGo()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return branches.filter((b) => {
      if (city !== 'All' && b.city !== city) return false
      if (!q) return true
      return (
        b.name.toLowerCase().includes(q) ||
        b.area.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.highlights.some((h) => h.toLowerCase().includes(q))
      )
    })
  }, [city, query])

  return (
    <Page page="locations" onNavigate={onNavigate}>
      <Section id="locations" tone="flame" edge="paper" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="locations"
          title={
            <>
              Our <span className="type-outline">locations</span>
            </>
          }
          intro="Five proposed RALLY clubs across Greater Cairo and Alexandria. Explore facilities, classes, and recovery spaces at each branch."
        />
        <p className="mt-4 max-w-[60ch] text-sm font-semibold">
          Proposed branch areas — exact street addresses and opening dates will be announced once finalized.
        </p>

        <BranchMap selectedId={selectedId} onSelect={setSelectedId} />
      </Section>

      <Section id="directory" tone="paper" edge="ink">
        <SectionHeading
          sectionId="directory"
          title="Find your club"
          intro="Filter by district or search by facility, then book a tour or link your home branch directly to your membership."
        />

        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filter by city" className="flex flex-wrap gap-2">
            {CITIES.map((c) => {
              const active = city === c
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  aria-pressed={active}
                  className={`type-label min-h-11 cursor-pointer rounded-[3px] border-2 border-fg px-4 text-sm transition-colors duration-150 ease-run ${
                    active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-flame'
                  }`}
                >
                  {c}
                </button>
              )
            })}
          </div>

          <label className="relative block w-full lg:max-w-xs">
            <span className="sr-only">Search branches by area or amenity</span>
            <Search aria-hidden="true" size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search area or amenity..."
              className="min-h-11 w-full rounded-[3px] border-2 border-fg bg-paper pr-4 pl-10 text-base text-fg placeholder:text-soft"
            />
          </label>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {filtered.map((branch, i) => (
            <Reveal
              key={branch.id}
              order={i}
              id={branch.id}
              className="flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper"
            >
              <div>
                <div className="relative aspect-[16/9] overflow-hidden bg-ink">
                  <img
                    src={branch.image}
                    alt={branch.alt}
                    style={{ objectPosition: branch.focus }}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span className="slant absolute top-4 left-4 bg-flame px-3 py-1 text-xs font-bold text-ink">
                    <span className="inline-block skew-x-[18deg]">{branch.city}</span>
                  </span>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="type-display text-2xl sm:text-3xl">{branch.name}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-soft">
                        <MapPin aria-hidden="true" size={15} className="shrink-0" />
                        <span>{branch.address}</span>
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm font-semibold">
                    {branch.hours} · {branch.phone}
                  </p>

                  <div className="mt-5 border-t border-line pt-4">
                    <h4 className="type-label text-xs uppercase text-soft">Facilities</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {branch.facilities.map((f) => (
                        <span key={f} className="border border-line px-2.5 py-1 text-xs font-semibold">
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    <h4 className="type-label text-xs uppercase text-soft">Classes</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {branch.classes.map((cid) => {
                        const cls = classTypes.find((c) => c.id === cid)
                        return cls ? (
                          <a
                            key={cid}
                            href={links.classType(cid)}
                            className="border border-fg px-2.5 py-1 text-xs font-semibold transition-colors duration-150 hover:bg-ink hover:text-paper"
                          >
                            {cls.name}
                          </a>
                        ) : null
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-5 sm:px-8">
                <Button
                  variant="flame"
                  onClick={() => joinWith({ branch: branch.id, about: `Tour at ${branch.name}` })}
                  className="min-h-11"
                >
                  Book a Tour
                </Button>
                <Button
                  variant="ink"
                  onClick={() => {
                    setInterest({ branch: branch.id })
                    go(links.memberships)
                  }}
                  className="min-h-11"
                >
                  Select Branch
                </Button>
                <a
                  href={branch.directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="type-label ml-auto inline-flex min-h-11 items-center gap-1 text-sm underline decoration-2 underline-offset-4"
                >
                  Get Directions
                  <ArrowUpRight aria-hidden="true" size={16} />
                </a>
              </div>
            </Reveal>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="mt-10 border-2 border-fg p-8 text-center font-semibold">
            No branches matched “{query}”. Try clearing your search or choosing All cities.
          </p>
        )}
      </Section>

      <BranchCompare />
    </Page>
  )
}
