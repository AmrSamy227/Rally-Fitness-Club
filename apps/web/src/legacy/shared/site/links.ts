'use client'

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

export const links = {
  home: '/',
  homeSection: (id: 'about' | 'training' | 'why' | 'stories') => `/#${id}`,
  trainers: '/trainers',
  trainer: (id: string) => `/trainers/${encodeURIComponent(id)}`,
  classes: '/classes',
  classType: (id: string) => `/classes?type=${encodeURIComponent(id)}`,
  facilities: '/facilities',
  facility: (id: string) => `/facilities#${id}`,
  locations: '/locations',
  location: (id: string) => `/locations?branch=${encodeURIComponent(id)}`,
  memberships: '/memberships',
  offers: '/offers',
  offer: (id: string) => `/offers?offer=${encodeURIComponent(id)}`,
  reviews: '/reviews',
  nutrition: '/nutrition',
  community: '/community',
  shop: '/shop',
  shopCategory: (id: string) => `/shop?category=${encodeURIComponent(id)}`,
  shopNutrition: '/shop?category=nutrition',
  shopCollection: (id: string) =>
    id === 'nutrition'
      ? '/shop?category=nutrition'
      : id === 'limited'
        ? '/shop?category=limited'
        : `/shop?category=collection-${encodeURIComponent(id)}`,
  wishlist: '/shop?category=wishlist',
  product: (id: string) => `/shop?product=${encodeURIComponent(id)}`,
  cart: '/shop?cart=1',
  checkout: '/shop?cart=1&checkout=1',
  contact: '/contact',
  join: '#join',
}
