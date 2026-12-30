/** DEMO TIMETABLE. Replace the classes, times, rooms and coaches with the club's real week. */
import { facilities, type FacilityId } from './facilities'
import { trainers, type TrainerId } from './trainers'

/** The week as it runs in Egypt: Saturday first. */
export const days = [
  { short: 'Sat', name: 'Saturday' },
  { short: 'Sun', name: 'Sunday' },
  { short: 'Mon', name: 'Monday' },
  { short: 'Tue', name: 'Tuesday' },
  { short: 'Wed', name: 'Wednesday' },
  { short: 'Thu', name: 'Thursday' },
  { short: 'Fri', name: 'Friday' },
]

export const classTypes = [
  { id: 'hiit', name: 'HIIT', about: 'Short, hard efforts with proper rests. In, out, done.' },
  { id: 'cycling', name: 'Indoor Cycling', about: 'Climbs and sprints on the bike, led by the music.' },
  { id: 'yoga', name: 'Yoga', about: 'Slow, steady flow for balance, breath and a quiet head.' },
  { id: 'strength', name: 'Strength & Conditioning', about: 'Barbells first, then a finisher. Build it and use it.' },
  { id: 'mobility', name: 'Mobility', about: 'Loosen hips, back and shoulders so everything else moves better.' },
  { id: 'functional', name: 'Functional Training', about: 'Push, pull, carry and throw. Strength for real life.' },
] as const

export type ClassTypeId = (typeof classTypes)[number]['id']

export type Slot = {
  /** Stable, e.g. "sat-0900-yoga". */
  id: string
  /** Index into `days`. */
  day: number
  /** 24-hour start, "18:30". */
  start: string
  minutes: number
  type: ClassTypeId
  coach: TrainerId
  /** The facility it runs in. */
  room: FacilityId
}

const slot = (day: number, start: string, minutes: number, type: ClassTypeId, coach: TrainerId, room: FacilityId): Slot => ({
  id: `${days[day].short.toLowerCase()}-${start.replace(':', '')}-${type}`,
  day,
  start,
  minutes,
  type,
  coach,
  room,
})

/** In time order within each day. */
export const slots: Slot[] = [
  slot(0, '09:00', 60, 'yoga', 'nour', 'studio'),
  slot(0, '11:00', 45, 'hiit', 'salma', 'functional'),
  slot(0, '17:00', 45, 'cycling', 'karim', 'cycling'),
  slot(0, '19:00', 60, 'strength', 'omar', 'strength'),

  slot(1, '07:00', 45, 'cycling', 'karim', 'cycling'),
  slot(1, '10:00', 45, 'mobility', 'nour', 'studio'),
  slot(1, '18:00', 60, 'functional', 'youssef', 'functional'),
  slot(1, '19:30', 45, 'hiit', 'salma', 'functional'),

  slot(2, '07:00', 60, 'strength', 'omar', 'strength'),
  slot(2, '10:00', 60, 'yoga', 'nour', 'studio'),
  slot(2, '18:30', 45, 'cycling', 'karim', 'cycling'),
  slot(2, '20:00', 45, 'mobility', 'nour', 'studio'),

  slot(3, '07:00', 45, 'hiit', 'salma', 'functional'),
  slot(3, '17:30', 60, 'functional', 'youssef', 'functional'),
  slot(3, '19:00', 60, 'strength', 'omar', 'strength'),

  slot(4, '07:00', 45, 'cycling', 'karim', 'cycling'),
  slot(4, '10:00', 45, 'mobility', 'nour', 'studio'),
  slot(4, '18:00', 45, 'hiit', 'salma', 'functional'),
  slot(4, '19:30', 60, 'yoga', 'nour', 'studio'),

  slot(5, '07:00', 60, 'functional', 'youssef', 'functional'),
  slot(5, '18:00', 60, 'strength', 'omar', 'strength'),
  slot(5, '19:30', 45, 'cycling', 'karim', 'cycling'),

  slot(6, '15:00', 60, 'yoga', 'nour', 'studio'),
  slot(6, '17:00', 45, 'hiit', 'salma', 'functional'),
]

/** "18:30" becomes "6:30 pm". */
export function clock(start: string) {
  const [hour, minute] = start.split(':')
  const h = Number(hour)
  return `${h % 12 || 12}:${minute} ${h < 12 ? 'am' : 'pm'}`
}

/** Today as an index into `days`. */
export const today = () => (new Date().getDay() + 1) % 7

export const classType = (id: ClassTypeId) => classTypes.find((t) => t.id === id)!
export const coachOf = (slot: Slot) => trainers.find((t) => t.id === slot.coach)!
export const roomOf = (slot: Slot) => facilities.find((f) => f.id === slot.room)!
/** "Saturday 9:00 am" */
export const whenOf = (slot: Slot) => `${days[slot.day].name} ${clock(slot.start)}`

/** Who teaches what, read off the timetable, so the two never disagree. */
export const slotsOfCoach = (id: TrainerId) => slots.filter((s) => s.coach === id)
export const classesOfCoach = (id: TrainerId) => classTypes.filter((t) => slots.some((s) => s.coach === id && s.type === t.id))
export const coachesOfClass = (id: ClassTypeId) => trainers.filter((t) => slots.some((s) => s.type === id && s.coach === t.id))
