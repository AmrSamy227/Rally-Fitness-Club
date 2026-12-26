import React from 'react'
import { MessageCircle } from 'lucide-react'

import { club } from '../../shared/data/club'
import { hours } from '../../shared/data/hours'
import { MapPlaceholder } from '../../shared/contact/MapPlaceholder'
import { Button } from '../../shared/kit/Button'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

export function Contact() {
  const today = new Date().getDay()
  return (
    <Section id="contact" tone="ink">
      <SectionHeading
        sectionId="contact"
        title="Come and find us"
        intro="The address, number and hours below are placeholders until the club confirms them."
      />
      <Reveal className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
        <MapPlaceholder />
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-1">
          <div>
            <h3 className="type-label text-2xl">Hours</h3>
            <dl className="mt-3">
              {hours.map((row) => {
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
            <p className="mt-3 text-lg">{club.phone}</p>
            <p className="text-lg break-words text-soft">{club.email}</p>
            <div className="mt-6 px-2">
              <Button href={club.whatsappHref} target="_blank" rel="noreferrer" className="min-h-12">
                <MessageCircle aria-hidden="true" size={18} strokeWidth={2.5} />
                WhatsApp us
              </Button>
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
