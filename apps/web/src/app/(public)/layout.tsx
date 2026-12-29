import React from 'react'

import { Footer } from '@/components/site/Footer'
import { Header } from '@/components/site/Header'
import { MobileBar } from '@/components/site/MobileBar'
import { TransitionProvider } from '@/components/site/PageTransition'
import { Preloader } from '@/components/site/Preloader'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <TransitionProvider>
      <Preloader />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <MobileBar />
    </TransitionProvider>
  )
}
