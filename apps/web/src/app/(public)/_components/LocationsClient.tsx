'use client'

import React, { useMemo, useState } from 'react'
import { ArrowUpRight, Check, Clock, MapPin, Minus, Phone, Search } from 'lucide-react'

import { BrandButton } from '@/components/brand/BrandButton'
import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { RallyInteractiveMap } from '@/components/map/RallyInteractiveMap'
import { useTransitionNav } from '@/components/site/PageTransition'
import { StatusBadge } from '@/components/ui/Badge'
import { routes } from '@/data/club'
import { directionsUrlFor, marketingLocations, type MarketingLocation } from '@/data/marketing-locations'

const REGIONS = ['All', 'Cairo', 'New Cairo', 'Giza', 'Alexandria'] as const

const LOCATION_IMAGES: Record<string, { src: string; alt: string; focus: string }> = {
  'zahraa-el-maadi': {
    src: 'https://cdn.magicpatterns.com/patterns/generated-images/ae01c164-d35b-475a-bb95-564a479f8210.jpg',
    alt: 'Strength floor with racks and barbells for the Zahraa El Maadi area',
    focus: '70% 50%',
  },
  'fifth-settlement': {
    src: 'https://cdn.magicpatterns.com/patterns/generated-images/5dea13f6-63d9-4481-8ca5-32c27cc96034.jpg',
    alt: 'Functional turf and sled track for the Fifth Settlement flagship',
    focus: '50% 50%',
  },
  heliopolis: {
    src: 'https://cdn.magicpatterns.com/patterns/generated-images/538adad2-b769-491f-ae44-588b4e9df6ba.jpg',
    alt: 'Indoor cycling room lit in orange for Heliopolis',
    focus: '53% 50%',
  },
  'zayed-october': {
    src: 'https://cdn.magicpatterns.com/patterns/generated-images/042b0bb0-8d56-48b2-b3fd-06824a9f322a.jpg',
    alt: 'Cardio deck beside tall windows for Sheikh Zayed & October',
    focus: '62% 50%',
  },
  alexandria: {
    src: 'https://cdn.magicpatterns.com/patterns/generated-images/0d34a604-f901-4940-a0d9-62dc127ca72e.jpg',
    alt: 'Sunlit studio space for Alexandria',
    focus: '36% 50%',
  },
}

export function LocationsClient() {
  const navigate = useTransitionNav()
  const [selectedSlug, setSelectedSlug] = useState('fifth-settlement')
  const [region, setRegion] = useState<(typeof REGIONS)[number]>('All')
  const [query, setQuery] = useState('')
  const [compareLeft, setCompareLeft] = useState('zahraa-el-maadi')
  const [compareRight, setCompareRight] = useState('fifth-settlement')

  const active: MarketingLocation =
    marketingLocations.find((loc) => loc.slug === selectedSlug) ?? marketingLocations[1]!

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return marketingLocations.filter((loc) => {
      if (region !== 'All' && loc.region !== region) return false
      if (!q) return true
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q) ||
        loc.highlights.some((h) => h.toLowerCase().includes(q)) ||
        loc.amenities.some((a) => a.toLowerCase().includes(q))
      )
    })
  }, [region, query])

  const leftLoc = marketingLocations.find((l) => l.slug === compareLeft) ?? marketingLocations[0]!
  const rightLoc = marketingLocations.find((l) => l.slug === compareRight) ?? marketingLocations[1]!

  const amenityKeys = [
    'Gym Floor',
    'Group Classes',
    'Personal Lockers',
    'InBody',
    'Sauna & Jacuzzi',
    'Member Lounge',
    'Towel Service',
  ]

  return (
    <>
      <Section id="locations" tone="flame" edge="paper" className="pt-28 lg:pt-32">
        <SectionHeading
          as="h1"
          sectionId="locations"
          title={
            <>
              Our <span className="type-outline">locations</span>
            </>
          }
          intro="Public marketing showcase separating our active flagship branch from coming-soon and proposed expansion areas."
        />
        <p className="mt-4 max-w-[66ch] text-sm font-semibold">
          Proposed expansion areas and planned schedules are shown alongside our active flagship club — exact addresses and opening dates will be announced once finalized.
        </p>

        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch">
          <div className="tone-ink flex min-h-[360px] flex-col overflow-hidden rounded-[3px] border-2 border-fg bg-ink sm:min-h-[440px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
              <span className="type-label text-sm uppercase tracking-wider text-flame">RALLY Network · Interactive Map</span>
              <span className="text-xs text-soft">Pan, zoom, or click a pin</span>
            </div>
            <RallyInteractiveMap
              selectedSlug={selectedSlug}
              onSelect={setSelectedSlug}
              className="min-h-[320px] flex-1 sm:min-h-[390px]"
            />
          </div>

          <article
            aria-live="polite"
            className="tone-paper flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper p-6 text-ink sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="type-label text-sm uppercase">{active.city}</span>
                <StatusBadge status={active.locationStatus} />
              </div>
              <h2 className="type-display mt-3 text-3xl sm:text-4xl">{active.name}</h2>
              <p className="mt-2 text-soft">{active.displayAddress}</p>
              <p className="mt-3 text-sm text-text-secondary">{active.summary}</p>

              <dl className="mt-6 grid gap-3 border-t border-line pt-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <Clock aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <dt className="sr-only">Opening hours</dt>
                    <dd className="font-semibold">{active.hoursLabel}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <dt className="sr-only">Phone</dt>
                    <dd className="font-semibold">{active.phoneLabel}</dd>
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
              <BrandButton
                variant="flame"
                href={routes.join}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(routes.join)
                }}
                className="min-h-11"
              >
                Book a Tour
              </BrandButton>
              <BrandButton
                variant="ink"
                href={routes.memberships}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(routes.memberships)
                }}
                className="min-h-11"
              >
                Join Here
              </BrandButton>
              <a
                href={directionsUrlFor(active)}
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
      </Section>

      <Section id="directory" tone="paper" edge="ink">
        <SectionHeading
          sectionId="directory"
          title="Find your club"
          intro="Filter by region or search by amenity, then inspect status and facilities."
        />

        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filter by region" className="flex flex-wrap gap-2">
            {REGIONS.map((c) => {
              const on = region === c
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setRegion(c)}
                  aria-pressed={on}
                  className={`type-label min-h-11 cursor-pointer rounded-[3px] border-2 border-fg px-4 text-sm transition-colors duration-150 ease-run ${
                    on ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-flame'
                  }`}
                >
                  {c}
                </button>
              )
            })}
          </div>

          <label className="relative block w-full lg:max-w-xs">
            <span className="sr-only">Search locations by area or amenity</span>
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
          {filtered.map((loc, i) => {
            const media = LOCATION_IMAGES[loc.slug]
            return (
              <Reveal
                key={loc.slug}
                order={i}
                id={loc.slug}
                className="flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper"
              >
                <div>
                  <div className="relative aspect-[16/9] overflow-hidden bg-ink">
                    {media && (
                      <img
                        src={media.src}
                        alt={media.alt}
                        style={{ objectPosition: media.focus }}
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    )}
                    <span className="slant absolute top-4 left-4 bg-flame px-3 py-1 text-xs font-bold text-ink">
                      <span className="inline-block skew-x-[18deg]">{loc.city}</span>
                    </span>
                  </div>

                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="type-display text-2xl sm:text-3xl">{loc.name}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-soft">
                          <MapPin aria-hidden="true" size={15} className="shrink-0" />
                          <span>{loc.displayAddress}</span>
                        </p>
                      </div>
                      <StatusBadge status={loc.locationStatus} />
                    </div>

                    <p className="mt-3 text-sm font-semibold">{loc.hoursLabel}</p>

                    <div className="mt-5 border-t border-line pt-4">
                      <h4 className="type-label text-xs uppercase text-soft">Amenities</h4>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {loc.amenities.map((f) => (
                          <span key={f} className="border border-line px-2.5 py-1 text-xs font-semibold">
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4">
                      <h4 className="type-label text-xs uppercase text-soft">Classes</h4>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {loc.classes.map((cls) => (
                          <span key={cls} className="border border-fg px-2.5 py-1 text-xs font-semibold">
                            {cls}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-5 sm:px-8">
                  <BrandButton
                    variant="flame"
                    onClick={() => {
                      setSelectedSlug(loc.slug)
                      document.getElementById('locations')?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="min-h-11"
                  >
                    Focus on Map
                  </BrandButton>
                  <a
                    href={directionsUrlFor(loc)}
                    target="_blank"
                    rel="noreferrer"
                    className="type-label ml-auto inline-flex min-h-11 items-center gap-1 text-sm underline decoration-2 underline-offset-4"
                  >
                    Get Directions
                    <ArrowUpRight aria-hidden="true" size={16} />
                  </a>
                </div>
              </Reveal>
            )
          })}
        </div>

        {filtered.length === 0 && (
          <p className="mt-10 border-2 border-fg p-8 text-center font-semibold">
            No locations matched &ldquo;{query}&rdquo;. Try clearing your search or choosing All.
          </p>
        )}
      </Section>

      <Section id="compare-locations" tone="ink">
        <SectionHeading
          sectionId="compare-locations"
          title={
            <>
              Compare two <span className="type-outline">locations</span>
            </>
          }
          intro="Services and recovery suites vary by site. Compare any two RALLY locations side by side."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12">
          <label className="grid gap-2">
            <span className="type-label text-sm uppercase text-soft">First location</span>
            <select
              value={compareLeft}
              onChange={(e) => setCompareLeft(e.target.value)}
              className="min-h-12 rounded-[3px] border-2 border-fg bg-ink px-4 font-semibold text-fg"
            >
              {marketingLocations.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2">
            <span className="type-label text-sm uppercase text-soft">Second location</span>
            <select
              value={compareRight}
              onChange={(e) => setCompareRight(e.target.value)}
              className="min-h-12 rounded-[3px] border-2 border-fg bg-ink px-4 font-semibold text-fg"
            >
              {marketingLocations.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-8 overflow-x-auto border-t-2 border-fg">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <th className="py-4 pr-4 type-label text-sm uppercase text-soft">Feature</th>
                <th className="py-4 px-3 type-display text-xl">{leftLoc.name}</th>
                <th className="py-4 px-3 type-display text-xl">{rightLoc.name}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line">
                <th scope="row" className="py-3.5 pr-4 font-semibold">Status</th>
                <td className="py-3.5 px-3"><StatusBadge status={leftLoc.locationStatus} /></td>
                <td className="py-3.5 px-3"><StatusBadge status={rightLoc.locationStatus} /></td>
              </tr>
              <tr className="border-b border-line">
                <th scope="row" className="py-3.5 pr-4 font-semibold">Region</th>
                <td className="py-3.5 px-3 text-sm text-soft">{leftLoc.region}</td>
                <td className="py-3.5 px-3 text-sm text-soft">{rightLoc.region}</td>
              </tr>
              <tr className="border-b border-line">
                <th scope="row" className="py-3.5 pr-4 font-semibold">Group class formats</th>
                <td className="py-3.5 px-3 text-sm text-soft">{leftLoc.classes.length} formats</td>
                <td className="py-3.5 px-3 text-sm text-soft">{rightLoc.classes.length} formats</td>
              </tr>
              {amenityKeys.map((key) => {
                const aHas = leftLoc.amenities.includes(key)
                const bHas = rightLoc.amenities.includes(key)
                return (
                  <tr key={key} className="border-b border-line">
                    <th scope="row" className="py-3.5 pr-4 font-semibold">{key}</th>
                    <td className="py-3.5 px-3"><BoolCell value={aHas} /></td>
                    <td className="py-3.5 px-3"><BoolCell value={bHas} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  )
}

function BoolCell({ value }: { value: boolean }) {
  return value ? (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
      <Check aria-hidden="true" size={16} className="text-flame" />
      Included
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm text-soft">
      <Minus aria-hidden="true" size={16} />
      Not listed
    </span>
  )
}
