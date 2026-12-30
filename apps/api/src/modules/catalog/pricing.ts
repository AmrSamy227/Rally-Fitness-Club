import type { DiscountType, PlanType, PromotionScope } from '@prisma/client'

/** Exact integer-piaster arithmetic avoids floating-point rounding drift in EGP calculations. */
export function egpToPiasters(value: string | number | { toString(): string }): bigint {
  const str = typeof value === 'string' ? value.trim() : value.toString().trim()
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(str)
  if (!match) {
    throw new Error(`Invalid EGP decimal amount: ${str}`)
  }
  const sign = match[1] === '-' ? -1n : 1n
  const whole = BigInt(match[2]!)
  const fracRaw = (match[3] ?? '').padEnd(2, '0')
  return sign * (whole * 100n + BigInt(fracRaw))
}

export function piastersToEgp(piasters: bigint): string {
  const neg = piasters < 0n
  const abs = neg ? -piasters : piasters
  const whole = abs / 100n
  const frac = (abs % 100n).toString().padStart(2, '0')
  return `${neg ? '-' : ''}${whole}.${frac}`
}

export type PromotionLike = {
  code: string
  scope: PromotionScope
  discountType: DiscountType
  discountValue: { toString(): string }
  minPurchaseEgp: { toString(): string } | null
  maxDiscountEgp: { toString(): string } | null
  applicablePlanTypes: PlanType[]
  applicablePlanCodes: string[]
  maxRedemptions: number | null
  redemptionsCount: number
  startsAt: Date
  endsAt: Date
  isActive: boolean
}

export type PromotionEvaluation =
  | {
      valid: true
      discountPiasters: bigint
      bonusDays: number
      finalPiasters: bigint
    }
  | {
      valid: false
      reason: string
    }

export function evaluatePromotionForPlan(params: {
  promotion: PromotionLike
  planCode: string
  planType: PlanType
  baseAmountPiasters: bigint
  now?: Date
}): PromotionEvaluation {
  const { promotion, planCode, planType, baseAmountPiasters } = params
  const now = params.now ?? new Date()

  if (!promotion.isActive) {
    return { valid: false, reason: 'This promotion is currently inactive.' }
  }
  if (now < promotion.startsAt || now > promotion.endsAt) {
    return { valid: false, reason: 'This promotion is outside its valid date window.' }
  }
  if (promotion.scope !== 'MEMBERSHIP' && promotion.scope !== 'ALL') {
    return { valid: false, reason: 'This promotion does not apply to memberships or access passes.' }
  }
  if (promotion.maxRedemptions !== null && promotion.redemptionsCount >= promotion.maxRedemptions) {
    return { valid: false, reason: 'This promotion has reached its redemption limit.' }
  }
  if (!promotion.applicablePlanTypes.includes(planType)) {
    return {
      valid: false,
      reason: `Promotion ${promotion.code} does not apply to ${planType} products.`,
    }
  }
  if (
    promotion.applicablePlanCodes.length > 0 &&
    !promotion.applicablePlanCodes.includes(planCode)
  ) {
    return {
      valid: false,
      reason: `Promotion ${promotion.code} is not eligible for plan "${planCode}".`,
    }
  }
  if (promotion.discountType === 'BONUS_MONTHS' && planType !== 'TIME_BASED') {
    return {
      valid: false,
      reason: 'BONUS_MONTHS promotions are not compatible with weekly, daily, or visit-based products.',
    }
  }
  if (promotion.minPurchaseEgp !== null) {
    const minPiasters = egpToPiasters(promotion.minPurchaseEgp)
    if (baseAmountPiasters < minPiasters) {
      return {
        valid: false,
        reason: `Minimum purchase of EGP ${piastersToEgp(minPiasters)} is required.`,
      }
    }
  }

  let discountPiasters = 0n
  let bonusDays = 0

  if (promotion.discountType === 'PERCENT') {
    const pctHundredths = egpToPiasters(promotion.discountValue) // e.g., 20.00 -> 2000n
    discountPiasters = (baseAmountPiasters * pctHundredths) / 10_000n
  } else if (promotion.discountType === 'FIXED_EGP') {
    discountPiasters = egpToPiasters(promotion.discountValue)
  } else if (promotion.discountType === 'BONUS_MONTHS') {
    const monthsHundredths = egpToPiasters(promotion.discountValue)
    bonusDays = Math.round((Number(monthsHundredths) / 100) * 30)
  }

  if (promotion.maxDiscountEgp !== null) {
    const capPiasters = egpToPiasters(promotion.maxDiscountEgp)
    if (discountPiasters > capPiasters) discountPiasters = capPiasters
  }
  if (discountPiasters > baseAmountPiasters) {
    discountPiasters = baseAmountPiasters
  }

  return {
    valid: true,
    discountPiasters,
    bonusDays,
    finalPiasters: baseAmountPiasters - discountPiasters,
  }
}

export function getCairoBusinessDayEndUtc(reference: Date): Date {
  // Africa/Cairo is UTC+2 standard (UTC+3 DST in summer). Use Intl to resolve local date reliably.
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(fmt.formatToParts(reference).map((p) => [p.type, p.value]))
  const localAsUtcMs = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour === '24' ? '00' : parts.hour),
    Number(parts.minute),
    Number(parts.second),
  )
  const offsetMs = localAsUtcMs - reference.getTime()
  const localEndOfDayAsUtcMs = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    23,
    59,
    59,
    999,
  )
  return new Date(localEndOfDayAsUtcMs - offsetMs)
}
