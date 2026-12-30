import { z } from 'zod'
import { OVERRIDE_EFFECTS, STAFF_STATUSES, TRAINING_MODES } from './enums'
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
