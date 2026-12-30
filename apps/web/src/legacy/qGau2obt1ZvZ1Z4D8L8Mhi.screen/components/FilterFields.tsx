'use client'

import React from 'react'
import { Check } from 'lucide-react'

import type { Product } from '../../shared/shop/types'
import { choicesIn, GROUPS, type Picked } from '../filters'

type Props = { list: Product[]; picked: Picked; onChange: (picked: Picked) => void }

/** The same choices beside the list on desktop and in the sheet on phones. */
export function FilterFields({ list, picked, onChange }: Props) {
  return (
    <div className="grid gap-8">
      {GROUPS.map((group) => {
        const choices = choicesIn(group, list)
        if (!choices.length) return null
        const mine = picked[group.id] ?? []
        const short = group.id === 'size'
        return (
          <fieldset key={group.id}>
            <legend className="type-label mb-1 text-lg">{group.name}</legend>
            <div className={short ? 'mt-2 flex flex-wrap gap-2' : ''}>
              {choices.map((value) => {
                const on = mine.includes(value)
                const toggle = () =>
                  onChange({ ...picked, [group.id]: on ? mine.filter((v) => v !== value) : [...mine, value] })
                const words = group.label?.(value) ?? value
                if (short) {
                  return (
                    <label
                      key={value}
                      className="type-label grid min-h-11 min-w-11 cursor-pointer place-items-center border border-fg px-2.5 text-sm has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg"
                    >
                      <input type="checkbox" checked={on} onChange={toggle} className="sr-only" />
                      {words}
                    </label>
                  )
                }
                return (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 lg:min-h-9">
                    <input type="checkbox" checked={on} onChange={toggle} className="peer sr-only" />
                    <span
                      aria-hidden="true"
                      className="grid size-5 shrink-0 place-items-center border-2 border-fg peer-checked:bg-flame peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg [&_svg]:opacity-0 peer-checked:[&_svg]:opacity-100"
                    >
                      <Check size={14} strokeWidth={4} />
                    </span>
                    {words}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}
