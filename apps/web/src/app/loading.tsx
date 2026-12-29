import React from 'react'

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ink text-paper">
      <div className="flex flex-col items-center gap-3">
        <span aria-hidden="true" className="size-8 animate-spin rounded-full border-2 border-flame border-t-transparent" />
        <span className="font-display text-xs font-black italic uppercase tracking-[0.28em] text-paper/70">
          Loading RALLY
        </span>
      </div>
    </div>
  )
}
