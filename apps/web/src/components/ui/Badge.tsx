import React from 'react'
import { twMerge } from 'tailwind-merge'

export type BadgeTone = 'neutral' | 'flame' | 'ink' | 'success' | 'warning' | 'danger' | 'info'

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-ink border-ink/10',
  flame: 'bg-flame/15 text-[#9a3412] border-flame/35',
  ink: 'bg-ink text-paper border-ink',
  success: 'bg-success-bg text-success border-success/25',
  warning: 'bg-warning-bg text-warning border-warning/25',
  danger: 'bg-danger-bg text-danger border-danger/25',
  info: 'bg-info-bg text-info border-info/25',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={twMerge(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  GRANTED: { label: 'Access Granted', tone: 'success' },
  SUCCEEDED: { label: 'Succeeded', tone: 'success' },
  PAID: { label: 'Paid', tone: 'success' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  OPEN: { label: 'Open', tone: 'success' },
  EXHAUSTED: { label: 'Exhausted', tone: 'warning' },
  EXPIRING_SOON: { label: 'Expiring Soon', tone: 'warning' },
  PENDING: { label: 'Pending', tone: 'warning' },
  PENDING_PAYMENT: { label: 'Pending Payment', tone: 'warning' },
  PENDING_VERIFICATION: { label: 'Needs Verification', tone: 'warning' },
  ALREADY_CHECKED_IN: { label: 'Already Checked In', tone: 'warning' },
  LOW_STOCK: { label: 'Low Stock', tone: 'warning' },
  COMING_SOON: { label: 'Coming Soon', tone: 'info' },
  PROPOSED: { label: 'Proposed Area', tone: 'neutral' },
  SCHEDULED: { label: 'Scheduled', tone: 'info' },
  PROCESSING: { label: 'Processing', tone: 'info' },
  READY_FOR_PICKUP: { label: 'Ready for Pickup', tone: 'info' },
  PROVISIONAL: { label: 'Provisional', tone: 'warning' },
  VERIFIED: { label: 'Verified', tone: 'success' },
  EXPIRED: { label: 'Expired', tone: 'danger' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
  FAILED: { label: 'Failed', tone: 'danger' },
  DENIED: { label: 'Denied', tone: 'danger' },
  REVOKED: { label: 'Revoked', tone: 'danger' },
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const key = status.toUpperCase()
  const mapped = STATUS_MAP[key] ?? { label: status, tone: 'neutral' as BadgeTone }
  return (
    <Badge tone={mapped.tone} className={className}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {mapped.label}
    </Badge>
  )
}

/** Explicit non-intrusive signifier for simulated/demo data and sandbox payments. */
export function DemoBadge({ label = 'DEMO SANDBOX', className }: { label?: string; className?: string }) {
  return (
    <span
      className={twMerge(
        'inline-flex items-center gap-1 rounded border border-warning/40 bg-warning-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-warning whitespace-nowrap',
        className,
      )}
    >
      {label}
    </span>
  )
}
