'use client'

import React, { forwardRef } from 'react'
import { twMerge } from 'tailwind-merge'

import { useGo } from '../site/go'

type Common = {
  children: React.ReactNode
  /** mark: the main action, coloured for its block. ink: black on orange or white. line: secondary. */
  variant?: keyof typeof SKIN
  size?: 'md' | 'lg'
  className?: string
}

type Props = Common &
  (
    | ({ href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common>)
    | ({ href?: undefined } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof Common>)
  )

/** Leans at the wordmark's angle. A lane of light runs through it on hover. */
export const Button = forwardRef<HTMLElement, Props>(function Button(
  { children, variant = 'mark', size = 'md', className, ...rest },
  ref,
) {
  const skin = SKIN[variant]
  const classes = twMerge(
    'group/btn type-label relative isolate inline-flex cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap transition-transform duration-[120ms] ease-run active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60',
    size === 'lg' ? 'min-h-14 px-8 text-lg' : 'min-h-11 px-6 text-base',
    skin.text,
    className,
  )
  const inside = (
    <>
      <span aria-hidden="true" className={`slant absolute inset-0 -z-10 overflow-hidden rounded-[3px] ${skin.box}`}>
        <span
          className={`absolute inset-0 -translate-x-[101%] transition-transform duration-200 ease-run group-hover/btn:translate-x-0 group-disabled/btn:hidden ${skin.wipe}`}
        />
      </span>
      {children}
    </>
  )
  const go = useGo()
  if (rest.href !== undefined) {
    const { onClick, href, target, ...anchorRest } = rest as React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
    const isInternal = (href.startsWith('/') || href.startsWith('#')) && target !== '_blank'
    return (
      <a
        {...anchorRest}
        href={href}
        target={target}
        ref={ref as React.Ref<HTMLAnchorElement>}
        className={classes}
        onClick={(e) => {
          onClick?.(e)
          if (!e.defaultPrevented && isInternal) {
            e.preventDefault()
            go(href)
          }
        }}
      >
        {inside}
      </a>
    )
  }
  return (
    <button
      type="button"
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      ref={ref as React.Ref<HTMLButtonElement>}
      className={classes}
    >
      {inside}
    </button>
  )
})

const SKIN = {
  mark: { text: 'text-on-mark', box: 'bg-mark', wipe: 'bg-paper/25' },
  flame: { text: 'text-ink', box: 'bg-flame', wipe: 'bg-paper/25' },
  ink: { text: 'text-paper', box: 'bg-ink', wipe: 'bg-paper/20' },
  line: { text: 'text-fg', box: 'border-2 border-fg', wipe: 'bg-fg/15' },
}
