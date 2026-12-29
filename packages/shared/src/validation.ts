import { z } from 'zod'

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
