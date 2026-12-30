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

export const PLAN_TYPES = ['TIME_BASED', 'WEEKLY_PASS', 'DAILY_PASS', 'VISIT_BASED'] as const
export type PlanType = (typeof PLAN_TYPES)[number]

export const CATALOG_STATUSES = ['DRAFT', 'ACTIVE', 'ARCHIVED'] as const
export type CatalogStatus = (typeof CATALOG_STATUSES)[number]

export const BILLING_PERIODS = ['MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL', 'CUSTOM'] as const
export type BillingPeriod = (typeof BILLING_PERIODS)[number]

export const DAILY_VALIDITY_MODES = ['BUSINESS_DAY', 'ROLLING_24H'] as const
export type DailyValidityMode = (typeof DAILY_VALIDITY_MODES)[number]

export const ACTIVATION_POLICIES = [
  'IMMEDIATE_ON_PAYMENT',
  'SCHEDULED_START',
  'FIRST_CHECKIN',
] as const
export type ActivationPolicy = (typeof ACTIVATION_POLICIES)[number]

export const CLASS_ELIGIBILITY_MODES = ['NONE', 'LIMITED', 'UNLIMITED'] as const
export type ClassEligibilityMode = (typeof CLASS_ELIGIBILITY_MODES)[number]

export const SUBSCRIPTION_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'SCHEDULED',
  'ACTIVE',
  'EXHAUSTED',
  'EXPIRED',
  'SUSPENDED',
  'CANCELLED',
  'REFUNDED',
] as const
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export const ADDON_STATUSES = [
  'PENDING_PAYMENT',
  'ACTIVE',
  'USED',
  'EXPIRED',
  'CANCELLED',
] as const
export type AddonStatus = (typeof ADDON_STATUSES)[number]

export const VISIT_LEDGER_ENTRY_TYPES = [
  'ALLOCATION',
  'CHECKIN_DEBIT',
  'ADMIN_ADJUSTMENT',
  'REVERSAL',
] as const
export type VisitLedgerEntryType = (typeof VISIT_LEDGER_ENTRY_TYPES)[number]

export const PROMOTION_SCOPES = ['MEMBERSHIP', 'PT', 'STORE', 'ALL'] as const
export type PromotionScope = (typeof PROMOTION_SCOPES)[number]

export const DISCOUNT_TYPES = ['PERCENT', 'FIXED_EGP', 'BONUS_MONTHS'] as const
export type DiscountType = (typeof DISCOUNT_TYPES)[number]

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

export const PAYMENT_METHODS = [
  'CARD',
  'WALLET',
  'INSTAPAY',
  'BANK_TRANSFER',
  'CASH',
  'DEMO_SIM',
] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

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

export const REFUND_STATUSES = ['REQUESTED', 'SUCCEEDED', 'FAILED'] as const
export type RefundStatus = (typeof REFUND_STATUSES)[number]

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

export const ACCESS_CREDENTIAL_STATUSES = ['ACTIVE', 'REVOKED', 'REPLACED'] as const
export type AccessCredentialStatus = (typeof ACCESS_CREDENTIAL_STATUSES)[number]

export const CREDENTIAL_TYPES = ['QR', 'BARCODE', 'MANUAL'] as const
export type CredentialType = (typeof CREDENTIAL_TYPES)[number]

export const TRAINER_STATUSES = ['ACTIVE', 'SUSPENDED', 'INACTIVE'] as const
export type TrainerStatus = (typeof TRAINER_STATUSES)[number]

export const PT_PACKAGE_STATUSES = [
  'PENDING_PAYMENT',
  'ACTIVE',
  'EXHAUSTED',
  'EXPIRED',
  'CANCELLED',
] as const
export type PtPackageStatus = (typeof PT_PACKAGE_STATUSES)[number]

export const PT_SESSION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED_FREE',
  'CANCELLED_LATE',
  'NO_SHOW',
  'REJECTED',
] as const
export type PtSessionStatus = (typeof PT_SESSION_STATUSES)[number]

export const PT_LEDGER_ENTRY_TYPES = [
  'ALLOCATION',
  'SESSION_COMPLETED',
  'LATE_CANCEL_DEBIT',
  'NO_SHOW_DEBIT',
  'ADMIN_ADJUSTMENT',
  'REVERSAL',
] as const
export type PtLedgerEntryType = (typeof PT_LEDGER_ENTRY_TYPES)[number]

export const LEAD_STATUSES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'FOLLOW_UP',
  'CONVERTED',
  'LOST',
] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const LEAD_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const
export type LeadPriority = (typeof LEAD_PRIORITIES)[number]

export const LEAD_SOURCES = [
  'WEBSITE',
  'WALK_IN',
  'PHONE',
  'SOCIAL_MEDIA',
  'REFERRAL',
  'CAMPAIGN',
  'OTHER',
] as const
export type LeadSource = (typeof LEAD_SOURCES)[number]

export const CRM_ACTIVITY_TYPES = [
  'CALL',
  'EMAIL',
  'WHATSAPP',
  'MEETING',
  'NOTE',
  'FOLLOW_UP',
  'STATUS_CHANGE',
  'ASSIGNMENT_CHANGE',
  'CONVERSION',
] as const
export type CrmActivityType = (typeof CRM_ACTIVITY_TYPES)[number]

export const OVERRIDE_EFFECTS = ['ALLOW', 'DENY'] as const
export type OverrideEffect = (typeof OVERRIDE_EFFECTS)[number]
