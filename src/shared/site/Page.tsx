import React from 'react'

import { Footer } from './Footer'
import type { Navigate } from './go'
import { Header } from './Header'
import type { PageName } from './links'
import { MobileBar } from './MobileBar'
import { Site } from './Site'

type Props = {
  /** Marked in the menu. */
  page: PageName
  onNavigate?: Navigate
  /** The page's sections. End on an ink one, so it runs into the footer, or give the last an edge="ink". */
  children: React.ReactNode
}

/** Every inner page: the header, the content under it, the footer and the phone bar. */
export function Page({ page, onNavigate, children }: Props) {
  return (
    <Site onNavigate={onNavigate}>
      <Header page={page} />
      <main tabIndex={-1} className="pt-16 outline-none lg:pt-[72px]">
        {children}
      </main>
      <Footer page={page} />
      <MobileBar />
    </Site>
  )
}
