'use client'

import React from 'react'
import { ChevronDown } from 'lucide-react'

import type { BenefitGroup } from '../../shared/data/benefits'
import type { Branch } from '../../shared/data/branches'
import { plans } from '../../shared/data/plans'
import { BenefitRow } from './BenefitRow'
import { ROW } from './row'

type Props = {
  group: BenefitGroup
  open: boolean
  onToggle: () => void
  branch?: Branch
  skin: (planId: string) => string
}

/** A group reads as a score per plan while it is closed, and as its benefits once open. */
export function BenefitSection({ group, open, onToggle, branch, skin }: Props) {
  const all = group.benefits.length
  return (
    <div role="rowgroup">
      <div role="row" className={`${ROW} border-b-2 border-fg`}>
        <div role="rowheader" className="col-span-3 md:col-span-1 md:pr-8">
          <button
            type="button"
            aria-expanded={open}
            onClick={onToggle}
            className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 pt-5 pb-3 text-left md:py-5"
          >
            <span className="type-display text-2xl lg:text-3xl">{group.name}</span>
            <ChevronDown
              aria-hidden="true"
              size={26}
              strokeWidth={2.5}
              className={`shrink-0 transition-transform duration-150 ease-run ${open ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
        {plans.map((plan, i) => (
          <div key={plan.id} role="cell" className={`flex items-center px-2.5 py-3 tabular-nums md:px-5 lg:px-8 ${skin(plan.id)}`}>
            {group.benefits.filter((b) => b.values[i] !== false).length} of {all}
          </div>
        ))}
      </div>
      {open && group.benefits.map((benefit) => <BenefitRow key={benefit.id} benefit={benefit} branch={branch} skin={skin} />)}
    </div>
  )
}
