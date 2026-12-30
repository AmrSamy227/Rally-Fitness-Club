'use client'

import React, { useState } from 'react'
import { Check, CircleAlert, Plus } from 'lucide-react'

import { Button } from '../../shared/kit/Button'
import { Section, type Tone } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { BrandedPhoto } from '../../shared/shop/BrandedPhoto'
import { openCart } from '../../shared/shop/cart/drawer'
import { egp, shotsFor } from '../../shared/shop/data'
import { addToBag, dismissAdded, type Choice } from '../../shared/shop/store'
import type { Product } from '../../shared/shop/types'
import { links } from '../../shared/site/links'

type Props = {
  /** This page's product first. */
  items: Product[]
  /** What is picked for it above, shared both ways. */
  choice: Choice
  onChoose: (change: Choice) => void
  edge: Tone
}

export function BoughtTogether({ items, choice, onChoose, edge }: Props) {
  const [main] = items
  const [out, setOut] = useState<string[]>([])
  const [picked, setPicked] = useState<Record<string, Choice>>({})
  const [checked, setChecked] = useState(false)

  const choiceOf = (p: Product): Choice =>
    p === main
      ? choice
      : {
          colour: p.colours?.[0],
          size: p.sizes?.length === 1 ? p.sizes[0] : undefined,
          flavour: p.flavours?.[0],
          ...picked[p.id],
        }
  const pick = (p: Product, change: Choice) =>
    p === main ? onChoose(change) : setPicked((all) => ({ ...all, [p.id]: { ...all[p.id], ...change } }))

  const taking = items.filter((p) => !out.includes(p.id))
  const unsized = taking.filter((p) => p.sizes && !choiceOf(p).size)
  const total = taking.reduce((sum, p) => sum + p.price, 0)

  const addAll = () => {
    setChecked(true)
    if (unsized.length) return document.getElementById(`together-size-${unsized[0].id}`)?.focus()
    taking.forEach((p) => addToBag(p.id, choiceOf(p)))
    dismissAdded()
    openCart()
  }

  return (
    <Section id="together" tone="flame" edge={edge}>
      <SectionHeading sectionId="together" title="Frequently bought together" />
      <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] lg:gap-12">
        <ul className="grid gap-9 sm:grid-cols-3 sm:gap-8">
          {items.map((p, i) => {
            const mine = choiceOf(p)
            const taken = !out.includes(p.id)
            return (
              <li key={p.id} className="relative grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-4 sm:flex sm:flex-col">
                {i > 0 && (
                  <span aria-hidden="true" className="absolute -top-8 left-10 z-10 grid size-8 place-items-center bg-ink text-paper sm:top-[28%] sm:-left-8">
                    <Plus size={20} strokeWidth={3} />
                  </span>
                )}
                <BrandedPhoto
                  shot={shotsFor(p, mine.colour)[0]}
                  flavour={mine.flavour}
                  className={`self-start transition-opacity duration-150 ease-run sm:w-full ${taken ? '' : 'opacity-40'}`}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="type-label text-lg leading-tight">
                    {i === 0 ? (
                      p.name
                    ) : (
                      <a href={links.product(p.id)} className="underline-offset-4 hover:underline">
                        {p.name}
                      </a>
                    )}
                  </h3>
                  <p className="mt-1">{egp(p.price)}</p>
                  <div className="mt-auto pt-3">
                    {p.sizes && p.sizes.length > 1 && (
                      <Pick
                        id={`together-size-${p.id}`}
                        label={`Size for ${p.name}`}
                        placeholder="Pick a size"
                        options={p.sizes}
                        value={mine.size}
                        onChange={(size) => pick(p, { size })}
                        invalid={checked && taken && !mine.size}
                      />
                    )}
                    {p.flavours && (
                      <Pick
                        id={`together-flavour-${p.id}`}
                        label={`Flavour for ${p.name}`}
                        options={p.flavours}
                        value={mine.flavour}
                        onChange={(flavour) => pick(p, { flavour })}
                      />
                    )}
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={taken}
                        onChange={() => setOut(taken ? [...out, p.id] : out.filter((id) => id !== p.id))}
                        className="peer sr-only"
                        aria-label={`Include ${p.name}`}
                      />
                      <span
                        aria-hidden="true"
                        className="grid size-6 shrink-0 place-items-center border-2 border-fg text-transparent peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg"
                      >
                        <Check size={16} strokeWidth={3.5} />
                      </span>
                      Include
                    </label>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="self-end border-t-2 border-fg pt-5">
          <p className="type-label text-lg">
            {taking.length} {taking.length === 1 ? 'piece' : 'pieces'}
          </p>
          <p aria-live="polite" className="type-display mt-1 text-4xl whitespace-nowrap lg:text-[2rem] xl:text-4xl">
            {egp(total)}
          </p>
          <div className="mt-5 px-2">
            <Button size="lg" disabled={!taking.length} onClick={addAll} className="w-full px-4">
              Add to bag
            </Button>
          </div>
          <p aria-live="polite" className="mt-3 text-sm">
            {checked && unsized.length > 0 ? (
              <span className="flex gap-2 font-semibold">
                <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
                Pick a size for {unsized[0].name}.
              </span>
            ) : (
              'Demo prices.'
            )}
          </p>
        </div>
      </div>
    </Section>
  )
}

type PickProps = {
  id: string
  label: string
  placeholder?: string
  options: string[]
  value?: string
  onChange: (value: string) => void
  invalid?: boolean
}

function Pick({ id, label, placeholder, options, value, onChange, invalid }: PickProps) {
  return (
    <select
      id={id}
      aria-label={label}
      aria-invalid={invalid}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className={`mb-1 min-h-11 w-full cursor-pointer rounded-[3px] border border-fg bg-paper px-2 text-ink ${invalid ? 'ring-2 ring-ink' : ''}`}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
}
