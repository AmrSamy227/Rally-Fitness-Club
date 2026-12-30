/**
 * PROPOSED BRANCHES. The areas are the club's plan, not confirmed addresses. Every
 * address, phone and set of hours is a placeholder, and the services are a demo mix.
 */
import { club } from './club'
import type { FacilityId } from './facilities'
import { hours } from './hours'
import { classTypes, slots, type ClassTypeId } from './schedule'

/** Services that not every branch has, beyond its training spaces. */
export const amenities = [
  { id: 'inbody', name: 'InBody' },
  { id: 'sauna', name: 'Sauna & Jacuzzi' },
  { id: 'lounge', name: 'Member lounge' },
] as const

export type AmenityId = (typeof amenities)[number]['id']

export type Branch = {
  id: string
  name: string
  city: string
  /** Always true until the club confirms the site. Say so wherever the branch is shown. */
  proposed: boolean
  /** PLACEHOLDERS. */
  address: string
  phone: string
  hours: typeof hours
  /** Middle of the area, for maps. Not a site. */
  area: { lat: number; lng: number }
  facilities: FacilityId[]
  amenities: AmenityId[]
}

const branch = (
  details: Pick<Branch, 'id' | 'name' | 'city' | 'area' | 'facilities' | 'amenities'>,
): Branch => ({
  proposed: true,
  address: `Address to be confirmed, ${details.name}`,
  phone: club.phone,
  hours,
  ...details,
})

export const branches: Branch[] = [
  branch({
    id: 'zahraa-el-maadi',
    name: 'Zahraa El Maadi',
    city: 'Cairo',
    area: { lat: 29.97, lng: 31.31 },
    facilities: ['strength', 'cardio', 'functional', 'studio', 'changing'],
    amenities: ['inbody', 'lounge'],
  }),
  branch({
    id: 'fifth-settlement',
    name: 'Fifth Settlement',
    city: 'New Cairo',
    area: { lat: 30.01, lng: 31.43 },
    facilities: ['strength', 'cardio', 'functional', 'cycling', 'studio', 'changing'],
    amenities: ['inbody', 'sauna', 'lounge'],
  }),
  branch({
    id: 'heliopolis',
    name: 'Heliopolis',
    city: 'Cairo',
    area: { lat: 30.09, lng: 31.32 },
    facilities: ['strength', 'cardio', 'cycling', 'studio', 'changing'],
    amenities: ['inbody', 'sauna'],
  }),
  branch({
    id: 'zayed-october',
    name: 'Sheikh Zayed & October',
    city: 'Giza',
    area: { lat: 30.02, lng: 30.97 },
    facilities: ['strength', 'cardio', 'functional', 'cycling', 'studio', 'changing'],
    amenities: ['inbody', 'sauna', 'lounge'],
  }),
  branch({
    id: 'alexandria',
    name: 'Alexandria',
    city: 'Alexandria',
    area: { lat: 31.2, lng: 29.92 },
    facilities: ['strength', 'cardio', 'functional', 'studio', 'changing'],
    amenities: ['inbody', 'sauna'],
  }),
]

export const branchById = (id?: string) => branches.find((b) => b.id === id)

/** The classes a branch has the room for, read off the timetable. */
export const classesAt = (branch: Branch) =>
  classTypes.filter((type) => slots.some((s) => s.type === type.id && branch.facilities.includes(s.room)))

export const hasClass = (branch: Branch, id: ClassTypeId) => classesAt(branch).some((type) => type.id === id)

/** Google Maps directions to the area, not to a site. */
export const directionsTo = (branch: Branch) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${branch.name}, ${branch.city}, Egypt`)}`
