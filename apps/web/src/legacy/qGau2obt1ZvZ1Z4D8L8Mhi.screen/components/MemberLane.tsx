'use client'

import React from 'react'

import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

/** The way back from the kit to the club. */
export function MemberLane() {
  return (
    <Section id="member" tone="ink" edge="paper">
      <SectionHeading
        sectionId="member"
        title={
          <>
            Got the kit? Get the <span className="type-outline">club</span>
          </>
        }
        intro="Rally is a gym first. See the plans, or have a look round before you decide."
        action={
          <div className="flex flex-wrap gap-x-5 gap-y-3 px-2">
            <Button href={links.memberships} size="lg">
              See memberships
            </Button>
            <Button href={links.home} size="lg" variant="line">
              Visit the club site
            </Button>
          </div>
        }
      />
    </Section>
  )
}
