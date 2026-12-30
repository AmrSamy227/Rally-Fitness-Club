'use client'

import React from 'react'

import { terms } from '../data/plans'
import { setTerm, useTerm } from '../data/term'

export function TermSwitch() {
  const term = useTerm()
  return (
    <fieldset className="min-w-0 px-2 md:shrink-0">
      <legend className="sr-only">Membership length</legend>
      <div className="relative isolate grid grid-cols-3 md:inline-grid">
        <span aria-hidden="true" className="slant absolute inset-0 -z-10 rounded-[3px] border-2 border-fg" />
        {terms.map((t) => (
          <label
            key={t.months}
            className="type-label group/term relative isolate flex min-h-12 cursor-pointer items-center justify-center whitespace-nowrap transition-colors duration-150 ease-run has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-fg md:px-8"
          >
            <input
              type="radio"
              name="term"
              className="sr-only"
              checked={term === t.months}
              onChange={() => setTerm(t.months)}
            />
            <span
              aria-hidden="true"
              className="slant absolute inset-0 -z-10 bg-ink opacity-0 transition-opacity duration-150 ease-run group-hover/term:opacity-10 group-has-checked/term:opacity-100"
            />
            {t.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
