import 'dotenv/config'
import { PrismaClient, type Prisma } from '@prisma/client'
import { PERMISSION_KEYS, type LocationStatus, type PermissionKey, type RoleKey } from '@rally/shared'
import { seedMembershipCatalog } from './seed-catalog'

const ROLE_DEFINITIONS: Array<{ key: RoleKey; label: string; description: string }> = [
  { key: 'OWNER_SUPER_ADMIN', label: 'Owner / Super Admin', description: 'Full platform access including billing, staff, roles, audit, and overrides.' },
  { key: 'GYM_MANAGER', label: 'Gym Manager', description: 'Oversees gym operations, members, trainers, attendance, CRM, and reports.' },
  { key: 'ADMIN', label: 'Operations Admin', description: 'Manages members, plans, subscriptions, classes, store, and non-owner staff.' },
  { key: 'RECEPTIONIST', label: 'Receptionist', description: 'Handles front-desk check-in/out, walk-in lookup, and basic leads.' },
  { key: 'CRM_SALES', label: 'CRM & Sales', description: 'Manages leads, follow-ups, CRM member timeline, and retention segments.' },
  { key: 'TRAINER', label: 'Trainer', description: 'Manages assigned members, availability, PT sessions, and own class rosters.' },
  { key: 'STORE_MANAGER', label: 'Store Manager', description: 'Manages catalog, variants, inventory, orders, POS, and store reports.' },
  { key: 'STORE_EMPLOYEE', label: 'Store Employee', description: 'Runs POS sales, order fulfillment, and read-only stock lookup.' },
  { key: 'FINANCE', label: 'Finance', description: 'Handles payment verification, refunds, reconciliation, and financial reports.' },
  { key: 'MEMBER', label: 'Member', description: 'Self-service member portal scoped strictly to own records.' },
]

const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  'members:read': 'View member directory and profiles within caller scope.',
  'members:create': 'Create member profiles from front desk or admin.',
  'members:update': 'Update permitted member profile fields.',
  'plans:manage': 'Create and update membership plans and entitlements.',
  'subscriptions:read': 'View member subscriptions and visit ledgers.',
  'subscriptions:write': 'Create or assign member subscriptions.',
  'subscriptions:override': 'Suspend, reactivate, extend, or adjust visit balances.',
  'cards:manage': 'Revoke or reissue member digital access credentials.',
  'reception:checkin': 'Perform front-desk check-in, check-out, and lookup.',
  'attendance:read': 'View attendance records and exports.',
  'attendance:correct': 'Submit audited attendance corrections.',
  'access_logs:read': 'Inspect scan attempts including denials.',
  'trainers:manage': 'Manage trainer profiles, capacity, and availability.',
  'locations:manage': 'Manage public marketing locations and branch links.',
  'pt:assign': 'Assign or update primary, secondary, or package trainers.',
  'pt:manage': 'Manage PT plans, packages, and sessions.',
  'classes:manage': 'Manage class schedules, instances, and bookings.',
  'crm:leads': 'Create and manage sales leads and inquiries.',
  'crm:read': 'Read CRM member timelines within visibility scope.',
  'crm:write': 'Add CRM activities and follow-up notes.',
  'store:manage': 'Manage store categories, products, and variants.',
  'inventory:read': 'View stock balances and movement history.',
  'inventory:adjust': 'Perform audited inventory stock adjustments.',
  'orders:read': 'View online and POS store orders.',
  'orders:fulfill': 'Advance store order pickup and fulfillment states.',
  'pos:sell': 'Process reception/store point-of-sale transactions.',
  'promotions:manage': 'Create and manage discount promotions.',
  'payments:read': 'View payment transactions within role scope.',
  'payments:verify': 'Approve or reject manual transfer payment proofs.',
  'payments:refund': 'Initiate audited payment refunds.',
  'reports:read': 'Access operational and management reports.',
  'staff:manage': 'Manage staff accounts, multi-role assignments, and overrides.',
  'settings:manage': 'Manage operational branches and system settings.',
  'audit:read': 'Read immutable platform audit logs.',
}

/** Mapped directly from docs/planning/RBAC_PERMISSION_MATRIX.md */
const ROLE_PERMISSIONS_MAP: Record<RoleKey, ReadonlyArray<PermissionKey>> = {
  OWNER_SUPER_ADMIN: [...PERMISSION_KEYS],
  GYM_MANAGER: [
    'members:read', 'members:create', 'members:update',
    'plans:manage', 'subscriptions:read', 'subscriptions:write', 'subscriptions:override',
    'cards:manage', 'reception:checkin', 'attendance:read', 'attendance:correct', 'access_logs:read',
    'trainers:manage', 'locations:manage', 'pt:assign', 'pt:manage', 'classes:manage',
    'crm:leads', 'crm:read', 'crm:write',
    'inventory:read', 'inventory:adjust', 'orders:read', 'pos:sell',
    'promotions:manage', 'payments:read', 'payments:verify', 'payments:refund',
    'reports:read', 'audit:read',
  ],
  ADMIN: [
    'members:read', 'members:create', 'members:update',
    'plans:manage', 'subscriptions:read', 'subscriptions:write', 'subscriptions:override',
    'cards:manage', 'reception:checkin', 'attendance:read', 'attendance:correct', 'access_logs:read',
    'trainers:manage', 'locations:manage', 'pt:assign', 'pt:manage', 'classes:manage',
    'crm:leads', 'crm:read', 'crm:write',
    'store:manage', 'inventory:read', 'inventory:adjust', 'orders:read', 'orders:fulfill', 'pos:sell',
    'promotions:manage', 'payments:read', 'payments:verify',
    'reports:read', 'staff:manage', 'settings:manage', 'audit:read',
  ],
  RECEPTIONIST: [
    'members:read', 'members:create', 'members:update',
    'subscriptions:read', 'cards:manage', 'reception:checkin',
    'attendance:read', 'access_logs:read', 'crm:leads', 'crm:read',
    'inventory:read', 'orders:read', 'orders:fulfill', 'pos:sell', 'payments:read',
  ],
  CRM_SALES: [
    'members:read', 'subscriptions:read', 'attendance:read',
    'crm:leads', 'crm:read', 'crm:write', 'orders:read', 'reports:read',
  ],
  TRAINER: [
    'members:read', 'pt:manage', 'classes:manage', 'reports:read',
  ],
  STORE_MANAGER: [
    'store:manage', 'inventory:read', 'inventory:adjust',
    'orders:read', 'orders:fulfill', 'pos:sell', 'promotions:manage',
    'payments:read', 'reports:read',
  ],
  STORE_EMPLOYEE: [
    'members:read', 'inventory:read', 'orders:read', 'orders:fulfill', 'pos:sell',
  ],
  FINANCE: [
    'members:read', 'subscriptions:read', 'attendance:read',
    'inventory:read', 'orders:read', 'payments:read', 'payments:verify', 'payments:refund',
    'reports:read', 'audit:read',
  ],
  MEMBER: [],
}

const FLAGSHIP_BRANCH = {
  code: 'flagship-new-cairo',
  name: 'RALLY Flagship — New Cairo',
  city: 'New Cairo',
  address: 'District 5, Fifth Settlement, New Cairo, Egypt (Demo Flagship)',
  phone: '+201149935973',
  email: 'amrsamihst@gmail.com',
  hoursJson: {
    'Sat-Thu': '05:30 - 00:00',
    Fri: '07:00 - 23:00',
  },
  amenitiesJson: [
    'Strength Floor',
    'Cardio Deck',
    'Functional Turf',
    'Indoor Cycling Studio',
    'Mind & Mobility Studio',
    'Sauna & Jacuzzi',
    'Member Lounge & Healthy Bar',
    'InBody Assessment Room',
    'Personal Lockers',
    'Towel Service',
  ],
  isActive: true,
  isDemo: true,
}

/** Canonical Phase 01 public showcase locations (D3: zayed-october slug preserved). */
const MARKETING_LOCATIONS: Array<{
  slug: string
  name: string
  city: string
  region: string
  displayAddress: string
  lat: string
  lng: string
  locationStatus: LocationStatus
  linkToFlagship: boolean
  hoursLabel: string
  amenitiesPreview: string[]
  sortOrder: number
}> = [
  {
    slug: 'zahraa-el-maadi',
    name: 'Zahraa El Maadi',
    city: 'Cairo',
    region: 'Cairo',
    displayAddress: 'Proposed site near Zahraa El Maadi main axis, Cairo',
    lat: '29.970000',
    lng: '31.310000',
    locationStatus: 'PROPOSED',
    linkToFlagship: false,
    hoursLabel: 'Sat–Thu 06:00–00:00 · Fri 08:00–22:00 (planned)',
    amenitiesPreview: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Towel Service'],
    sortOrder: 1,
  },
  {
    slug: 'fifth-settlement',
    name: 'Fifth Settlement',
    city: 'New Cairo',
    region: 'New Cairo',
    displayAddress: 'Proposed flagship near 90th Street, Fifth Settlement, New Cairo',
    lat: '30.010000',
    lng: '31.430000',
    locationStatus: 'OPEN',
    linkToFlagship: true,
    hoursLabel: 'Sat–Thu 05:30–00:00 · Fri 07:00–23:00',
    amenitiesPreview: [
      'Gym Floor',
      'Group Classes',
      'Personal Lockers',
      'InBody',
      'Sauna & Jacuzzi',
      'Member Lounge',
      'Towel Service',
    ],
    sortOrder: 2,
  },
  {
    slug: 'heliopolis',
    name: 'Heliopolis',
    city: 'Cairo',
    region: 'Cairo',
    displayAddress: 'Proposed club in Heliopolis, East Cairo',
    lat: '30.090000',
    lng: '31.320000',
    locationStatus: 'COMING_SOON',
    linkToFlagship: false,
    hoursLabel: 'Sat–Thu 06:00–23:30 · Fri 08:00–22:00 (planned)',
    amenitiesPreview: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Member Lounge'],
    sortOrder: 3,
  },
  {
    slug: 'zayed-october',
    name: 'Sheikh Zayed & October',
    city: 'Giza',
    region: 'Giza',
    displayAddress: 'Proposed site serving Sheikh Zayed & 6th of October, Giza',
    lat: '30.020000',
    lng: '30.970000',
    locationStatus: 'PROPOSED',
    linkToFlagship: false,
    hoursLabel: 'Sat–Thu 06:00–00:00 · Fri 08:00–23:00 (planned)',
    amenitiesPreview: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Sauna & Jacuzzi', 'Towel Service'],
    sortOrder: 4,
  },
  {
    slug: 'alexandria',
    name: 'Alexandria',
    city: 'Alexandria',
    region: 'Alexandria',
    displayAddress: 'Proposed coastal club in Alexandria',
    lat: '31.200000',
    lng: '29.920000',
    locationStatus: 'PROPOSED',
    linkToFlagship: false,
    hoursLabel: 'Sat–Thu 06:30–23:30 · Fri 08:00–22:00 (planned)',
    amenitiesPreview: ['Gym Floor', 'Group Classes', 'Personal Lockers', 'InBody', 'Member Lounge'],
    sortOrder: 5,
  },
]

const DEFAULT_SETTINGS: Array<{
  key: string
  valueJson: Prisma.InputJsonValue
  description: string
  isPublic: boolean
}> = [
  { key: 'currency', valueJson: 'EGP', description: 'Platform currency code (exact DECIMAL(10,2) storage).', isPublic: true },
  { key: 'timezone', valueJson: 'Africa/Cairo', description: 'Display and daily rollup timezone (UTC stored in DB).', isPublic: true },
  { key: 'week_start_day', valueJson: 6, description: 'Egypt week start (6 = Saturday).', isPublic: true },
  { key: 'upgrade_time_plan_mode', valueJson: 'PRORATED_CREDIT', description: 'Upgrade policy for time-based subscriptions (D4).', isPublic: false },
  { key: 'upgrade_visit_plan_mode', valueJson: 'CREDIT_VALUE', description: 'Upgrade policy for visit-based subscriptions (D4).', isPublic: false },
  { key: 'downgrade_mode', valueJson: 'NEXT_RENEWAL', description: 'Downgrade scheduling policy (D4).', isPublic: false },
  { key: 'pt_cancel_cutoff_hours', valueJson: 12, description: 'Hours before a PT session allowing free cancellation (D4).', isPublic: true },
  { key: 'pt_late_cancel_debit', valueJson: 1, description: 'Sessions debited on late cancel or no-show.', isPublic: false },
  { key: 'same_day_reentry_consumes_visit', valueJson: false, description: 'Whether re-entry after checkout on same Cairo day consumes a visit.', isPublic: false },
  { key: 'demo_mode', valueJson: true, description: 'Displays DEMO SANDBOX signifiers on simulated flows.', isPublic: true },
]

export async function runSeed(prisma: PrismaClient) {
  // 1. Single operational demo branch (D3: never insert proposed locations into branches)
  const flagship = await prisma.branch.upsert({
    where: { code: FLAGSHIP_BRANCH.code },
    create: FLAGSHIP_BRANCH,
    update: {},
  })

  // 2. Five canonical public marketing locations (update: {} preserves later edits)
  for (const loc of MARKETING_LOCATIONS) {
    await prisma.marketingLocation.upsert({
      where: { slug: loc.slug },
      create: {
        slug: loc.slug,
        name: loc.name,
        city: loc.city,
        region: loc.region,
        displayAddress: loc.displayAddress,
        lat: loc.lat,
        lng: loc.lng,
        locationStatus: loc.locationStatus,
        operationalBranchId: loc.linkToFlagship ? flagship.id : null,
        hoursLabel: loc.hoursLabel,
        amenitiesPreview: loc.amenitiesPreview,
        sortOrder: loc.sortOrder,
        isPublic: true,
      },
      update: {},
    })
  }

  // 3. System Roles
  for (const role of ROLE_DEFINITIONS) {
    await prisma.role.upsert({
      where: { key: role.key },
      create: {
        key: role.key,
        label: role.label,
        description: role.description,
        isSystem: true,
      },
      update: {},
    })
  }

  // 4. Permissions catalog
  for (const key of PERMISSION_KEYS) {
    const domain = key.split(':')[0] ?? 'general'
    await prisma.permission.upsert({
      where: { key },
      create: {
        key,
        domain,
        description: PERMISSION_DESCRIPTIONS[key],
      },
      update: {},
    })
  }

  // 5. Role -> Permission mappings (idempotent skipDuplicates)
  const roles = await prisma.role.findMany({ select: { id: true, key: true } })
  const permissions = await prisma.permission.findMany({ select: { id: true, key: true } })
  const roleIdByKey = new Map(roles.map((r) => [r.key, r.id]))
  const permIdByKey = new Map(permissions.map((p) => [p.key, p.id]))

  const rolePermRows: Array<{ roleId: string; permissionId: string }> = []
  for (const [roleKey, permKeys] of Object.entries(ROLE_PERMISSIONS_MAP) as Array<[RoleKey, ReadonlyArray<PermissionKey>]>) {
    const roleId = roleIdByKey.get(roleKey)
    if (!roleId) continue
    for (const permKey of permKeys) {
      const permissionId = permIdByKey.get(permKey)
      if (!permissionId) continue
      rolePermRows.push({ roleId, permissionId })
    }
  }

  if (rolePermRows.length > 0) {
    await prisma.rolePermission.createMany({
      data: rolePermRows,
      skipDuplicates: true,
    })
  }

  // 6. Site settings defaults — update: {} ensures admin edits are NEVER overwritten
  for (const setting of DEFAULT_SETTINGS) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      create: {
        key: setting.key,
        valueJson: setting.valueJson,
        description: setting.description,
        isPublic: setting.isPublic,
        updatedByActorId: 'system-seed',
      },
      update: {},
    })
  }

  const catalogCounts = await seedMembershipCatalog(prisma)

  // 7. Seed default access points per operational branch (idempotent, preserves admin edits)
  const activeBranches = await prisma.branch.findMany({ where: { isActive: true } })
  for (const branch of activeBranches) {
    const defaultGates = [
      {
        code: 'front-desk-gate',
        name: 'Front Desk Main Gate',
        requiredEntitlementCode: null,
      },
      {
        code: 'recovery-zone-gate',
        name: 'Recovery & Sauna Zone',
        requiredEntitlementCode: 'sauna-access',
      },
    ]
    for (const gate of defaultGates) {
      await prisma.accessPoint.upsert({
        where: { branchId_code: { branchId: branch.id, code: gate.code } },
        create: {
          branchId: branch.id,
          code: gate.code,
          name: gate.name,
          requiredEntitlementCode: gate.requiredEntitlementCode,
          isActive: true,
        },
        update: {},
      })
    }
  }

  // 8. Seed canonical RALLY trainers + DRAFT unpriced PT package templates (idempotent)
  const flagshipBranch = activeBranches.find((b) => b.code === 'flagship-new-cairo') ?? activeBranches[0]
  if (flagshipBranch) {
    const canonicalCoaches = [
      {
        slug: 'salma',
        displayName: 'Salma Nabil',
        focus: 'HIIT & conditioning',
        bio: 'Loud, quick and impossible to coast around. Salma scales every round, so your first class and your fiftieth both feel like work.',
        specialties: ['HIIT', 'Conditioning', 'Fat Loss'],
        qualifications: ['NASM-CPT', 'HIIT Specialist'],
        experienceYears: 6,
        photoUrl: '/images/trainers/salma.png',
        sortOrder: 1,
      },
      {
        slug: 'karim',
        displayName: 'Karim Fouad',
        focus: 'Cycling & endurance',
        bio: 'Karim builds rides like playlists: settle in, climb, let go. He will teach you to pace yourself before he asks you to sprint.',
        specialties: ['Indoor Cycling', 'Endurance', 'Cardio'],
        qualifications: ['ACE-CPT', 'Spinning Certified'],
        experienceYears: 7,
        photoUrl: '/images/trainers/karim.png',
        sortOrder: 2,
      },
      {
        slug: 'omar',
        displayName: 'Omar Adel',
        focus: 'Strength training',
        bio: 'Patient with beginners, picky about form. Omar starts with how you move, then adds weight one honest step at a time.',
        specialties: ['Strength & Conditioning', 'Barbell', 'Hypertrophy'],
        qualifications: ['CSCS', 'Olympic Lifting L1'],
        experienceYears: 8,
        photoUrl: '/images/trainers/omar.png',
        sortOrder: 3,
      },
      {
        slug: 'nour',
        displayName: 'Nour Hassan',
        focus: 'Yoga & mobility',
        bio: 'The calm one. Nour helps stiff desk backs and tired lifters find range they forgot they had, without the pressure to be bendy.',
        specialties: ['Yoga', 'Mobility', 'Recovery'],
        qualifications: ['RYT-500', 'FRC Mobility Specialist'],
        experienceYears: 5,
        photoUrl: '/images/trainers/nour.png',
        sortOrder: 4,
      },
      {
        slug: 'youssef',
        displayName: 'Youssef Samir',
        focus: 'Functional & personal training',
        bio: 'Few words, clear plans. Youssef trains you to carry, push and climb, then checks in to see that you actually did it.',
        specialties: ['Functional Training', 'Personal Training', 'Athletic Performance'],
        qualifications: ['NSCA-CPT', 'Functional Movement Screen'],
        experienceYears: 7,
        photoUrl: '/images/trainers/youssef.png',
        sortOrder: 5,
      },
    ]

    for (const coach of canonicalCoaches) {
      const existing = await prisma.trainerProfile.findUnique({ where: { slug: coach.slug } })
      if (!existing) {
        const created = await prisma.trainerProfile.create({
          data: {
            slug: coach.slug,
            displayName: coach.displayName,
            focus: coach.focus,
            bio: coach.bio,
            specialties: coach.specialties,
            qualifications: coach.qualifications,
            experienceYears: coach.experienceYears,
            photoUrl: coach.photoUrl,
            primaryBranchId: flagshipBranch.id,
            assignedBranchIds: [flagshipBranch.id],
            status: 'ACTIVE',
            isBookable: true,
            isPublic: true,
            sortOrder: coach.sortOrder,
          },
        })
        // Default weekly availability Sun-Thu (0..4) 09:00-17:00
        await prisma.trainerAvailability.createMany({
          data: [0, 1, 2, 3, 4].map((dow) => ({
            trainerId: created.id,
            branchId: flagshipBranch.id,
            dayOfWeek: dow,
            startTime: '09:00',
            endTime: '17:00',
            isActive: true,
          })),
        })
      }
    }
  }

  const draftPtPlans = [
    {
      code: 'pt-single',
      name: 'Single PT Session (Draft)',
      description: 'Configurable 1-session personal training template. Pricing pending commercial approval.',
      sessionsIncluded: 1,
      validityDays: 30,
      sortOrder: 1,
    },
    {
      code: 'pt-pack-5',
      name: '5-Session PT Pack (Draft)',
      description: 'Configurable 5-session personal training template. Pricing pending commercial approval.',
      sessionsIncluded: 5,
      validityDays: 60,
      sortOrder: 2,
    },
    {
      code: 'pt-pack-10',
      name: '10-Session PT Pack (Draft)',
      description: 'Configurable 10-session personal training template. Pricing pending commercial approval.',
      sessionsIncluded: 10,
      validityDays: 90,
      sortOrder: 3,
    },
    {
      code: 'pt-pack-20',
      name: '20-Session PT Pack (Draft)',
      description: 'Configurable 20-session personal training template. Pricing pending commercial approval.',
      sessionsIncluded: 20,
      validityDays: 180,
      sortOrder: 4,
    },
  ]

  for (const plan of draftPtPlans) {
    await prisma.ptPlan.upsert({
      where: { code: plan.code },
      create: {
        code: plan.code,
        name: plan.name,
        description: plan.description,
        sessionsIncluded: plan.sessionsIncluded,
        validityDays: plan.validityDays,
        priceEgp: null,
        catalogStatus: 'DRAFT',
        isActive: false,
        isPublic: false,
        isDemo: true,
        sortOrder: plan.sortOrder,
      },
      update: {},
    })
  }

  return {
    branches: await prisma.branch.count(),
    marketingLocations: await prisma.marketingLocation.count(),
    roles: await prisma.role.count(),
    permissions: await prisma.permission.count(),
    rolePermissions: await prisma.rolePermission.count(),
    siteSettings: await prisma.siteSetting.count(),
    accessPoints: await prisma.accessPoint.count(),
    trainers: await prisma.trainerProfile.count(),
    ptPlans: await prisma.ptPlan.count(),
    ...catalogCounts,
  }
}

const isDirectExecution = process.argv[1]?.includes('seed')

if (isDirectExecution) {
  const seedUrl = process.env.DIRECT_URL || process.env.DATABASE_URL
  const prisma = seedUrl ? new PrismaClient({ datasources: { db: { url: seedUrl } } }) : new PrismaClient()
  runSeed(prisma)
    .then((counts) => {
      console.log('Seed completed idempotently:', JSON.stringify(counts))
    })
    .catch((err) => {
      console.error('Seed failed:', err instanceof Error ? err.message : 'Unknown error')
      process.exitCode = 1
    })
    .finally(async () => {
      await prisma.$disconnect()
    })
}
