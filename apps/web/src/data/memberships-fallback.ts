import type { AddonCatalogDto, MembershipPlanDto, PromotionDto } from '@rally/shared'

type BenefitFallback = {
  code: string
  name: string
  groupName: string
  values: [string | boolean, string | boolean, string | boolean]
}

const FALLBACK_BENEFITS: BenefitFallback[] = [
  { code: 'gym', name: 'Gym access', groupName: 'Every visit', values: [true, true, true] },
  { code: 'card', name: 'Membership card', groupName: 'Every visit', values: [true, true, true] },
  { code: 'locker', name: 'Personal locker', groupName: 'Every visit', values: [true, true, true] },
  { code: 'classes', name: 'Group classes', groupName: 'Every visit', values: ['4 a month', 'Unlimited', 'Unlimited'] },
  { code: 'towels', name: 'Towel service', groupName: 'Every visit', values: [false, 'To train with', 'Every day'] },
  { code: 'assessment', name: 'First session with a trainer', groupName: 'Your progress', values: [true, true, true] },
  { code: 'program', name: 'Workout program', groupName: 'Your progress', values: ['To start', 'Every 3 months', 'Every month'] },
  { code: 'inbody', name: 'InBody assessment', groupName: 'Your progress', values: ['Start and end', 'Monthly', 'Every 2 weeks'] },
  { code: 'personal-training', name: 'Personal training', groupName: 'Your progress', values: [false, '1 a month', '4 a month'] },
  { code: 'training-discount', name: 'Personal training discount', groupName: 'Your progress', values: [false, true, true] },
  { code: 'nutrition', name: 'Nutrition consultation', groupName: 'Your progress', values: [false, 'Discount', '1 session'] },
  { code: 'sauna', name: 'Sauna & Jacuzzi', groupName: 'Recovery & rewards', values: [false, '2 a month', true] },
  { code: 'lounge', name: 'Member lounge', groupName: 'Recovery & rewards', values: [false, true, true] },
  { code: 'birthday', name: 'Birthday reward', groupName: 'Recovery & rewards', values: [true, true, true] },
  { code: 'products', name: 'Rally product discount', groupName: 'Recovery & rewards', values: [false, 'Later', 'Later'] },
  { code: 'branches', name: 'Multi-branch access', groupName: 'Room to move', values: [false, false, true] },
  { code: 'guests', name: 'Guest passes', groupName: 'Room to move', values: [false, '1 a month', '2 a month'] },
  { code: 'freeze', name: 'Membership freeze', groupName: 'Room to move', values: [false, true, true] },
  { code: 'priority', name: 'Priority class booking', groupName: 'Room to move', values: [false, false, true] },
]

function buildEnts(idx: 0 | 1 | 2) {
  return FALLBACK_BENEFITS.map((b) => ({
    benefitId: b.code,
    benefitCode: b.code,
    benefitName: b.name,
    groupName: b.groupName,
    isIncluded: b.values[idx] !== false,
    valueLabel: typeof b.values[idx] === 'string' ? b.values[idx] : null,
    quotaPerMonth: null,
    requiresAmenity: null,
  }))
}

export const FALLBACK_PLANS: MembershipPlanDto[] = [
  {
    id: 'pace',
    code: 'pace',
    name: 'Pace',
    tagline: 'Train on your own terms.',
    description: 'Strength floor, cardio deck, starter program, and 4 classes a month.',
    planType: 'TIME_BASED',
    catalogStatus: 'ACTIVE',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'LIMITED',
    autoRenewAllowed: true,
    sameDayReentryAllowed: true,
    allowedBranchIds: [],
    isFeatured: false,
    isPublic: true,
    isActive: true,
    isDemo: true,
    sortOrder: 1,
    terms: [
      { id: 'pace-1m', planId: 'pace', termCode: '1m', label: '1 month', billingPeriod: 'MONTHLY', durationDays: 30, includedVisits: null, priceEgp: '900.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 1 },
      { id: 'pace-3m', planId: 'pace', termCode: '3m', label: '3 months', billingPeriod: 'QUARTERLY', durationDays: 90, includedVisits: null, priceEgp: '2400.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 2 },
      { id: 'pace-12m', planId: 'pace', termCode: '12m', label: '12 months', billingPeriod: 'ANNUAL', durationDays: 365, includedVisits: null, priceEgp: '7800.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 3 },
    ],
    entitlements: buildEnts(0),
  },
  {
    id: 'stride',
    code: 'stride',
    name: 'Stride',
    tagline: 'The gym floor and every class.',
    description: 'Unlimited classes, monthly InBody, 1 PT session a month, and recovery lounge access.',
    planType: 'TIME_BASED',
    catalogStatus: 'ACTIVE',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'UNLIMITED',
    autoRenewAllowed: true,
    sameDayReentryAllowed: true,
    allowedBranchIds: [],
    isFeatured: true,
    isPublic: true,
    isActive: true,
    isDemo: true,
    sortOrder: 2,
    terms: [
      { id: 'stride-1m', planId: 'stride', termCode: '1m', label: '1 month', billingPeriod: 'MONTHLY', durationDays: 30, includedVisits: null, priceEgp: '1400.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 1 },
      { id: 'stride-3m', planId: 'stride', termCode: '3m', label: '3 months', billingPeriod: 'QUARTERLY', durationDays: 90, includedVisits: null, priceEgp: '3750.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 2 },
      { id: 'stride-12m', planId: 'stride', termCode: '12m', label: '12 months', billingPeriod: 'ANNUAL', durationDays: 365, includedVisits: null, priceEgp: '12600.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 3 },
    ],
    entitlements: buildEnts(1),
  },
  {
    id: 'sprint',
    code: 'sprint',
    name: 'Sprint',
    tagline: 'A trainer beside you each week.',
    description: 'Weekly personal training, bi-weekly InBody, multi-branch access, and priority class booking.',
    planType: 'TIME_BASED',
    catalogStatus: 'ACTIVE',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'UNLIMITED',
    autoRenewAllowed: true,
    sameDayReentryAllowed: true,
    allowedBranchIds: [],
    isFeatured: false,
    isPublic: true,
    isActive: true,
    isDemo: true,
    sortOrder: 3,
    terms: [
      { id: 'sprint-1m', planId: 'sprint', termCode: '1m', label: '1 month', billingPeriod: 'MONTHLY', durationDays: 30, includedVisits: null, priceEgp: '2400.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 1 },
      { id: 'sprint-3m', planId: 'sprint', termCode: '3m', label: '3 months', billingPeriod: 'QUARTERLY', durationDays: 90, includedVisits: null, priceEgp: '6600.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 2 },
      { id: 'sprint-12m', planId: 'sprint', termCode: '12m', label: '12 months', billingPeriod: 'ANNUAL', durationDays: 365, includedVisits: null, priceEgp: '22800.00', promoPriceEgp: null, isActive: true, isPublic: true, isDemo: true, sortOrder: 3 },
    ],
    entitlements: buildEnts(2),
  },
]

export const FALLBACK_ADDONS: AddonCatalogDto[] = [
  { id: 'sauna', code: 'sauna', name: 'Sauna access', description: 'One visit to the sauna and Jacuzzi.', priceEgp: '150.00', perLabel: 'a visit', requiresAmenity: 'sauna', isActive: true, isDemo: true, sortOrder: 1 },
  { id: 'inbody', code: 'inbody', name: 'InBody session', description: 'One extra reading, explained by a trainer.', priceEgp: '200.00', perLabel: 'a session', requiresAmenity: 'inbody', isActive: true, isDemo: true, sortOrder: 2 },
  { id: 'guest', code: 'guest', name: 'Guest pass', description: 'One day in the club for a friend.', priceEgp: '120.00', perLabel: 'a day', requiresAmenity: null, isActive: true, isDemo: true, sortOrder: 3 },
  { id: 'locker', code: 'locker', name: 'Locker upgrade', description: 'A larger locker, kept for you.', priceEgp: '180.00', perLabel: 'a month', requiresAmenity: null, isActive: true, isDemo: true, sortOrder: 4 },
]

export const FALLBACK_PROMOTIONS: PromotionDto[] = [
  { id: 'p1', code: 'RALLY3PLUS1', category: 'bundle', title: '3 Months + 1 Free', badge: 'Most popular', summary: 'Join on Stride or Sprint for 3 months and get your 4th month on the club, plus a baseline InBody scan.', terms: 'Demo offer · Valid on 3-month terms.', discountLabel: '1 month free', scope: 'MEMBERSHIP', discountType: 'BONUS_MONTHS', discountValue: '1.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['stride', 'sprint'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p2', code: 'RALLYSTART', category: 'new-member', title: 'New Member Offer', badge: 'First visit', summary: '20% off your first month on any plan, including a 1-on-1 fitness assessment and starter workout program.', terms: 'Demo offer · First-time RALLY members only.', discountLabel: '20% off month 1', scope: 'MEMBERSHIP', discountType: 'PERCENT', discountValue: '20.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: [], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p3', code: 'STUDENT20', category: 'student', title: 'Student Discount', badge: 'University ID', summary: 'Dedicated off-peak and full-access student rates with free initial InBody check and locker access.', terms: 'Demo offer · Valid university ID required.', discountLabel: '20% off monthly', scope: 'MEMBERSHIP', discountType: 'PERCENT', discountValue: '20.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: [], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p4', code: 'RALLYDUO', category: 'bundle', title: 'Couple Membership', badge: 'Train in two', summary: 'Sign up together on Stride and save 15% per person with shared guest passes and priority class booking.', terms: 'Demo offer · Two linked memberships.', discountLabel: '15% off each', scope: 'MEMBERSHIP', discountType: 'PERCENT', discountValue: '15.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['stride'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p5', code: 'SQUAD25', category: 'bundle', title: 'Friends & Family Bundle', badge: 'Group of 3+', summary: 'Bring two or more friends or family members and unlock group pricing plus bonus PT discounts.', terms: 'Demo offer · Minimum 3 members joining together.', discountLabel: '25% group save', scope: 'MEMBERSHIP', discountType: 'PERCENT', discountValue: '25.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['stride'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p6', code: 'ANNUALPRO', category: 'bundle', title: 'Annual Membership Offer', badge: 'Best yearly value', summary: 'Lock in 12 months on Sprint with multi-branch access, Sauna & Jacuzzi, and 2 months free.', terms: 'Demo offer · 12-month commitment.', discountLabel: '2 months free', scope: 'MEMBERSHIP', discountType: 'BONUS_MONTHS', discountValue: '2.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['sprint'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p7', code: 'SUMMER8W', category: 'seasonal', title: 'Summer Transformation Program', badge: '8-week block', summary: 'Structured 8-week training + bi-weekly InBody tracking and a starter nutrition consultation.', terms: 'Demo offer · Limited seasonal cohort.', discountLabel: 'Free InBody + consult', scope: 'MEMBERSHIP', discountType: 'FIXED_EGP', discountValue: '0.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['sprint'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p8', code: 'BRING1', category: 'new-member', title: 'Bring a Friend', badge: 'Member referral', summary: 'Existing members who bring a friend get 2 bonus guest passes and EGP 300 credit.', terms: 'Demo offer · Applied after first paid month.', discountLabel: '2 guest passes', scope: 'MEMBERSHIP', discountType: 'FIXED_EGP', discountValue: '300.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['stride'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p9', code: 'BLACKRALLY', category: 'seasonal', title: 'Black Friday Membership Deals', badge: 'Flash drop', summary: 'Up to 30% off annual plans plus complimentary locker upgrade.', terms: 'Demo offer · Seasonal flash window.', discountLabel: 'Up to 30% off', scope: 'MEMBERSHIP', discountType: 'PERCENT', discountValue: '30.00', minPurchaseEgp: null, maxDiscountEgp: null, applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['sprint'], maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
  { id: 'p10', code: 'KITUP', category: 'bundle', title: 'Merch + Membership Bundle', badge: 'Gear included', summary: 'Start on Stride (3+ months) and receive a RALLY oversized tee, shaker bottle, and gym towel.', terms: 'Demo offer · Collected at your home branch.', discountLabel: 'Starter kit included', scope: 'MEMBERSHIP', discountType: 'FIXED_EGP', discountValue: '0.00', applicablePlanTypes: ['TIME_BASED'], applicablePlanCodes: ['stride'], minPurchaseEgp: null, maxDiscountEgp: null, maxRedemptions: null, redemptionsCount: 0, startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2028-12-31T23:59:59.000Z', isActive: true, isDemo: true },
]
