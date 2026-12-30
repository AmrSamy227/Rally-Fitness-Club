'use client'

import React, { useRef, useState } from 'react'

import { Button } from '../shared/kit/Button'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { useInView } from '../shared/kit/useInView'
import { openCart } from '../shared/shop/cart/drawer'
import { Quantity } from '../shared/shop/cart/Quantity'
import { boughtWith, relatedTo } from '../shared/shop/cart/suggest'
import { categories, COLOUR_NAMES, egp, isLimited, productOf, shotsFor } from '../shared/shop/data'
import { ProductCard } from '../shared/shop/ProductCard'
import { SaveButton } from '../shared/shop/SaveButton'
import { ShopPage } from '../shared/shop/ShopPage'
import { addToBag, dismissAdded, lineKey, useShop, type Choice } from '../shared/shop/store'
import { Swatches } from '../shared/shop/Swatches'
import type { Product as Item } from '../shared/shop/types'
import { links } from '../shared/site/links'

import { BoughtTogether } from './components/BoughtTogether'
import { BuyBar } from './components/BuyBar'
import { Gallery } from './components/Gallery'
import { Notes } from './components/Notes'
import { Nutrition } from './components/Nutrition'
import { Options } from './components/Options'
import { SizeGuide } from './components/SizeGuide'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

export default function Product(props: Props) {
  const { product: id, state, onNavigate } = { ...args, ...props }
  const product = productOf(id)
  return (
    <ShopPage category={product?.category} onNavigate={onNavigate}>
      {product ? <Detail key={`${id} ${state}`} product={product} state={state} /> : <NotFound />}
    </ShopPage>
  )
}

function Detail({ product, state }: { product: Item; state: string }) {
  const [choice, setChoice] = useState<Choice>({
    colour: product.colours?.[0],
    size: product.sizes?.length === 1 ? product.sizes[0] : undefined,
    flavour: product.flavours?.[0],
  })
  const [qty, setQty] = useState(1)
  const [missing, setMissing] = useState(state === 'size-missing')
  const sizes = useRef<HTMLDivElement>(null)
  const buy = useRef<HTMLDivElement>(null)
  const buyInView = useInView(buy)
  const { lines, added } = useShop()

  const category = categories.find((c) => c.id === product.category)!
  const inBag = lines.find((l) => l.key === lineKey({ id: product.id, ...choice }))?.qty ?? 0
  const soldOut = product.stock === 0 || state === 'sold-out'
  const left = Math.max(product.stock - inBag, 0)
  const amount = Math.min(qty, Math.max(left, 1))
  const pairs = boughtWith(product)
  const related = relatedTo(product, pairs)
  const needsSize = Boolean(product.sizes && !choice.size)

  const choose = (change: Choice) => {
    setChoice((c) => ({ ...c, ...change }))
    if (change.size) setMissing(false)
  }

  const add = () => {
    if (needsSize) {
      setMissing(true)
      sizes.current?.scrollIntoView({ block: 'center' })
      sizes.current?.querySelector('input')?.focus({ preventScroll: true })
      return
    }
    addToBag(product.id, choice, amount)
    // The drawer shows what went in, so the note is not needed as well.
    dismissAdded()
    setQty(1)
    openCart()
  }

  return (
    <>
      <Section id="buy" tone="paper" edge={product.nutrition ? 'ink' : pairs.length && !soldOut ? 'flame' : 'ink'} className="pt-3 lg:pt-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center">
            <li>
              <a href={links.shop} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                Shop
              </a>
              <span aria-hidden="true" className="mx-2">/</span>
            </li>
            <li>
              <a href={links.shopCategory(category.id)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                {category.name}
              </a>
            </li>
          </ol>
        </nav>

        <div className="mt-2 grid gap-8 lg:mt-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <Gallery
            key={choice.colour}
            name={product.name}
            shots={shotsFor(product, choice.colour)}
            flavour={choice.flavour}
          />

          <div className="min-w-0 lg:sticky lg:top-[152px] lg:self-start">
            <div className="flex items-start justify-between gap-4">
              <h1 id="buy-title" className="type-display min-w-0 text-[clamp(1.875rem,3vw,2.75rem)] [overflow-wrap:anywhere]">
                {product.name}
              </h1>
              <SaveButton product={product} className="shrink-0 border border-fg" />
            </div>
            <p className="mt-3 text-lg text-soft">
              {isLimited(product) ? `Limited drop. ${product.kind}` : product.kind}
            </p>
            <p className="type-label mt-5 flex flex-wrap items-baseline gap-x-3 text-3xl">
              {egp(product.price)}
              {product.was && (
                <s className="text-lg font-normal text-soft">
                  <span className="sr-only">was </span>
                  {egp(product.was)}
                </s>
              )}
              <span className="font-sans text-sm font-normal text-soft not-italic">Demo price</span>
            </p>

            <div className="mt-7 grid gap-6">
              {product.colours && product.colours.length > 0 && (
                <div>
                  <p aria-hidden="true">
                    <span className="type-label text-lg">Colour</span>
                    {choice.colour && <span className="ml-3 text-soft">{COLOUR_NAMES[choice.colour]}</span>}
                  </p>
                  <Swatches
                    label="Colour"
                    colours={product.colours}
                    value={choice.colour}
                    onChange={(colour) => choose({ colour })}
                    className="mt-1 -ml-2"
                  />
                </div>
              )}
              {product.sizes && (
                <div ref={sizes}>
                  <Options
                    legend="Size"
                    options={product.sizes}
                    value={choice.size}
                    onChange={(size) => choose({ size })}
                    error={missing ? 'Pick a size first.' : ''}
                    aside={<SizeGuide product={product} />}
                  />
                </div>
              )}
              {product.flavours && (
                <Options legend="Flavour" options={product.flavours} value={choice.flavour} onChange={(flavour) => choose({ flavour })} />
              )}
            </div>

            <div ref={buy} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              {soldOut ? (
                <p className="type-label border-y border-line py-4 text-lg">Sold out in this demo. Save it with the heart.</p>
              ) : (
                <>
                  <Quantity label={product.name} value={amount} max={left} onChange={setQty} />
                  <Button size="lg" disabled={left === 0} onClick={add} className="mr-2 min-w-48 flex-1">
                    Add to bag
                  </Button>
                </>
              )}
            </div>
            <p aria-live="polite" className="mt-3 text-sm text-soft">
              {!soldOut && inBag > 0 && (left === 0 ? `All ${inBag} are already in your bag.` : `${inBag} already in your bag.`)}
            </p>

            <Notes product={product} />
          </div>
        </div>
      </Section>

      {product.nutrition && <Nutrition info={product.nutrition} edge={pairs.length && !soldOut ? 'flame' : related.length ? 'paper' : undefined} />}

      {pairs.length > 0 && !soldOut && (
        <BoughtTogether
          items={[product, ...pairs]}
          choice={choice}
          onChoose={choose}
          edge={related.length ? 'paper' : 'ink'}
        />
      )}

      {related.length > 0 && (
        <Section id="related" tone="paper" edge="ink">
          <SectionHeading
            sectionId="related"
            title="You may also like"
            action={
              <Button href={links.shopCategory(category.id)} variant="line" className="mx-2">
                All {category.name}
              </Button>
            }
          />
          <ul className="-mx-5 mt-10 flex snap-x scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 sm:overflow-visible sm:px-0 lg:mt-14 lg:grid-cols-4">
            {related.map((p) => (
              <li key={p.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!soldOut && (
        <BuyBar
          show={!buyInView && !added}
          name={product.name}
          price={product.price * amount}
          action={left === 0 ? 'All in bag' : needsSize ? 'Pick a size' : 'Add to bag'}
          disabled={left === 0}
          onAction={add}
        />
      )}
    </>
  )
}

function NotFound() {
  return (
    <Section id="missing" tone="paper" edge="ink">
      <SectionHeading
        as="h1"
        sectionId="missing"
        title="We can't find that piece"
        intro="It may have left the shop, or the link may be old."
        action={
          <Button href={links.shop} className="mx-2">
            See the whole shop
          </Button>
        }
      />
    </Section>
  )
}

export const args = {
  product: 'oversized-training-tee',
  state: 'default',
}

export const argTypes = {
  product: { control: 'select', options: ['oversized-training-tee', 'steel-water-bottle', 'whey-protein-concentrate'] },
  state: { control: 'select', options: ['default', 'size-missing', 'sold-out'] },
}
