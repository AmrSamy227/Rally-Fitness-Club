'use client'

import React, { useRef, useState } from 'react'

import { Field } from '../../shared/join/Field'
import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

/** Checks the address and stops there: no mailing list is connected, and it says so. */
export function Newsletter() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter an email address, like name@example.com.')
      input.current?.focus()
      return
    }
    setDone(true)
  }

  return (
    <Section id="news" tone="ink">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-end lg:gap-20">
        <SectionHeading
          sectionId="news"
          layout="stack"
          title="First to the drop"
          intro="Hear about new runs before they reach the rail."
        />
        {done ? (
          <div role="status" className="border-t-2 border-flame pt-5">
            <p className="type-label text-2xl">Nothing was sent</p>
            <p className="mt-2 max-w-[48ch] text-lg text-soft">
              The address looks right, but this demo has no mailing list yet, so it was not sent or stored.
            </p>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="grid gap-4">
            <Field
              ref={input}
              id="news-email"
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              error={error}
              hint="Demo form. It does not send or store your address."
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setEmail(e.target.value)
                setError('')
              }}
            />
            <Button type="submit" size="lg" className="mx-2 justify-self-start">
              Sign up
            </Button>
          </form>
        )}
      </div>
    </Section>
  )
}
