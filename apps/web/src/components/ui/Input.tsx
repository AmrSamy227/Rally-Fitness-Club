import React, { forwardRef } from 'react'
import { twMerge } from 'tailwind-merge'

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={twMerge(
        'h-11 w-full rounded-md border bg-surface px-3.5 text-sm text-ink placeholder:text-text-muted transition-colors focus:border-flame focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70',
        invalid ? 'border-danger focus:border-danger' : 'border-ink/15',
        className,
      )}
      {...rest}
    />
  )
})

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={twMerge(
        'min-h-24 w-full rounded-md border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-text-muted transition-colors focus:border-flame focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70',
        invalid ? 'border-danger focus:border-danger' : 'border-ink/15',
        className,
      )}
      {...rest}
    />
  )
})

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, invalid, children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={twMerge(
        'h-11 w-full rounded-md border bg-surface px-3 text-sm text-ink transition-colors focus:border-flame focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70',
        invalid ? 'border-danger focus:border-danger' : 'border-ink/15',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  )
})
