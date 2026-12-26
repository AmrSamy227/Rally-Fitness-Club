import React from 'react'

import { plans } from '../shared/data/plans'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { TermSwitch } from '../shared/membership/TermSwitch'
import { Page } from '../shared/site/Page'
import { AddOns } from './components/Addons'
import { Compare } from './components/Compare'
import { PlanLane } from './components/PlanLane'
import { Questions } from './components/Questions'
import { YourCard } from './components/YourCard'

type Props = { onNavigate?: (href: string) => void }

export default function Memberships({ onNavigate }: Props) {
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
          intro="Three plans, each with its own set of privileges. Set a length, pick a lane, and your choice goes with you to the inquiry form."
        />
        <div className="mt-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
          <TermSwitch />
          <p className="max-w-[44ch] text-soft">
            <strong className="text-fg">Demo prices.</strong> These figures and benefits are examples, not real offers.
          </p>
        </div>
        <div className="mt-8 grid gap-2 lg:mt-10 lg:gap-3">
          {plans.map((plan, i) => (
            <PlanLane key={plan.id} plan={plan} order={i} />
          ))}
        </div>
      </Section>
      <YourCard />
      <Compare />
      <AddOns />
      <Questions />
    </Page>
  )
}
