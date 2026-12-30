'use client'

import React from 'react'
import { MessageCircle } from 'lucide-react'

import { club } from '../../shared/data/club'
import { Button } from '../../shared/kit/Button'
import { links } from '../../shared/site/links'

/** What happens after the form, in the order it happens. */
export function FirstVisit() {
  return (
    <div className="lg:pt-4">
      <h2 className="type-display text-3xl lg:text-4xl">Your first visit</h2>
      <ol className="mt-8">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-5 pb-8 last:pb-0">
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="absolute top-10 bottom-0 left-[1.3125rem] w-0.5 bg-line" />
            )}
            <span
              aria-hidden="true"
              className="type-display relative isolate flex h-10 items-center justify-center text-xl text-ink"
            >
              <span className="slant absolute inset-0 -z-10 rounded-[3px] bg-flame" />
              {i + 1}
            </span>
            <div>
              <h3 className="type-label pt-1.5 text-xl">{step.title}</h3>
              <p className="mt-1 text-soft">{step.copy}</p>
              {step.link && (
                <a
                  href={step.link.href}
                  className="inline-flex min-h-11 items-center font-semibold underline decoration-flame decoration-2 underline-offset-4 hover:text-flame"
                >
                  {step.link.label}
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-soft">An example visit. The club will confirm how it really runs.</p>

      <div className="mt-10 border-t border-line pt-8">
        <h2 className="type-label text-2xl">Rather just message?</h2>
        <p className="mt-1 text-soft">
          WhatsApp opens with a message ready. The club’s number is not set yet, so you choose who to send it to.
        </p>
        <div className="mt-5 px-2">
          <Button href={club.whatsappHref} target="_blank" rel="noreferrer" variant="line" size="lg">
            <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
            Open WhatsApp
          </Button>
        </div>
      </div>
    </div>
  )
}

const STEPS: { title: string; copy: string; link?: { label: string; href: string } }[] = [
  { title: 'Leave your details', copy: 'Fill in the form. You can skip the plan if you have not decided.' },
  { title: 'Agree a time', copy: 'The club calls you back and you settle on a visit that suits you both.' },
  {
    title: 'Walk the floor',
    copy: 'See the rooms, meet a coach and ask whatever you like.',
    link: { label: 'Look around first', href: links.facilities },
  },
  { title: 'Train', copy: 'Bring training shoes, water and a towel. Start at your own level.' },
]
