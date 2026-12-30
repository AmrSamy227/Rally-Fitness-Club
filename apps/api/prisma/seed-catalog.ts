import type {
  ActivationPolicy,
  BillingPeriod,
  CatalogStatus,
  ClassEligibilityMode,
  DailyValidityMode,
  DiscountType,
  PlanType,
  PrismaClient,
} from '@prisma/client'

type BenefitSeed = {
  code: string
  name: string
  groupName: string
  description: string
  requiresAmenity: string | null
  values: [string | boolean, string | boolean, string | boolean] // Pace, Stride, Sprint
  sortOrder: number
}

const CANONICAL_BENEFITS: BenefitSeed[] = [
  // Every visit
  { code: 'gym', name: 'Gym access', groupName: 'Every visit', description: 'The strength floor, cardio deck and training spaces at your branch.', requiresAmenity: null, values: [true, true, true], sortOrder: 1 },
  { code: 'card', name: 'Membership card', groupName: 'Every visit', description: 'Your name, photo and member number on one card. Use it to check in and out.', requiresAmenity: null, values: [true, true, true], sortOrder: 2 },
  { code: 'locker', name: 'Personal locker', groupName: 'Every visit', description: 'A locker that stays yours for as long as your membership runs. The type of lock depends on the branch.', requiresAmenity: null, values: [true, true, true], sortOrder: 3 },
  { code: 'classes', name: 'Group classes', groupName: 'Every visit', description: 'HIIT, cycling, yoga, strength, mobility and functional training. The mix depends on the rooms at your branch.', requiresAmenity: null, values: ['4 a month', 'Unlimited', 'Unlimited'], sortOrder: 4 },
  { code: 'towels', name: 'Towel service', groupName: 'Every visit', description: 'A clean towel while you train, or a fresh one for the floor and the shower every day.', requiresAmenity: null, values: [false, 'To train with', 'Every day'], sortOrder: 5 },
  // Your progress
  { code: 'assessment', name: 'First session with a trainer', groupName: 'Your progress', description: 'A free fitness assessment before you begin: how you move, what you want, where to start.', requiresAmenity: null, values: [true, true, true], sortOrder: 6 },
  { code: 'program', name: 'Workout program', groupName: 'Your progress', description: 'A written plan to follow on your own, built from your first assessment.', requiresAmenity: null, values: ['To start', 'Every 3 months', 'Every month'], sortOrder: 7 },
  { code: 'inbody', name: 'InBody assessment', groupName: 'Your progress', description: 'A reading of muscle, fat and water, repeated so you can follow the change. For guidance, not a medical test.', requiresAmenity: 'inbody', values: ['Start and end', 'Monthly', 'Every 2 weeks'], sortOrder: 8 },
  { code: 'personal-training', name: 'Personal training', groupName: 'Your progress', description: 'One-to-one sessions built around your goal.', requiresAmenity: null, values: [false, '1 a month', '4 a month'], sortOrder: 9 },
  { code: 'training-discount', name: 'Personal training discount', groupName: 'Your progress', description: 'Pay less for sessions beyond the ones in your plan. The rate is still to be set.', requiresAmenity: null, values: [false, true, true], sortOrder: 10 },
  { code: 'nutrition', name: 'Nutrition consultation', groupName: 'Your progress', description: 'Time with a nutrition coach to talk through how you eat and what would help.', requiresAmenity: null, values: [false, 'Discount', '1 session'], sortOrder: 11 },
  // Recovery & rewards
  { code: 'sauna', name: 'Sauna & Jacuzzi', groupName: 'Recovery & rewards', description: 'Heat and water after training, at branches that have them.', requiresAmenity: 'sauna', values: [false, '2 a month', true], sortOrder: 12 },
  { code: 'lounge', name: 'Member lounge', groupName: 'Recovery & rewards', description: 'Somewhere to sit before or after, with a healthy bar where the branch has room for one.', requiresAmenity: 'lounge', values: [false, true, true], sortOrder: 13 },
  { code: 'birthday', name: 'Birthday reward', groupName: 'Recovery & rewards', description: 'Something from the club in your birthday month. What it is has not been decided.', requiresAmenity: null, values: [true, true, true], sortOrder: 14 },
  { code: 'products', name: 'Rally product discount', groupName: 'Recovery & rewards', description: 'Money off Rally clothing and kit. Coming later: neither the start date nor the rate is set.', requiresAmenity: null, values: [false, 'Later', 'Later'], sortOrder: 15 },
  // Room to move
  { code: 'branches', name: 'Multi-branch access', groupName: 'Room to move', description: 'Train at any Rally branch instead of one home branch. All five are proposed for now.', requiresAmenity: null, values: [false, false, true], sortOrder: 16 },
  { code: 'guests', name: 'Guest passes', groupName: 'Room to move', description: 'Bring a friend in to train with you.', requiresAmenity: null, values: [false, '1 a month', '2 a month'], sortOrder: 17 },
  { code: 'freeze', name: 'Membership freeze', groupName: 'Room to move', description: 'Pause when life gets in the way and pick up where you stopped. The longest pause is still to be set.', requiresAmenity: null, values: [false, true, true], sortOrder: 18 },
  { code: 'priority', name: 'Priority class booking', groupName: 'Room to move', description: 'Reserve your place in a class before booking opens to everyone else.', requiresAmenity: null, values: [false, false, true], sortOrder: 19 },
]

type PlanTermSeed = {
  termCode: string
  label: string
  billingPeriod: BillingPeriod
  durationDays: number | null
  includedVisits: number | null
  priceEgp: string | null
  isActive: boolean
  isPublic: boolean
  isDemo: boolean
  sortOrder: number
}

type PlanSeed = {
  code: string
  name: string
  tagline: string
  description: string
  planType: PlanType
  catalogStatus: CatalogStatus
  dailyValidityMode: DailyValidityMode | null
  activationPolicy: ActivationPolicy
  classEligibilityMode: ClassEligibilityMode
  autoRenewAllowed: boolean
  sameDayReentryAllowed: boolean
  isFeatured: boolean
  isPublic: boolean
  isActive: boolean
  isDemo: boolean
  sortOrder: number
  terms: PlanTermSeed[]
}

/** Exact canonical RALLY plans (Pace, Stride, Sprint) + DRAFT unpriced access-product templates */
const PLAN_SEEDS: PlanSeed[] = [
  {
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
    isFeatured: false,
    isPublic: true,
    isActive: true,
    isDemo: true,
    sortOrder: 1,
    terms: [
      { termCode: '1m', label: '1 month', billingPeriod: 'MONTHLY', durationDays: 30, includedVisits: null, priceEgp: '900.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 1 },
      { termCode: '3m', label: '3 months', billingPeriod: 'QUARTERLY', durationDays: 90, includedVisits: null, priceEgp: '2400.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 2 },
      { termCode: '12m', label: '12 months', billingPeriod: 'ANNUAL', durationDays: 365, includedVisits: null, priceEgp: '7800.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 3 },
    ],
  },
  {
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
    isFeatured: true,
    isPublic: true,
    isActive: true,
    isDemo: true,
    sortOrder: 2,
    terms: [
      { termCode: '1m', label: '1 month', billingPeriod: 'MONTHLY', durationDays: 30, includedVisits: null, priceEgp: '1400.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 1 },
      { termCode: '3m', label: '3 months', billingPeriod: 'QUARTERLY', durationDays: 90, includedVisits: null, priceEgp: '3750.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 2 },
      { termCode: '12m', label: '12 months', billingPeriod: 'ANNUAL', durationDays: 365, includedVisits: null, priceEgp: '12600.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 3 },
    ],
  },
  {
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
    isFeatured: false,
    isPublic: true,
    isActive: true,
    isDemo: true,
    sortOrder: 3,
    terms: [
      { termCode: '1m', label: '1 month', billingPeriod: 'MONTHLY', durationDays: 30, includedVisits: null, priceEgp: '2400.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 1 },
      { termCode: '3m', label: '3 months', billingPeriod: 'QUARTERLY', durationDays: 90, includedVisits: null, priceEgp: '6600.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 2 },
      { termCode: '12m', label: '12 months', billingPeriod: 'ANNUAL', durationDays: 365, includedVisits: null, priceEgp: '22800.00', isActive: true, isPublic: true, isDemo: true, sortOrder: 3 },
    ],
  },
  // --- New Flexible Access Product Templates (DRAFT / Inactive / Unpriced until Admin approves) ---
  {
    code: 'weekly-pass',
    name: 'Weekly Access Pass',
    tagline: 'Short-term 7-day gym access.',
    description: 'Configurable short-term access pass. Draft template awaiting commercial pricing and approval.',
    planType: 'WEEKLY_PASS',
    catalogStatus: 'DRAFT',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'NONE',
    autoRenewAllowed: false,
    sameDayReentryAllowed: true,
    isFeatured: false,
    isPublic: false,
    isActive: false,
    isDemo: false,
    sortOrder: 10,
    terms: [
      { termCode: '7d', label: '7 days', billingPeriod: 'CUSTOM', durationDays: 7, includedVisits: null, priceEgp: null, isActive: false, isPublic: false, isDemo: false, sortOrder: 1 },
    ],
  },
  {
    code: 'daily-pass',
    name: 'Daily Pass',
    tagline: 'Single-day gym access.',
    description: 'One-day access pass (business day or rolling 24h). Draft template awaiting commercial pricing and approval.',
    planType: 'DAILY_PASS',
    catalogStatus: 'DRAFT',
    dailyValidityMode: 'BUSINESS_DAY',
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'NONE',
    autoRenewAllowed: false,
    sameDayReentryAllowed: false,
    isFeatured: false,
    isPublic: false,
    isActive: false,
    isDemo: false,
    sortOrder: 11,
    terms: [
      { termCode: '1d', label: '1 day', billingPeriod: 'CUSTOM', durationDays: 1, includedVisits: 1, priceEgp: null, isActive: false, isPublic: false, isDemo: false, sortOrder: 1 },
    ],
  },
  {
    code: 'visit-pack-5',
    name: '5-Visit Pack',
    tagline: 'Flexible 5-visit access bundle.',
    description: 'Example visit-pack quantity template (draft). Awaits commercial pricing and expiry policy approval.',
    planType: 'VISIT_BASED',
    catalogStatus: 'DRAFT',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'NONE',
    autoRenewAllowed: false,
    sameDayReentryAllowed: false,
    isFeatured: false,
    isPublic: false,
    isActive: false,
    isDemo: false,
    sortOrder: 20,
    terms: [
      { termCode: '5v', label: '5 visits', billingPeriod: 'CUSTOM', durationDays: 60, includedVisits: 5, priceEgp: null, isActive: false, isPublic: false, isDemo: false, sortOrder: 1 },
    ],
  },
  {
    code: 'visit-pack-10',
    name: '10-Visit Pack',
    tagline: 'Flexible 10-visit access bundle.',
    description: 'Example visit-pack quantity template (draft). Awaits commercial pricing and expiry policy approval.',
    planType: 'VISIT_BASED',
    catalogStatus: 'DRAFT',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'NONE',
    autoRenewAllowed: false,
    sameDayReentryAllowed: false,
    isFeatured: false,
    isPublic: false,
    isActive: false,
    isDemo: false,
    sortOrder: 21,
    terms: [
      { termCode: '10v', label: '10 visits', billingPeriod: 'CUSTOM', durationDays: 90, includedVisits: 10, priceEgp: null, isActive: false, isPublic: false, isDemo: false, sortOrder: 1 },
    ],
  },
  {
    code: 'visit-pack-20',
    name: '20-Visit Pack',
    tagline: 'Flexible 20-visit access bundle.',
    description: 'Example visit-pack quantity template (draft). Awaits commercial pricing and expiry policy approval.',
    planType: 'VISIT_BASED',
    catalogStatus: 'DRAFT',
    dailyValidityMode: null,
    activationPolicy: 'IMMEDIATE_ON_PAYMENT',
    classEligibilityMode: 'NONE',
    autoRenewAllowed: false,
    sameDayReentryAllowed: false,
    isFeatured: false,
    isPublic: false,
    isActive: false,
    isDemo: false,
    sortOrder: 22,
    terms: [
      { termCode: '20v', label: '20 visits', billingPeriod: 'CUSTOM', durationDays: 180, includedVisits: 20, priceEgp: null, isActive: false, isPublic: false, isDemo: false, sortOrder: 1 },
    ],
  },
]

const CANONICAL_ADDONS = [
  { code: 'sauna', name: 'Sauna access', description: 'One visit to the sauna and Jacuzzi.', priceEgp: '150.00', perLabel: 'a visit', requiresAmenity: 'sauna', sortOrder: 1 },
  { code: 'inbody', name: 'InBody session', description: 'One extra reading, explained by a trainer.', priceEgp: '200.00', perLabel: 'a session', requiresAmenity: 'inbody', sortOrder: 2 },
  { code: 'guest', name: 'Guest pass', description: 'One day in the club for a friend.', priceEgp: '120.00', perLabel: 'a day', requiresAmenity: null, sortOrder: 3 },
  { code: 'locker', name: 'Locker upgrade', description: 'A larger locker, kept for you.', priceEgp: '180.00', perLabel: 'a month', requiresAmenity: null, sortOrder: 4 },
]

const CANONICAL_PROMOTIONS: Array<{
  code: string
  category: string
  title: string
  badge: string
  summary: string
  terms: string
  discountLabel: string
  discountType: DiscountType
  discountValue: string
  applicablePlanCodes: string[]
}> = [
  {
    code: 'RALLY3PLUS1',
    category: 'bundle',
    title: '3 Months + 1 Free',
    badge: 'Most popular',
    summary: 'Join on Stride or Sprint for 3 months and get your 4th month on the club, plus a baseline InBody scan.',
    terms: 'Demo offer · New and returning members · Valid on 3-month terms.',
    discountLabel: '1 month free',
    discountType: 'BONUS_MONTHS',
    discountValue: '1.00',
    applicablePlanCodes: ['stride', 'sprint'],
  },
  {
    code: 'RALLYSTART',
    category: 'new-member',
    title: 'New Member Offer',
    badge: 'First visit',
    summary: '20% off your first month on any plan, including a 1-on-1 fitness assessment and starter workout program.',
    terms: 'Demo offer · First-time RALLY members only.',
    discountLabel: '20% off month 1',
    discountType: 'PERCENT',
    discountValue: '20.00',
    applicablePlanCodes: [],
  },
  {
    code: 'STUDENT20',
    category: 'student',
    title: 'Student Discount',
    badge: 'University ID',
    summary: 'Dedicated off-peak and full-access student rates with free initial InBody check and locker access.',
    terms: 'Demo offer · Valid university or school ID required at check-in.',
    discountLabel: '20% off monthly',
    discountType: 'PERCENT',
    discountValue: '20.00',
    applicablePlanCodes: [],
  },
  {
    code: 'RALLYDUO',
    category: 'bundle',
    title: 'Couple Membership',
    badge: 'Train in two',
    summary: 'Sign up together on Stride and save 15% per person with shared guest passes and priority class booking.',
    terms: 'Demo offer · Two linked memberships at the same home branch.',
    discountLabel: '15% off each',
    discountType: 'PERCENT',
    discountValue: '15.00',
    applicablePlanCodes: ['stride'],
  },
  {
    code: 'SQUAD25',
    category: 'bundle',
    title: 'Friends & Family Bundle',
    badge: 'Group of 3+',
    summary: 'Bring two or more friends or family members and unlock group pricing plus bonus personal training discounts.',
    terms: 'Demo offer · Minimum 3 members joining together.',
    discountLabel: '25% group save',
    discountType: 'PERCENT',
    discountValue: '25.00',
    applicablePlanCodes: ['stride'],
  },
  {
    code: 'ANNUALPRO',
    category: 'bundle',
    title: 'Annual Membership Offer',
    badge: 'Best yearly value',
    summary: 'Lock in 12 months on Sprint with multi-branch access, Sauna & Jacuzzi, and 2 months effectively free.',
    terms: 'Demo offer · 12-month commitment · Includes 30-day freeze.',
    discountLabel: '2 months free',
    discountType: 'BONUS_MONTHS',
    discountValue: '2.00',
    applicablePlanCodes: ['sprint'],
  },
  {
    code: 'SUMMER8W',
    category: 'seasonal',
    title: 'Summer Transformation Program',
    badge: '8-week block',
    summary: 'Structured 8-week training + bi-weekly InBody tracking and a starter nutrition consultation.',
    terms: 'Demo offer · Limited seasonal cohort.',
    discountLabel: 'Free InBody + consult',
    discountType: 'FIXED_EGP',
    discountValue: '0.00',
    applicablePlanCodes: ['sprint'],
  },
  {
    code: 'BRING1',
    category: 'new-member',
    title: 'Bring a Friend',
    badge: 'Member referral',
    summary: 'Existing members who bring a friend get 2 bonus guest passes and EGP 300 credit when their friend joins.',
    terms: 'Demo offer · Applied after friend’s first paid month.',
    discountLabel: '2 guest passes',
    discountType: 'FIXED_EGP',
    discountValue: '300.00',
    applicablePlanCodes: ['stride'],
  },
  {
    code: 'BLACKRALLY',
    category: 'seasonal',
    title: 'Black Friday Membership Deals',
    badge: 'Flash drop',
    summary: 'Up to 30% off annual plans plus complimentary locker upgrade for the first 20 sign-ups.',
    terms: 'Demo offer · Seasonal flash window.',
    discountLabel: 'Up to 30% off',
    discountType: 'PERCENT',
    discountValue: '30.00',
    applicablePlanCodes: ['sprint'],
  },
  {
    code: 'KITUP',
    category: 'bundle',
    title: 'Merch + Membership Bundle',
    badge: 'Gear included',
    summary: 'Start on Stride (3+ months) and receive a RALLY oversized tee, shaker bottle, and gym towel.',
    terms: 'Demo offer · Merch kit collected at your home branch.',
    discountLabel: 'Starter kit included',
    discountType: 'FIXED_EGP',
    discountValue: '0.00',
    applicablePlanCodes: ['stride'],
  },
]

export async function seedMembershipCatalog(prisma: PrismaClient) {
  // 1. Canonical 19 Benefits (update: {} preserves admin edits)
  for (const b of CANONICAL_BENEFITS) {
    await prisma.benefit.upsert({
      where: { code: b.code },
      create: {
        code: b.code,
        name: b.name,
        groupName: b.groupName,
        description: b.description,
        requiresAmenity: b.requiresAmenity,
        isActive: true,
        sortOrder: b.sortOrder,
      },
      update: {},
    })
  }

  // 2. Canonical Pace / Stride / Sprint + 5 DRAFT Access Product Templates
  for (const plan of PLAN_SEEDS) {
    const savedPlan = await prisma.membershipPlan.upsert({
      where: { code: plan.code },
      create: {
        code: plan.code,
        name: plan.name,
        tagline: plan.tagline,
        description: plan.description,
        planType: plan.planType,
        catalogStatus: plan.catalogStatus,
        dailyValidityMode: plan.dailyValidityMode,
        activationPolicy: plan.activationPolicy,
        classEligibilityMode: plan.classEligibilityMode,
        autoRenewAllowed: plan.autoRenewAllowed,
        sameDayReentryAllowed: plan.sameDayReentryAllowed,
        isFeatured: plan.isFeatured,
        isPublic: plan.isPublic,
        isActive: plan.isActive,
        isDemo: plan.isDemo,
        sortOrder: plan.sortOrder,
      },
      update: {},
    })

    for (const term of plan.terms) {
      await prisma.membershipPlanTerm.upsert({
        where: {
          planId_termCode: {
            planId: savedPlan.id,
            termCode: term.termCode,
          },
        },
        create: {
          planId: savedPlan.id,
          termCode: term.termCode,
          label: term.label,
          billingPeriod: term.billingPeriod,
          durationDays: term.durationDays,
          includedVisits: term.includedVisits,
          priceEgp: term.priceEgp,
          isActive: term.isActive,
          isPublic: term.isPublic,
          isDemo: term.isDemo,
          sortOrder: term.sortOrder,
        },
        update: {},
      })
    }
  }

  // 3. Canonical 57 Entitlements (19 benefits × 3 plans: Pace, Stride, Sprint)
  const planRows = await prisma.membershipPlan.findMany({
    where: { code: { in: ['pace', 'stride', 'sprint'] } },
    select: { id: true, code: true },
  })
  const benefitRows = await prisma.benefit.findMany({ select: { id: true, code: true } })
  const planIdByCode = new Map(planRows.map((p) => [p.code, p.id]))
  const benefitIdByCode = new Map(benefitRows.map((b) => [b.code, b.id]))
  const canonicalOrder: Array<'pace' | 'stride' | 'sprint'> = ['pace', 'stride', 'sprint']
  const entitlementRowsToCreate: Array<{
    planId: string
    benefitId: string
    isIncluded: boolean
    valueLabel: string | null
  }> = []

  for (const b of CANONICAL_BENEFITS) {
    const benefitId = benefitIdByCode.get(b.code)
    if (!benefitId) continue
    canonicalOrder.forEach((planCode, idx) => {
      const planId = planIdByCode.get(planCode)
      if (!planId) return
      const val = b.values[idx]
      entitlementRowsToCreate.push({
        planId,
        benefitId,
        isIncluded: val !== false,
        valueLabel: typeof val === 'string' ? val : null,
      })
    })
  }
  await prisma.planEntitlement.createMany({
    data: entitlementRowsToCreate,
    skipDuplicates: true,
  })

  // 4. Canonical 4 Add-Ons
  for (const addon of CANONICAL_ADDONS) {
    await prisma.addonCatalog.upsert({
      where: { code: addon.code },
      create: {
        ...addon,
        isActive: true,
        isDemo: true,
      },
      update: {},
    })
  }

  // 5. Canonical 10 Demo Promotions (strictly scoped to TIME_BASED — never silently applied to new access products)
  const startsAt = new Date('2026-01-01T00:00:00.000Z')
  const endsAt = new Date('2028-12-31T23:59:59.000Z')
  for (const promo of CANONICAL_PROMOTIONS) {
    await prisma.promotion.upsert({
      where: { code: promo.code },
      create: {
        code: promo.code,
        category: promo.category,
        title: promo.title,
        badge: promo.badge,
        summary: promo.summary,
        terms: promo.terms,
        discountLabel: promo.discountLabel,
        scope: 'MEMBERSHIP',
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        applicablePlanTypes: ['TIME_BASED'],
        applicablePlanCodes: promo.applicablePlanCodes,
        startsAt,
        endsAt,
        isActive: true,
        isDemo: true,
      },
      update: {},
    })
  }

  return {
    benefits: await prisma.benefit.count(),
    membershipPlans: await prisma.membershipPlan.count(),
    membershipPlanTerms: await prisma.membershipPlanTerm.count(),
    planEntitlements: await prisma.planEntitlement.count(),
    addons: await prisma.addonCatalog.count(),
    promotions: await prisma.promotion.count(),
  }
}
