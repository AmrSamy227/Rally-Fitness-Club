'use client'

import React, { useState } from 'react'
import { Plus } from 'lucide-react'

import type { Benefit } from '../../shared/data/benefits'
import type { Branch } from '../../shared/data/branches'
import { plans } from '../../shared/data/plans'
import { Value } from '../../shared/membership/Value'
import { ROW } from './row'

type Props = { benefit: Benefit; branch?: Branch; skin: (planId: string) => string }

/** One benefit across the three plans. Its name opens the explanation. */
export function BenefitRow({ benefit, branch, skin }: Props) {
  const [open, setOpen] = useState(false)
  const missing = Boolean(benefit.needs && branch && !branch.amenities.includes(benefit.needs))

  return (
    <div role="row" className={`${ROW} border-b border-line max-md:pb-3`}>
      <div role="rowheader" className="col-span-3 md:col-span-1 md:pr-8">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`about-${benefit.id}`}
          onClick={() => setOpen(!open)}
          className="group/benefit flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 py-3 text-left"
        >
          <span>
            <span className="type-label block text-lg underline-offset-4 group-hover/benefit:underline">{benefit.label}</span>
            {benefit.needs && (
              <span className="block text-sm text-soft">
                {missing ? `Not planned at ${branch!.name}` : branch ? `Planned at ${branch.name}` : 'At some branches'}
              </span>
            )}
          </span>
          <Plus
            aria-hidden="true"
            size={20}
            strokeWidth={2.5}
            className={`shrink-0 transition-transform duration-150 ease-run ${open ? 'rotate-45' : ''}`}
          />
        </button>
        <div id={`about-${benefit.id}`} hidden={!open} className="pb-4">
          <p className="max-w-[46ch]">{benefit.text}</p>
          {benefit.link && (
            <a
              href={benefit.link.href}
              className="mt-1 inline-flex min-h-11 items-center font-semibold underline decoration-flame decoration-2 underline-offset-4 hover:decoration-ink"
            >
              {benefit.link.label}
            </a>
          )}
        </div>
      </div>
      {benefit.values.map((value, i) => (
        <div
          key={plans[i].id}
          role="cell"
          className={`flex items-center px-2.5 py-3 leading-snug font-semibold md:px-5 lg:px-8 ${skin(plans[i].id)}`}
        >
          <Value value={value} />
        </div>
      ))}
    </div>
  )
}
