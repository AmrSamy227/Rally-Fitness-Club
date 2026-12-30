/**
 * DEMO COACHING DETAILS for the invented coaches in trainers.ts. Years, bios and
 * session outlines are examples; the photographs are generated. Replace all of it.
 */
import type { TrainerId } from './trainers'

const image = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

export const specialties = [
  { id: 'strength', name: 'Strength' },
  { id: 'conditioning', name: 'Conditioning' },
  { id: 'endurance', name: 'Endurance' },
  { id: 'mobility', name: 'Mobility' },
  { id: 'functional', name: 'Functional' },
  { id: 'beginners', name: 'First-timers' },
] as const

export type SpecialtyId = (typeof specialties)[number]['id']

export type Coaching = {
  specialties: SpecialtyId[]
  /** DEMO figure. */
  years: number
  bio: string[]
  /** What they are good at, in plain words. */
  expertise: string[]
  /** The middle of a first one-to-one session. */
  move: string
  action: { src: string; alt: string; focus: string }
}

export const coaching: Record<TrainerId, Coaching> = {
  salma: {
    specialties: ['conditioning', 'endurance', 'functional'],
    years: 6,
    bio: [
      'Salma plans a session the way a DJ plans a set: a build, a peak, and just enough rest to want the next one. Nobody stands around, and nobody gets left behind.',
      'One to one, she works in short blocks that fit a busy week. You will always know how long is left, and what to do when a round gets too much.',
    ],
    expertise: ['Interval training', 'Scaling every move up or down', 'Bodyweight circuits', 'Short sessions for full weeks'],
    move: 'Four short rounds at your own pace, so Salma can see how you work and how you recover.',
    action: {
      src: image('85a02718-5906-4aad-8862-5f4f32b3578a'),
      alt: 'Salma calling the next round with one arm raised while two members sprint behind her',
      focus: '65% 50%',
    },
  },
  karim: {
    specialties: ['endurance', 'conditioning', 'beginners'],
    years: 9,
    bio: [
      'Karim likes the long way round. He would rather you finish strong than start fast, so his first lesson is always how easy an easy pace should feel.',
      'One to one, he builds stamina in steps: a little further, then a little quicker. The bike is his favourite tool, but the treadmill and the rower get their turn.',
    ],
    expertise: ['Pacing and breathing', 'Building up to a distance', 'Bike set-up and riding form', 'Returning after a long break'],
    move: 'An easy ride with three short climbs, to find the effort you could hold and the one you could not.',
    action: {
      src: image('c68a5699-63f7-4976-af4f-20d7d688b8c7'),
      alt: 'Karim leading a cycling class from the front bike, riders in silhouette behind him',
      focus: '78% 50%',
    },
  },
  omar: {
    specialties: ['strength', 'beginners', 'functional'],
    years: 11,
    bio: [
      'Omar watches your feet before he looks at the bar. Get the set-up right, he says, and the lift mostly looks after itself.',
      'One to one, you repeat a few big lifts until they feel like yours. The weight goes up in small steps, and every step gets written down.',
    ],
    expertise: ['Squat, bench and deadlift', 'Learning to lift from zero', 'Fixing form', 'Simple long-term plans'],
    move: 'A squat, a hinge and a press with a light bar. Omar adjusts your set-up before he adds any weight.',
    action: {
      src: image('350e9df9-9f7a-4ae2-98cf-bcdae8a3e330'),
      alt: 'Omar crouching beside a member and checking his position before a deadlift',
      focus: '60% 50%',
    },
  },
  nour: {
    specialties: ['mobility', 'beginners'],
    years: 7,
    bio: [
      'Nour teaches the part most people skip. Her sessions are slow and quiet, and harder than they look from the doorway.',
      'One to one, she starts with where you feel stuck, then gives you a handful of movements to repeat at home. Small and often beats long and rare.',
    ],
    expertise: ['Hips, back and shoulders', 'Breath and balance', 'Recovery between hard days', 'Yoga for stiff beginners'],
    move: 'A slow head-to-toe check of how your joints move, then three positions to work on together.',
    action: {
      src: image('2ef2179f-1594-4ae7-9197-ed43a83fd229'),
      alt: 'Nour kneeling beside a member who is sitting with her eyes closed on the studio floor',
      focus: '55% 50%',
    },
  },
  youssef: {
    specialties: ['functional', 'strength', 'mobility'],
    years: 14,
    bio: [
      'Youssef does not count reps out loud. He walks beside you, says one useful thing, and lets you get on with it.',
      'One to one is where he does his best work. You agree on a goal, he writes the plan, and each week starts with an honest look at the last one.',
    ],
    expertise: ['Carries, sleds and kettlebells', 'Goal setting and check-ins', 'Strength for daily life', 'Plans you can follow alone'],
    move: 'Push, pull, carry, climb. Four simple tests that show where your plan should begin.',
    action: {
      src: image('3d5939ad-441d-43a6-8a69-44f4e892d4ea'),
      alt: 'Youssef walking beside a member who is carrying two heavy kettlebells',
      focus: '50% 50%',
    },
  },
}

export const specialtyNames = (id: TrainerId) =>
  coaching[id].specialties.map((s) => specialties.find((t) => t.id === s)!.name)
