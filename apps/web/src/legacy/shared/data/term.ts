import { useSyncExternalStore } from 'react'

import type { Term } from './plans'

/** The membership length picked in the plans, so the inquiry form can repeat it. */
let term: Term = 3
const listeners = new Set<() => void>()

export function setTerm(next: Term) {
  term = next
  listeners.forEach((tell) => tell())
}

export function useTerm() {
  return useSyncExternalStore(
    (tell) => {
      listeners.add(tell)
      return () => listeners.delete(tell)
    },
    () => term,
    () => term,
  )
}
