'use client'

import React from 'react'
import { ChevronDown } from 'lucide-react'

import type { Product } from '../../shared/shop/types'

export function Notes({ product }: { product: Product }) {
  return (
    <div className="mt-6">
      <p className="text-lg">{product.description}</p>
      <div className="mt-6 border-t border-line">
        <Note title="Details" open>
          <ul className="grid list-disc gap-1.5 pl-5 marker:text-flame">
            {product.details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </Note>
        <Note title="Delivery and collection">
          <p>Placeholder policy. The club has not set delivery areas, times or fees yet, and no order can be placed from this page.</p>
        </Note>
        <Note title="Returns and exchanges">
          <p>
            Placeholder policy. The return window and conditions will be written here before the shop opens.
            {product.nutrition && ' Opened food and drink usually has rules of its own.'}
          </p>
        </Note>
      </div>
    </div>
  )
}

function Note({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group/note border-b border-line">
      <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden="true" size={22} strokeWidth={2.5} className="shrink-0 transition-transform duration-150 ease-run group-open/note:rotate-180" />
      </summary>
      <div className="pb-5 text-soft">{children}</div>
    </details>
  )
}
