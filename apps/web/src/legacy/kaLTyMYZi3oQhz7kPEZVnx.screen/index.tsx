'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Check, Clock, Copy, Flame, Tag } from 'lucide-react'
import type { PromotionDto } from '@rally/shared'

import { offerCategories, offers, type Offer, type OfferCategory } from '../shared/data/offers'
import { Button } from '../shared/kit/Button'
import { Reveal } from '../shared/kit/Reveal'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { useGo } from '../shared/site/go'
import { Page } from '../shared/site/Page'

type Props = {
  onNavigate?: (href: string) => void
  livePromos?: PromotionDto[] | null
}

function mapLivePromoToOffer(promo: PromotionDto, idx: number): Offer {
  const cat: OfferCategory =
    promo.category === 'new-member' ||
    promo.category === 'bundle' ||
    promo.category === 'seasonal' ||
    promo.category === 'student'
      ? promo.category
      : 'new-member'
  const endsAtMs = new Date(promo.endsAt).getTime()
  const hoursLeft = Number.isFinite(endsAtMs)
    ? Math.max(1, Math.round((endsAtMs - Date.now()) / 3_600_000))
    : 72
  const planId = (promo.applicablePlanCodes[0] as Offer['planId']) || 'stride'
  return {
    id: promo.code.toLowerCase(),
    category: cat,
    badge: promo.badge || promo.category,
    title: promo.title,
    discountLabel: promo.discountLabel || 'Special Offer',
    summary: promo.summary,
    terms: promo.terms,
    code: promo.code,
    planId,
    spotsLeft: 12 + (idx % 5) * 3,
    expiresInHours: hoursLeft,
    featured: idx === 0,
  }
}

export default function OffersAndDeals({ onNavigate, livePromos }: Props) {
  const [category, setCategory] = useState<OfferCategory>('all')
  const [promoInput, setPromoInput] = useState('')
  const [promoMessage, setPromoMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [secondsTick, setSecondsTick] = useState(0)
  const go = useGo()

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsTick((t) => t + 1), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const displayOffers = useMemo(() => {
    if (livePromos && livePromos.length > 0) {
      return livePromos.map(mapLivePromoToOffer)
    }
    return offers
  }, [livePromos])

  const featured = displayOffers.find((o) => o.featured) ?? displayOffers[0]!
  const filtered = useMemo(
    () => (category === 'all' ? displayOffers : displayOffers.filter((o) => o.category === category)),
    [category, displayOffers],
  )

  const goCheckoutWithOffer = (offer: Offer) => {
    const planCode = offer.planId || 'stride'
    go(`/memberships/checkout?plan=${encodeURIComponent(planCode)}&promo=${encodeURIComponent(offer.code)}`)
  }

  const applyPromoInput = (event: React.FormEvent) => {
    event.preventDefault()
    const code = promoInput.trim().toUpperCase()
    if (!code) {
      setPromoMessage({ text: 'Enter a promo code to check it.', ok: false })
      return
    }
    const match = displayOffers.find((o) => o.code.toUpperCase() === code)
    if (!match) {
      setPromoMessage({ text: `Code "${code}" was not found in active offers.`, ok: false })
      return
    }
    setPromoMessage({ text: `Applied ${match.title} (${match.discountLabel}).`, ok: true })
    goCheckoutWithOffer(match)
  }

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard?.writeText(code)
    } catch {
      /* Clipboard may be unavailable in restricted contexts; still show visual feedback. */
    }
    setCopiedCode(code)
    window.setTimeout(() => setCopiedCode((curr) => (curr === code ? null : curr)), 1800)
  }

  return (
    <Page page="offers" onNavigate={onNavigate}>
      <Section id="offers" tone="flame" edge="paper" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="offers"
          title={
            <>
              Offers &amp; <span className="type-outline">deals</span>
            </>
          }
          intro="Seasonal drops, bundle savings, and first-visit perks. Apply any offer directly to your membership checkout."
        />
        <p className="mt-4 max-w-[60ch] text-sm font-semibold">
          {livePromos && livePromos.length > 0
            ? 'Live API promotions — demo offers until official seasonal pricing is finalized.'
            : 'Demo offers & promo codes — examples only until the club’s official seasonal pricing is finalized.'}
        </p>

        {/* Featured Deal */}
        <article className="tone-ink mt-10 grid gap-8 rounded-[3px] border-2 border-fg bg-ink p-6 sm:p-8 lg:mt-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center lg:p-10">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="slant inline-block bg-flame px-3 py-1 text-xs font-bold uppercase text-ink">
                <span className="inline-block skew-x-[18deg]">{featured.badge}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-flame">
                <Flame aria-hidden="true" size={16} />
                {featured.spotsLeft} spots left
              </span>
            </div>
            <h2 className="type-display mt-4 text-3xl sm:text-5xl">{featured.title}</h2>
            <p className="mt-3 max-w-[54ch] text-soft">{featured.summary}</p>
            <p className="mt-2 text-xs text-soft">{featured.terms}</p>
          </div>

          <div className="flex flex-col gap-5 border-t border-line pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <span className="type-label text-xs uppercase text-soft">Ends in (demo)</span>
              <p className="type-display mt-1 flex items-center gap-2 text-2xl tabular-nums text-flame sm:text-3xl">
                <Clock aria-hidden="true" size={22} />
                {formatCountdown(featured.expiresInHours, secondsTick)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="border border-line px-3 py-2 font-mono text-sm font-bold tracking-wider">
                {featured.code}
              </span>
              <Button variant="flame" onClick={() => goCheckoutWithOffer(featured)} className="min-h-11">
                Apply Offer
              </Button>
            </div>
          </div>
        </article>
      </Section>

      <Section id="all-offers" tone="paper" edge="ink">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <SectionHeading
              sectionId="all-offers"
              title="All active offers"
              intro="Pick a category or enter a promo code to carry it straight to your membership checkout."
            />
          </div>

          <form onSubmit={applyPromoInput} className="grid gap-2 sm:min-w-[340px]">
            <label htmlFor="promo-code-input" className="type-label text-xs uppercase text-soft">
              Have a promo code?
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code-input"
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="e.g. RALLYSTART"
                className="min-h-11 flex-1 rounded-[3px] border-2 border-fg bg-paper px-3.5 font-mono text-sm uppercase text-fg placeholder:normal-case placeholder:text-soft"
              />
              <Button type="submit" variant="ink" className="min-h-11 shrink-0">
                Apply
              </Button>
            </div>
            {promoMessage && (
              <p className={`text-sm font-semibold ${promoMessage.ok ? 'text-fg' : 'text-soft'}`}>{promoMessage.text}</p>
            )}
          </form>
        </div>

        <div role="group" aria-label="Filter offers by category" className="mt-8 flex flex-wrap gap-2">
          {offerCategories.map((cat) => {
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-pressed={active}
                className={`type-label min-h-11 cursor-pointer rounded-[3px] border-2 border-fg px-4 text-sm transition-colors duration-150 ease-run ${
                  active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-flame'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {filtered.map((offer, i) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              order={i}
              tick={secondsTick}
              copied={copiedCode === offer.code}
              onCopy={() => copyCode(offer.code)}
              onApply={() => goCheckoutWithOffer(offer)}
            />
          ))}
        </div>
      </Section>
    </Page>
  )
}

function OfferCard({
  offer,
  order,
  tick,
  copied,
  onCopy,
  onApply,
}: {
  offer: Offer
  order: number
  tick: number
  copied: boolean
  onCopy: () => void
  onApply: () => void
}) {
  return (
    <Reveal
      order={order % 4}
      className="flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="slant bg-ink px-3 py-1 text-xs font-bold uppercase text-paper">
            <span className="inline-block skew-x-[18deg]">{offer.badge}</span>
          </span>
          <span className="text-xs font-semibold text-soft">
            {offer.spotsLeft} left · {formatCountdown(offer.expiresInHours, tick)}
          </span>
        </div>

        <h3 className="type-display mt-4 text-2xl sm:text-3xl">{offer.title}</h3>
        <p className="type-label mt-1 text-base">{offer.discountLabel}</p>
        <p className="mt-3 text-soft">{offer.summary}</p>
        <p className="mt-3 text-xs text-soft">{offer.terms}</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy promo code ${offer.code}`}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[3px] border border-fg px-3 font-mono text-sm font-bold transition-colors duration-150 hover:bg-ink hover:text-paper"
        >
          <Tag aria-hidden="true" size={14} />
          <span>{offer.code}</span>
          {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />}
        </button>

        <Button variant="flame" onClick={onApply} className="ml-auto min-h-11">
          Apply Offer
        </Button>
      </div>
    </Reveal>
  )
}

function formatCountdown(hours: number, elapsedSeconds: number) {
  const total = Math.max(0, hours * 3600 - elapsedSeconds)
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`
}
