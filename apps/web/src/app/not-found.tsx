import React from 'react'

import { Wordmark } from '@/components/brand/Wordmark'
import { Button } from '@/components/ui'

export default function NotFound() {
  return (
    <main className="tone-ink flex min-h-screen flex-col items-center justify-center bg-ink px-6 py-20 text-center text-paper">
      <Wordmark className="mb-8 h-6 w-auto text-flame" />
      <h1 className="type-display text-5xl sm:text-7xl">
        Page <span className="type-outline">missing</span>
      </h1>
      <p className="mt-4 max-w-md text-soft">
        The route you tried to visit does not exist or has not been migrated into the new Next.js app yet.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Button href="/" variant="flame">
          Back to Home
        </Button>
        <Button href="/locations" variant="line">
          Our Locations
        </Button>
      </div>
    </main>
  )
}
