'use client'

import React from 'react'

import { ErrorState } from '@/components/ui'

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 py-20">
      <div className="w-full max-w-md">
        <ErrorState
          title="Unable to render this page"
          description={error.message || 'An unexpected error occurred. Try reloading this route.'}
          onRetry={reset}
        />
      </div>
    </main>
  )
}
