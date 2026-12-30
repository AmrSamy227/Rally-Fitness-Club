import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

/** Slides the bag in over the page. Only pages with a CartDrawer show it: every ShopPage except the cart. */
export const openCart = () => set(true)
export const closeCart = () => set(false)

export const useCartOpen = () => useSyncExternalStore(subscribe, () => open, () => false)

function set(next: boolean) {
  open = next
  listeners.forEach((tell) => tell())
}

function subscribe(tell: () => void) {
  listeners.add(tell)
  return () => {
    listeners.delete(tell)
  }
}
