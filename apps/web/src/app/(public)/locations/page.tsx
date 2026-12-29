import type { Metadata } from 'next'
import React from 'react'

import { LocationsClient } from '../_components/LocationsClient'

export const metadata: Metadata = {
  title: 'Our Locations · RALLY Fitness Club',
  description: 'Explore RALLY Fitness Club flagship, coming-soon, and proposed expansion locations across Egypt.',
}

export default function LocationsPage() {
  return <LocationsClient />
}
