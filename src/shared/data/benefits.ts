/** DEMONSTRATION benefits, quantities and add-on prices. Replace with the club's real terms. */
import { links } from '../site/links'
import type { AmenityId } from './branches'

export type Benefit = {
  id: string
  label: string
  /** What it is, in a sentence or two. */
  text: string
  /** Pace, Stride, Sprint: the order of `plans`. */
  values: [string | boolean, string | boolean, string | boolean]
  /** Only at branches with this. */
  needs?: AmenityId
  link?: { label: string; href: string }
}

export type BenefitGroup = { id: string; name: string; benefits: Benefit[] }

export const benefitGroups: BenefitGroup[] = [
  {
    id: 'visit',
    name: 'Every visit',
    benefits: [
      {
        id: 'gym',
        label: 'Gym access',
        text: 'The strength floor, cardio deck and training spaces at your branch.',
        values: [true, true, true],
        link: { label: 'See the facilities', href: links.facilities },
      },
      {
        id: 'card',
        label: 'Membership card',
        text: 'Your name, photo and member number on one card. Use it to check in and out.',
        values: [true, true, true],
      },
      {
        id: 'locker',
        label: 'Personal locker',
        text: 'A locker that stays yours for as long as your membership runs. The type of lock depends on the branch.',
        values: [true, true, true],
      },
      {
        id: 'classes',
        label: 'Group classes',
        text: 'HIIT, cycling, yoga, strength, mobility and functional training. The mix depends on the rooms at your branch.',
        values: ['4 a month', 'Unlimited', 'Unlimited'],
        link: { label: 'See the week', href: links.classes },
      },
      {
        id: 'towels',
        label: 'Towel service',
        text: 'A clean towel while you train, or a fresh one for the floor and the shower every day.',
        values: [false, 'To train with', 'Every day'],
      },
    ],
  },
  {
    id: 'progress',
    name: 'Your progress',
    benefits: [
      {
        id: 'assessment',
        label: 'First session with a trainer',
        text: 'A free fitness assessment before you begin: how you move, what you want, where to start.',
        values: [true, true, true],
      },
      {
        id: 'program',
        label: 'Workout program',
        text: 'A written plan to follow on your own, built from your first assessment.',
        values: ['To start', 'Every 3 months', 'Every month'],
      },
      {
        id: 'inbody',
        label: 'InBody assessment',
        text: 'A reading of muscle, fat and water, repeated so you can follow the change. For guidance, not a medical test.',
        values: ['Start and end', 'Monthly', 'Every 2 weeks'],
        needs: 'inbody',
      },
      {
        id: 'personal-training',
        label: 'Personal training',
        text: 'One-to-one sessions built around your goal.',
        values: [false, '1 a month', '4 a month'],
        link: { label: 'Meet the trainers', href: links.trainers },
      },
      {
        id: 'training-discount',
        label: 'Personal training discount',
        text: 'Pay less for sessions beyond the ones in your plan. The rate is still to be set.',
        values: [false, true, true],
      },
      {
        id: 'nutrition',
        label: 'Nutrition consultation',
        text: 'Time with a nutrition coach to talk through how you eat and what would help.',
        values: [false, 'Discount', '1 session'],
      },
    ],
  },
  {
    id: 'recover',
    name: 'Recovery & rewards',
    benefits: [
      {
        id: 'sauna',
        label: 'Sauna & Jacuzzi',
        text: 'Heat and water after training, at branches that have them.',
        values: [false, '2 a month', true],
        needs: 'sauna',
      },
      {
        id: 'lounge',
        label: 'Member lounge',
        text: 'Somewhere to sit before or after, with a healthy bar where the branch has room for one.',
        values: [false, true, true],
        needs: 'lounge',
      },
      {
        id: 'birthday',
        label: 'Birthday reward',
        text: 'Something from the club in your birthday month. What it is has not been decided.',
        values: [true, true, true],
      },
      {
        id: 'products',
        label: 'Rally product discount',
        text: 'Money off Rally clothing and kit. Coming later: neither the start date nor the rate is set.',
        values: [false, 'Later', 'Later'],
      },
    ],
  },
  {
    id: 'freedom',
    name: 'Room to move',
    benefits: [
      {
        id: 'branches',
        label: 'Multi-branch access',
        text: 'Train at any Rally branch instead of one home branch. All five are proposed for now.',
        values: [false, false, true],
        link: { label: 'See the branches', href: links.locations },
      },
      {
        id: 'guests',
        label: 'Guest passes',
        text: 'Bring a friend in to train with you.',
        values: [false, '1 a month', '2 a month'],
      },
      {
        id: 'freeze',
        label: 'Membership freeze',
        text: 'Pause when life gets in the way and pick up where you stopped. The longest pause is still to be set.',
        values: [false, true, true],
      },
      {
        id: 'priority',
        label: 'Priority class booking',
        text: 'Reserve your place in a class before booking opens to everyone else.',
        values: [false, false, true],
      },
    ],
  },
]

export const benefits = benefitGroups.flatMap((group) => group.benefits)

export type AddOn = {
  id: string
  name: string
  text: string
  /** DEMO price in Egyptian pounds. */
  price: number
  per: string
  needs?: AmenityId
}

/** Bought on their own, whatever the plan. */
export const addOns: AddOn[] = [
  { id: 'sauna', name: 'Sauna access', text: 'One visit to the sauna and Jacuzzi.', price: 150, per: 'a visit', needs: 'sauna' },
  { id: 'inbody', name: 'InBody session', text: 'One extra reading, explained by a trainer.', price: 200, per: 'a session', needs: 'inbody' },
  { id: 'guest', name: 'Guest pass', text: 'One day in the club for a friend.', price: 120, per: 'a day' },
  { id: 'locker', name: 'Locker upgrade', text: 'A larger locker, kept for you.', price: 180, per: 'a month' },
]

export const addOnNames = (ids: string[] = []) =>
  addOns
    .filter((a) => ids.includes(a.id))
    .map((a) => a.name)
    .join(', ')
