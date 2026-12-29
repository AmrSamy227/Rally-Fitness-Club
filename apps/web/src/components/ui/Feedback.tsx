'use client'

import React from 'react'
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

import { Button } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={twMerge('animate-pulse rounded bg-ink/10', className)} />
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={twMerge(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-ink/15 bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      <span className="mb-3 grid size-12 place-items-center rounded-full bg-surface-muted text-text-secondary">
        <Icon aria-hidden={true} size={22} />
      </span>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-text-secondary">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this section right now. Please try again.',
  onRetry,
  className,
}: {
  title?: string
  description?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={twMerge(
        'flex flex-col items-center justify-center rounded-lg border border-danger/25 bg-danger-bg px-6 py-10 text-center text-danger',
        className,
      )}
    >
      <AlertCircle aria-hidden="true" size={24} className="mb-2" />
      <h3 className="text-base font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm opacity-90">{description}</p>
      {onRetry && (
        <Button variant="neutral" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw aria-hidden="true" size={14} />
          Try again
        </Button>
      )}
    </div>
  )
}
