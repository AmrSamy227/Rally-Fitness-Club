'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import type { PromotionDto } from '@rally/shared'

import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { Badge, Button, DemoBadge } from '@/components/ui'
import { FALLBACK_PROMOTIONS } from '@/data/memberships-fallback'
import { fetchActivePromotions } from '@/lib/api/memberships'

const CATEGORIES = [
  { id: 'all', label: 'All offers' },
  { id: 'new-member', label: 'New members' },
  { id: 'bundle', label: 'Bundles' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'student', label: 'Students' },
]

export function OffersClient() {
  const [promos, setPromos] = useState<PromotionDto[]>(FALLBACK_PROMOTIONS)
  const [category, setCategory] = useState<string>('all')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [source, setSource] = useState<'fallback' | 'api'>('fallback')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const live = await fetchActivePromotions()
        if (active && live && live.length > 0) {
          setPromos(live)
          setSource('api')
        }
      } catch {
        // Keep canonical demo offers fallback
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(
    () => (category === 'all' ? promos : promos.filter((p) => p.category === category)),
    [promos, category],
  )

  async function handleCopy(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      setTimeout(() => setCopiedCode(null), 1800)
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  }

  return (
    <Section id="offers" tone="ink" edge="paper" className="pt-14 pb-20 lg:pt-20">
      <SectionHeading
        as="h1"
        sectionId="offers"
        title={
          <>
            Club <span className="type-outline">offers</span>
          </>
        }
        intro="Demo promotional codes scoped cleanly by product category. Promo eligibility is enforced server-side during checkout."
      />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-10 cursor-pointer rounded-full border px-4 text-xs font-bold uppercase tracking-wider transition-colors ${
                category === cat.id
                  ? 'border-flame bg-flame text-ink'
                  : 'border-paper/25 bg-transparent text-paper hover:border-paper/60'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <DemoBadge label={source === 'api' ? 'LIVE API · DEMO OFFERS' : 'DEMO OFFERS'} />
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((promo) => {
          const defaultPlan = promo.applicablePlanCodes[0] ?? 'stride'
          return (
            <article
              key={promo.id}
              className="flex flex-col justify-between rounded-[4px] border border-paper/20 bg-paper/5 p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="flame">{promo.badge || promo.category}</Badge>
                  {promo.isDemo && <DemoBadge label="DEMO" />}
                </div>
                <h2 className="type-display mt-4 text-2xl text-paper">{promo.title}</h2>
                <p className="mt-2 text-sm text-paper/75">{promo.summary}</p>
                <p className="mt-3 text-xs text-paper/55">{promo.terms}</p>
                <p className="mt-2 text-[11px] uppercase tracking-wider text-paper/50">
                  Applies to: {promo.applicablePlanTypes.join(', ')}
                </p>
              </div>

              <div className="mt-6 space-y-3 border-t border-paper/15 pt-4">
                <div className="flex items-center justify-between rounded bg-ink px-3 py-2">
                  <code className="font-mono text-sm font-bold tracking-wider text-flame">
                    {promo.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(promo.code)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-paper/80 hover:text-paper"
                  >
                    {copiedCode === promo.code ? (
                      <>
                        <Check size={14} /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Copy
                      </>
                    )}
                  </button>
                </div>

                <Button
                  href={`/memberships/checkout?plan=${encodeURIComponent(defaultPlan)}&term=3m&promo=${encodeURIComponent(promo.code)}`}
                  variant="flame"
                  size="sm"
                  className="w-full"
                >
                  Apply on {defaultPlan}
                </Button>
              </div>
            </article>
          )
        })}
      </div>
    </Section>
  )
}
