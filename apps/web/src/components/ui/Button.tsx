import React, { forwardRef } from 'react'
import Link from 'next/link'
import { twMerge } from 'tailwind-merge'

export type ButtonVariant =
  | 'mark'
  | 'flame'
  | 'ink'
  | 'line'
  | 'primary'
  | 'neutral'
  | 'ghost'
  | 'danger'

type Common = {
  children: React.ReactNode
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  className?: string
  loading?: boolean
}

type Props = Common &
  (
    | ({ href: string; external?: boolean } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common>)
    | ({ href?: undefined; external?: undefined } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof Common>)
  )

const SLANT_SKINS = {
  mark: { text: 'text-on-mark', box: 'bg-mark', wipe: 'bg-paper/25' },
  flame: { text: 'text-ink', box: 'bg-flame', wipe: 'bg-paper/25' },
  ink: { text: 'text-paper', box: 'bg-ink', wipe: 'bg-paper/20' },
  line: { text: 'text-fg', box: 'border-2 border-fg', wipe: 'bg-fg/15' },
} as const

const FLAT_SKINS = {
  primary: 'bg-flame text-ink hover:bg-flame-hover border border-transparent',
  neutral: 'bg-surface text-ink border border-ink/15 hover:bg-surface-muted',
  ghost: 'bg-transparent text-ink hover:bg-ink/5 border border-transparent',
  danger: 'bg-danger text-paper border border-transparent hover:opacity-90',
} as const

/**
 * Unified RALLY Button:
 * - Slanted athletic variants (`mark`, `flame`, `ink`, `line`) for the public website.
 * - Calm upright operational variants (`primary`, `neutral`, `ghost`, `danger`) for dashboards/portals.
 */
export const Button = forwardRef<HTMLElement, Props>(function Button(
  { children, variant = 'mark', size = 'md', className, loading, ...rest },
  ref,
) {
  const isSlanted = variant in SLANT_SKINS
  const sizeClass =
    size === 'lg'
      ? 'min-h-14 px-8 text-lg'
      : size === 'sm'
        ? 'min-h-9 px-3.5 text-sm'
        : 'min-h-11 px-6 text-base'

  const classes = twMerge(
    'relative isolate inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 ease-run active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60',
    isSlanted
      ? `group/btn type-label ${SLANT_SKINS[variant as keyof typeof SLANT_SKINS].text}`
      : `rounded-md font-semibold ${FLAT_SKINS[variant as keyof typeof FLAT_SKINS]}`,
    sizeClass,
    className,
  )

  const inside = isSlanted ? (
    <>
      <span
        aria-hidden="true"
        className={`slant absolute inset-0 -z-10 overflow-hidden rounded-[3px] ${SLANT_SKINS[variant as keyof typeof SLANT_SKINS].box}`}
      >
        <span
          className={`absolute inset-0 -translate-x-[101%] transition-transform duration-200 ease-run group-hover/btn:translate-x-0 group-disabled/btn:hidden ${SLANT_SKINS[variant as keyof typeof SLANT_SKINS].wipe}`}
        />
      </span>
      {children}
    </>
  ) : (
    <>
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </>
  )

  if (rest.href !== undefined) {
    const { href, external, ...anchorRest } = rest
    if (external || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return (
        <a {...anchorRest} href={href} ref={ref as React.Ref<HTMLAnchorElement>} className={classes}>
          {inside}
        </a>
      )
    }
    return (
      <Link {...anchorRest} href={href} ref={ref as React.Ref<HTMLAnchorElement>} className={classes}>
        {inside}
      </Link>
    )
  }

  const { ...buttonRest } = rest as React.ButtonHTMLAttributes<HTMLButtonElement>
  return (
    <button
      type={buttonRest.type ?? 'button'}
      {...buttonRest}
      disabled={buttonRest.disabled || loading}
      ref={ref as React.Ref<HTMLButtonElement>}
      className={classes}
    >
      {inside}
    </button>
  )
})
