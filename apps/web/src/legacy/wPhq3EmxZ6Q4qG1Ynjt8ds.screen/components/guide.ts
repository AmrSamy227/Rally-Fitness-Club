/** DEMO CLASS GUIDE. Replace the levels and session outlines with the club's own. */
import { facilities } from '../../shared/data/facilities'
import { slots, type ClassTypeId, type Slot } from '../../shared/data/schedule'
import { training } from '../../shared/data/training'

export const levels = ['Beginner', 'Intermediate', 'Advanced'] as const
export type Level = (typeof levels)[number]
export const rank = (level: Level) => levels.indexOf(level) + 1

const facility = (id: string) => facilities.find((f) => f.id === id)!
const lifting = training.find((t) => t.id === 'strength')!

export const categories = [
  {
    id: 'cardio' as const,
    name: 'Cardio',
    about: 'Heart rate up, legs moving. Orange on the timetable.',
    image: facility('cycling').src,
    alt: facility('cycling').alt,
    focus: '53% 50%',
  },
  {
    id: 'strength' as const,
    name: 'Strength',
    about: 'Weights, carries and good form. White on the timetable.',
    image: lifting.image,
    alt: lifting.alt,
    focus: '50% 40%',
  },
  {
    id: 'recovery' as const,
    name: 'Recovery',
    about: 'Slow down so you can go again. Outlined on the timetable.',
    image: facility('studio').src,
    alt: facility('studio').alt,
    focus: '36% 50%',
  },
]
export type CategoryId = (typeof categories)[number]['id']

type Guide = {
  category: CategoryId
  /** What happens in the room. */
  plan: string
  /** Effort through the session, 0 to 100, start to finish. */
  effort: number[]
  /** The effort in words, for people who cannot see the chart. */
  feel: string
}

export const guide: Record<ClassTypeId, Guide> = {
  hiit: {
    category: 'cardio',
    plan: 'Warm up together, then work in short rounds with a rest after each one. Every move has an easier version.',
    effort: [25, 40, 90, 35, 95, 35, 100, 35, 95, 40, 100, 45, 25, 15],
    feel: 'Sharp peaks with a rest between each',
  },
  cycling: {
    category: 'cardio',
    plan: 'Set up your bike, find the beat, then climb and sprint. You control the resistance, so you set how hard it is.',
    effort: [25, 40, 50, 60, 70, 82, 50, 60, 72, 85, 100, 60, 35, 20],
    feel: 'Two long climbs, the second one higher',
  },
  strength: {
    category: 'strength',
    plan: 'Practise one big lift, build up the weight in sets, then finish with a few quick minutes on the clock.',
    effort: [20, 35, 60, 40, 68, 42, 75, 45, 82, 45, 90, 100, 40, 20],
    feel: 'Steady sets that build to a hard finish',
  },
  functional: {
    category: 'strength',
    plan: 'Move around the turf in stations: swing, carry, push and climb. Partners and small groups keep it moving.',
    effort: [25, 45, 70, 74, 50, 76, 80, 52, 80, 84, 55, 86, 40, 20],
    feel: 'Three solid blocks with a breather between them',
  },
  yoga: {
    category: 'recovery',
    plan: 'Start on the mat, flow through standing poses, then come back down for a long, quiet rest at the end.',
    effort: [12, 18, 28, 38, 46, 52, 56, 52, 46, 38, 30, 20, 12, 8],
    feel: 'A slow rise and a slow fall',
  },
  mobility: {
    category: 'recovery',
    plan: 'Work joint by joint through hips, back and shoulders with controlled stretches. No flexibility needed to begin.',
    effort: [12, 22, 30, 22, 32, 24, 34, 26, 34, 26, 32, 24, 16, 10],
    feel: 'Low and even all the way through',
  },
}

/** By slot id. A slot that is not listed takes its class's usual level. */
const slotLevels: Record<string, Level> = {
  'sat-1100-hiit': 'Beginner',
  'sun-1930-hiit': 'Advanced',
  'wed-1800-hiit': 'Advanced',
  'sun-0700-cycling': 'Beginner',
  'wed-0700-cycling': 'Advanced',
  'wed-1930-yoga': 'Intermediate',
  'mon-0700-strength': 'Advanced',
  'tue-1900-strength': 'Beginner',
  'sun-1800-functional': 'Beginner',
  'thu-0700-functional': 'Advanced',
}

const usual: Record<ClassTypeId, Level> = {
  hiit: 'Intermediate',
  cycling: 'Intermediate',
  strength: 'Intermediate',
  functional: 'Intermediate',
  yoga: 'Beginner',
  mobility: 'Beginner',
}

export const levelOf = (slot: Slot): Level => slotLevels[slot.id] ?? usual[slot.type]
export const categoryOf = (slot: Slot) => guide[slot.type].category

/** "Beginner to Advanced", read off the timetable. */
export function levelRange(type: ClassTypeId) {
  const found = levels.filter((level) => slots.some((s) => s.type === type && levelOf(s) === level))
  return found.length > 1 ? `${found[0]} to ${found[found.length - 1].toLowerCase()}` : (found[0] ?? usual[type])
}

/** How a class is painted in the timetable: a colour per category, from the brand's three. */
export const PAINT: Record<CategoryId, { box: string; text: string }> = {
  cardio: { box: 'bg-flame', text: 'text-ink' },
  strength: { box: 'bg-paper', text: 'text-ink' },
  recovery: { box: 'bg-ink shadow-[inset_0_0_0_2px_#ffffff]', text: 'text-paper' },
}

export type Board = {
  matching: Slot[]
  open: Slot | null
  onToggle: (slot: Slot, element: HTMLElement) => void
  onMoveTo: (slot: Slot) => void
  onClose: () => void
}
