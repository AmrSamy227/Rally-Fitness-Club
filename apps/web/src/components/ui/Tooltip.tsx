'use client'

import React, { useId, useState } from 'react'
import { twMerge } from 'tailwind-merge'

export function Tooltip({
  content,
  children,
  className,
}: {
  content: string
  children: React.ReactElement
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <span
      className={twMerge('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          id={id}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded bg-ink px-2.5 py-1 text-xs font-medium whitespace-nowrap text-paper shadow-lg"
        >
          {content}
        </span>
      )}
    </span>
  )
}
