'use client'

import React, { useState } from 'react'
import { ChevronDown } from 'lucide-react'

import { features, plans, priceOf } from '../data/plans'
import { useTerm } from '../data/term'
import { Button } from '../kit/Button'
import { useJoin } from '../kit/join'
import { Value } from './Value'

/** Phones: every name and price at a glance, one plan open, the full comparison a tap away. */
export function PlanStack() {
  const term = useTerm()
  const { joinWith } = useJoin()
  const [open, setOpen] = useState(plans.find((p) => p.suggested)!.id)
  const [comparing, setComparing] = useState(false)

  return (
    <div className="mt-8 md:hidden">
      <div className="-mx-5 border-b border-line sm:mx-0">
        {plans.map((plan, column) => {
          const isOpen = open === plan.id
          const price = priceOf(plan, term)
          return (
            <div key={plan.id} className={`border-t border-line px-5 ${isOpen ? 'tone-ink bg-ink' : ''}`}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`plan-${plan.id}`}
                  onClick={() => setOpen(plan.id)}
                  className="flex min-h-20 w-full cursor-pointer items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="type-display text-3xl">{plan.name}</span>
                  <span className="text-right leading-tight">
                    <span className="type-label block text-2xl tabular-nums">{price.monthly.toLocaleString('en-US')}</span>
                    <span className="text-sm">EGP a month</span>
                  </span>
                </button>
              </h3>
              <div id={`plan-${plan.id}`} hidden={!isOpen} className="pb-8">
                <p className="text-lg">{plan.line}</p>
                <p className="mt-2 text-soft">
                  {price.paid}. {price.note}.
                </p>
                <dl className="mt-6">
                  {features.map((feature) =>
                    feature.values[column] ? (
                      <div key={feature.label} className="flex items-center justify-between gap-4 border-t border-line py-3">
                        <dt>{feature.label}</dt>
                        <dd className="shrink-0 font-semibold">
                          <Value value={feature.values[column]} />
                        </dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                <div className="mt-6 px-2">
                  <Button size="lg" onClick={() => joinWith({ plan: plan.id })} className="w-full">
                    Choose {plan.name}
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        aria-expanded={comparing}
        aria-controls="plan-compare"
        onClick={() => setComparing(!comparing)}
        className="type-label mt-4 flex min-h-12 w-full cursor-pointer items-center justify-between text-lg"
      >
        Compare side by side
        <ChevronDown
          aria-hidden="true"
          className={`transition-transform duration-150 ease-run ${comparing ? 'rotate-180' : ''}`}
        />
      </button>

      <table id="plan-compare" hidden={!comparing} className="mt-2 w-full table-fixed text-left">
        <caption className="sr-only">Demo membership plans compared</caption>
        <thead>
          <tr>
            {plans.map((plan) => (
              <th key={plan.id} scope="col" className="type-label border-b-2 border-fg pb-2 text-lg">
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        {features.map((feature) => (
          <tbody key={feature.label}>
            <tr>
              <th scope="rowgroup" colSpan={3} className="pt-4 font-normal text-soft">
                {feature.label}
              </th>
            </tr>
            <tr>
              {feature.values.map((value, i) => (
                <td key={plans[i].id} className="border-b border-line pt-1 pb-4 font-semibold">
                  <Value value={value} />
                </td>
              ))}
            </tr>
          </tbody>
        ))}
      </table>
    </div>
  )
}
