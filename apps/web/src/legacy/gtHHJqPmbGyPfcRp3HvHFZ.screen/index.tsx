'use client'

import React from 'react'

import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { Page } from '../shared/site/Page'
import { ContactForm } from './components/ContactForm'
import { FindUs } from './components/FindUs'
import { FirstVisit } from './components/FirstVisit'
import { OpeningHours } from './components/OpeningHours'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

export default function ContactAndJoin(props: Props) {
  const { state, onNavigate } = { ...args, ...props }
  return (
    <Page page="contact" onNavigate={onNavigate}>
      <Section id="contact" tone="ink" edge="flame" className="pt-12 lg:pt-16">
        <SectionHeading
          as="h1"
          sectionId="contact"
          title={
            <>
              Say you’re <span className="type-outline">in</span>
            </>
          }
          intro="Join, ask for a coach, try a class or just ask a question. Your name and number are enough to start."
        />
        <div className="mt-10 grid gap-14 lg:mt-12 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-16">
          <section
            id="join"
            tabIndex={-1}
            aria-label="Inquiry form"
            className="tone-paper -mx-5 scroll-mt-16 bg-paper px-5 py-10 outline-none sm:mx-0 sm:rounded-[3px] sm:p-10 lg:scroll-mt-24 lg:p-12"
          >
            <ContactForm key={state} state={state} />
          </section>
          <FirstVisit />
        </div>
      </Section>
      <OpeningHours />
      <FindUs />
    </Page>
  )
}

export const args = {
  state: 'default',
}

export const argTypes = {
  state: { control: 'select', options: ['default', 'errors', 'sent'] },
}
