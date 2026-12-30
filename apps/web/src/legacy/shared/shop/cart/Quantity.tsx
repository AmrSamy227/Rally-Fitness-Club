'use client'

import React from 'react'
import { Minus, Plus } from 'lucide-react'

type Props = {
  /** What is being counted, for screen readers. */
  label: string
  value: number
  max: number
  onChange: (value: number) => void
}

export function Quantity({ label, value, max, onChange }: Props) {
  return (
    <div role="group" aria-label={`${label} quantity`} className="inline-flex shrink-0 items-center rounded-[3px] border border-fg">
      <button type="button" aria-label="One fewer" disabled={value <= 1} onClick={() => onChange(value - 1)} className={STEP}>
        <Minus aria-hidden="true" size={18} strokeWidth={2.5} />
      </button>
      <output className="type-label min-w-8 text-center tabular-nums">{value}</output>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)} className={STEP}>
        <Plus aria-hidden="true" size={18} strokeWidth={2.5} />
      </button>
    </div>
  )
}

const STEP =
  'grid size-11 cursor-pointer place-items-center transition-colors duration-150 ease-run hover:bg-fg/10 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent'
