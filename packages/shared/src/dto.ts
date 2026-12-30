import type { LocationStatus } from './enums'

export type HealthDto = {
  status: 'ok' | 'degraded'
  service: string
  version: string
  timestamp: string
  database: {
    status: 'up' | 'down'
  }
}

export type PublicBranchDto = {
  id: string
  code: string
  name: string
  city: string
  address: string
  phone: string
  hours: Record<string, string>
  amenities: string[]
  isDemo: boolean
}

export type PublicMarketingLocationDto = {
  id: string
  slug: string
  name: string
  city: string
  region: string
  displayAddress: string
  lat: string
  lng: string
  locationStatus: LocationStatus
  hoursLabel: string
  amenitiesPreview: string[]
  imageUrl: string | null
  sortOrder: number
  operationalBranch: {
    id: string
    code: string
    name: string
  } | null
}
