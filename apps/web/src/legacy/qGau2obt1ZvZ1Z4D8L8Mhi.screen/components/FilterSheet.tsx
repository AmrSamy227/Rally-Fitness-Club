'use client'

import React, { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

import { Button } from '../../shared/kit/Button'

type Props = {
  open: boolean
  onClose: () => void
  /** How many pieces the choices leave. */
  count: number
  onClear?: () => void
  children: React.ReactNode
}

/** Phones and tablets: the filters, from the bottom. The browser's dialog holds the focus and Escape. */
export function FilterSheet({ open, onClose, count, onClear, children }: Props) {
  const sheet = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = sheet.current
    if (open && !el?.open) el?.showModal()
    if (!open && el?.open) el.close()
    if (!open) return
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
    }
  }, [open])

  return (
    <dialog
      ref={sheet}
      aria-label="Filters"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="tone-paper mt-auto mb-0 max-h-[86dvh] w-full max-w-none translate-y-full bg-ground transition-[translate,display,overlay] transition-discrete duration-250 ease-run backdrop:bg-ink/70 open:flex open:translate-y-0 motion-reduce:transition-none starting:open:translate-y-full"
    >
      <div className="flex max-h-[86dvh] w-full flex-col">
        <div className="flex shrink-0 items-center justify-between border-b border-line py-2 pr-3 pl-5">
          <h2 className="type-label text-xl">Filter</h2>
          <button type="button" aria-label="Close filters" onClick={onClose} className="grid size-11 cursor-pointer place-items-center">
            <X aria-hidden="true" size={22} strokeWidth={2.5} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">{children}</div>
        <div className="flex shrink-0 items-center gap-5 border-t border-line px-7 py-4">
          <Button onClick={onClose} className="min-h-12 flex-1">
            Show {count} {count === 1 ? 'piece' : 'pieces'}
          </Button>
          {onClear && (
            <button type="button" onClick={onClear} className="type-label min-h-11 cursor-pointer underline underline-offset-4">
              Clear
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}
