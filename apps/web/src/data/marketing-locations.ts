import type { LocationStatus } from '@rally/shared'

/**
 * Canonical public showcase locations (D3: strictly separate from operational `branches`).
 * Resolves the legacy `zayed-october` vs `sheikh-zayed-october` ID mismatch.
 */
export type MarketingLocation = {
  slug: string
  name: string
  city: string
  region: 'Cairo' | 'New Cairo' | 'Giza' | 'Alexandria'
  displayAddress: string
  lat: number
  lng: number
  locationStatus: LocationStatus
  /** Nullable FK link — only populated when a location opens operationally in Phase 02+. */
  operationalBranchId: string | null
  hoursLabel: string
  phoneLabel: string
  summary: string
  highlights: string[]
  amenities: string[]
  classes: string[]
}

export const marketingLocations: MarketingLocation[] = [
  {
    slug: 'zahraa-el-maadi',
    name: 'Zahraa El Maadi',
    city: 'Cairo',
    region: 'Cairo',
    displayAddress: 'Proposed site near Zahraa El Maadi main axis, Cairo',
    lat: 29.97,
    lng: 31.31,
    locationStatus: 'PROPOSED',
    operationalBranchId: null,
    hoursLabel: 'Sat–Thu 06:00–00:00 · Fri 08:00–22:00 (planned)',
    phoneLabel: '+201149935973',
    summary: 'South Cairo training hub planned with strength racks, conditioning turf, and recovery access.',
    highlights: ['Strength floor & turf lane', 'InBody assessment room', 'Personal locker zone'],
    amenities: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Towel Service'],
    classes: ['HIIT', 'Strength & Conditioning', 'Mobility', 'Yoga'],
  },
  {
    slug: 'fifth-settlement',
    name: 'Fifth Settlement',
    city: 'New Cairo',
    region: 'New Cairo',
    displayAddress: 'Proposed flagship near 90th Street, Fifth Settlement, New Cairo',
    lat: 30.01,
    lng: 31.43,
    locationStatus: 'OPEN',
    operationalBranchId: 'flagship-new-cairo',
    hoursLabel: 'Sat–Thu 05:30–00:00 · Fri 07:00–23:00',
    phoneLabel: '+201149935973',
    summary: 'Flagship RALLY demo branch showcasing full strength, cycling, sauna, lounge, and healthy bar.',
    highlights: ['Full Sauna & Jacuzzi suite', 'Dedicated dark cycling room', 'Member Lounge & Healthy Bar'],
    amenities: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Sauna & Jacuzzi', 'Member Lounge', 'Towel Service'],
    classes: ['HIIT', 'Indoor Cycling', 'Strength & Conditioning', 'Yoga', 'Mobility', 'Functional Training'],
  },
  {
    slug: 'heliopolis',
    name: 'Heliopolis',
    city: 'Cairo',
    region: 'Cairo',
    displayAddress: 'Proposed club in Heliopolis, East Cairo',
    lat: 30.09,
    lng: 31.32,
    locationStatus: 'COMING_SOON',
    operationalBranchId: null,
    hoursLabel: 'Sat–Thu 06:00–23:30 · Fri 08:00–22:00 (planned)',
    phoneLabel: '+201149935973',
    summary: 'Accessible neighborhood club built around fast classes, mobility, and guided personal training.',
    highlights: ['Bright mobility & yoga studio', 'Dedicated cardio deck', 'Compact nutrition bar'],
    amenities: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Member Lounge'],
    classes: ['HIIT', 'Indoor Cycling', 'Yoga', 'Mobility'],
  },
  {
    slug: 'zayed-october',
    name: 'Sheikh Zayed & October',
    city: 'Giza',
    region: 'Giza',
    displayAddress: 'Proposed site serving Sheikh Zayed & 6th of October, Giza',
    lat: 30.02,
    lng: 30.97,
    locationStatus: 'PROPOSED',
    operationalBranchId: null,
    hoursLabel: 'Sat–Thu 06:00–00:00 · Fri 08:00–23:00 (planned)',
    phoneLabel: '+201149935973',
    summary: 'Spacious West Cairo campus planned for strength athletes, functional turf, and recovery.',
    highlights: ['Wide functional training rig', 'Dedicated PT zone', 'Sauna & recovery rooms'],
    amenities: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Sauna & Jacuzzi', 'Towel Service'],
    classes: ['Strength & Conditioning', 'Functional Training', 'HIIT', 'Indoor Cycling', 'Mobility'],
  },
  {
    slug: 'alexandria',
    name: 'Alexandria',
    city: 'Alexandria',
    region: 'Alexandria',
    displayAddress: 'Proposed coastal club in Alexandria',
    lat: 31.2,
    lng: 29.92,
    locationStatus: 'PROPOSED',
    operationalBranchId: null,
    hoursLabel: 'Sat–Thu 06:30–23:30 · Fri 08:00–22:00 (planned)',
    phoneLabel: '+201149935973',
    summary: 'Coastal RALLY hub combining endurance training, classes, and community sessions.',
    highlights: ['Cardio & endurance terrace', 'Full class studio', 'InBody & coaching lounge'],
    amenities: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Member Lounge'],
    classes: ['Indoor Cycling', 'HIIT', 'Yoga', 'Functional Training'],
  },
]

export function directionsUrlFor(loc: MarketingLocation) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loc.lat},${loc.lng}`)}`
}
