'use client'

import React from 'react'
import { Check } from 'lucide-react'

import { addOns } from '../../shared/data/benefits'
import { branchById } from '../../shared/data/branches'
import { egp } from '../../shared/data/plans'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

/** Bought one at a time, on any plan. What is ticked goes along to the form. */
export function AddOns() {
  const { interest, setInterest, joinWith } = useJoin()
  const branch = branchById(interest.branch)
  const picked = interest.addOns ?? []
  const missing = (need?: string) => Boolean(branch && need && !branch.amenities.some((a) => a === need))
  const chosen = addOns.filter((a) => picked.includes(a.id) && !missing(a.needs)).map((a) => a.id)

  return (
    <Section id="add-ons" tone="ink" edge="flame">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-20">
        <SectionHeading
          sectionId="add-ons"
          layout="stack"
          title="Just the extras"
          intro="Not in your plan? Add it on its own. These work with Pace, Stride or Sprint."
          className="lg:sticky lg:top-32 lg:self-start"
        />
        <div>
          <fieldset>
            <legend className="text-soft">
              <strong className="text-fg">Demo prices.</strong> Examples until the club sets its own.
            </legend>
            <div className="mt-5 border-t-2 border-fg">
              {addOns.map((addOn) => {
                const gone = missing(addOn.needs)
                const on = chosen.includes(addOn.id)
                return (
                  <label
                    key={addOn.id}
                    className={`relative grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-x-4 border-b border-line py-5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg ${gone ? '' : 'cursor-pointer'}`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      disabled={gone}
                      onChange={() =>
                        setInterest({ addOns: on ? picked.filter((id) => id !== addOn.id) : [...picked, addOn.id] })
                      }
                    />
                    <span
                      aria-hidden="true"
                      className={`slant mt-0.5 flex size-7 items-center justify-center rounded-[3px] border-2 ${on ? 'border-flame bg-flame text-ink' : gone ? 'border-line' : 'border-fg'}`}
                    >
                      {on && <Check size={18} strokeWidth={3.5} className="skew-x-[18deg]" />}
                    </span>
                    <span>
                      <span className="type-label block text-xl lg:text-2xl">{addOn.name}</span>
                      <span className="mt-1 block text-soft">
                        {gone ? `Not planned at ${branch!.name}.` : addOn.text}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="type-label block text-xl tabular-nums lg:text-2xl">{egp(addOn.price)}</span>
                      <span className="text-soft">{addOn.per}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <p aria-live="polite">
              {chosen.length === 0
                ? 'Tick what you want to ask about.'
                : `${chosen.length} ${chosen.length === 1 ? 'extra' : 'extras'} picked. Nothing is charged here.`}
            </p>
            <Button
              size="lg"
              disabled={chosen.length === 0}
              onClick={() => joinWith({ addOns: chosen })}
              className="mx-2"
            >
              Add to my inquiry
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
