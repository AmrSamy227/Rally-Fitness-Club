export const ROLE_KEYS = [
  'OWNER_SUPER_ADMIN',
  'GYM_MANAGER',
  'ADMIN',
  'RECEPTIONIST',
  'CRM_SALES',
  'TRAINER',
  'STORE_MANAGER',
  'STORE_EMPLOYEE',
  'FINANCE',
  'MEMBER',
] as const
export type RoleKey = (typeof ROLE_KEYS)[number]

export const IDENTITY_STATUSES = ['PROVISIONAL', 'VERIFIED'] as const
export type IdentityStatus = (typeof IDENTITY_STATUSES)[number]

export const MEMBER_STATUSES = ['ACTIVE', 'SUSPENDED', 'ARCHIVED'] as const
export type MemberStatus = (typeof MEMBER_STATUSES)[number]

export const STAFF_STATUSES = ['ACTIVE', 'SUSPENDED', 'OFFBOARDED'] as const
export type StaffStatus = (typeof STAFF_STATUSES)[number]

export const LOCATION_STATUSES = ['OPEN', 'COMING_SOON', 'PROPOSED'] as const
export type LocationStatus = (typeof LOCATION_STATUSES)[number]

export const PLAN_TYPES = ['TIME_BASED', 'VISIT_BASED'] as const
export type PlanType = (typeof PLAN_TYPES)[number]

export const SUBSCRIPTION_STATUSES = [
  'PENDING_PAYMENT',
  'SCHEDULED',
  'ACTIVE',
  'EXPIRED',
  'SUSPENDED',
  'CANCELLED',
] as const
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export const PAYMENT_PURPOSES = [
  'MEMBERSHIP',
  'PT_PACKAGE',
  'STORE_ORDER',
  'POS_SALE',
  'ADDON',
] as const
export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number]

export const PAYMENT_PROVIDERS = [
  'MOCK_SANDBOX',
  'PAYMOB',
  'KASHIER',
  'MANUAL_TRANSFER',
  'RECEPTION_POS',
] as const
export type PaymentProviderKey = (typeof PAYMENT_PROVIDERS)[number]

export const PAYMENT_STATUSES = [
  'PENDING',
  'PENDING_VERIFICATION',
  'SUCCEEDED',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
  'PARTIALLY_REFUNDED',
] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const ORDER_CHANNELS = ['ONLINE', 'POS'] as const
export type OrderChannel = (typeof ORDER_CHANNELS)[number]

export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'READY_FOR_PICKUP',
  'COMPLETED',
  'CANCELLED',
  'REFUNDED',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const TRAINING_MODES = ['INDEPENDENT', 'WITH_TRAINER'] as const
export type TrainingMode = (typeof TRAINING_MODES)[number]

export const ASSIGNMENT_TYPES = ['PRIMARY', 'SECONDARY'] as const
export type AssignmentType = (typeof ASSIGNMENT_TYPES)[number]

export const NOTE_VISIBILITIES = ['ALL_STAFF', 'CRM_ADMIN', 'ADMIN_FINANCE'] as const
export type NoteVisibility = (typeof NOTE_VISIBILITIES)[number]

export const ACCESS_DECISIONS = ['GRANTED', 'ALREADY_CHECKED_IN', 'DENIED'] as const
export type AccessDecision = (typeof ACCESS_DECISIONS)[number]

export const OVERRIDE_EFFECTS = ['ALLOW', 'DENY'] as const
export type OverrideEffect = (typeof OVERRIDE_EFFECTS)[number]
