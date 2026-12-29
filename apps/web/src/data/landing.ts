export type Term = 1 | 3 | 12

export const terms: { months: Term; label: string }[] = [
  { months: 1, label: '1 month' },
  { months: 3, label: '3 months' },
  { months: 12, label: '12 months' },
]

export type Plan = {
  id: string
  name: string
  line: string
  suggested?: boolean
  total: Record<Term, number>
}

export const plans: Plan[] = [
  { id: 'pace', name: 'Pace', line: 'Train on your own terms.', total: { 1: 900, 3: 2400, 12: 7800 } },
  {
    id: 'stride',
    name: 'Stride',
    line: 'The gym floor and every class.',
    suggested: true,
    total: { 1: 1400, 3: 3750, 12: 12600 },
  },
  { id: 'sprint', name: 'Sprint', line: 'A trainer beside you each week.', total: { 1: 2400, 3: 6600, 12: 22800 } },
]

export const egp = (amount: number) => `EGP ${amount.toLocaleString('en-US')}`

export function priceOf(plan: Plan, term: Term) {
  const total = plan.total[term]
  const saving = plan.total[1] * term - total
  return {
    monthly: Math.round(total / term),
    paid: `${egp(total)} for ${terms.find((t) => t.months === term)?.label ?? `${term} months`}`,
    note: saving > 0 ? `${egp(saving)} less than monthly` : 'Paid month by month',
  }
}

export const landingFeatures: { label: string; values: (string | boolean)[] }[] = [
  { label: 'Gym access', values: [true, true, true] },
  { label: 'First fitness assessment', values: [true, true, true] },
  { label: 'Group classes', values: ['4 a month', 'Unlimited', 'Unlimited'] },
  { label: 'Personal training', values: [false, '1 a month', '4 a month'] },
  { label: 'InBody assessment', values: ['Start and end', 'Monthly', 'Every 2 weeks'] },
  { label: 'Guest passes', values: [false, '2 a month', '4 a month'] },
]

export type TrainerCard = {
  id: string
  first: string
  last: string
  focus: string
  intro: string
  goodFor: string
  leads: string
  cutout: string
}

export const trainers: TrainerCard[] = [
  {
    id: 'salma',
    first: 'Salma',
    last: 'Nabil',
    focus: 'HIIT & conditioning',
    intro: 'Loud, quick and impossible to coast around. Salma scales every round, so your first class and your fiftieth both feel like work.',
    goodFor: 'Getting fitter when time is short',
    leads: 'HIIT',
    cutout: '/images/trainers/salma.webp',
  },
  {
    id: 'karim',
    first: 'Karim',
    last: 'Fouad',
    focus: 'Cycling & endurance',
    intro: 'Karim builds rides like playlists: settle in, climb, let go. He teaches you to pace yourself before asking you to sprint.',
    goodFor: 'Building stamina that lasts',
    leads: 'Indoor Cycling',
    cutout: '/images/trainers/karim.webp',
  },
  {
    id: 'omar',
    first: 'Omar',
    last: 'Adel',
    focus: 'Strength training',
    intro: 'Patient with beginners, picky about form. Omar starts with how you move, then adds weight one honest step at a time.',
    goodFor: 'Your first barbell, or a heavier one',
    leads: 'Strength & Conditioning',
    cutout: '/images/trainers/omar.webp',
  },
  {
    id: 'nour',
    first: 'Nour',
    last: 'Hassan',
    focus: 'Yoga & mobility',
    intro: 'The calm one. Nour helps stiff desk backs and tired lifters find range they forgot they had, without pressure to be bendy.',
    goodFor: 'Moving freely and recovering well',
    leads: 'Yoga, Mobility',
    cutout: '/images/trainers/nour.webp',
  },
  {
    id: 'youssef',
    first: 'Youssef',
    last: 'Samir',
    focus: 'Functional & personal training',
    intro: 'Few words, clear plans. Youssef trains you to carry, push and climb, then checks in to see that you actually did it.',
    goodFor: 'One-to-one coaching with a clear goal',
    leads: 'Functional Training',
    cutout: '/images/trainers/youssef.webp',
  },
]

export const facilityHighlights = [
  { id: 'strength', name: 'Strength Floor', text: 'Olympic racks, calibrated plates, dumbbell walls, and lifting platforms built for honest progression.' },
  { id: 'functional', name: 'Functional Turf', text: 'Sleds, kettlebells, rigs, and open space for conditioning rounds and team energy.' },
  { id: 'cycling', name: 'Cycling Studio', text: 'Dedicated dark room with performance bikes, tuned acoustics, and paced climb sessions.' },
  { id: 'studio', name: 'Mind & Mobility Studio', text: 'Quiet timber-floored studio for yoga, breathwork, and joint recovery work.' },
]

export const classHighlights = [
  { id: 'hiit', name: 'HIIT', duration: '45 min', coach: 'Salma', line: 'Short, hard efforts with proper rests.' },
  { id: 'cycling', name: 'Indoor Cycling', duration: '45 min', coach: 'Karim', line: 'Climbs and sprints led by rhythm.' },
  { id: 'strength', name: 'Strength & Conditioning', duration: '60 min', coach: 'Omar', line: 'Barbells first, then a finisher.' },
  { id: 'yoga', name: 'Yoga & Mobility', duration: '60 min', coach: 'Nour', line: 'Flow, range, and nervous-system reset.' },
  { id: 'functional', name: 'Functional Training', duration: '60 min', coach: 'Youssef', line: 'Push, pull, carry, and move together.' },
]

export const storyHighlights = [
  {
    name: 'Mona K. (Demo)',
    goal: 'First 5K & steady routine',
    quote: 'I came for one cycling class and stayed because people actually noticed when I showed up.',
  },
  {
    name: 'Tarek M. (Demo)',
    goal: 'Strength & back mobility',
    quote: 'Omar fixed my squat before he let me add weight. Six months later I train four mornings a week.',
  },
  {
    name: 'Lina S. (Demo)',
    goal: 'Consistency after work',
    quote: 'No intimidation, no ego. Just good coaching, clean floors, and a class that finishes on time.',
  },
]
