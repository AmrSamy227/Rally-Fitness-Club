'use client'

import React from 'react'

type Props = {
  name: string
  legend: string
  optional?: boolean
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}

/** Radio buttons drawn as tappable words. */
export function Choices({ name, legend, optional, options, value, onChange }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="type-label text-lg">
        {legend}
        {optional && <span className="font-sans text-sm font-normal text-soft not-italic"> (optional)</span>}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.label}
            className="flex min-h-11 cursor-pointer items-center rounded-[3px] border border-fg px-4 whitespace-nowrap transition-colors duration-150 ease-run hover:bg-ink/10 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg"
          >
            <input
              type="radio"
              name={`inquiry-${name}`}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

