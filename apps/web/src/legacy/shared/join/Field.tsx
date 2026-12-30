'use client'

import React, { forwardRef } from 'react'
import { CircleAlert } from 'lucide-react'

type Props = { id: string; label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>

/** The palette has no red, so an error is a heavier border, an icon and words. */
export const Field = forwardRef<HTMLInputElement, Props>(function Field({ id, label, hint, error, ...input }, ref) {
  return (
    <div className="flex min-w-0 flex-col">
      <label htmlFor={id} className="type-label text-lg">
        {label}
      </label>
      <input
        {...input}
        ref={ref}
        id={id}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-help` : undefined}
        className={`mt-2 min-h-13 w-full rounded-[3px] border border-fg bg-ground px-4 text-lg text-fg ${error ? 'ring-2 ring-fg' : ''}`}
      />
      <p id={`${id}-help`} aria-live="polite" className="mt-2 text-sm">
        {error ? (
          <span className="flex gap-2 font-semibold">
            <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
            {error}
          </span>
        ) : (
          <span className="text-soft">{hint}</span>
        )}
      </p>
    </div>
  )
})

