'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

export type DropdownItem = {
  id: string
  label: string
  onSelect: () => void
  danger?: boolean
}

export function Dropdown({
  label,
  items,
  className,
}: {
  label: string
  items: DropdownItem[]
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onOutside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={twMerge('relative inline-block', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-ink/15 bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
      >
        {label}
        <ChevronDown aria-hidden="true" size={16} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {open && (
        <ul
          role="menu"
          className="absolute right-0 z-40 mt-2 min-w-44 rounded-md border border-ink/10 bg-surface py-1 shadow-xl"
        >
          {items.map((item) => (
            <li key={item.id} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  item.onSelect()
                }}
                className={twMerge(
                  'flex min-h-10 w-full cursor-pointer items-center px-3.5 text-left text-sm font-medium transition-colors hover:bg-surface-muted',
                  item.danger ? 'text-danger' : 'text-ink',
                )}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
