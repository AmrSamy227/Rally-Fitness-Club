'use client'

import React, { useEffect, useRef } from 'react'
import { MessageCircle } from 'lucide-react'

import { whatsappLink } from '../data/club'
import { Button } from '../kit/Button'

type Props = { name: string; details: [string, string][]; onEdit: () => void }

/** Says plainly that nothing was sent, and offers the route that does work. */
export function Sent({ name, details, onEdit }: Props) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    title.current?.scrollIntoView({ block: 'center' })
  }, [])

  const filled = details.filter(([, value]) => value)
  const message = [`Hi Rally, I'm ${name} and I'd like to join.`, ...filled.map(([k, v]) => `${k}: ${v}`)].join('\n')
  const whatsapp = whatsappLink(message)

  return (
    <div>
      <h3 ref={title} tabIndex={-1} className="type-display text-4xl break-words outline-none lg:text-5xl">
        You’re set, {name}
      </h3>
      <p className="mt-5 text-lg">
        <strong>This is a demo, so nothing was sent</strong> and nobody will call. On the live site, the club would now
        have this:
      </p>
      <dl className="mt-6 border-b border-line">
        {filled.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 border-t border-line py-3">
            <dt className="text-soft">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-col gap-4 px-2">
        <Button href={whatsapp} target="_blank" rel="noreferrer" size="lg" className="px-4">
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

