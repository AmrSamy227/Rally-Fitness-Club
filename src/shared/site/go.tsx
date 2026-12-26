import React, { createContext, useCallback, useContext } from 'react'

import { goTo } from '../kit/scroll'

export type Navigate = (href: string) => void

const GoContext = createContext<Navigate>(() => {})

/** Follow any address from links.ts in code. Plain `<a href>` links already do this. */
export const useGo = () => useContext(GoContext)

export function GoProvider({ onNavigate, children }: { onNavigate?: Navigate; children: React.ReactNode }) {
  const go = useCallback(
    (href: string) => {
      if (href.startsWith('#/')) onNavigate?.(href)
      else if (!goTo(href.slice(1)) && href === '#join') onNavigate?.('#/contact/join')
    },
    [onNavigate],
  )
  return <GoContext.Provider value={go}>{children}</GoContext.Provider>
}
