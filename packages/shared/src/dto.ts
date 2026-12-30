import type {
  AccessCredentialStatus,
  AccessDecision,
  ActivationPolicy,
  AddonStatus,
  AssignmentType,
  BillingPeriod,
  CatalogStatus,
  ClassEligibilityMode,
  CredentialType,
  CrmActivityType,
  DailyValidityMode,
  DiscountType,
  IdentityStatus,
  LeadPriority,
  LeadSource,
  LeadStatus,
  LocationStatus,
  MemberStatus,
  NoteVisibility,
  OverrideEffect,
  PaymentMethod,
  PaymentProviderKey,
  PaymentPurpose,
  PaymentStatus,
  PlanType,
  PromotionScope,
  PtLedgerEntryType,
  PtPackageStatus,
  PtSessionStatus,
  RefundStatus,
  RoleKey,
  StaffStatus,
  SubscriptionStatus,
  TrainerStatus,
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

export type CoachingSelectionDto = {
  trainingMode?: TrainingMode
  preferredTrainerId?: string | null
  preferredTrainerName?: string | null
  preferredClassId?: string | null
  preferredClassName?: string | null
  preferredSlotId?: string | null
  preferredSlotLabel?: string | null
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
  coachingSelection?: CoachingSelectionDto | null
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

// ============================================================
// Phase 05 — Digital Card, Reception & Attendance
// ============================================================

export type DigitalCardDto = {
  credentialId: string
  memberId: string
  memberNumber: string
  memberName: string
  status: AccessCredentialStatus
  tokenPrefix: string
  qrPayload: string | null
  barcodeValue: string
  issuedAt: string
  revokedAt: string | null
  revokedReason: string | null
}

export type AccessPointDto = {
  id: string
  branchId: string
  code: string
  name: string
  requiredEntitlementCode: string | null
  isActive: boolean
}

export type AttendanceRecordDto = {
  id: string
  memberId: string
  memberNumber?: string
  memberName?: string
  subscriptionId: string
  planName?: string
  branchId: string
  branchName?: string
  accessPointId: string
  accessPointName?: string
  credentialType: CredentialType
  checkedInAt: string
  checkedOutAt: string | null
  receptionStaffId: string | null
  isCorrected: boolean
  correctionNote: string | null
}

export type AccessLogDto = {
  id: string
  branchId: string
  branchName?: string
  accessPointId: string | null
  accessPointName?: string | null
  credentialId: string | null
  memberId: string | null
  memberNumber?: string | null
  memberName?: string | null
  rawMethod: CredentialType
  decision: AccessDecision
  denialReason: string | null
  receptionStaffId: string | null
  attendanceId: string | null
  createdAt: string
}

export type CheckInResultDto = {
  decision: AccessDecision
  reason: string | null
  replayed: boolean
  visitDeducted: boolean
  visitsRemaining: number | null
  sameDayReentry: boolean
  member: {
    id: string
    memberNumber: string
    fullName: string
    status: MemberStatus
  } | null
  subscription: {
    id: string
    planName: string
    planType: PlanType
    status: SubscriptionStatus
    endsAt: string | null
  } | null
  attendance: AttendanceRecordDto | null
  accessLogId: string
}

export type ReceptionLookupItemDto = {
  id: string
  memberNumber: string
  fullName: string
  phoneNormalized: string | null
  emailNormalized: string | null
  status: MemberStatus
  openAttendanceId: string | null
  openCheckedInAt: string | null
  activeSubscription: {
    id: string
    planName: string
    planType: PlanType
    status: SubscriptionStatus
    endsAt: string | null
    visitsRemaining: number | null
  } | null
}

// ============================================================
// Phase 06 — Trainers & Personal Training Management
// ============================================================

export type TrainerAvailabilityDto = {
  id: string
  trainerId: string
  branchId: string
  branchName?: string
  dayOfWeek: number
  startTime: string
  endTime: string
  breakStart: string | null
  breakEnd: string | null
  isActive: boolean
}

export type TrainerAvailabilityExceptionDto = {
  id: string
  trainerId: string
  branchId: string | null
  exceptionDate: string
  isDayOff: boolean
  startTime: string | null
  endTime: string | null
  reason: string
}

export type TrainerProfileDto = {
  id: string
  staffId: string | null
  slug: string
  displayName: string
  focus: string
  bio: string
  specialties: string[]
  qualifications: string[]
  experienceYears: number
  photoUrl: string | null
  primaryBranchId: string | null
  assignedBranchIds: string[]
  status: TrainerStatus
  isBookable: boolean
  isPublic: boolean
  sortOrder: number
  internalNotes?: string | null
  availability?: TrainerAvailabilityDto[]
}

export type PtPlanDto = {
  id: string
  code: string
  name: string
  description: string
  sessionsIncluded: number
  validityDays: number
  priceEgp: string | null
  allowedBranchIds: string[]
  eligibleSpecialties: string[]
  catalogStatus: CatalogStatus
  isActive: boolean
  isPublic: boolean
  isDemo: boolean
  sortOrder: number
}

export type TrainerAssignmentDto = {
  id: string
  memberId: string
  memberNumber?: string
  memberName?: string
  trainerId: string
  trainerName?: string
  trainerSlug?: string
  assignmentType: AssignmentType
  branchId: string | null
  isActive: boolean
  startedAt: string
  endedAt: string | null
  endedReason: string | null
  notes?: string | null
}

export type MemberPtPackageDto = {
  id: string
  memberId: string
  ptPlanId: string
  planCode: string
  planName: string
  branchId: string
  assignedTrainerId: string | null
  assignedTrainerName?: string | null
  sessionsTotal: number
  sessionsUsed: number
  sessionsRemaining: number
  startsAt: string | null
  expiresAt: string | null
  status: PtPackageStatus
}

export type PtSessionDto = {
  id: string
  ptPackageId: string
  memberId: string
  memberNumber?: string
  memberName?: string
  trainerId: string
  trainerName?: string
  branchId: string
  branchName?: string
  scheduledStart: string
  scheduledEnd: string
  status: PtSessionStatus
  completedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  rescheduleCount: number
  sessionNotes: string | null
  progressNotes?: string | null
  checkedInAt: string | null
  createdAt: string
}

export type PtSlotDto = {
  start: string
  end: string
  branchId: string
  available: boolean
}

export type PtSessionLedgerDto = {
  id: string
  ptPackageId: string
  ptSessionId: string | null
  entryType: PtLedgerEntryType
  delta: number
  balanceAfter: number
  actorStaffId: string | null
  reason: string
  createdAt: string
}

// ============================================================
// Phase 07 — Admin Operations Center & Internal CRM
// ============================================================

export type LeadDto = {
  id: string
  fullName: string
  emailNormalized: string | null
  phoneNormalized: string | null
  source: LeadSource
  interestedBranchId: string | null
  interestedBranchName?: string | null
  interestedService: string | null
  assignedStaffId: string | null
  assignedStaffName?: string | null
  status: LeadStatus
  priority: LeadPriority
  notes: string | null
  lostReason: string | null
  nextFollowUpAt: string | null
  convertedMemberId: string | null
  convertedAt: string | null
  createdAt: string
  updatedAt: string
}

export type CrmActivityDto = {
  id: string
  leadId: string | null
  memberId: string | null
  branchId: string | null
  actorStaffId: string | null
  actorStaffName?: string | null
  activityType: CrmActivityType
  visibility: NoteVisibility
  description: string
  outcome: string | null
  followUpAt: string | null
  followUpCompletedAt: string | null
  createdAt: string
}

export type TimelineEventDto = {
  id: string
  category: 'CRM' | 'SUBSCRIPTION' | 'PAYMENT' | 'ATTENDANCE' | 'PT' | 'AUDIT'
  title: string
  detail: string
  occurredAt: string
  visibility?: NoteVisibility
}

export type AdminOverviewDto = {
  generatedAt: string
  timezone: 'Africa/Cairo'
  members: {
    total: number
    active: number
    suspended: number
    newLast30Days: number
  }
  subscriptions: {
    active: number
    pendingPayment: number
    scheduled: number
    expiringSoon: number
    expired: number
    byPlan: Array<{ planName: string; count: number }>
  }
  attendance: {
    todayCheckIns: number
    currentlyCheckedIn: number
  }
  pt: {
    upcomingSessions: number
    completedSessions: number
    cancelledSessions: number
    activeTrainers: number
  }
  crm: {
    openLeads: number
    newLeads: number
    followUpsDue: number
    overdueFollowUps: number
    conversionRatePct: number
  }
  revenue: {
    recordedEgp: string
    pendingVerificationCount: number
    refundedEgp: string
  }
}

export type AdminOverviewTrendPointDto = {
  date: string
  checkIns: number
  revenueEgp: string
  newLeads: number
}

export type AdminMemberDetailDto = {
  member: MemberProfileDto & { homeBranchName?: string | null }
  subscriptions: SubscriptionDto[]
  payments: PaymentTransactionDto[]
  attendance: AttendanceRecordDto[]
  ptPackages: MemberPtPackageDto[]
  trainerAssignments: TrainerAssignmentDto[]
  timeline: TimelineEventDto[]
}

export type AdminBranchSummaryDto = PublicBranchDto & {
  isActive: boolean
  activeMembersCount: number
  activeStaffCount: number
  todayCheckIns: number
  activeSubscriptionsCount: number
}

export type SiteSettingDto = {
  key: string
  valueJson: unknown
  description: string
  isPublic: boolean
  editable: boolean
  updatedByActorId: string | null
  updatedAt: string
}

export type AuditLogDto = {
  id: string
  actorId: string | null
  actorRole: string | null
  action: string
  entityType: string
  entityId: string
  branchId: string | null
  requestId: string | null
  reason: string | null
  metadataJson: Record<string, unknown>
  createdAt: string
}
