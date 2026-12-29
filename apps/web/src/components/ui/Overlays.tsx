'use client'

import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

import { IconButton } from './IconButton'

type OverlayProps = {
  open: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  className?: string
}

export function Modal({ open, title, onClose, children, className }: OverlayProps) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={twMerge(
          'w-full max-w-lg rounded-lg border border-ink/10 bg-surface text-ink shadow-2xl',
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-3.5">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <IconButton variant="ghost" aria-label="Close dialog" onClick={onClose}>
            <X aria-hidden="true" size={18} />
          </IconButton>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function Drawer({ open, title, onClose, children, className }: OverlayProps) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex justify-end bg-ink/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={twMerge(
          'flex h-full w-full max-w-md flex-col border-l border-ink/10 bg-surface text-ink shadow-2xl',
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-3.5">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <IconButton variant="ghost" aria-label="Close drawer" onClick={onClose}>
            <X aria-hidden="true" size={18} />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}
