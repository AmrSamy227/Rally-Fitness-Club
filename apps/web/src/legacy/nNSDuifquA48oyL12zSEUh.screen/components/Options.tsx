'use client'

import React, { useId } from 'react'
import { CircleAlert } from 'lucide-react'

type Props = {
  legend: string
  options: string[]
  value?: string
  onChange: (value: string) => void
  error?: string
  /** Beside the legend, e.g. the size guide. */
  aside?: React.ReactNode
}

export function Options({ legend, options, value, onChange, error, aside }: Props) {
  const id = useId()
  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <p id={`${id}-legend`} className="type-label text-lg">
          {legend}
        </p>
        {aside}
      </div>
      <div role="radiogroup" aria-labelledby={`${id}-legend`} aria-describedby={`${id}-error`} className="mt-1 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="type-label flex min-h-11 min-w-12 cursor-pointer items-center justify-center rounded-[3px] border border-fg px-3.5 whitespace-nowrap transition-colors duration-150 ease-run hover:bg-fg/10 has-checked:bg-fg has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg"
          >
            <input type="radio" name={id} className="sr-only" checked={option === value} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
      <p id={`${id}-error`} aria-live="polite">
        {error && (
          <span className="mt-3 flex items-center gap-2 font-semibold">
            <CircleAlert aria-hidden="true" size={18} className="shrink-0" />
            {error}
          </span>
        )}
      </p>
    </div>
  )
}
