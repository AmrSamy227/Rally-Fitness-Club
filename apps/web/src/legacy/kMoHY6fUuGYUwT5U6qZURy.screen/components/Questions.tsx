'use client'

import React from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'

import { whatsappLink } from '../../shared/data/club'
import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

/** What the site can answer, then what only the club can. */
export function Questions() {
  return (
    <Section id="questions" tone="flame" edge="ink">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading
            sectionId="questions"
            layout="stack"
            title="Before you sign up"
            intro="Something else on your mind? Send it with the inquiry form and get it answered before you commit."
            action={
              <Button href={links.join} size="lg" className="mx-2">
                Go to the form
              </Button>
            }
          />
        </div>

        <div>
          <div className="border-t-2 border-fg">
            {ANSWERED.map((item) => (
              <details key={item.q} className="group/faq border-b border-line">
                <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-xl [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus
                    aria-hidden="true"
                    size={24}
                    strokeWidth={2.5}
                    className="shrink-0 transition-transform duration-150 ease-run group-open/faq:rotate-45"
                  />
                </summary>
                <p className="max-w-[60ch] pb-6 text-lg">{item.a}</p>
              </details>
            ))}
          </div>

          <h3 className="type-label mt-14 text-2xl">To be confirmed by the club</h3>
          <p className="mt-2 max-w-[56ch]">
            The real terms are not set on this demo site. Tap a question to open it in WhatsApp, ready to send.
          </p>
          <ul className="mt-5 border-t border-line">
            {UNCONFIRMED.map((question) => (
              <li key={question} className="border-b border-line">
                <a
                  href={whatsappLink(`Hi Rally, a question about membership: ${question}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="group/ask flex min-h-14 items-center justify-between gap-6 py-3 text-lg underline-offset-4 hover:underline"
                >
                  {question}
                  <ArrowUpRight
                    aria-hidden="true"
                    size={22}
                    className="shrink-0 transition-transform duration-150 ease-run group-hover/ask:translate-x-0.5 group-hover/ask:-translate-y-0.5"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}

const ANSWERED = [
  {
    q: 'I have never trained before. Is that a problem?',
    a: 'Not at all. In these demo plans, all three start with a session alongside a trainer, so you are shown around before you train alone.',
  },
  {
    q: 'Do I have to choose a plan first?',
    a: 'No. Pick “Not sure yet” on the inquiry form. It is easier to choose once you have seen the club.',
  },
  {
    q: 'Do I pay on this website?',
    a: 'No. The site only takes an inquiry, and as a demo it does not send or store even that. There is no payment step.',
  },
  {
    q: 'Are these the real prices?',
    a: 'Not yet. The plan names are Rally’s, but every price and benefit here is an example until the club replaces it.',
  },
]

/** PLACEHOLDERS. Move a question up to ANSWERED once the club has a policy for it. */
const UNCONFIRMED = [
  'How long can I freeze my membership for?',
  'How do I use another branch on Sprint?',
  'Can I switch plans part way through?',
  'How do I cancel, and is there a refund?',
  'Which payment methods do you accept?',
  'Is there a joining fee?',
]
