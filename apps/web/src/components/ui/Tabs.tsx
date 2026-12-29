'use client'

import React from 'react'
import { twMerge } from 'tailwind-merge'

export type TabItem<T extends string> = { id: T; label: string; count?: number }

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (next: T) => void
  className?: string
}) {
  return (
    <div
      role="tablist"
      className={twMerge('inline-flex flex-wrap gap-1 rounded-md border border-ink/10 bg-surface-muted p-1', className)}
    >
      {items.map((item) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={twMerge(
              'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded px-3.5 text-sm font-semibold transition-colors',
              active ? 'bg-surface text-ink shadow-sm' : 'text-text-secondary hover:text-ink',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={twMerge(
                  'rounded-full px-1.5 py-0.5 text-[11px] tabular-nums',
                  active ? 'bg-flame/15 text-[#9a3412]' : 'bg-ink/8 text-text-secondary',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
