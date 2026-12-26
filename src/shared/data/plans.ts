/** DEMONSTRATION plans and prices, in Egyptian pounds. Replace with the club's real ones. */
import { benefits } from './benefits'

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
  /** Total paid for each term. */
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

/** The short list, for the landing page. The full one is `benefitGroups` in benefits.ts. */
export const features: { label: string; values: (string | boolean)[] }[] = [
  'gym',
  'assessment',
  'classes',
  'personal-training',
  'inbody',
  'guests',
].map((id) => benefits.find((b) => b.id === id)!)

export const egp = (amount: number) => `EGP ${amount.toLocaleString('en-US')}`
export const termLabel = (term: Term) => terms.find((t) => t.months === term)!.label

/** Everything the page says about a price, worked out from the total. */
export function priceOf(plan: Plan, term: Term) {
  const total = plan.total[term]
  const saving = plan.total[1] * term - total
  return {
    monthly: Math.round(total / term),
    paid: `${egp(total)} for ${termLabel(term)}`,
    note: saving > 0 ? `${egp(saving)} less than monthly` : 'Paid month by month',
  }
}
