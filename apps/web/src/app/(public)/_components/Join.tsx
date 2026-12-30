'use client'

import React, { useState } from 'react'
import { CheckCircle2, MessageCircle } from 'lucide-react'
import { leadInquirySchema, normalizeEgyptianMobile } from '@rally/shared'

import { BrandButton } from '@/components/brand/BrandButton'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { DemoBadge } from '@/components/ui/Badge'
import { FormField } from '@/components/ui/FormField'
import { Input, Select } from '@/components/ui/Input'
import { club } from '@/data/club'
import { marketingLocations } from '@/data/marketing-locations'

export function Join() {
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [goal, setGoal] = useState('Strength & muscle')
  const [locationSlug, setLocationSlug] = useState('fifth-settlement')
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({})
  const [submitted, setSubmitted] = useState<{ name: string; phone: string } | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = leadInquirySchema.safeParse({
      fullName,
      phone,
      goal,
      marketingLocationSlug: locationSlug,
    })

    if (!parsed.success) {
      const nextErrors: { fullName?: string; phone?: string } = {}
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'fullName') nextErrors.fullName = issue.message
        if (issue.path[0] === 'phone') nextErrors.phone = issue.message
      }
      setErrors(nextErrors)
      return
    }

    setErrors({})
    const normalized = normalizeEgyptianMobile(parsed.data.phone) ?? parsed.data.phone
    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')
    if (apiUrl) {
      void fetch(`${apiUrl}/leads/public`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: parsed.data.fullName,
          phone: normalized,
          source: 'WEBSITE',
          interestedService: goal,
          notes: `Preferred location: ${locationSlug}`,
        }),
      }).catch(() => undefined)
    }
    setSubmitted({ name: parsed.data.fullName, phone: normalized })
    setFullName('')
    setPhone('')
  }

  return (
    <Section id="join" tone="flame" edge="ink">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading
            sectionId="join"
            layout="stack"
            title="Make the first move"
            intro="Leave a name and a number. The club calls you back to talk plans and arrange a visit. No payment here."
          />
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 px-2 lg:mt-12">
            <BrandButton href={club.whatsappHref} target="_blank" rel="noreferrer" size="lg" variant="line">
              <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
              Ask on WhatsApp
            </BrandButton>
            <p className="font-semibold">Quicker than a form.</p>
          </div>
        </div>

        <div className="tone-paper -mx-5 bg-paper px-5 py-10 text-ink sm:mx-0 sm:rounded-[3px] sm:p-10 lg:p-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-display text-2xl">Request a callback</h3>
            <DemoBadge label="DEMO FORM · NO BACKEND" />
          </div>

          {submitted ? (
            <div role="status" className="rounded-lg border border-success/30 bg-success-bg p-6 text-success">
              <div className="flex items-start gap-3">
                <CheckCircle2 aria-hidden="true" size={22} className="mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-bold">Inquiry validated locally</h4>
                  <p className="mt-1 text-sm opacity-90">
                    Thanks, <strong>{submitted.name}</strong>. Normalized mobile: <strong>{submitted.phone}</strong>. Our team will reach out shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="mt-4 cursor-pointer text-sm font-semibold underline underline-offset-4"
                  >
                    Send another inquiry
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="grid gap-5">
              <FormField label="Full name" htmlFor="join-name" required error={errors.fullName}>
                <Input
                  id="join-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Omar Hassan"
                  invalid={Boolean(errors.fullName)}
                  autoComplete="name"
                />
              </FormField>

              <FormField
                label="Egyptian mobile number"
                htmlFor="join-phone"
                required
                hint="Validated via @rally/shared (supports 01X, +20, Arabic numerals)."
                error={errors.phone}
              >
                <Input
                  id="join-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010 1234 5678"
                  invalid={Boolean(errors.phone)}
                  autoComplete="tel"
                />
              </FormField>

              <FormField label="Primary goal" htmlFor="join-goal">
                <Select id="join-goal" value={goal} onChange={(e) => setGoal(e.target.value)}>
                  <option>Strength &amp; muscle</option>
                  <option>Fat loss &amp; conditioning</option>
                  <option>Group classes &amp; stamina</option>
                  <option>Mobility &amp; recovery</option>
                  <option>Personal training</option>
                </Select>
              </FormField>

              <FormField label="Preferred area / club" htmlFor="join-location">
                <Select id="join-location" value={locationSlug} onChange={(e) => setLocationSlug(e.target.value)}>
                  {marketingLocations.map((loc) => (
                    <option key={loc.slug} value={loc.slug}>
                      {loc.name} ({loc.city}) — {loc.locationStatus === 'OPEN' ? 'Open Flagship' : loc.locationStatus === 'COMING_SOON' ? 'Coming Soon' : 'Proposed'}
                    </option>
                  ))}
                </Select>
              </FormField>

              <div className="pt-2">
                <BrandButton type="submit" size="lg" variant="flame" className="w-full sm:w-auto">
                  Request callback
                </BrandButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </Section>
  )
}
