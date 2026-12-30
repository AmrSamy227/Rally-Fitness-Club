'use client'

import React from 'react'

import { features, plans, priceOf } from '../data/plans'
import { useTerm } from '../data/term'
import { Button } from '../kit/Button'
import { useJoin } from '../kit/join'
import { Value } from './Value'

/** Tablet and desktop: prices, actions and benefits in one comparison. */
export function PlanTable() {
  const term = useTerm()
  const { joinWith } = useJoin()
  return (
    <table className="mt-10 hidden w-full table-fixed border-separate border-spacing-0 text-left md:table lg:mt-14">
      <caption className="sr-only">Demo membership plans compared</caption>
      <thead>
        <tr>
          <td className="w-[23%]" />
          {plans.map((plan) => {
            const price = priceOf(plan, term)
            return (
              <th key={plan.id} scope="col" className={`h-px p-4 align-top font-normal lg:p-8 ${skin(plan.suggested)} rounded-t-[3px]`}>
                <div className="flex h-full flex-col">
                  <p className="type-display text-3xl lg:text-5xl">{plan.name}</p>
                  <p className="mt-3 text-soft">{plan.line}</p>
                  <p className="mt-auto pt-8">
                    <span className="type-display block text-4xl tabular-nums lg:text-[3.25rem]">
                      {price.monthly.toLocaleString('en-US')}
                    </span>
                    <span className="mt-2 block">EGP a month</span>
                  </p>
                  <p className="mt-3 min-h-[4.5rem] text-sm lg:min-h-11">
                    <strong className="block">{price.paid}</strong>
                    <span className="text-soft">{price.note}</span>
                  </p>
                  <div className="mt-5 px-2">
                    <Button
                      variant={plan.suggested ? 'flame' : 'line'}
                      onClick={() => joinWith({ plan: plan.id })}
                      className="min-h-12 w-full px-2"
                    >
                      Choose {plan.name}
                    </Button>
                  </div>
                </div>
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {features.map((feature) => (
          <tr key={feature.label}>
            <th scope="row" className="border-t border-line py-4 pr-4 font-semibold">
              {feature.label}
            </th>
            {feature.values.map((value, i) => (
              <td key={plans[i].id} className={`border-t border-line px-4 py-4 lg:px-8 ${skin(plans[i].suggested)}`}>
                <Value value={value} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const skin = (suggested?: boolean) => (suggested ? 'tone-ink bg-ink' : '')
