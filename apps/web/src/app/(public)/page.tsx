import React from 'react'

import { About } from './_components/About'
import { Classes } from './_components/Classes'
import { Contact } from './_components/Contact'
import { Facilities } from './_components/Facilities'
import { Hero } from './_components/Hero'
import { Join } from './_components/Join'
import { Membership } from './_components/Membership'
import { Stories } from './_components/Stories'
import { TrainersSection } from './_components/TrainersSection'
import { Training } from './_components/Training'
import { Why } from './_components/Why'

export default function HomePage() {
  return (
    <>
      <Hero headline="Nobody rallies alone." />
      <About />
      <Training />
      <Why />
      <Facilities />
      <Classes />
      <TrainersSection />
      <Stories />
      <Membership />
      <Join />
      <Contact />
    </>
  )
}
