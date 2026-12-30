'use client'

import React, { useRef, useState } from 'react'
import { X } from 'lucide-react'

import { addOnNames } from '../data/benefits'
import { egyptianMobile, goals, nameError, phoneError, spaced, times } from '../data/inquiry'
import { branchById, branches } from '../data/locations'
import { egp, plans, termLabel } from '../data/plans'
import { useTerm } from '../data/term'
import { Button } from '../kit/Button'
import { useJoin } from '../kit/join'
import { Choices } from './Choices'
import { Field } from './Field'
import { Sent } from './Sent'

/** Two things to type, three to tap. Only the typed ones are required. */
export function InquiryForm() {
  const { interest, setInterest } = useJoin()
  const term = useTerm()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [goal, setGoal] = useState('')
  const [time, setTime] = useState('')
  const [checked, setChecked] = useState({ name: false, phone: false })
  const [sent, setSent] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)

  const plan = plans.find((p) => p.id === interest.plan)
  const planText = plan ? `${plan.name}, ${termLabel(term)}` : 'Not sure yet'
  const branch = branchById(interest.branch)
  const branchText = branch ? branch.name : 'Not sure yet'
  const addonNames = addOnNames(interest.addOns)

  if (sent) {
    return (
      <Sent
        name={name.trim()}
        details={[
          ['Mobile', spaced(egyptianMobile(phone) ?? phone)],
          ['Branch', branchText],
          ['Plan', planText],
          ['Offer code', interest.offer ?? ''],
          ['Add-ons', addonNames],
          ['Goal', goal],
          ['Best time', time],
          ['Asked about', interest.about ?? ''],
        ]}
        onEdit={() => setSent(false)}
      />
    )
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setChecked({ name: true, phone: true })
    if (nameError(name)) return nameRef.current?.focus()
    if (phoneError(phone)) return phoneRef.current?.focus()
    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')
    if (apiUrl) {
      const normalizedPhone = egyptianMobile(phone) ?? phone.trim()
      void fetch(`${apiUrl}/leads/public`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name.trim(),
          phone: normalizedPhone,
          source: 'WEBSITE',
          interestedService: interest.about || (plan ? `Membership: ${plan.name}` : 'Club Inquiry'),
          notes: [
            plan ? `Plan: ${plan.name} (${termLabel(term)})` : '',
            branch ? `Branch: ${branch.name}` : '',
            interest.offer ? `Offer: ${interest.offer}` : '',
            addonNames ? `Add-ons: ${addonNames}` : '',
            goal ? `Goal: ${goal}` : '',
            time ? `Best time: ${time}` : '',
          ]
            .filter(Boolean)
            .join(' | '),
        }),
      }).catch(() => undefined)
    }
    setSent(true)
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Membership inquiry" className="grid gap-8">
      {interest.about && (
        <p className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <span>
            Asking about <strong>{interest.about}</strong>
          </span>
          <button
            type="button"
            aria-label={`Remove ${interest.about}`}
            onClick={() => setInterest({ about: undefined })}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          ref={nameRef}
          id="inquiry-name"
          label="Name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name && setChecked((c) => ({ ...c, name: true }))}
          error={checked.name ? nameError(name) : ''}
        />
        <Field
          ref={phoneRef}
          id="inquiry-phone"
          label="Mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          hint="11 digits, like 01X XXXX XXXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onBlur={() => {
            if (!phone) return
            const mobile = egyptianMobile(phone)
            if (mobile) setPhone(spaced(mobile))
            setChecked((c) => ({ ...c, phone: true }))
          }}
          error={checked.phone ? phoneError(phone) : ''}
        />
      </div>

      {interest.offer && (
        <p className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <span>
            Offer applied: <strong className="font-mono">{interest.offer}</strong>
          </span>
          <button
            type="button"
            aria-label={`Remove offer ${interest.offer}`}
            onClick={() => setInterest({ offer: undefined })}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </p>
      )}

      {addonNames.length > 0 && (
        <p className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <span>
            Add-ons: <strong>{addonNames}</strong>
          </span>
          <button
            type="button"
            aria-label="Clear selected add-ons"
            onClick={() => setInterest({ addOns: [] })}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </p>
      )}

      <div>
        <Choices
          name="branch"
          legend="Home branch"
          options={[...branches.map((b) => ({ value: b.id, label: b.name })), { value: '', label: 'Not sure yet' }]}
          value={interest.branch ?? ''}
          onChange={(id) => setInterest({ branch: id || undefined })}
        />
      </div>

      <div>
        <Choices
          name="plan"
          legend="Plan"
          options={[...plans.map((p) => ({ value: p.id, label: p.name })), { value: '', label: 'Not sure yet' }]}
          value={interest.plan ?? ''}
          onChange={(id) => setInterest({ plan: id || undefined })}
        />
        <p aria-live="polite" className="mt-3 text-soft">
          {plan
            ? `${termLabel(term)}, ${egp(plan.total[term])}. Demo price.`
            : 'No problem. It is easier to choose after a visit.'}
        </p>
      </div>
      <Choices
        name="goal"
        legend="Main goal"
        optional
        options={goals.map((g) => ({ value: g, label: g }))}
        value={goal}
        onChange={setGoal}
      />
      <Choices
        name="time"
        legend="Best time to train"
        optional
        options={times.map((t) => ({ value: t, label: t }))}
        value={time}
        onChange={setTime}
      />

      <div className="border-t border-line pt-8">
        <div className="px-2">
          <Button type="submit" size="lg" className="w-full">
            Ask for a call back
          </Button>
        </div>
        <p className="mt-4 text-sm text-soft">This page is a demo: nothing you type is sent or stored.</p>
      </div>
    </form>
  )
}

