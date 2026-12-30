import type {
  ActivationPolicy,
  AddonStatus,
  BillingPeriod,
  CatalogStatus,
  ClassEligibilityMode,
  DailyValidityMode,
  DiscountType,
  IdentityStatus,
  LocationStatus,
  MemberStatus,
  OverrideEffect,
  PaymentMethod,
  PaymentProviderKey,
  PaymentPurpose,
  PaymentStatus,
  PlanType,
  PromotionScope,
  RefundStatus,
  RoleKey,
  StaffStatus,
  SubscriptionStatus,
  TrainingMode,
  VisitLedgerEntryType,
} from './enums'
import type { PermissionKey } from './permissions'

export type HealthDto = {
  status: 'ok' | 'degraded'
  service: string
  version: string
  timestamp: string
  database: {
    status: 'up' | 'down'
  }
}

export type PublicBranchDto = {
  id: string
  code: string
  name: string
  city: string
  address: string
  phone: string
  hours: Record<string, string>
  amenities: string[]
  isDemo: boolean
}

export type PublicMarketingLocationDto = {
  id: string
  slug: string
  name: string
  city: string
  region: string
  displayAddress: string
  lat: string
  lng: string
  locationStatus: LocationStatus
  hoursLabel: string
  amenitiesPreview: string[]
  imageUrl: string | null
  sortOrder: number
  operationalBranch: {
    id: string
    code: string
    name: string
  } | null
}

export type MemberProfileDto = {
  id: string
  memberNumber: string
  authUserId: string | null
  identityStatus: IdentityStatus
  email: string
  emailVerifiedAt: string | null
  phone: string | null
  fullName: string
  avatarUrl: string | null
  homeBranchId: string | null
  trainingMode: TrainingMode
  dateOfBirth: string | null
  emergencyContact: string | null
  status: MemberStatus
  marketingConsent: boolean
  createdAt: string
  updatedAt: string
}

export type StaffOverrideDto = {
  permissionKey: PermissionKey
  effect: OverrideEffect
  reason: string
  updatedByStaffId: string | null
  updatedAt: string
}

export type RoleWithPermissionsDto = {
  id: string
  key: RoleKey | string
  label: string
  description: string
  isSystem: boolean
  permissions: PermissionKey[]
}

export type StaffProfileDto = {
  id: string
  authUserId: string
  email: string
  fullName: string
  phone: string | null
  defaultBranchId: string | null
  status: StaffStatus
  roles: Array<{ id: string; key: string; label: string }>
  overrides: StaffOverrideDto[]
  effectivePermissions: PermissionKey[]
  createdAt: string
  updatedAt: string
}

export type AuthMeDto = {
  authUserId: string
  email: string
  emailVerified: boolean
  member: MemberProfileDto | null
  staff: StaffProfileDto | null
  roles: string[]
  effectivePermissions: PermissionKey[]
}

export type ProvisionalGuestResultDto = {
  memberId: string
  memberNumber: string
  identityStatus: 'PROVISIONAL'
  reusedExisting: boolean
}

export type BenefitDto = {
  id: string
  code: string
  name: string
  groupName: string
  description: string
  requiresAmenity: string | null
  isActive: boolean
  sortOrder: number
}

export type PlanEntitlementDto = {
  benefitId: string
  benefitCode: string
  benefitName: string
  groupName: string
  isIncluded: boolean
  valueLabel: string | null
  quotaPerMonth: number | null
  requiresAmenity: string | null
}

export type MembershipPlanTermDto = {
  id: string
  planId: string
  termCode: string
  label: string
  billingPeriod: BillingPeriod
  durationDays: number | null
  includedVisits: number | null
  priceEgp: string | null
  promoPriceEgp: string | null
  isActive: boolean
  isPublic: boolean
  isDemo: boolean
  sortOrder: number
}

export type MembershipPlanDto = {
  id: string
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
  allowedBranchIds: string[]
  isFeatured: boolean
  isPublic: boolean
  isActive: boolean
  isDemo: boolean
  sortOrder: number
  terms: MembershipPlanTermDto[]
  entitlements: PlanEntitlementDto[]
}

export type AddonCatalogDto = {
  id: string
  code: string
  name: string
  description: string
  priceEgp: string
  perLabel: string
  requiresAmenity: string | null
  isActive: boolean
  isDemo: boolean
  sortOrder: number
}

export type PromotionDto = {
  id: string
  code: string
  category: string
  title: string
  badge: string
  summary: string
  terms: string
  discountLabel: string
  scope: PromotionScope
  discountType: DiscountType
  discountValue: string
  minPurchaseEgp: string | null
  maxDiscountEgp: string | null
  applicablePlanTypes: PlanType[]
  applicablePlanCodes: string[]
  maxRedemptions: number | null
  redemptionsCount: number
  startsAt: string
  endsAt: string
  isActive: boolean
  isDemo: boolean
}

export type PromotionValidationResultDto = {
  valid: boolean
  promotion: PromotionDto | null
  discountEgp: string
  bonusDays: number
  finalAmountEgp: string
  reason: string | null
}

export type PlanSnapshotDto = {
  capturedAt: string
  planId: string
  planCode: string
  planName: string
  tagline: string
  planType: PlanType
  termId: string
  termCode: string
  termLabel: string
  billingPeriod: BillingPeriod
  durationDays: number | null
  includedVisits: number | null
  listPriceEgp: string
  promoPriceEgp: string | null
  dailyValidityMode: DailyValidityMode | null
  activationPolicy: ActivationPolicy
  classEligibilityMode: ClassEligibilityMode
  autoRenewAllowed: boolean
  sameDayReentryAllowed: boolean
  allowedBranchIds: string[]
  isDemo: boolean
  entitlements: Array<{
    benefitCode: string
    benefitName: string
    isIncluded: boolean
    valueLabel: string | null
  }>
}

export type VisitBalanceDto = {
  id: string
  subscriptionId: string
  visitsTotal: number
  visitsRemaining: number
  updatedAt: string
}

export type VisitLedgerEntryDto = {
  id: string
  visitBalanceId: string
  subscriptionId: string
  entryType: VisitLedgerEntryType
  delta: number
  balanceAfter: number
  attendanceId: string | null
  actorStaffId: string | null
  reason: string
  createdAt: string
}

export type SubscriptionDto = {
  id: string
  memberId: string
  planId: string
  planTermId: string
  planType: PlanType
  homeBranchId: string
  allowedBranchIds: string[]
  status: SubscriptionStatus
  startsAt: string | null
  endsAt: string | null
  activatedAt: string | null
  pricePaidEgp: string
  creditAppliedEgp: string
  promoCodeApplied: string | null
  autoRenew: boolean
  previousSubscriptionId: string | null
  planSnapshot: PlanSnapshotDto
  visitBalance: VisitBalanceDto | null
  suspendedAt: string | null
  suspendedReason: string | null
  cancelledAt: string | null
  refundedAt: string | null
  createdAt: string
  updatedAt: string
}

export type MemberAddonDto = {
  id: string
  memberId: string
  branchId: string
  addonId: string | null
  addonCode: string
  label: string
  quantity: number
  priceEgp: string
  status: AddonStatus
  expiresAt: string | null
  createdAt: string
}

export type RefundDto = {
  id: string
  paymentId: string
  amountEgp: string
  reason: string
  status: RefundStatus
  providerRefundId: string | null
  initiatedByStaffId: string | null
  createdAt: string
}

export type PaymentTransactionDto = {
  id: string
  reference: string
  purpose: PaymentPurpose
  subscriptionId: string | null
  addonPurchaseId: string | null
  ptPackageId: string | null
  orderId: string | null
  memberId: string | null
  branchId: string
  provider: PaymentProviderKey
  method: PaymentMethod
  amountEgp: string
  currency: string
  status: PaymentStatus
  isSimulated: boolean
  receiptStoragePath: string | null
  verifiedByStaffId: string | null
  verifiedAt: string | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
  refunds?: RefundDto[]
}

export type CheckoutResultDto = {
  subscription: SubscriptionDto
  payment: PaymentTransactionDto
  member: {
    id: string
    memberNumber: string
    identityStatus: IdentityStatus
    claimRequired: boolean
  }
  pricing: {
    listPriceEgp: string
    creditAppliedEgp: string
    discountEgp: string
    bonusDays: number
    payableEgp: string
    promoCodeApplied: string | null
  }
  checkoutToken: string
  providerCheckoutUrl: string | null
}
