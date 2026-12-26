import React from 'react'
import { MotionConfig } from 'framer-motion'

import { GoProvider, useGo, type Navigate } from './go'

type Props = { onNavigate?: Navigate; children: React.ReactNode }

/** The ground every page stands on: motion settings, and links that change page or glide. */
export function Site({ onNavigate, children }: Props) {
  return (
    <MotionConfig reducedMotion="user">
      <GoProvider onNavigate={onNavigate}>
        <Ground>{children}</Ground>
      </GoProvider>
    </MotionConfig>
  )
}

function Ground({ children }: { children: React.ReactNode }) {
  const go = useGo()
  const followLink = (event: React.MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link) return
    event.preventDefault()
    go(link.getAttribute('href')!)
  }
  return (
    <div onClick={followLink} className="tone-ink min-h-screen w-full overflow-x-clip bg-ink">
      {children}
    </div>
  )
}
