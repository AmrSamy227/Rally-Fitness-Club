'use client'

import React, { useState } from 'react'
import { Check, Minus } from 'lucide-react'

import { BrandButton } from '@/components/brand/BrandButton'
import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { useTransitionNav } from '@/components/site/PageTransition'
import { DemoBadge } from '@/components/ui/Badge'
import { egp, landingFeatures, plans, priceOf, terms, type Term } from '@/data/landing'

export function Membership() {
  const [term, setTerm] = useState<Term>(3)
  const navigate = useTransitionNav()

  return (
    <Section id="membership" tone="paper" edge="flame">
      <SectionHeading
        sectionId="membership"
        title="One club. Three ways in."
        intro="Pick a length, compare what is included, then choose. Your plan follows you to the form."
      />
      <Reveal className="mt-12 lg:mt-16">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
          <div role="radiogroup" aria-label="Membership length" className="inline-flex flex-wrap gap-2 px-1">
            {terms.map((t) => {
              const on = term === t.months
              return (
                <button
                  key={t.months}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setTerm(t.months)}
                  className={`slant min-h-11 cursor-pointer rounded-[3px] border-2 px-5 text-sm font-bold italic transition-colors ${
                    on ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink hover:border-ink'
                  }`}
                >
                  <span className="inline-block skew-x-[18deg]">{t.label}</span>
                </button>
              )
            })}
          </div>
          <p className="flex flex-wrap items-center gap-2 max-w-[44ch] text-soft">
            <DemoBadge label="DEMO PRICES" />
            <span>Example figures and benefits until final pricing is published.</span>
          </p>
        </div>

        {/* Desktop comparison table */}
        <div className="mt-10 hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-fg">
                <th className="w-[28%] pb-5 pr-4 align-bottom text-sm font-bold uppercase tracking-wider text-soft">
                  Included
                </th>
                {plans.map((plan) => {
                  const p = priceOf(plan, term)
                  return (
                    <th key={plan.id} className={`w-[24%] px-4 pb-5 align-top ${plan.suggested ? 'bg-flame/10 pt-5' : ''}`}>
                      <div className="flex items-center gap-2">
                        <span className="type-display text-3xl">{plan.name}</span>
                        {plan.suggested && (
                          <span className="slant bg-flame px-2 py-0.5 text-[10px] font-black uppercase text-ink">
                            <span className="inline-block skew-x-[18deg]">Popular</span>
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-normal text-soft">{plan.line}</p>
                      <p className="type-display mt-4 text-3xl tabular-nums">
                        {egp(p.monthly)}
                        <span className="ml-1 font-sans text-sm font-semibold normal-case text-soft">/ mo</span>
                      </p>
                      <p className="mt-1 text-xs font-normal text-soft">{p.note}</p>
                      <BrandButton
                        href={`/memberships/checkout?plan=${encodeURIComponent(plan.id)}&term=${term}m`}
                        variant={plan.suggested ? 'flame' : 'ink'}
                        onClick={(e) => {
                          e.preventDefault()
                          navigate(`/memberships/checkout?plan=${encodeURIComponent(plan.id)}&term=${term}m`)
                        }}
                        className="mt-4 w-full"
                      >
                        Choose {plan.name}
                      </BrandButton>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {landingFeatures.map((feat) => (
                <tr key={feat.label} className="border-b border-line">
                  <th scope="row" className="py-4 pr-4 font-semibold">
                    {feat.label}
                  </th>
                  {feat.values.map((val, idx) => (
                    <td
                      key={`${feat.label}-${plans[idx]?.id}`}
                      className={`px-4 py-4 text-sm ${plans[idx]?.suggested ? 'bg-flame/10' : ''}`}
                    >
                      <FeatureValue value={val} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile stacked cards */}
        <div className="mt-8 grid gap-5 md:hidden">
          {plans.map((plan, idx) => {
            const p = priceOf(plan, term)
            return (
              <div
                key={plan.id}
                className={`rounded-[3px] border-2 p-5 ${plan.suggested ? 'border-flame bg-flame/5' : 'border-fg bg-paper'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="type-display text-2xl">{plan.name}</h3>
                  {plan.suggested && (
                    <span className="slant bg-flame px-2 py-0.5 text-[10px] font-black uppercase text-ink">
                      <span className="inline-block skew-x-[18deg]">Popular</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-soft">{plan.line}</p>
                <p className="type-display mt-3 text-3xl tabular-nums">
                  {egp(p.monthly)}
                  <span className="ml-1 font-sans text-sm font-semibold normal-case text-soft">/ mo</span>
                </p>
                <p className="text-xs text-soft">{p.paid}</p>
                <ul className="mt-4 divide-y divide-line border-t border-line text-sm">
                  {landingFeatures.map((feat) => (
                    <li key={feat.label} className="flex items-center justify-between gap-3 py-2.5">
                      <span className="text-soft">{feat.label}</span>
                      <span className="font-semibold">
                        <FeatureValue value={feat.values[idx] ?? false} compact />
                      </span>
                    </li>
                  ))}
                </ul>
                <BrandButton
                  href={`/memberships/checkout?plan=${encodeURIComponent(plan.id)}&term=${term}m`}
                  variant={plan.suggested ? 'flame' : 'ink'}
                  onClick={(e) => {
                    e.preventDefault()
                    navigate(`/memberships/checkout?plan=${encodeURIComponent(plan.id)}&term=${term}m`)
                  }}
                  className="mt-5 w-full"
                >
                  Choose {plan.name}
                </BrandButton>
              </div>
            )
          })}
        </div>
      </Reveal>
    </Section>
  )
}

function FeatureValue({ value, compact = false }: { value: string | boolean; compact?: boolean }) {
  if (typeof value === 'string') return <span className="font-semibold">{value}</span>
  if (value) {
    return (
      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
        <Check aria-hidden="true" size={16} className="text-flame" />
        {!compact && <span>Included</span>}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-soft">
      <Minus aria-hidden="true" size={16} />
      {!compact && <span>Not included</span>}
    </span>
  )
}
