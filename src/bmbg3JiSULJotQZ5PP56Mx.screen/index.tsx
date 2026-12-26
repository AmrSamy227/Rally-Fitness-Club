import React, { useState } from 'react'
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'

import { branches } from '../shared/data/branches'
import { egyptianMobile, nameError, phoneError } from '../shared/data/inquiry'
import { egp } from '../shared/data/plans'
import { Button } from '../shared/kit/Button'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { ShopPage } from '../shared/shop/ShopPage'
import { clearBag, removeLine, setQty, useShop } from '../shared/shop/store'
import { links } from '../shared/site/links'

type Props = {
  step?: 'bag' | 'checkout'
  sample?: boolean
  onNavigate?: (href: string) => void
}

export default function CartAndCheckout({ step = 'bag', onNavigate }: Props) {
  const { lines, count, subtotal } = useShop()
  const [mode, setMode] = useState<'bag' | 'checkout'>(step)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [pickupBranch, setPickupBranch] = useState(branches[0].id)
  const [error, setError] = useState('')
  const [placed, setPlaced] = useState(false)

  const placeOrder = (e: React.FormEvent) => {
    e.preventDefault()
    if (nameError(name)) return setError(nameError(name))
    if (phoneError(phone)) return setError(phoneError(phone))
    setError('')
    setPlaced(true)
    clearBag()
  }

  return (
    <ShopPage onNavigate={onNavigate}>
      <Section id="cart" tone="paper" edge="ink" className="pt-12 lg:pt-16">
        <div className="mb-6">
          <a
            href={links.shop}
            className="type-label inline-flex min-h-11 items-center gap-2 text-sm underline decoration-2 underline-offset-4"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to RALLY Shop
          </a>
        </div>

        <SectionHeading
          as="h1"
          sectionId="cart"
          title={
            placed ? (
              <>
                Demo order <span className="type-outline">noted</span>
              </>
            ) : mode === 'checkout' ? (
              <>
                Demo <span className="type-outline">checkout</span>
              </>
            ) : (
              <>
                Your <span className="type-outline">bag</span>
              </>
            )
          }
          intro={
            placed
              ? 'This is a demo store checkout. No payment was processed and no real order was placed.'
              : `${count} item${count === 1 ? '' : 's'} in your bag. Demo store only — not connected to a live payment gateway.`
          }
        />

        {placed ? (
          <div className="tone-ink mt-10 rounded-[3px] border-2 border-fg bg-ink p-6 sm:p-10">
            <h2 className="type-display text-2xl sm:text-3xl">Thanks, {name.trim()}</h2>
            <p className="mt-3 max-w-[54ch] text-soft">
              Your demo pickup request for{' '}
              <strong className="text-paper">{branches.find((b) => b.id === pickupBranch)?.name}</strong> is recorded
              locally. When the live store launches, you’ll be able to pay online or at club reception.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Button href={links.shop} variant="flame" className="min-h-11">
                Continue browsing
              </Button>
              <Button href={links.home} variant="line" className="min-h-11">
                Back to Home
              </Button>
            </div>
          </div>
        ) : lines.length === 0 ? (
          <div className="mt-10 rounded-[3px] border-2 border-fg p-8 text-center sm:p-12">
            <ShoppingBag aria-hidden="true" size={32} className="mx-auto" />
            <h2 className="type-display mt-4 text-2xl">Your bag is empty</h2>
            <p className="mt-2 text-soft">Explore RALLY apparel, gear, and nutrition essentials to add items.</p>
            <div className="mt-6">
              <Button href={links.shop} variant="flame" className="min-h-11">
                Explore RALLY Shop
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
            <ul className="grid gap-4 border-t-2 border-fg pt-6">
              {lines.map((line) => (
                <li
                  key={line.key}
                  className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <a href={links.product(line.id)} className="size-20 shrink-0 overflow-hidden rounded-[3px] bg-ink">
                      <img
                        src={line.product.photos[0]?.src}
                        alt={line.product.photos[0]?.alt ?? line.product.name}
                        className="h-full w-full object-cover"
                      />
                    </a>
                    <div>
                      <a
                        href={links.product(line.id)}
                        className="type-label text-lg underline-offset-4 hover:underline"
                      >
                        {line.product.name}
                      </a>
                      <p className="mt-1 text-xs text-soft">
                        {[line.colour, line.size, line.flavour].filter(Boolean).join(' · ') || 'Standard'}
                      </p>
                      <p className="mt-1 text-sm font-semibold">{egp(line.product.price)} each</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-[3px] border-2 border-fg">
                      <button
                        type="button"
                        aria-label={`Decrease ${line.product.name}`}
                        onClick={() => setQty(line.key, line.qty - 1)}
                        className="flex size-10 cursor-pointer items-center justify-center hover:bg-ink hover:text-paper"
                      >
                        <Minus aria-hidden="true" size={15} />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums">{line.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${line.product.name}`}
                        onClick={() => setQty(line.key, line.qty + 1)}
                        className="flex size-10 cursor-pointer items-center justify-center hover:bg-ink hover:text-paper"
                      >
                        <Plus aria-hidden="true" size={15} />
                      </button>
                    </div>

                    <span className="min-w-24 text-right font-bold tabular-nums">{egp(line.total)}</span>

                    <button
                      type="button"
                      aria-label={`Remove ${line.product.name}`}
                      onClick={() => removeLine(line.key)}
                      className="flex size-10 cursor-pointer items-center justify-center text-soft hover:text-fg"
                    >
                      <Trash2 aria-hidden="true" size={17} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="tone-ink rounded-[3px] border-2 border-fg bg-ink p-6 sm:p-8">
              <h2 className="type-display text-2xl">Order summary</h2>
              <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-soft">Items ({count})</dt>
                  <dd className="font-semibold tabular-nums">{egp(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-soft">Club pickup</dt>
                  <dd className="font-semibold">Free</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-base">
                  <dt className="type-label">Total (Demo)</dt>
                  <dd className="type-display text-xl text-flame tabular-nums">{egp(subtotal)}</dd>
                </div>
              </dl>

              {mode === 'bag' ? (
                <div className="mt-6 grid gap-3">
                  <Button variant="flame" onClick={() => setMode('checkout')} className="min-h-12 w-full">
                    Proceed to Demo Checkout
                  </Button>
                  <p className="text-xs text-soft">Demo store only — no real payment is processed.</p>
                </div>
              ) : (
                <form onSubmit={placeOrder} className="mt-6 grid gap-4 border-t border-line pt-5">
                  <label className="grid gap-1.5 text-sm">
                    <span className="type-label text-xs uppercase text-soft">Full name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="min-h-11 rounded-[3px] border border-fg bg-ink px-3 text-paper"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm">
                    <span className="type-label text-xs uppercase text-soft">Mobile</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01X XXXX XXXX"
                      className="min-h-11 rounded-[3px] border border-fg bg-ink px-3 text-paper"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm">
                    <span className="type-label text-xs uppercase text-soft">Pickup branch</span>
                    <select
                      value={pickupBranch}
                      onChange={(e) => setPickupBranch(e.target.value)}
                      className="min-h-11 rounded-[3px] border border-fg bg-ink px-3 text-paper"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {error && <p className="text-xs font-semibold text-flame">{error}</p>}
                  <Button type="submit" variant="flame" className="min-h-12 w-full">
                    Submit Demo Order
                  </Button>
                </form>
              )}
            </aside>
          </div>
        )}
      </Section>
    </ShopPage>
  )
}
