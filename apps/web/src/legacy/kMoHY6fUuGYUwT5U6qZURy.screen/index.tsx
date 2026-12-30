'use client'

import React from 'react'
import type { MembershipPlanDto } from '@rally/shared'

import { plans, type Term } from '../shared/data/plans'
import { useTerm } from '../shared/data/term'
import { Button } from '../shared/kit/Button'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { TermSwitch } from '../shared/membership/TermSwitch'
import { useGo } from '../shared/site/go'
import { Page } from '../shared/site/Page'
import { AddOns } from './components/Addons'
import { Compare } from './components/Compare'
import { PlanLane } from './components/PlanLane'
import { Questions } from './components/Questions'
import { YourCard } from './components/YourCard'

type Props = {
  onNavigate?: (href: string) => void
  livePlans?: MembershipPlanDto[] | null
  priceSource?: 'api' | 'fallback'
}

function livePriceFor(livePlans: MembershipPlanDto[] | null | undefined, planCode: string, term: Term) {
  const match = livePlans?.find((p) => p.code === planCode)
  const termCode = `${term}m`
  const termRow = match?.terms.find((t) => t.termCode === termCode)
  if (!termRow) return undefined
  const total = Number(termRow.promoPriceEgp ?? termRow.priceEgp)
  if (!Number.isFinite(total)) return undefined
  const monthly = Math.round(total / term)
  return {
    monthly,
    paid: term === 1 ? 'Paid monthly' : `EGP ${total.toLocaleString('en-US')} for ${term} months`,
    note: match?.isDemo ? 'Live catalog · demo price' : 'Live catalog price',
  }
}

export default function Memberships({ onNavigate, livePlans, priceSource }: Props) {
  const term = useTerm()
  const go = useGo()
  const flexiblePasses = (livePlans ?? []).filter((p) => p.planType !== 'TIME_BASED' && p.isActive)

  return (
    <Page page="memberships" onNavigate={onNavigate}>
      <Section id="memberships" tone="flame" edge="ink" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="memberships"
          title={
            <>
              Choose your <span className="type-outline">speed</span>
            </>
          }
          intro="Three plans, each with its own set of privileges. Set a length, pick a lane, and move straight to checkout."
        />
        <div className="mt-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
          <TermSwitch />
          <p className="max-w-[44ch] text-soft">
            <strong className="text-fg">
              {priceSource === 'api' ? 'Live catalog · demo prices.' : 'Demo prices.'}
            </strong>{' '}
            These figures and benefits are examples, not real offers.
          </p>
        </div>
        <div className="mt-8 grid gap-2 lg:mt-10 lg:gap-3">
          {plans.map((plan, i) => (
            <PlanLane
              key={plan.id}
              plan={plan}
              order={i}
              liveMonthly={livePriceFor(livePlans, plan.id, term)}
            />
          ))}
        </div>

        {flexiblePasses.length > 0 && (
          <div className="mt-10 border-t-2 border-ink/25 pt-8">
            <h2 className="type-display text-2xl text-ink sm:text-3xl">Flexible passes &amp; visit packs</h2>
            <p className="mt-1 text-sm text-soft">Short-term access when you want flexibility without a monthly term.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {flexiblePasses.map((pass) => {
                const t = pass.terms[0]
                const amount = t ? Number(t.promoPriceEgp ?? t.priceEgp) : 0
                return (
                  <div
                    key={pass.id}
                    className="tone-paper flex flex-col justify-between rounded-[3px] border-2 border-ink bg-paper p-5"
                  >
                    <div>
                      <span className="type-label text-xs uppercase text-flame">{pass.planType.replace(/_/g, ' ')}</span>
                      <h3 className="type-display mt-1 text-2xl text-ink">{pass.name}</h3>
                      <p className="mt-1 text-sm text-soft">{pass.tagline}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                      <span className="type-display text-2xl tabular-nums text-ink">
                        EGP {Number.isFinite(amount) ? amount.toLocaleString('en-US') : 'TBD'}
                      </span>
                      {t && (
                        <Button
                          variant="ink"
                          onClick={() =>
                            go(
                              `/memberships/checkout?plan=${encodeURIComponent(pass.code)}&term=${encodeURIComponent(t.termCode)}`,
                            )
                          }
                        >
                          Select
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Section>
      <YourCard />
      <Compare />
      <AddOns />
      <Questions />
    </Page>
  )
}
