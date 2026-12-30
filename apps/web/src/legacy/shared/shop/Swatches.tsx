'use client'

import React, { useId } from 'react'
import { twMerge } from 'tailwind-merge'

import { COLOUR_NAMES } from './data'
import type { ColourId } from './types'

type Props = {
  label: string
  colours: ColourId[]
  value?: ColourId
  onChange: (colour: ColourId) => void
  className?: string
}

/** Colour picker, for cards and the product page. */
export function Swatches({ label, colours, value, onChange, className }: Props) {
  const name = useId()
  return (
    <fieldset className={twMerge('flex', className)}>
      <legend className="sr-only">{label}</legend>
      {colours.map((c) => (
        <label key={c} title={COLOUR_NAMES[c]} className="grid size-11 cursor-pointer place-items-center">
          <input
            type="radio"
            name={name}
            className="peer sr-only"
            checked={c === value}
            onChange={() => onChange(c)}
            aria-label={COLOUR_NAMES[c]}
          />
          <span className="slant block h-6 w-7 border-2 border-transparent p-[3px] peer-checked:border-fg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg">
            <span className={`block h-full w-full ring-1 ring-soft ring-inset ${FILL[c]}`} />
          </span>
        </label>
      ))}
    </fieldset>
  )
}

const FILL: Record<ColourId, string> = { ink: 'bg-ink', paper: 'bg-paper', flame: 'bg-flame' }
