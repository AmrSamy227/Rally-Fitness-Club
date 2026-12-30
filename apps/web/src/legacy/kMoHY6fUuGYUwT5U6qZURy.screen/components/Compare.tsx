'use client'

import React, { useState } from 'react'

import { benefitGroups } from '../../shared/data/benefits'
import { branchById } from '../../shared/data/branches'
import { egp, plans, priceOf, termLabel } from '../../shared/data/plans'
import { useTerm } from '../../shared/data/term'
import { Choices } from '../../shared/join/Choices'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BenefitSection } from './BenefitSection'
import { ROW } from './row'

/** Two answers turn the plan that covers them black, in one table that also fits a phone. */
export function Compare() {
  const term = useTerm()
  const { interest, joinWith } = useJoin()
  const branch = branchById(interest.branch)
  const [classes, setClasses] = useState('')
  const [coaching, setCoaching] = useState('')
  const [open, setOpen] = useState<string[]>([benefitGroups[0].id])
  const allOpen = open.length === benefitGroups.length

  const answered = Boolean(classes || coaching)
  const fit = answered
    ? plans[Math.max(needs(CLASSES, classes), needs(COACHING, coaching))]
    : (plans.find((p) => p.suggested) ?? plans[0])
  const skin = (id: string) =>
    `transition-colors duration-150 ease-run ${id === fit.id ? 'tone-ink bg-ink' : 'bg-ground'}`

  return (
    <Section id="compare" tone="paper" edge="ink">
      <SectionHeading
        sectionId="compare"
        title="What you get"
        intro="Tell us how you like to train and the plan that covers it turns black. Tap any benefit to see what it means."
      />

      <div className="mt-10 grid gap-8 md:grid-cols-2 lg:mt-14 xl:grid-cols-[auto_auto_minmax(0,1fr)] xl:gap-12">
        <Choices name="fit-classes" legend="Classes in a month" options={CLASSES} value={classes} onChange={setClasses} />
        <Choices name="fit-coaching" legend="Personal training" options={COACHING} value={coaching} onChange={setCoaching} />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 md:col-span-2 xl:col-span-1 xl:justify-end">
          <p aria-live="polite">
            <strong className="type-label block text-xl">{answered ? `${fit.name} covers that` : `Try ${fit.name} for size`}</strong>
            <span className="text-soft">{egp(priceOf(fit, term).monthly)} a month, demo price</span>
          </p>
          <Button onClick={() => joinWith({ plan: fit.id })} className="mx-2 min-h-12">
            Choose {fit.name}
          </Button>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-2 lg:mt-16">
        <p className="max-w-[60ch] text-soft">
          <strong className="text-fg">Demo benefits.</strong> Quantities are examples.{' '}
          {branch ? `Shown for ${branch.name}, a proposed branch.` : 'Some depend on the branch.'}
        </p>
        <button
          type="button"
          onClick={() => setOpen(allOpen ? [] : benefitGroups.map((g) => g.id))}
          className="type-label min-h-11 cursor-pointer text-lg underline decoration-flame decoration-2 underline-offset-4 hover:decoration-ink"
        >
          {allOpen ? 'Close every group' : 'Open every group'}
        </button>
      </div>

      <div role="table" aria-label="Demo membership plans compared" className="mt-4">
        <div
          role="row"
          className={`${ROW} sticky top-16 z-10 border-b-2 border-fg bg-ground lg:top-[72px]`}
        >
          <span role="columnheader" className="hidden self-end py-4 pr-8 text-soft md:block">
            Monthly cost when you pay for {termLabel(term)}
          </span>
          {plans.map((plan) => (
            <span key={plan.id} role="columnheader" className={`px-2.5 py-3 md:px-5 md:py-5 lg:px-8 ${skin(plan.id)}`}>
              <span className="type-display block text-base sm:text-2xl lg:text-3xl">{plan.name}</span>
              <span className="mt-1 block text-sm tabular-nums lg:text-base">{egp(priceOf(plan, term).monthly)}</span>
            </span>
          ))}
        </div>

        {benefitGroups.map((group) => (
          <BenefitSection
            key={group.id}
            group={group}
            open={open.includes(group.id)}
            onToggle={() => setOpen((now) => (now.includes(group.id) ? now.filter((id) => id !== group.id) : [...now, group.id]))}
            branch={branch}
            skin={skin}
          />
        ))}

        <div role="row" className={ROW}>
          <span role="rowheader" className="type-label col-span-3 py-4 text-lg md:col-span-1 md:self-center lg:text-xl">
            Ready to pick?
          </span>
          {plans.map((plan) => (
            <div key={plan.id} role="cell" className={`px-3.5 py-5 md:px-5 lg:px-8 lg:py-7 ${skin(plan.id)}`}>
              <Button
                variant={plan.id === fit.id ? 'flame' : 'line'}
                aria-label={`Choose ${plan.name}`}
                onClick={() => joinWith({ plan: plan.id })}
                className="min-h-12 w-full px-2"
              >
                <span>
                  <span className="hidden lg:inline">Choose </span>
                  {plan.name}
                </span>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}

/** `plan` is the first plan, as an index, whose demo benefits cover the answer. Keep in step with data/benefits. */
const CLASSES = [
  { value: 'none', label: 'None', plan: 0 },
  { value: 'some', label: 'Up to 4', plan: 0 },
  { value: 'many', label: 'More than 4', plan: 1 },
]
const COACHING = [
  { value: 'none', label: 'Not now', plan: 0 },
  { value: 'monthly', label: 'Once a month', plan: 1 },
  { value: 'weekly', label: 'Every week', plan: 2 },
]

const needs = (options: { value: string; plan: number }[], answer: string) =>
  options.find((o) => o.value === answer)?.plan ?? 0
