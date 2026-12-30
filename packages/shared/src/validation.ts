import { z } from 'zod'
import {
  ACTIVATION_POLICIES,
  ASSIGNMENT_TYPES,
  BILLING_PERIODS,
  CATALOG_STATUSES,
  CLASS_ELIGIBILITY_MODES,
  CREDENTIAL_TYPES,
  CRM_ACTIVITY_TYPES,
  DAILY_VALIDITY_MODES,
  DISCOUNT_TYPES,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  NOTE_VISIBILITIES,
  OVERRIDE_EFFECTS,
  PAYMENT_METHODS,
  PAYMENT_PROVIDERS,
  PLAN_TYPES,
  PROMOTION_SCOPES,
  STAFF_STATUSES,
  TRAINER_STATUSES,
  TRAINING_MODES,
} from './enums'
import { PERMISSION_KEYS } from './permissions'

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase()
}

/** Normalizes Egyptian mobile numbers (Arabic numerals, +20, 0020, spaces/dashes) to 11 digits starting with 01[0125]. */
export function normalizeEgyptianMobile(input: string): string | null {
  const digits = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, '')
    .replace(/^(00)?20(?=0?1)/, '')
    .replace(/^1/, '01')
  return /^01[0125]\d{8}$/.test(digits) ? digits : null
}

export function formatEgyptianMobile(mobile: string): string {
  const normalized = normalizeEgyptianMobile(mobile) ?? mobile
  return normalized.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1 $2 $3')
}

export const egyptianMobileSchema = z
  .string()
  .trim()
  .min(1, 'Enter a mobile number so we can call you back.')
  .refine((value) => normalizeEgyptianMobile(value) !== null, {
    message: 'Use 11 digits starting with 010, 011, 012 or 015.',
  })

export const egpAmountSchema = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, 'Amount must be a valid EGP decimal string.')

export const leadInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name so we know who to ask for.'),
  phone: egyptianMobileSchema,
  goal: z.string().trim().optional(),
  preferredTime: z.string().trim().optional(),
  marketingLocationSlug: z.string().trim().optional(),
  planCode: z.string().trim().optional(),
  offerCode: z.string().trim().optional(),
  about: z.string().trim().optional(),
})

export type LeadInquiryInput = z.infer<typeof leadInquirySchema>

export const provisionalGuestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
  phone: egyptianMobileSchema.optional(),
  homeBranchId: z.string().uuid().optional(),
  trainingMode: z.enum(TRAINING_MODES).optional(),
  marketingConsent: z.boolean().optional(),
})
export type ProvisionalGuestInput = z.infer<typeof provisionalGuestSchema>

export const onboardingCompleteSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
  phone: egyptianMobileSchema.optional(),
  homeBranchId: z.string().uuid().optional(),
  trainingMode: z.enum(TRAINING_MODES).optional(),
  marketingConsent: z.boolean().optional(),
})
export type OnboardingCompleteInput = z.infer<typeof onboardingCompleteSchema>

export const claimProvisionalSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').optional(),
})
export type ClaimProvisionalInput = z.infer<typeof claimProvisionalSchema>

export const updateOwnMemberProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: egyptianMobileSchema.nullable().optional(),
  homeBranchId: z.string().uuid().nullable().optional(),
  trainingMode: z.enum(TRAINING_MODES).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.').nullable().optional(),
  emergencyContact: z.string().trim().max(160).nullable().optional(),
  marketingConsent: z.boolean().optional(),
})
export type UpdateOwnMemberProfileInput = z.infer<typeof updateOwnMemberProfileSchema>

export const staffOverrideInputSchema = z.object({
  permissionKey: z.enum(PERMISSION_KEYS),
  effect: z.enum(OVERRIDE_EFFECTS),
  reason: z.string().trim().min(3, 'Provide a brief reason for this override.').max(250),
})

export const createStaffSchema = z.object({
  authUserId: z.string().uuid(),
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  phone: egyptianMobileSchema.optional(),
  defaultBranchId: z.string().uuid().nullable().optional(),
  status: z.enum(STAFF_STATUSES).default('ACTIVE'),
  roleIds: z.array(z.string().uuid()).min(1, 'Assign at least one role.'),
  overrides: z.array(staffOverrideInputSchema).default([]),
})
export type CreateStaffInput = z.infer<typeof createStaffSchema>

export const inviteStaffSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  phone: egyptianMobileSchema.optional(),
  defaultBranchId: z.string().uuid().nullable().optional(),
  roleIds: z.array(z.string().uuid()).min(1, 'Assign at least one role.'),
  overrides: z.array(staffOverrideInputSchema).default([]),
})
export type InviteStaffInput = z.infer<typeof inviteStaffSchema>

export const updateStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: egyptianMobileSchema.nullable().optional(),
  defaultBranchId: z.string().uuid().nullable().optional(),
  status: z.enum(STAFF_STATUSES).optional(),
  roleIds: z.array(z.string().uuid()).min(1, 'At least one role is required.').optional(),
  overrides: z.array(staffOverrideInputSchema).optional(),
  reason: z.string().trim().max(250).optional(),
})
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>

// ============================================================
// Phase 04 — Expanded Membership Catalog, Access & Payments
// ============================================================

export const createBenefitSchema = z.object({
  code: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  groupName: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(''),
  requiresAmenity: z.string().trim().max(60).nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
})
export type CreateBenefitInput = z.infer<typeof createBenefitSchema>

export const updateBenefitSchema = createBenefitSchema.partial()
export type UpdateBenefitInput = z.infer<typeof updateBenefitSchema>

export const createPlanTermSchema = z.object({
  termCode: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/),
  label: z.string().trim().min(1).max(80),
  billingPeriod: z.enum(BILLING_PERIODS).default('CUSTOM'),
  durationDays: z.number().int().positive().nullable().optional(),
  includedVisits: z.number().int().positive().nullable().optional(),
  priceEgp: egpAmountSchema.nullable().optional(),
  promoPriceEgp: egpAmountSchema.nullable().optional(),
  isActive: z.boolean().default(false),
  isPublic: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
})
export type CreatePlanTermInput = z.infer<typeof createPlanTermSchema>

export const updatePlanTermSchema = createPlanTermSchema.partial()
export type UpdatePlanTermInput = z.infer<typeof updatePlanTermSchema>

export const createMembershipPlanSchema = z.object({
  code: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(200).default(''),
  description: z.string().trim().max(1000).default(''),
  planType: z.enum(PLAN_TYPES),
  catalogStatus: z.enum(CATALOG_STATUSES).default('DRAFT'),
  dailyValidityMode: z.enum(DAILY_VALIDITY_MODES).nullable().optional(),
  activationPolicy: z.enum(ACTIVATION_POLICIES).default('IMMEDIATE_ON_PAYMENT'),
  classEligibilityMode: z.enum(CLASS_ELIGIBILITY_MODES).default('NONE'),
  autoRenewAllowed: z.boolean().default(false),
  sameDayReentryAllowed: z.boolean().default(false),
  allowedBranchIds: z.array(z.string().uuid()).default([]),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(false),
  isActive: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
})
export type CreateMembershipPlanInput = z.infer<typeof createMembershipPlanSchema>

export const updateMembershipPlanSchema = createMembershipPlanSchema.partial().omit({ code: true })
export type UpdateMembershipPlanInput = z.infer<typeof updateMembershipPlanSchema>

export const createPromotionSchema = z.object({
  code: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_-]+$/),
  category: z.string().trim().min(2).max(40).default('seasonal'),
  title: z.string().trim().min(2).max(160),
  badge: z.string().trim().max(60).default(''),
  summary: z.string().trim().max(500).default(''),
  terms: z.string().trim().max(500).default(''),
  discountLabel: z.string().trim().max(80).default(''),
  scope: z.enum(PROMOTION_SCOPES).default('MEMBERSHIP'),
  discountType: z.enum(DISCOUNT_TYPES),
  discountValue: egpAmountSchema,
  minPurchaseEgp: egpAmountSchema.nullable().optional(),
  maxDiscountEgp: egpAmountSchema.nullable().optional(),
  applicablePlanTypes: z.array(z.enum(PLAN_TYPES)).min(1).default(['TIME_BASED']),
  applicablePlanCodes: z.array(z.string().trim().min(1)).default([]),
  maxRedemptions: z.number().int().positive().nullable().optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  isActive: z.boolean().default(true),
  isDemo: z.boolean().default(false),
})
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>

export const updatePromotionSchema = createPromotionSchema.partial().omit({ code: true })
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>

export const validatePromotionSchema = z.object({
  code: z.string().trim().min(2).max(40),
  planCode: z.string().trim().min(2).max(60),
  termCode: z.string().trim().min(1).max(40),
})
export type ValidatePromotionInput = z.infer<typeof validatePromotionSchema>

export const coachingSelectionSchema = z.object({
  trainingMode: z.enum(TRAINING_MODES).optional(),
  preferredTrainerId: z.string().uuid().nullable().optional(),
  preferredClassId: z.string().trim().max(40).nullable().optional(),
  preferredClassName: z.string().trim().max(80).nullable().optional(),
  preferredSlotId: z.string().trim().max(60).nullable().optional(),
  preferredSlotLabel: z.string().trim().max(120).nullable().optional(),
})
export type CoachingSelectionInput = z.infer<typeof coachingSelectionSchema>

export const subscriptionCheckoutSchema = z.object({
  planCode: z.string().trim().min(2).max(60),
  termCode: z.string().trim().min(1).max(40),
  branchId: z.string().uuid(),
  provider: z.enum(PAYMENT_PROVIDERS).default('MOCK_SANDBOX'),
  method: z.enum(PAYMENT_METHODS).optional(),
  promoCode: z.string().trim().min(2).max(40).optional(),
  autoRenew: z.boolean().optional(),
  scheduledStartAt: z.string().datetime().optional(),
  coachingSelection: coachingSelectionSchema.optional(),
  guest: z
    .object({
      email: z.string().trim().email('Enter a valid email address.'),
      fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
      phone: egyptianMobileSchema.optional(),
      marketingConsent: z.boolean().optional(),
    })
    .optional(),
})
export type SubscriptionCheckoutInput = z.infer<typeof subscriptionCheckoutSchema>

export const subscriptionRenewSchema = z.object({
  termCode: z.string().trim().min(1).max(40).optional(),
  branchId: z.string().uuid().optional(),
  provider: z.enum(PAYMENT_PROVIDERS).default('MOCK_SANDBOX'),
  method: z.enum(PAYMENT_METHODS).optional(),
  promoCode: z.string().trim().min(2).max(40).optional(),
})
export type SubscriptionRenewInput = z.infer<typeof subscriptionRenewSchema>

export const subscriptionChangePlanSchema = z.object({
  targetPlanCode: z.string().trim().min(2).max(60),
  targetTermCode: z.string().trim().min(1).max(40),
  changeMode: z.enum(['UPGRADE', 'DOWNGRADE']),
  provider: z.enum(PAYMENT_PROVIDERS).default('MOCK_SANDBOX'),
  method: z.enum(PAYMENT_METHODS).optional(),
  promoCode: z.string().trim().min(2).max(40).optional(),
})
export type SubscriptionChangePlanInput = z.infer<typeof subscriptionChangePlanSchema>

export const adminCreateSubscriptionSchema = z.object({
  memberId: z.string().uuid(),
  planCode: z.string().trim().min(2).max(60),
  termCode: z.string().trim().min(1).max(40),
  branchId: z.string().uuid(),
  provider: z.enum(['RECEPTION_POS', 'MANUAL_TRANSFER', 'MOCK_SANDBOX']).default('RECEPTION_POS'),
  method: z.enum(PAYMENT_METHODS).default('CASH'),
  promoCode: z.string().trim().min(2).max(40).optional(),
  scheduledStartAt: z.string().datetime().optional(),
  activateImmediately: z.boolean().default(true),
  reason: z.string().trim().min(3).max(250).optional(),
})
export type AdminCreateSubscriptionInput = z.infer<typeof adminCreateSubscriptionSchema>

export const adminSubscriptionStatusSchema = z.object({
  action: z.enum(['SUSPEND', 'REACTIVATE', 'CANCEL', 'EXTEND']),
  extendDays: z.number().int().positive().max(365).optional(),
  reason: z.string().trim().min(3, 'Provide a reason for this subscription change.').max(300),
})
export type AdminSubscriptionStatusInput = z.infer<typeof adminSubscriptionStatusSchema>

export const adminVisitAdjustmentSchema = z.object({
  delta: z.number().int().refine((v) => v !== 0, 'Delta cannot be zero.'),
  entryType: z.enum(['ADMIN_ADJUSTMENT', 'REVERSAL']).default('ADMIN_ADJUSTMENT'),
  reason: z.string().trim().min(3, 'Provide a reason for this visit adjustment.').max(300),
})
export type AdminVisitAdjustmentInput = z.infer<typeof adminVisitAdjustmentSchema>

export const mockCompletePaymentSchema = z.object({
  outcome: z.enum(['SUCCEEDED', 'FAILED', 'CANCELLED']),
  checkoutToken: z.string().trim().min(10).optional(),
})
export type MockCompletePaymentInput = z.infer<typeof mockCompletePaymentSchema>

export const uploadReceiptSchema = z.object({
  receiptStoragePath: z.string().trim().min(3).max(300),
  transferReference: z.string().trim().min(2).max(120).optional(),
  checkoutToken: z.string().trim().min(10).optional(),
})
export type UploadReceiptInput = z.infer<typeof uploadReceiptSchema>

export const verifyManualPaymentSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().min(3, 'Provide a verification or rejection reason.').max(300),
})
export type VerifyManualPaymentInput = z.infer<typeof verifyManualPaymentSchema>

export const refundPaymentSchema = z.object({
  amountEgp: egpAmountSchema.optional(),
  reason: z.string().trim().min(3, 'Provide a reason for this refund.').max(300),
  waiveUnusedVisitCap: z.boolean().default(false),
})
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>

// ============================================================
// Phase 05 — Digital Card, Reception & Attendance
// ============================================================

export const revokeCardSchema = z.object({
  reason: z.string().trim().min(3, 'Provide a reason for revoking this digital card.').max(300),
})
export type RevokeCardInput = z.infer<typeof revokeCardSchema>

export const receptionCheckInSchema = z
  .object({
    branchId: z.string().uuid(),
    accessPointId: z.string().uuid().optional(),
    credentialType: z.enum(CREDENTIAL_TYPES),
    credentialValue: z.string().trim().min(2).max(200).optional(),
    memberId: z.string().uuid().optional(),
  })
  .refine(
    (data) => Boolean(data.credentialValue) || (data.credentialType === 'MANUAL' && Boolean(data.memberId)),
    {
      message: 'Provide credentialValue (QR/barcode/member number) or memberId for manual check-in.',
      path: ['credentialValue'],
    },
  )
export type ReceptionCheckInInput = z.infer<typeof receptionCheckInSchema>

export const attendanceCorrectionSchema = z.object({
  correctionNote: z.string().trim().min(3, 'Provide an explanation for this attendance correction.').max(400),
  checkedOutAt: z.string().datetime({ offset: true }).optional(),
})
export type AttendanceCorrectionInput = z.infer<typeof attendanceCorrectionSchema>

// ============================================================
// Phase 06 — Trainers & Personal Training Management
// ============================================================

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/

export const createTrainerProfileSchema = z.object({
  staffId: z.string().uuid().nullable().optional(),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  displayName: z.string().trim().min(2).max(120),
  focus: z.string().trim().min(2).max(160),
  bio: z.string().trim().max(1500).default(''),
  specialties: z.array(z.string().trim().min(2).max(60)).default([]),
  qualifications: z.array(z.string().trim().min(2).max(120)).default([]),
  experienceYears: z.number().int().min(0).max(60).default(0),
  photoUrl: z.string().trim().max(300).nullable().optional(),
  primaryBranchId: z.string().uuid().nullable().optional(),
  assignedBranchIds: z.array(z.string().uuid()).default([]),
  status: z.enum(TRAINER_STATUSES).default('ACTIVE'),
  isBookable: z.boolean().default(true),
  isPublic: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  internalNotes: z.string().trim().max(1000).nullable().optional(),
})
export type CreateTrainerProfileInput = z.infer<typeof createTrainerProfileSchema>

export const updateTrainerProfileSchema = createTrainerProfileSchema.partial()
export type UpdateTrainerProfileInput = z.infer<typeof updateTrainerProfileSchema>

export const updateTrainerStatusSchema = z.object({
  status: z.enum(TRAINER_STATUSES),
  isBookable: z.boolean().optional(),
  reason: z.string().trim().min(3).max(300),
})
export type UpdateTrainerStatusInput = z.infer<typeof updateTrainerStatusSchema>

export const trainerAvailabilitySlotSchema = z.object({
  branchId: z.string().uuid(),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(hhmmRegex, 'Use HH:MM 24h format.'),
  endTime: z.string().regex(hhmmRegex, 'Use HH:MM 24h format.'),
  breakStart: z.string().regex(hhmmRegex, 'Use HH:MM 24h format.').nullable().optional(),
  breakEnd: z.string().regex(hhmmRegex, 'Use HH:MM 24h format.').nullable().optional(),
  isActive: z.boolean().default(true),
})

export const replaceTrainerAvailabilitySchema = z.object({
  slots: z.array(trainerAvailabilitySlotSchema),
})
export type ReplaceTrainerAvailabilityInput = z.infer<typeof replaceTrainerAvailabilitySchema>

export const createTrainerExceptionSchema = z.object({
  branchId: z.string().uuid().nullable().optional(),
  exceptionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  isDayOff: z.boolean().default(true),
  startTime: z.string().regex(hhmmRegex).nullable().optional(),
  endTime: z.string().regex(hhmmRegex).nullable().optional(),
  reason: z.string().trim().min(2).max(300),
})
export type CreateTrainerExceptionInput = z.infer<typeof createTrainerExceptionSchema>

export const createPtPlanSchema = z.object({
  code: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(''),
  sessionsIncluded: z.number().int().positive().max(200),
  validityDays: z.number().int().positive().max(730),
  priceEgp: egpAmountSchema.nullable().optional(),
  allowedBranchIds: z.array(z.string().uuid()).default([]),
  eligibleSpecialties: z.array(z.string().trim().min(2).max(60)).default([]),
  catalogStatus: z.enum(CATALOG_STATUSES).default('DRAFT'),
  isActive: z.boolean().default(false),
  isPublic: z.boolean().default(false),
  isDemo: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
})
export type CreatePtPlanInput = z.infer<typeof createPtPlanSchema>

export const updatePtPlanSchema = createPtPlanSchema.partial()
export type UpdatePtPlanInput = z.infer<typeof updatePtPlanSchema>

export const assignMemberTrainerSchema = z.object({
  trainerId: z.string().uuid(),
  assignmentType: z.enum(ASSIGNMENT_TYPES).default('PRIMARY'),
  branchId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  endedReason: z.string().trim().max(300).optional(),
})
export type AssignMemberTrainerInput = z.infer<typeof assignMemberTrainerSchema>

export const createPtBookingSchema = z.object({
  trainerId: z.string().uuid(),
  ptPackageId: z.string().uuid(),
  branchId: z.string().uuid(),
  scheduledStart: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().min(30).max(120).default(60),
  sessionNotes: z.string().trim().max(500).nullable().optional(),
})
export type CreatePtBookingInput = z.infer<typeof createPtBookingSchema>

export const cancelPtBookingSchema = z.object({
  reason: z.string().trim().min(3).max(300),
})
export type CancelPtBookingInput = z.infer<typeof cancelPtBookingSchema>

export const reschedulePtBookingSchema = z.object({
  scheduledStart: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().min(30).max(120).default(60),
  reason: z.string().trim().min(3).max(300),
})
export type ReschedulePtBookingInput = z.infer<typeof reschedulePtBookingSchema>

export const completePtSessionSchema = z.object({
  sessionNotes: z.string().trim().max(1000).nullable().optional(),
  progressNotes: z.string().trim().max(1000).nullable().optional(),
})
export type CompletePtSessionInput = z.infer<typeof completePtSessionSchema>

export const noShowPtSessionSchema = z.object({
  reason: z.string().trim().min(3).max(300).default('Member did not attend scheduled PT session.'),
})
export type NoShowPtSessionInput = z.infer<typeof noShowPtSessionSchema>

export const adminCreatePtPackageSchema = z.object({
  memberId: z.string().uuid(),
  ptPlanId: z.string().uuid(),
  branchId: z.string().uuid(),
  assignedTrainerId: z.string().uuid().nullable().optional(),
  activateImmediately: z.boolean().default(true),
})
export type AdminCreatePtPackageInput = z.infer<typeof adminCreatePtPackageSchema>

// ============================================================
// Phase 07 — Admin Operations Center & Internal CRM
// ============================================================

export const createLeadSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().nullable().optional(),
  phone: egyptianMobileSchema.nullable().optional(),
  source: z.enum(LEAD_SOURCES).default('WEBSITE'),
  interestedBranchId: z.string().uuid().nullable().optional(),
  interestedService: z.string().trim().max(120).nullable().optional(),
  assignedStaffId: z.string().uuid().nullable().optional(),
  priority: z.enum(LEAD_PRIORITIES).default('NORMAL'),
  notes: z.string().trim().max(1000).nullable().optional(),
  nextFollowUpAt: z.string().datetime({ offset: true }).nullable().optional(),
})
export type CreateLeadInput = z.infer<typeof createLeadSchema>

export const updateLeadSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().nullable().optional(),
  phone: egyptianMobileSchema.nullable().optional(),
  source: z.enum(LEAD_SOURCES).optional(),
  interestedBranchId: z.string().uuid().nullable().optional(),
  interestedService: z.string().trim().max(120).nullable().optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  lostReason: z.string().trim().max(300).nullable().optional(),
  nextFollowUpAt: z.string().datetime({ offset: true }).nullable().optional(),
})
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>

export const assignLeadSchema = z.object({
  assignedStaffId: z.string().uuid().nullable(),
  reason: z.string().trim().max(300).optional(),
})
export type AssignLeadInput = z.infer<typeof assignLeadSchema>

export const createCrmActivitySchema = z.object({
  activityType: z.enum(CRM_ACTIVITY_TYPES),
  visibility: z.enum(NOTE_VISIBILITIES).default('ALL_STAFF'),
  description: z.string().trim().min(2).max(1000),
  outcome: z.string().trim().max(300).nullable().optional(),
  followUpAt: z.string().datetime({ offset: true }).nullable().optional(),
})
export type CreateCrmActivityInput = z.infer<typeof createCrmActivitySchema>

export const convertLeadSchema = z.object({
  homeBranchId: z.string().uuid().optional(),
  notes: z.string().trim().max(400).optional(),
})
export type ConvertLeadInput = z.infer<typeof convertLeadSchema>

export const adminUpdateMemberSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: egyptianMobileSchema.nullable().optional(),
  homeBranchId: z.string().uuid().nullable().optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'ARCHIVED']).optional(),
  trainingMode: z.enum(TRAINING_MODES).optional(),
  reason: z.string().trim().min(3).max(300).optional(),
})
export type AdminUpdateMemberInput = z.infer<typeof adminUpdateMemberSchema>

export const adminUpdateBranchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().min(3).max(240).optional(),
  phone: z.string().trim().min(5).max(40).optional(),
  isActive: z.boolean().optional(),
})
export type AdminUpdateBranchInput = z.infer<typeof adminUpdateBranchSchema>

export const adminUpdateSettingSchema = z.object({
  valueJson: z.unknown(),
  reason: z.string().trim().min(3).max(300),
})
export type AdminUpdateSettingInput = z.infer<typeof adminUpdateSettingSchema>
