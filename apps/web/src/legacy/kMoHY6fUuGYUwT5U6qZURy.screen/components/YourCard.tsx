'use client'

import React, { useState } from 'react'

import { branchById, branches } from '../../shared/data/branches'
import { plans } from '../../shared/data/plans'
import { useTerm } from '../../shared/data/term'
import { Choices } from '../../shared/join/Choices'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { useGo } from '../../shared/site/go'
import { MemberCard } from './MemberCard'

/** The card on one side, what goes on it on the other. Plan and branch follow the visitor down the page and to the form. */
export function YourCard() {
  const { interest, setInterest } = useJoin()
  const term = useTerm()
  const go = useGo()
  const [name, setName] = useState('')
  const plan = plans.find((p) => p.id === interest.plan) ?? plans.find((p) => p.suggested) ?? plans[0]
  const branch = branchById(interest.branch)

  return (
    <Section id="card" tone="ink" edge="paper">
      <SectionHeading
        sectionId="card"
        title="Put your name on it"
        intro="One card checks you in and out, and carries everything your plan includes. Try yours on."
      />
      <div className="mt-12 grid items-center gap-12 lg:mt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        <Reveal className="lg:-rotate-3">
          <MemberCard name={name.trim()} plan={plan.name} branch={branch?.name ?? 'Your branch'} />
        </Reveal>
        <div className="grid gap-8">
          <div>
            <label htmlFor="card-name" className="type-label text-lg">
              Name on the card
            </label>
            <input
              id="card-name"
              dir="auto"
              maxLength={24}
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 min-h-13 w-full rounded-[3px] border border-fg bg-ground px-4 text-lg text-fg"
            />
          </div>
          <Choices
            name="card-plan"
            legend="Plan"
            options={plans.map((p) => ({ value: p.id, label: p.name }))}
            value={plan.id}
            onChange={(id) => setInterest({ plan: id })}
          />
          <div>
            <Choices
              name="card-branch"
              legend="Home branch"
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
              value={interest.branch ?? ''}
              onChange={(id) => setInterest({ branch: id })}
            />
            <p className="mt-3 text-soft">These branches are proposed, not open yet. Services differ between them.</p>
          </div>
          <div className="px-2">
            <Button
              size="lg"
              onClick={() => go(`/memberships/checkout?plan=${encodeURIComponent(plan.id)}&term=${term}m`)}
            >
              Join with {plan.name}
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
