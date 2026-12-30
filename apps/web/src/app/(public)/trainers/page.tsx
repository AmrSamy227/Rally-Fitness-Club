import React from 'react'

import { TrainersClient } from './TrainersClient'

export const metadata = {
  title: 'Coaches & Trainers — RALLY Fitness Club',
  description:
    'Meet the RALLY coaching roster across strength, conditioning, cycling, mobility, and personal training.',
}

export default function TrainersPage() {
  return <TrainersClient />
}
