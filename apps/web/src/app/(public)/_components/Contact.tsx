'use client'

import React, { useState } from 'react'
import { MessageCircle } from 'lucide-react'

import { BrandButton } from '@/components/brand/BrandButton'
import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { RallyInteractiveMap } from '@/components/map/RallyInteractiveMap'
import { useTransitionNav } from '@/components/site/PageTransition'
import { club, routes } from '@/data/club'
import { marketingLocations } from '@/data/marketing-locations'

const HOURS = [
  { label: 'Saturday to Wednesday', days: [6, 0, 1, 2, 3], time: '6 am to 11 pm' },
  { label: 'Thursday', days: [4], time: '6 am to 10 pm' },
  { label: 'Friday', days: [5], time: '1 pm to 10 pm' },
]

export function Contact() {
  const [selectedSlug, setSelectedSlug] = useState('fifth-settlement')
  const navigate = useTransitionNav()
  const today = new Date().getDay()
  const active = marketingLocations.find((l) => l.slug === selectedSlug) ?? marketingLocations[1]!

  return (
    <Section id="contact" tone="ink">
      <SectionHeading
        sectionId="contact"
        title="Come and find us"
        intro="Explore RALLY locations across Greater Cairo and Alexandria on the interactive map."
      />
      <Reveal className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
        <div className="flex flex-col overflow-hidden rounded-[3px] border border-line bg-ink">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <span className="type-label text-xs uppercase tracking-wider text-flame">
              {active.name} · {active.city}
            </span>
            <a
              href={routes.locations}
              onClick={(e) => {
                e.preventDefault()
                navigate(routes.locations)
              }}
              className="text-xs font-semibold text-paper underline underline-offset-4 hover:text-flame"
            >
              Open full locations page
            </a>
          </div>
          <RallyInteractiveMap selectedSlug={selectedSlug} onSelect={setSelectedSlug} className="h-[340px] sm:h-[400px]" />
        </div>

        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-1">
          <div>
            <h3 className="type-label text-2xl">Hours</h3>
            <dl className="mt-3">
              {HOURS.map((row) => {
                const isToday = row.days.includes(today)
                return (
                  <div key={row.label} className="flex justify-between gap-4 border-b border-line py-3">
                    <dt className={isToday ? 'font-semibold' : 'text-soft'}>
                      {row.label}
                      {isToday && <span className="block text-sm text-mark">Today</span>}
                    </dt>
                    <dd className={`shrink-0 tabular-nums ${isToday ? 'font-semibold' : 'text-soft'}`}>{row.time}</dd>
                  </div>
                )
              })}
            </dl>
          </div>
          <div>
            <h3 className="type-label text-2xl">Talk to us</h3>
            <p className="mt-3 text-lg">
              <a href={`tel:${club.phone}`} className="hover:text-flame">
                {club.phone}
              </a>
            </p>
            <p className="text-lg break-words text-soft">
              <a href={`mailto:${club.email}`} className="hover:text-flame">
                {club.email}
              </a>
            </p>
            <div className="mt-6 px-2">
              <BrandButton href={club.whatsappHref} target="_blank" rel="noreferrer" className="min-h-12">
                <MessageCircle aria-hidden="true" size={18} strokeWidth={2.5} />
                WhatsApp us
              </BrandButton>
            </div>
            <ul aria-label="Rally on social media" className="mt-6 flex flex-wrap gap-x-6">
              {club.socials.map((social) => (
                <li key={social.name}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 items-center underline decoration-line underline-offset-4 transition-colors duration-150 ease-run hover:text-mark hover:decoration-mark"
                  >
                    {social.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
