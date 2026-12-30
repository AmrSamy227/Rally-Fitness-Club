'use client'

import React from 'react'

import type { Navigate } from './go'
import type { PageName } from './links'

type Props = {
  page: PageName
  onNavigate?: Navigate
  children: React.ReactNode
}

/** Next.js (public)/layout.tsx already renders Header, Footer, and MobileBar. */
export function Page({ children }: Props) {
  return <div className="pt-16 lg:pt-[72px]">{children}</div>
}
