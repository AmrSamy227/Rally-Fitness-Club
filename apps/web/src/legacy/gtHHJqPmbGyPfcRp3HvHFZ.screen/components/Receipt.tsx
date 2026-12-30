'use client'

import React, { useEffect, useRef } from 'react'
import { MessageCircle } from 'lucide-react'

import { whatsappLink } from '../../shared/data/club'
import { Button } from '../../shared/kit/Button'

type Props = {
  name: string
  /** Why they are writing, e.g. "I'd like to join". */
  reason: string
  details: [string, string][]
  /** Move to the message once it replaces the form. */
  focus: boolean
  onEdit: () => void
}

/** Says plainly that nothing was sent, and offers the route that does work. */
export function Receipt({ name, reason, details, focus, onEdit }: Props) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!focus) return
    title.current?.focus({ preventScroll: true })
    title.current?.scrollIntoView({ block: 'center' })
  }, [focus])

  const filled = details.filter(([, value]) => value)
  const message = [`Hi Rally, I’m ${name}. ${reason}.`, ...filled.map(([k, v]) => `${k}: ${v}`)].join('\n')

  return (
    <div>
      <h2 ref={title} tabIndex={-1} className="type-display text-4xl break-words outline-none lg:text-5xl">
        Ready to go, {name}
      </h2>
      <p className="mt-5 max-w-[56ch] text-lg">
        <strong>This is a demo, so nothing was sent</strong> and nobody will call. On the live site, the club would now
        have this:
      </p>
      <dl className="mt-6 border-b border-line">
        {filled.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 border-t border-line py-3">
            <dt className="shrink-0 text-soft">{label}</dt>
            <dd dir="auto" className="min-w-0 text-right font-semibold break-words">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-col gap-4 px-2 sm:flex-row sm:gap-6">
        <Button href={whatsappLink(message)} target="_blank" rel="noreferrer" size="lg" className="px-4 sm:flex-1">
          <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
          Put it in WhatsApp
        </Button>
        <Button variant="line" size="lg" onClick={onEdit}>
          Edit details
        </Button>
      </div>
    </div>
  )
}
