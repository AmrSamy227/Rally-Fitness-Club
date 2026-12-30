'use client'

import React, { forwardRef } from 'react'
import { CircleAlert } from 'lucide-react'

type Props = { value: string; onChange: (value: string) => void; onBlur: () => void; error?: string }

/** The shared Field, for longer answers. */
export const QuestionField = forwardRef<HTMLTextAreaElement, Props>(function QuestionField(
  { value, onChange, onBlur, error },
  ref,
) {
  return (
    <div className="flex min-w-0 flex-col">
      <label htmlFor="inquiry-question" className="type-label text-lg">
        Your question
      </label>
      <textarea
        ref={ref}
        id="inquiry-question"
        required
        rows={4}
        dir="auto"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby="inquiry-question-help"
        className={`mt-2 w-full rounded-[3px] border border-fg bg-ground px-4 py-3 text-lg text-fg ${error ? 'ring-2 ring-fg' : ''}`}
      />
      <p id="inquiry-question-help" aria-live="polite" className="mt-2 text-sm">
        {error && (
          <span className="flex gap-2 font-semibold">
            <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
            {error}
          </span>
        )}
      </p>
    </div>
  )
})
