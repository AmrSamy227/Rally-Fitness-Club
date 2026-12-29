'use client'

import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

import type { NavItem } from '@/data/club'
import { useTransitionNav } from './PageTransition'

type Props = { items: NavItem[]; current: string; atTop: boolean }

export function ClubMenu({ items, current, atTop }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLLIElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const navigate = useTransitionNav()
  const holdsCurrent = items.some((item) => item.id === current)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  return (
    <li
      ref={root}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        button.current?.focus()
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="club-menu"
        onClick={() => setOpen(!open)}
        className={`group/nav relative flex min-h-11 cursor-pointer items-center gap-1 px-2 font-display text-[0.8125rem] font-extrabold italic uppercase tracking-[0.06em] whitespace-nowrap transition-colors duration-150 ease-run xl:px-3 xl:text-[0.875rem] ${
          atTop ? 'text-paper drop-shadow-[0_1px_4px_rgba(0,0,0,0.25)] hover:text-ink' : 'text-paper hover:text-flame'
        }`}
      >
        The club
        <ChevronDown
          aria-hidden="true"
          size={15}
          strokeWidth={2.5}
          className={`transition-transform duration-150 ease-run ${open ? 'rotate-180' : ''}`}
        />
        <span
          aria-hidden="true"
          className={`slant absolute inset-x-2 bottom-1.5 h-[3px] origin-left transition-transform duration-200 ease-run group-hover/nav:scale-x-100 ${atTop ? 'bg-paper' : 'bg-flame'} ${holdsCurrent ? 'scale-x-100' : 'scale-x-0'}`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            id="club-menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
            className="absolute top-full left-0 min-w-60 rounded-[3px] border border-line bg-ink py-2"
          >
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  aria-current={current === item.id ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault()
                    setOpen(false)
                    navigate(item.href)
                  }}
                  className={`type-label flex min-h-11 items-center px-5 whitespace-nowrap transition-colors duration-150 ease-run hover:bg-flame hover:text-ink ${current === item.id ? 'text-flame' : 'text-paper'}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  )
}
