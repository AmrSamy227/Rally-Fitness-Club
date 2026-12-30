'use client'

import React from 'react'

import { Page } from '../shared/site/Page'
import { Arrival } from './components/Arrival'
import { Wayfinder } from './components/Wayfinder'
import { Strength } from './components/Strength'
import { Cardio } from './components/Cardio'
import { Functional } from './components/Functional'
import { Cycling } from './components/Cycling'
import { Studio } from './components/Studio'
import { Changing } from './components/Changing'
import { Visit } from './components/Visit'

type Props = { onNavigate?: (href: string) => void }

/** A walk through the club, room by room. Each room's DOM id is its id in data/facilities, so links.facility() lands on it. */
export default function Facilities({ onNavigate }: Props) {
  return (
    <Page page="facilities" onNavigate={onNavigate}>
      <Arrival />
      {/* The wayfinder sticks for exactly as long as there are rooms to walk. */}
      <div>
        <Wayfinder />
        <Strength />
        <Cardio />
        <Functional />
        <Cycling />
        <Studio />
        <Changing />
      </div>
      <Visit />
    </Page>
  )
}
