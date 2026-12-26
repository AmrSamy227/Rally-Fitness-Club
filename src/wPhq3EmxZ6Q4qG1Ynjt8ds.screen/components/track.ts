/**
 * The time axis, read off the timetable so it follows whatever the club puts in it.
 * Busy hours take one unit. Hours with no class all week are narrowed: half a unit
 * for one, half a unit altogether for a longer gap, such as midday.
 */
import { slots, type Slot } from '../../shared/data/schedule'

/** Units a class takes in its lane, whatever its length, so its name always fits. */
export const BLOCK = 1.5

const hours = (start: string) => {
  const [h, m] = start.split(':').map(Number)
  return h + m / 60
}

const busy = (hour: number) =>
  slots.some((s) => hours(s.start) < hour + 1 && hours(s.start) + s.minutes / 60 > hour)

const first = Math.floor(Math.min(...slots.map((s) => hours(s.start))))
const last = Math.max(...slots.map((s) => hours(s.start)))

const widths = new Map<number, number>()
for (let hour = first; hour <= Math.floor(last); ) {
  if (busy(hour)) {
    widths.set(hour++, 1)
    continue
  }
  let end = hour
  while (end < last && !busy(end)) end++
  for (let h = hour; h < end; h++) widths.set(h, 0.5 / (end - hour))
  hour = end
}

/** How far along the track a time is, in units. */
export function trackX(time: string | number) {
  const at = typeof time === 'number' ? time : hours(time)
  let x = 0
  for (const [hour, width] of widths) x += Math.max(0, Math.min(1, at - hour)) * width
  return x
}

export const trackTotal = trackX(last) + BLOCK

/** The hours worth naming. */
export const ticks = [...widths].filter(([, width]) => width === 1).map(([hour]) => hour)

/** Classes too close together to share a line drop to the next one within their lane. */
export function laneRows(day: Slot[]) {
  const ends: number[] = []
  const placed = [...day]
    .sort((a, b) => hours(a.start) - hours(b.start))
    .map((slot) => {
      const x = trackX(slot.start)
      const free = ends.findIndex((end) => end <= x + 0.001)
      const row = free === -1 ? ends.length : free
      ends[row] = x + BLOCK
      return { slot, row }
    })
  return { rows: Math.max(1, ends.length), placed }
}
