import { useMemo, useSyncExternalStore } from 'react'

import { productOf } from './data'
import type { ColourId, Product } from './types'

/** What was picked on a product. Leave out what it does not offer. */
export type Choice = { colour?: ColourId; size?: string; flavour?: string }
export type Line = Choice & { id: string; qty: number }
/** A line with its product, as the bag shows it. */
export type BagLine = Line & { key: string; product: Product; total: number }

type State = {
  bag: Line[]
  saved: string[]
  /** The last thing added, for the confirmation. `at` changes every time. */
  added: { key: string; at: number } | null
}

const STORED = 'rally-shop'
const EMPTY: State = { bag: [], saved: [], added: null }

let state = load()
const listeners = new Set<() => void>()

export const lineKey = (l: Choice & { id: string }) => [l.id, l.colour, l.size, l.flavour].map((v) => v ?? '').join('|')

/** Adds to the bag, joining a line with the same choices. Never more than is in stock. */
export function addToBag(id: string, choice: Choice = {}, qty = 1) {
  const key = lineKey({ id, ...choice })
  const line = state.bag.find((l) => lineKey(l) === key)
  const bag = line ? state.bag : [...state.bag, { id, ...choice, qty: 0 }]
  set({ bag: withQty(bag, key, (line?.qty ?? 0) + qty), added: { key, at: Date.now() } })
}

/** 0 takes the line out. */
export const setQty = (key: string, qty: number) => set({ bag: withQty(state.bag, key, qty) })
export const removeLine = (key: string) => setQty(key, 0)
export const clearBag = () => set({ bag: [], added: null })
export const dismissAdded = () => set({ added: null })

export const toggleSaved = (id: string) =>
  set({ saved: state.saved.includes(id) ? state.saved.filter((s) => s !== id) : [...state.saved, id] })

export function useShop() {
  const now = useSyncExternalStore(subscribe, () => state, () => EMPTY)
  return useMemo(() => {
    const lines = now.bag.flatMap<BagLine>((l) => {
      const product = productOf(l.id)
      return product ? [{ ...l, key: lineKey(l), product, total: product.price * l.qty }] : []
    })
    return {
      lines,
      /** Pieces in the bag. */
      count: lines.reduce((n, l) => n + l.qty, 0),
      /** Demo EGP. */
      subtotal: lines.reduce((n, l) => n + l.total, 0),
      saved: now.saved.flatMap((id) => productOf(id) ?? []),
      isSaved: (id: string) => now.saved.includes(id),
      added: now.added,
    }
  }, [now])
}

function withQty(bag: Line[], key: string, qty: number) {
  return bag.flatMap((l) => {
    if (lineKey(l) !== key) return [l]
    const most = productOf(l.id)?.stock ?? 0
    const next = Math.min(qty, most)
    return next > 0 ? [{ ...l, qty: next }] : []
  })
}

function set(change: Partial<State>) {
  state = { ...state, ...change }
  try {
    window.localStorage.setItem(STORED, JSON.stringify({ bag: state.bag, saved: state.saved }))
  } catch {
    // Storage is off in some private windows: the bag then lasts until the page closes.
  }
  listeners.forEach((tell) => tell())
}

function load(): State {
  try {
    const kept = JSON.parse(window.localStorage.getItem(STORED) ?? '{}')
    return {
      bag: Array.isArray(kept.bag) ? kept.bag.filter((l: Line) => typeof l?.id === 'string' && l.qty > 0) : [],
      saved: Array.isArray(kept.saved) ? kept.saved.filter((s: unknown) => typeof s === 'string') : [],
      added: null,
    }
  } catch {
    return EMPTY
  }
}

function subscribe(tell: () => void) {
  listeners.add(tell)
  return () => {
    listeners.delete(tell)
  }
}
