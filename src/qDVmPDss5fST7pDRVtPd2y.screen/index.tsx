import React from 'react'

import { Footer } from '../shared/site/Footer'
import { Header } from '../shared/site/Header'
import { MobileBar } from '../shared/site/MobileBar'
import { Site } from '../shared/site/Site'
import { Hero } from './components/Hero'
import { About } from './components/About'
import { Training } from './components/Training'
import { Why } from './components/Why'
import { Stories } from './components/Stories'
import { Membership } from './components/Membership'
import { Join } from './components/Join'
import { Contact } from './components/Contact'
import { Facilities } from './components/Facilities'
import { Classes } from './components/Classes'
import { Trainers } from './components/Trainers'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

export default function Landing(props: Props) {
  const { headline, menuOpen, onNavigate } = { ...args, ...props }
  return (
    <Site onNavigate={onNavigate}>
      <Header startOpen={menuOpen} />
      <main tabIndex={-1} className="outline-none">
        <Hero headline={headline} />
        <About />
        <Training />
        <Why />
        <Facilities />
        <Classes />
        <Trainers />
        <Stories />
        <Membership />
        <Join />
        <Contact />
      </main>
      <Footer />
      <MobileBar home />
    </Site>
  )
}

export const args = {
  headline: 'Nobody rallies alone.',
  menuOpen: false,
}

export const argTypes = {
  headline: { control: 'text' },
  menuOpen: { control: 'boolean' },
}
