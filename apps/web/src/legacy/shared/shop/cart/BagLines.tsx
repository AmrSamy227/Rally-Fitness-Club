'use client'

import React from 'react'

import { links } from '../../site/links'
import { BrandedPhoto } from '../BrandedPhoto'
import { COLOUR_NAMES, egp, shotsFor } from '../data'
import type { BagLine, Choice } from '../store'
import { Quantity } from './Quantity'

type Props = {
  lines: BagLine[]
  /** 0 takes the line out. */
  onQty: (key: string, qty: number) => void
  /** When a product's name is followed. */
  onFollow?: () => void
  /** Larger photos, for the full page. */
  large?: boolean
}

/** What is in the bag, each line with its choices, quantity and price. */
export function BagLines({ lines, onQty, onFollow, large }: Props) {
  return (
    <ul>
      {lines.map((line) => (
        <li key={line.key} className={`flex gap-4 border-b border-line py-5 ${large ? 'sm:gap-6 sm:py-6' : ''}`}>
          <BrandedPhoto
            shot={shotsFor(line.product, line.colour)[0]}
            flavour={line.flavour}
            eager
            className={`w-22 shrink-0 self-start ${large ? 'sm:w-32' : ''}`}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-4">
              <h3 className={`type-label leading-tight ${large ? 'sm:text-xl' : ''}`}>
                <a href={links.product(line.id)} onClick={onFollow} className="underline-offset-4 hover:underline">
                  {line.product.name}
                </a>
              </h3>
              <p className="type-label leading-tight whitespace-nowrap">{egp(line.total)}</p>
            </div>
            <p className="mt-1 text-sm text-soft">{describe(line) || line.product.kind}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-4 pt-3">
              <Quantity label={line.product.name} value={line.qty} max={line.product.stock} onChange={(n) => onQty(line.key, n)} />
              <button
                type="button"
                aria-label={`Remove ${line.product.name}`}
                onClick={() => onQty(line.key, 0)}
                className="min-h-11 cursor-pointer text-sm underline underline-offset-4"
              >
                Remove
              </button>
            </div>
            {line.qty >= line.product.stock && <p className="mt-2 text-sm">That is all the demo stock.</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** "Black, L" */
export const describe = (c: Choice) => [c.colour && COLOUR_NAMES[c.colour], c.size, c.flavour].filter(Boolean).join(', ')
