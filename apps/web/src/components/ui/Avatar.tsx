import React from 'react'
import { twMerge } from 'tailwind-merge'

type AvatarProps = {
  src?: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-base',
} as const

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={twMerge('shrink-0 rounded-full border border-ink/10 object-cover object-top', SIZES[size], className)}
      />
    )
  }
  return (
    <span
      aria-label={name}
      className={twMerge(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-ink/10 bg-surface-muted font-bold text-ink',
        SIZES[size],
        className,
      )}
    >
      {initials(name) || '?'}
    </span>
  )
}
