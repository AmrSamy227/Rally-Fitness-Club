export const WHATSAPP_NUMBER = '201149935973'

export function whatsappLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

export const club = {
  name: 'Rally Fitness Club',
  phone: '+201149935973',
  email: 'amrsamihst@gmail.com',
  address: 'District 5, New Cairo, Egypt',
  whatsappHref: whatsappLink('Hi Rally, I would like to know more about joining.'),
  socials: [
    { name: 'Instagram', href: 'https://www.instagram.com/' },
    { name: 'Facebook', href: 'https://www.facebook.com/' },
    { name: 'TikTok', href: 'https://www.tiktok.com/' },
    { name: 'YouTube', href: 'https://www.youtube.com/' },
  ],
} as const

export const routes = {
  home: '/',
  locations: '/locations',
  memberships: '/memberships',
  offers: '/offers',
  classes: '/classes',
  facilities: '/facilities',
  trainers: '/trainers',
  nutrition: '/nutrition',
  community: '/community',
  reviews: '/reviews',
  shop: '/shop',
  contact: '/contact',
  designSystem: '/design-system',
  join: '/#join',
} as const

export type NavItem = { id: string; label: string; href: string }

export const clubNavItems: NavItem[] = [
  { id: 'locations', label: 'Locations', href: routes.locations },
  { id: 'facilities', label: 'Facilities', href: routes.facilities },
  { id: 'trainers', label: 'Trainers', href: routes.trainers },
  { id: 'community', label: 'Community', href: routes.community },
  { id: 'reviews', label: 'Reviews', href: routes.reviews },
]

export const mainNavItems: NavItem[] = [
  { id: 'classes', label: 'Classes', href: routes.classes },
  { id: 'memberships', label: 'Membership', href: routes.memberships },
  { id: 'nutrition', label: 'Nutrition', href: routes.nutrition },
  { id: 'offers', label: 'Offers', href: routes.offers },
  { id: 'shop', label: 'Shop', href: routes.shop },
  { id: 'contact', label: 'Contact', href: routes.contact },
]
