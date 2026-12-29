import type { Metadata } from 'next'
import { Archivo } from 'next/font/google'
import React from 'react'

import './globals.css'

const archivo = Archivo({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'RALLY Fitness Club',
  description: 'Strength, endurance, classes, nutrition, and club gear. Stronger together.',
  icons: {
    icon: '/favicon.png',
    apple: '/favicon.png',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="min-h-screen bg-ink font-sans text-paper antialiased">{children}</body>
    </html>
  )
}
