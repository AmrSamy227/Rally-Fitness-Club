'use client'

import React from 'react'

import { trainerById, trainers } from '../shared/data/trainers'
import { Page } from '../shared/site/Page'

import { FirstSession } from './components/FirstSession'
import { Intro } from './components/Intro'
import { NextUp } from './components/NextUp'
import { Story } from './components/Story'
import { Week } from './components/Week'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

export default function TrainerProfile(props: Props) {
  const { coach: id, onNavigate } = { ...args, ...props }
  const coach = trainerById(id) ?? trainers[0]
  return (
    <Page page="trainers" onNavigate={onNavigate}>
      <Intro coach={coach} />
      <Story coach={coach} />
      <FirstSession coach={coach} />
      <Week coach={coach} />
      <NextUp coach={coach} />
    </Page>
  )
}

export const args = {
  coach: 'omar',
}

export const argTypes = {
  coach: { control: 'select', options: ['salma', 'karim', 'omar', 'nour', 'youssef'] },
}
