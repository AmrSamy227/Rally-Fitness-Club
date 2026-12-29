import type { Metadata } from 'next'
import React from 'react'

import { DesignSystemClient } from './DesignSystemClient'

export const metadata: Metadata = {
  title: 'Design System · RALLY Fitness Club',
  description: 'RALLY design tokens, typography scale, multi-surface grammar, and reusable UI primitives.',
}

export default function DesignSystemPage() {
  return <DesignSystemClient />
}
