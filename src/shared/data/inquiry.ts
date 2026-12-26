export const goals = ['Get stronger', 'Build endurance', 'Lose weight', 'Move better', 'Just get started']
export const times = ['Morning', 'Afternoon', 'Evening']

/** 11 local digits, or null. Accepts +20, 0020, spaces, dashes and Arabic numerals. */
export function egyptianMobile(input: string) {
  const digits = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, '')
    .replace(/^(00)?20(?=0?1)/, '')
    .replace(/^1/, '01')
  return /^01[0125]\d{8}$/.test(digits) ? digits : null
}

export const spaced = (mobile: string) => mobile.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1 $2 $3')

export function nameError(name: string) {
  return name.trim().length < 2 ? 'Enter your name so we know who to ask for.' : ''
}

export function phoneError(phone: string) {
  if (!phone.trim()) return 'Enter a mobile number so we can call you back.'
  return egyptianMobile(phone) ? '' : 'Use 11 digits starting with 010, 011, 012 or 015.'
}
