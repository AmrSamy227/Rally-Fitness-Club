import React from 'react'
import Link from 'next/link'

import { Wordmark } from '@/components/brand/Wordmark'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-ink">
      <Link
        href="/"
        aria-label="Back to RALLY home"
        className="mb-8 inline-flex items-center gap-3 text-ink transition-opacity hover:opacity-80"
      >
        <Wordmark className="h-7 w-auto text-flame" />
        <span className="border-l border-ink/20 pl-3 text-xs font-semibold uppercase tracking-widest text-text-secondary">
          Identity
        </span>
      </Link>

      <main className="w-full max-w-md rounded-xl border border-ink/10 bg-surface p-6 shadow-sm sm:p-8">
        {children}
      </main>

      <p className="mt-6 text-center text-xs text-text-muted">
        Protected by Supabase Auth &bull;{' '}
        <Link href="/" className="font-medium text-ink underline-offset-2 hover:underline">
          Return to club website
        </Link>
      </p>
    </div>
  )
}
