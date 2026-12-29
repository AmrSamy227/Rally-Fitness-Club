import React, { forwardRef } from 'react'
import { twMerge } from 'tailwind-merge'

export type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  'aria-label': string
  variant?: 'neutral' | 'ghost' | 'dark' | 'flame'
}

const STYLES = {
  neutral: 'border border-ink/15 bg-surface text-ink hover:bg-surface-muted',
  ghost: 'border border-transparent bg-transparent text-ink hover:bg-ink/8',
  dark: 'border border-paper/15 bg-graphite-card text-paper hover:border-flame hover:text-flame',
  flame: 'border border-transparent bg-flame text-ink hover:bg-flame-hover',
} as const

/** Accessible icon-only button enforcing a minimum 44x44px touch target. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = 'neutral', className, type = 'button', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={twMerge(
        'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 ease-run disabled:cursor-not-allowed disabled:opacity-50',
        STYLES[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
