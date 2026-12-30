'use client'

import React from 'react'

import { features, plans, priceOf, type Plan } from '../../shared/data/plans'
import { useTerm } from '../../shared/data/term'
import { Button } from '../../shared/kit/Button'
import { Reveal } from '../../shared/kit/Reveal'
import { useGo } from '../../shared/site/go'

/** A plan as a lane of the track: the faster the plan, the further its lane runs. */
export function PlanLane({ plan, order, liveMonthly }: { plan: Plan; order: number; liveMonthly?: { monthly: number; paid: string; note: string } }) {
  const term = useTerm()
  const go = useGo()
  const price = liveMonthly ?? priceOf(plan, term)
  const column = plans.indexOf(plan)

  return (
    <Reveal order={order} className={`relative isolate ${plan.suggested ? 'tone-ink' : 'tone-paper'} ${REACH[order] ?? ''}`}>
      <div
        aria-hidden="true"
        className="absolute inset-y-0 -right-5 -left-5 -z-10 bg-ground sm:-right-8 sm:-left-8 md:right-0 md:-left-[50vw] md:-skew-x-[18deg] md:rounded-[3px]"
      />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-6 py-7 md:gap-x-6 md:grid-cols-[minmax(0,1fr)_11.5rem_10.5rem] md:items-center md:pr-12 xl:grid-cols-[minmax(0,1fr)_11.5rem_11.5rem_10.5rem] xl:gap-x-8 xl:py-8">
        <div>
          <h2 className="type-display text-[2rem] md:text-4xl xl:text-6xl">{plan.name}</h2>
          <p className="mt-2 text-soft xl:text-lg">{plan.line}</p>
        </div>

        <dl className="hidden gap-3 text-sm xl:grid">
          {SHOWN.map((label) => {
            const value = features.find((f) => f.label === label)?.values[column]
            return (
              <div key={label}>
                <dt className="text-soft">{label}</dt>
                <dd className="text-base font-semibold">{value === false ? 'Not included' : value}</dd>
              </div>
            )
          })}
        </dl>

        <div className="max-md:max-w-36 max-md:text-right">
          <p>
            <span className="type-display block text-[2rem] tabular-nums md:text-4xl xl:text-5xl">
              {price.monthly.toLocaleString('en-US')}
            </span>
            <span className="mt-1.5 block">EGP a month</span>
          </p>
          <p className="mt-2 text-sm">
            <strong className="block">{price.paid}</strong>
            <span className="text-soft">{price.note}</span>
          </p>
        </div>

        <div className="px-2 max-md:col-span-2">
          <Button
            variant={plan.suggested ? 'flame' : 'ink'}
            onClick={() => go(`/memberships/checkout?plan=${encodeURIComponent(plan.id)}&term=${term}m`)}
            className="min-h-13 w-full px-3"
          >
            Choose {plan.name}
          </Button>
        </div>
      </div>
    </Reveal>
  )
}

const REACH = ['lg:mr-[12%] xl:mr-[20%]', 'lg:mr-[6%] xl:mr-[10%]', '']

/** The two benefits that separate the plans. Labels from data/plans. */
const SHOWN = ['Group classes', 'Personal training']
