import React from 'react'

import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { MobileBar } from '@/components/site/MobileBar'
import { TransitionProvider } from '@/components/site/PageTransition'

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <TransitionProvider>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <MobileBar />
    </TransitionProvider>
  )
}
