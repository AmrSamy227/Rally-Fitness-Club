'use client'

import React, { useRef } from 'react'
import { X } from 'lucide-react'

import type { Product } from '../../shared/shop/types'

/** Body sizes for apparel, foot length for EU shoe and sock sizes. Nothing when neither applies. */
export function SizeGuide({ product }: { product: Product }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const guide = guideFor(product)
  if (!guide) return null
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="min-h-11 cursor-pointer whitespace-nowrap underline underline-offset-4"
      >
        Size guide
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="size-guide-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="tone-paper m-auto w-[calc(100%-2rem)] max-w-xl bg-ground backdrop:bg-ink/70"
      >
        <div className="p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="size-guide-title" className="type-display text-3xl">
              Size guide
            </h2>
            <button type="button" aria-label="Close size guide" onClick={() => dialog.current?.close()} className="-mt-2 -mr-2 grid size-11 cursor-pointer place-items-center">
              <X aria-hidden="true" size={24} strokeWidth={2.5} />
            </button>
          </div>
          <p className="mt-3 text-soft">{guide.how}</p>
          <table className="mt-5 w-full text-left tabular-nums">
            <thead>
              <tr className="type-label border-b-2 border-fg">
                {guide.head.map((h) => (
                  <th key={h} scope="col" className="py-2 pr-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {guide.rows.map(([size, ...rest]) => (
                <tr key={size} className="border-b border-line">
                  <th scope="row" className="type-label py-3 pr-2">
                    {size}
                  </th>
                  {rest.map((cell, i) => (
                    <td key={i} className="py-3 pr-2 whitespace-nowrap">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-5 text-sm text-soft">Demo measurements in cm. The final chart comes with the real garments.</p>
        </div>
      </dialog>
    </>
  )
}

function guideFor({ category, collections, sizes = [] }: Product) {
  if (sizes.length && sizes.every((s) => /\d{2}/.test(s))) {
    const foot = (eu: string) => (Number(eu) / 1.5 - 1.5).toFixed(1)
    return {
      how: 'Stand on paper and measure from heel to longest toe.',
      head: ['EU size', 'Foot length'],
      rows: sizes.map((s) => [s, (s.match(/\d{2}/g) ?? []).map(foot).join('–')]),
    }
  }
  if (category !== 'apparel') return null
  const chart = collections.includes('women') ? WOMEN : BODY
  const rows = chart.filter(([size]) => sizes.includes(size))
  return rows.length
    ? { how: 'Measure round the fullest part, tape level and not tight. Between two sizes, take the larger.', head: ['Size', 'Chest', 'Waist', 'Hips'], rows }
    : null
}

const BODY = [
  ['XS', '82–88', '68–74', '84–90'],
  ['S', '88–94', '74–80', '90–96'],
  ['M', '94–102', '80–88', '96–102'],
  ['L', '102–110', '88–96', '102–108'],
  ['XL', '110–118', '96–104', '108–114'],
  ['XXL', '118–126', '104–112', '114–120'],
]

const WOMEN = [
  ['XS', '78–82', '60–64', '86–90'],
  ['S', '82–88', '64–70', '90–96'],
  ['M', '88–94', '70–76', '96–102'],
  ['L', '94–102', '76–84', '102–108'],
  ['XL', '102–110', '84–92', '108–116'],
  ['XXL', '110–118', '92–100', '116–124'],
]
