/**
 * DEMONSTRATION offers and promo codes.
 * Prices, discounts, and countdown windows are placeholders until the club's real offers are set.
 */
export type OfferCategory = 'all' | 'new-member' | 'bundle' | 'seasonal' | 'student'

export type Offer = {
  id: string
  category: Exclude<OfferCategory, 'all'>
  title: string
  badge: string
  summary: string
  terms: string
  code: string
  /** Plan id from data/plans.ts that this offer applies to best. */
  planId: 'pace' | 'stride' | 'sprint'
  discountLabel: string
  spotsLeft: number
  /** Hours from initial load for the demo countdown. */
  expiresInHours: number
  featured?: boolean
}

export const offerCategories: { id: OfferCategory; label: string }[] = [
  { id: 'all', label: 'All offers' },
  { id: 'new-member', label: 'New members' },
  { id: 'bundle', label: 'Bundles' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'student', label: 'Students' },
]

export const offers: Offer[] = [
  {
    id: 'three-plus-one',
    category: 'bundle',
    title: '3 Months + 1 Free',
    badge: 'Most popular',
    summary: 'Join on Stride or Sprint for 3 months and get your 4th month on the club, plus a baseline InBody scan.',
    terms: 'Demo offer · New and returning members · Valid on 3-month terms.',
    code: 'RALLY3PLUS1',
    planId: 'stride',
    discountLabel: '1 month free',
    spotsLeft: 14,
    expiresInHours: 96,
    featured: true,
  },
  {
    id: 'new-member-start',
    category: 'new-member',
    title: 'New Member Offer',
    badge: 'First visit',
    summary: '20% off your first month on any plan, including a 1-on-1 fitness assessment and starter workout program.',
    terms: 'Demo offer · First-time RALLY members only.',
    code: 'RALLYSTART',
    planId: 'pace',
    discountLabel: '20% off month 1',
    spotsLeft: 25,
    expiresInHours: 72,
  },
  {
    id: 'student-discount',
    category: 'student',
    title: 'Student Discount',
    badge: 'University ID',
    summary: 'Dedicated off-peak and full-access student rates with free initial InBody check and locker access.',
    terms: 'Demo offer · Valid university or school ID required at check-in.',
    code: 'STUDENT20',
    planId: 'pace',
    discountLabel: '20% off monthly',
    spotsLeft: 30,
    expiresInHours: 168,
  },
  {
    id: 'couple-membership',
    category: 'bundle',
    title: 'Couple Membership',
    badge: 'Train in two',
    summary: 'Sign up together on Stride and save 15% per person with shared guest passes and priority class booking.',
    terms: 'Demo offer · Two linked memberships at the same home branch.',
    code: 'RALLYDUO',
    planId: 'stride',
    discountLabel: '15% off each',
    spotsLeft: 8,
    expiresInHours: 64,
  },
  {
    id: 'friends-family',
    category: 'bundle',
    title: 'Friends & Family Bundle',
    badge: 'Group of 3+',
    summary: 'Bring two or more friends or family members and unlock group pricing plus bonus personal training discounts.',
    terms: 'Demo offer · Minimum 3 members joining together.',
    code: 'SQUAD25',
    planId: 'stride',
    discountLabel: '25% group save',
    spotsLeft: 6,
    expiresInHours: 48,
  },
  {
    id: 'annual-offer',
    category: 'bundle',
    title: 'Annual Membership Offer',
    badge: 'Best yearly value',
    summary: 'Lock in 12 months on Sprint with multi-branch access, Sauna & Jacuzzi, and 2 months effectively free.',
    terms: 'Demo offer · 12-month commitment · Includes 30-day freeze.',
    code: 'ANNUALPRO',
    planId: 'sprint',
    discountLabel: '2 months free',
    spotsLeft: 10,
    expiresInHours: 120,
  },
  {
    id: 'summer-transformation',
    category: 'seasonal',
    title: 'Summer Transformation Program',
    badge: '8-week block',
    summary: 'Structured 8-week training + bi-weekly InBody tracking and a starter nutrition consultation.',
    terms: 'Demo offer · Limited seasonal cohort.',
    code: 'SUMMER8W',
    planId: 'sprint',
    discountLabel: 'Free InBody + consult',
    spotsLeft: 9,
    expiresInHours: 54,
  },
  {
    id: 'bring-a-friend',
    category: 'new-member',
    title: 'Bring a Friend',
    badge: 'Member referral',
    summary: 'Existing members who bring a friend get 2 bonus guest passes and EGP 300 credit when their friend joins.',
    terms: 'Demo offer · Applied after friend’s first paid month.',
    code: 'BRING1',
    planId: 'stride',
    discountLabel: '2 guest passes',
    spotsLeft: 40,
    expiresInHours: 240,
  },
  {
    id: 'black-friday',
    category: 'seasonal',
    title: 'Black Friday Membership Deals',
    badge: 'Flash drop',
    summary: 'Up to 30% off annual plans plus complimentary locker upgrade for the first 20 sign-ups.',
    terms: 'Demo offer · Seasonal flash window.',
    code: 'BLACKRALLY',
    planId: 'sprint',
    discountLabel: 'Up to 30% off',
    spotsLeft: 5,
    expiresInHours: 36,
  },
  {
    id: 'merch-bundle',
    category: 'bundle',
    title: 'Merch + Membership Bundle',
    badge: 'Gear included',
    summary: 'Start on Stride (3+ months) and receive a RALLY oversized tee, shaker bottle, and gym towel.',
    terms: 'Demo offer · Merch kit collected at your home branch.',
    code: 'KITUP',
    planId: 'stride',
    discountLabel: 'Starter kit included',
    spotsLeft: 12,
    expiresInHours: 84,
  },
]
