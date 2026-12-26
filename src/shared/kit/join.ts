import { useCallback, useSyncExternalStore } from 'react'

import { useGo } from '../site/go'

/** What the visitor picked on the way to the inquiry form. Kept as they move between pages. */
export type Interest = {
  /** A plan `id` from data/plans.ts. */
  plan?: string
  /** A class, trainer or training option, in words, e.g. "Indoor Cycling". */
  about?: string
  /** A branch `id` from data/branches.ts. */
  branch?: string
  /** An offer, in words, as the form should repeat it, e.g. "3 months + 1 free". */
  offer?: string
  /** Add-on `id`s from data/benefits.ts. */
  addOns?: string[]
  /** Whether they last came to ask about something, or to join. */
  latest?: 'plan' | 'about'
}

let interest: Interest = {}
const listeners = new Set<() => void>()

/** Merge a choice in without moving, e.g. from the form's own plan picker. */
function setInterest(choice: Interest) {
  interest = { ...interest, ...choice }
  listeners.forEach((tell) => tell())
}

function subscribe(tell: () => void) {
  listeners.add(tell)
  return () => {
    listeners.delete(tell)
  }
}

export function useJoin() {
  const go = useGo()
  const now = useSyncExternalStore(
    subscribe,
    () => interest,
    () => interest,
  )
  /** Merge a choice in and go to the form: on this page if it has one, else on Contact & Join. */
  const joinWith = useCallback(
    (choice: Interest) => {
      setInterest({ ...choice, latest: choice.about ? 'about' : 'plan' })
      go('#join')
    },
    [go],
  )
  return { interest: now, joinWith, setInterest }
}
