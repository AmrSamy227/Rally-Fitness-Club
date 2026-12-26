/**
 * PROPOSED BRANCHES. These are target areas and demo details, not confirmed street addresses.
 * Replace coordinates, phones, and street addresses once each club lease is finalized.
 */
import type { ClassTypeId } from './schedule'

export type BranchId =
  | 'zahraa-el-maadi'
  | 'fifth-settlement'
  | 'heliopolis'
  | 'sheikh-zayed-october'
  | 'alexandria'

export type Branch = {
  id: BranchId
  name: string
  area: string
  city: 'Cairo' | 'New Cairo' | 'Giza' | 'Alexandria'
  region: 'Greater Cairo' | 'Alexandria'
  proposedNote: string
  address: string
  hours: string
  phone: string
  directionsUrl: string
  image: string
  alt: string
  focus: string
  /** Position on the schematic branch map (percentage x, y). */
  map: { x: number; y: number }
  facilities: string[]
  amenities: {
    saunaJacuzzi: boolean
    memberLounge: boolean
    inBody: boolean
    personalLockers: boolean
    towelService: boolean
  }
  classes: ClassTypeId[]
  highlights: string[]
}

const image = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

export const branches: Branch[] = [
  {
    id: 'zahraa-el-maadi',
    name: 'Zahraa El Maadi',
    area: 'Zahraa El Maadi',
    city: 'Cairo',
    region: 'Greater Cairo',
    proposedNote: 'Proposed branch area — exact street address to be confirmed.',
    address: 'Proposed hub near Carrefour Ring Road, Zahraa El Maadi, Cairo',
    hours: 'Sat–Thu 06:00–23:30 · Fri 08:00–22:00',
    phone: '+20 1XX XXX 0101',
    directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Zahraa+El+Maadi+Cairo',
    image: image('ae01c164-d35b-475a-bb95-564a479f8210'),
    alt: 'Strength floor with racks and barbells for the Zahraa El Maadi branch',
    focus: '70% 50%',
    map: { x: 64, y: 68 },
    facilities: ['Strength floor', 'Cardio deck', 'Functional zone', 'Studio', 'Changing rooms'],
    amenities: {
      saunaJacuzzi: false,
      memberLounge: true,
      inBody: true,
      personalLockers: true,
      towelService: true,
    },
    classes: ['strength', 'hiit', 'functional', 'yoga', 'mobility'],
    highlights: ['20m turf lane', 'InBody assessment room', 'Healthy Bar corner'],
  },
  {
    id: 'fifth-settlement',
    name: 'Fifth Settlement',
    area: 'Fifth Settlement',
    city: 'New Cairo',
    region: 'Greater Cairo',
    proposedNote: 'Proposed branch area — exact street address to be confirmed.',
    address: 'Proposed flagship near 90th Street, Fifth Settlement, New Cairo',
    hours: 'Sat–Thu 05:30–00:00 · Fri 07:00–23:00',
    phone: '+20 1XX XXX 0102',
    directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Fifth+Settlement+New+Cairo',
    image: image('5dea13f6-63d9-4481-8ca5-32c27cc96034'),
    alt: 'Functional turf and sled track for the Fifth Settlement flagship',
    focus: '50% 50%',
    map: { x: 82, y: 62 },
    facilities: ['Strength floor', 'Cardio deck', 'Functional zone', 'Cycling room', 'Studio', 'Changing rooms'],
    amenities: {
      saunaJacuzzi: true,
      memberLounge: true,
      inBody: true,
      personalLockers: true,
      towelService: true,
    },
    classes: ['hiit', 'cycling', 'yoga', 'strength', 'mobility', 'functional'],
    highlights: ['Full Sauna & Jacuzzi suite', 'Dedicated dark cycling room', 'Member Lounge & Healthy Bar'],
  },
  {
    id: 'heliopolis',
    name: 'Heliopolis',
    area: 'Heliopolis',
    city: 'Cairo',
    region: 'Greater Cairo',
    proposedNote: 'Proposed branch area — exact street address to be confirmed.',
    address: 'Proposed club near El Merghany & Korba, Heliopolis, Cairo',
    hours: 'Sat–Thu 06:00–23:30 · Fri 08:00–22:00',
    phone: '+20 1XX XXX 0103',
    directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Heliopolis+Cairo',
    image: image('538adad2-b769-491f-ae44-588b4e9df6ba'),
    alt: 'Indoor cycling room lit in orange for the Heliopolis branch',
    focus: '53% 50%',
    map: { x: 70, y: 46 },
    facilities: ['Strength floor', 'Cardio deck', 'Cycling room', 'Studio', 'Changing rooms'],
    amenities: {
      saunaJacuzzi: true,
      memberLounge: false,
      inBody: true,
      personalLockers: true,
      towelService: true,
    },
    classes: ['cycling', 'yoga', 'strength', 'mobility', 'hiit'],
    highlights: ['40-bike cycling studio', 'Sauna recovery', 'Morning express classes'],
  },
  {
    id: 'sheikh-zayed-october',
    name: 'Sheikh Zayed & October',
    area: 'Sheikh Zayed & 6th of October',
    city: 'Giza',
    region: 'Greater Cairo',
    proposedNote: 'Proposed branch area — exact street address to be confirmed.',
    address: 'Proposed west-side club near Arkan & Waslet Dahshur, Sheikh Zayed',
    hours: 'Sat–Thu 06:00–00:00 · Fri 08:00–23:00',
    phone: '+20 1XX XXX 0104',
    directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Sheikh+Zayed+City+Giza',
    image: image('042b0bb0-8d56-48b2-b3fd-06824a9f322a'),
    alt: 'Cardio deck beside tall windows for Sheikh Zayed & October branch',
    focus: '62% 50%',
    map: { x: 36, y: 54 },
    facilities: ['Strength floor', 'Cardio deck', 'Functional zone', 'Cycling room', 'Studio', 'Changing rooms'],
    amenities: {
      saunaJacuzzi: true,
      memberLounge: true,
      inBody: true,
      personalLockers: true,
      towelService: true,
    },
    classes: ['hiit', 'cycling', 'yoga', 'strength', 'mobility', 'functional'],
    highlights: ['Sauna & Jacuzzi', 'Outdoor-facing cardio deck', 'Member Lounge'],
  },
  {
    id: 'alexandria',
    name: 'Alexandria',
    area: 'Alexandria',
    city: 'Alexandria',
    region: 'Alexandria',
    proposedNote: 'Proposed branch area — exact street address to be confirmed.',
    address: 'Proposed coastal club near Smouha & Gleem, Alexandria',
    hours: 'Sat–Thu 06:00–23:30 · Fri 08:00–22:00',
    phone: '+20 1XX XXX 0105',
    directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Smouha+Alexandria+Egypt',
    image: image('0d34a604-f901-4940-a0d9-62dc127ca72e'),
    alt: 'Sunlit studio space for the Alexandria branch',
    focus: '36% 50%',
    map: { x: 24, y: 20 },
    facilities: ['Strength floor', 'Cardio deck', 'Functional zone', 'Studio', 'Changing rooms'],
    amenities: {
      saunaJacuzzi: false,
      memberLounge: true,
      inBody: true,
      personalLockers: true,
      towelService: false,
    },
    classes: ['strength', 'functional', 'yoga', 'mobility', 'hiit'],
    highlights: ['Coastal recovery lounge', 'InBody tracking', 'Weekend run club meetup'],
  },
]

export const branchById = (id?: string) => branches.find((b) => b.id === id)
