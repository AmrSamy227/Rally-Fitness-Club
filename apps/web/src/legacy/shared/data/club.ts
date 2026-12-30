/**
 * PLACEHOLDER: the one WhatsApp setting for the whole site. Put the club's number
 * here in international digits, e.g. '20XXXXXXXXXX'. While it is empty, WhatsApp
 * opens with the message written and asks who to send it to.
 */
export const WHATSAPP_NUMBER = '201149935973'

/** A WhatsApp link with the message already written. */
export function whatsappLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

/** PLACEHOLDERS. Replace every value here with the club's real details. */
export const club = {
  name: 'Rally Fitness Club',
  phone: '+201149935973',
  email: 'amrsamihst@gmail.com',
  address: 'Street address, district, Egypt',
  /** Opens WhatsApp with a general message. */
  whatsappHref: whatsappLink('Hi Rally, I would like to know more about joining.'),
  /** Platform home pages until the club's own profiles are added. */
  socials: [
    { name: 'Instagram', href: 'https://www.instagram.com/' },
    { name: 'Facebook', href: 'https://www.facebook.com/' },
    { name: 'TikTok', href: 'https://www.tiktok.com/' },
    { name: 'YouTube', href: 'https://www.youtube.com/' },
  ],
}
