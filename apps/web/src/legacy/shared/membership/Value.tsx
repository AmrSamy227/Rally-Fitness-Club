'use client'

import React from 'react'
import { Check, Minus } from 'lucide-react'

/** One comparison cell: an amount, a tick or a dash. */
export function Value({ value }: { value: string | boolean }) {
  if (typeof value === 'string') return <>{value}</>
  const Icon = value ? Check : Minus
  return (
    <>
      <Icon aria-hidden="true" size={22} strokeWidth={value ? 3 : 2} className={value ? '' : 'opacity-60'} />
      <span className="sr-only">{value ? 'Included' : 'Not included'}</span>
    </>
  )
}
