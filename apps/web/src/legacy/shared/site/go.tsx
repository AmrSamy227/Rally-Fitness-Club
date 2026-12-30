'use client'

import { useCallback } from 'react'

import { useTransitionNav } from '@/components/site/PageTransition'

export type Navigate = (href: string) => void

export function useGo(): Navigate {
  const navigate = useTransitionNav()

  return useCallback(
    (href: string) => {
      if (href === '#join') {
        const el = document.getElementById('join')
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          el.focus({ preventScroll: true })
          return
        }
        navigate('/contact#join')
        return
      }
      if (href.startsWith('#') && !href.startsWith('#/')) {
        const id = href.slice(1)
        const el = document.getElementById(id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          return
        }
      }
      navigate(href)
    },
    [navigate],
  )
}
