'use client'

import React, { useEffect, useState } from 'react'

import { coaching, type SpecialtyId } from '../shared/data/coaching'
import { trainers } from '../shared/data/trainers'
import { Page } from '../shared/site/Page'

import { OneToOne } from './components/OneToOne'
import { StartLine } from './components/StartLine'
import { StartList } from './components/StartList'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

/** The team at the start line, the same team in detail, then what one-to-one training is. */
export default function Trainers(props: Props) {
  const { specialty, onNavigate } = { ...args, ...props }
  const [picked, setPicked] = useState(specialty)
  useEffect(() => setPicked(specialty), [specialty])

  const matching = trainers.filter((t) => picked === 'all' || coaching[t.id].specialties.includes(picked as SpecialtyId))

  return (
    <Page page="trainers" onNavigate={onNavigate}>
      <StartLine picked={picked} onPick={setPicked} matching={matching} />
      <StartList picked={picked} onClear={() => setPicked('all')} matching={matching} />
      <OneToOne />
    </Page>
  )
}

export const args = {
  specialty: 'all',
}

export const argTypes = {
  specialty: {
    control: 'select',
    options: ['all', 'strength', 'conditioning', 'endurance', 'mobility', 'functional', 'beginners'],
  },
}
