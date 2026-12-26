import React from 'react'

import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { PlanStack } from '../../shared/membership/PlanStack'
import { PlanTable } from '../../shared/membership/PlanTable'
import { TermSwitch } from '../../shared/membership/TermSwitch'

export function Membership() {
  return (
    <Section id="membership" tone="paper" edge="flame">
      <SectionHeading
        sectionId="membership"
        title="One club. Three ways in."
        intro="Pick a length, compare what is included, then choose. Your plan follows you to the form."
      />
      <Reveal className="mt-12 lg:mt-16">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
          <TermSwitch />
          <p className="max-w-[44ch] text-soft">
            <strong className="text-fg">Demo prices.</strong> These figures and benefits are examples, not real offers.
          </p>
        </div>
        <PlanTable />
        <PlanStack />
      </Reveal>
    </Section>
  )
}
