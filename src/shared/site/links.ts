/**
 * Every address on the site. `#/page` or `#/page/id` changes page; a bare `#id`
 * glides to a section of the page you are on. After a page change, an element whose
 * DOM id matches the route's `id` is scrolled to, if the page has one.
 */
export type PageName =
  | 'trainers'
  | 'classes'
  | 'facilities'
  | 'locations'
  | 'memberships'
  | 'offers'
  | 'reviews'
  | 'nutrition'
  | 'community'
  | 'shop'
  | 'contact'
export type RouteName = 'home' | 'trainer' | 'shop-nutrition' | 'product' | 'cart' | PageName
export type Route = { page: RouteName; id?: string }

export const links = {
  home: '#/',
  homeSection: (id: 'about' | 'training' | 'why' | 'stories') => `#/home/${id}`,
  trainers: '#/trainers',
  /** A trainer's own page, by `id` from data/trainers. */
  trainer: (id: string) => `#/trainers/${id}`,
  classes: '#/classes',
  /** The classes page with one class picked, by `id` from data/schedule. */
  classType: (id: string) => `#/classes/${id}`,
  facilities: '#/facilities',
  /** The facilities page at one space, by `id` from data/facilities. */
  facility: (id: string) => `#/facilities/${id}`,
  locations: '#/locations',
  /** The locations page at one branch, by `id` from data/branches. */
  location: (id: string) => `#/locations/${id}`,
  memberships: '#/memberships',
  offers: '#/offers',
  /** The offers page at one offer, by its id. */
  offer: (id: string) => `#/offers/${id}`,
  reviews: '#/reviews',
  nutrition: '#/nutrition',
  community: '#/community',
  shop: '#/shop',
  /** One category, by `id` from shop/data/categories. The food and drink ones have their own page. */
  shopCategory: (id: string) =>
    ['nutrition', 'drinks', 'snacks'].includes(id) ? `#/shop-nutrition/${id}` : `#/shop/${id}`,
  shopNutrition: '#/shop-nutrition',
  /** One collection, by `id` from shop/data/collections. */
  shopCollection: (id: string) =>
    id === 'nutrition' ? '#/shop-nutrition' : id === 'limited' ? '#/shop/limited' : `#/shop/collection-${id}`,
  wishlist: '#/shop/wishlist',
  /** A product's own page, by `id` from shop/data. */
  product: (id: string) => `#/product/${id}`,
  cart: '#/cart',
  checkout: '#/cart/checkout',
  contact: '#/contact',
  /** The inquiry form: the one on this page if it has one, otherwise Contact & Join. */
  join: '#join',
}

export function routeFrom(href: string): Route | null {
  const match = href.match(/^#\/([\w-]*)(?:\/([\w-]+))?$/)
  if (!match) return null
  const [, name, id] = match
  if (!name || name === 'home') return { page: 'home', id }
  if (name === 'trainers' && id) return { page: 'trainer', id }
  const page = PAGES.find((p) => p === name)
  return page ? { page, id } : null
}

const PAGES: RouteName[] = [
  'shop',
  'shop-nutrition',
  'product',
  'cart',
  'trainers',
  'classes',
  'facilities',
  'locations',
  'memberships',
  'offers',
  'reviews',
  'nutrition',
  'community',
  'contact',
]

export type NavItem = { id: string; label: string; href: string }

/** Behind "The club" in the menu, so the bar itself stays short. */
const clubPages: NavItem[] = [
  { id: 'locations', label: 'Locations', href: links.locations },
  { id: 'facilities', label: 'Facilities', href: links.facilities },
  { id: 'trainers', label: 'Trainers', href: links.trainers },
  { id: 'community', label: 'Community', href: links.community },
  { id: 'reviews', label: 'Reviews', href: links.reviews },
]

/** Always in the bar. */
const mainPages: NavItem[] = [
  { id: 'classes', label: 'Classes', href: links.classes },
  { id: 'memberships', label: 'Membership', href: links.memberships },
  { id: 'nutrition', label: 'Nutrition', href: links.nutrition },
  { id: 'offers', label: 'Offers', href: links.offers },
  { id: 'shop', label: 'Shop', href: links.shop },
  { id: 'contact', label: 'Contact', href: links.contact },
]

const homeItem: NavItem = { id: 'home', label: 'Home', href: links.home }

export type Nav = { home?: NavItem; club: NavItem[]; main: NavItem[] }

/** The landing page's menu: its own sections join "The club". */
export const homeNav: Nav = {
  club: [
    { id: 'about', label: 'About', href: '#about' },
    { id: 'training', label: 'Training', href: '#training' },
    ...clubPages,
  ],
  main: mainPages,
}

/** The menu on every inner page. */
export const pageNav: Nav = { home: homeItem, club: clubPages, main: mainPages }

export const homeFooterNav: NavItem[] = [...homeNav.club, ...mainPages]

/** The inner pages' footer also reaches the landing page's own sections. */
export const footerNav: NavItem[] = [
  homeItem,
  { id: 'about', label: 'About', href: links.homeSection('about') },
  { id: 'training', label: 'Training', href: links.homeSection('training') },
  ...clubPages,
  ...mainPages,
]

export const joinItem: NavItem = { id: 'join', label: 'Join Rally', href: links.join }
