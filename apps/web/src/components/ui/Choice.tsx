import React, { forwardRef } from 'react'
import { twMerge } from 'tailwind-merge'

type ChoiceProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
  description?: string
}

export const Checkbox = forwardRef<HTMLInputElement, ChoiceProps>(function Checkbox(
  { label, description, className, id, ...rest },
  ref,
) {
  return (
    <label
      htmlFor={id}
      className={twMerge('flex min-h-11 cursor-pointer items-start gap-3 py-1.5 select-none', className)}
    >
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-flame"
        {...rest}
      />
      <span className="flex flex-col leading-snug">
        <span className="text-sm font-medium text-inherit">{label}</span>
        {description && <span className="text-xs opacity-70">{description}</span>}
      </span>
    </label>
  )
})

export const Radio = forwardRef<HTMLInputElement, ChoiceProps>(function Radio(
  { label, description, className, id, ...rest },
  ref,
) {
  return (
    <label
      htmlFor={id}
      className={twMerge('flex min-h-11 cursor-pointer items-start gap-3 py-1.5 select-none', className)}
    >
      <input
        ref={ref}
        id={id}
        type="radio"
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-flame"
        {...rest}
      />
      <span className="flex flex-col leading-snug">
        <span className="text-sm font-medium text-inherit">{label}</span>
        {description && <span className="text-xs opacity-70">{description}</span>}
      </span>
    </label>
  )
})
