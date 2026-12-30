'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Check, Minus } from 'lucide-react'
import type { AddonCatalogDto, MembershipPlanDto } from '@rally/shared'

import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { Badge, Button, DemoBadge } from '@/components/ui'
import { FALLBACK_ADDONS, FALLBACK_PLANS } from '@/data/memberships-fallback'
import { fetchPublicAddons, fetchPublicPlans } from '@/lib/api/memberships'

function formatEgp(raw: string | null) {
  if (!raw) return 'TBD'
  const num = Number(raw)
  return `EGP ${Number.isFinite(num) ? num.toLocaleString('en-US') : raw}`
}

export function MembershipsClient() {
  const [plans, setPlans] = useState<MembershipPlanDto[]>(FALLBACK_PLANS)
  const [addons, setAddons] = useState<AddonCatalogDto[]>(FALLBACK_ADDONS)
  const [selectedTerm, setSelectedTerm] = useState<string>('3m')
  const [source, setSource] = useState<'fallback' | 'api'>('fallback')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [livePlans, liveAddons] = await Promise.all([
          fetchPublicPlans(),
          fetchPublicAddons(),
        ])
        if (!active) return
        if (livePlans && livePlans.length > 0) {
          setPlans(livePlans)
          setSource('api')
        }
        if (liveAddons && liveAddons.length > 0) {
          setAddons(liveAddons)
        }
      } catch {
        // Keep canonical RALLY catalog fallback cleanly when API is offline.
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const corePlans = useMemo(
    () => plans.filter((p) => p.planType === 'TIME_BASED'),
    [plans],
  )
  const flexiblePasses = useMemo(
    () => plans.filter((p) => p.planType !== 'TIME_BASED'),
    [plans],
  )

  const benefitGroups = useMemo(() => {
    const first = corePlans[0]
    if (!first) return []
    const groups = new Map<string, Array<{ code: string; name: string }>>()
    for (const ent of first.entitlements) {
      const list = groups.get(ent.groupName) ?? []
      list.push({ code: ent.benefitCode, name: ent.benefitName })
      groups.set(ent.groupName, list)
    }
    return Array.from(groups.entries())
  }, [corePlans])

  return (
    <>
      <Section id="memberships" tone="flame" edge="ink" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="memberships"
          title={
            <>
              Choose your <span className="type-outline">speed</span>
            </>
          }
          intro="Three canonical RALLY memberships with their own set of privileges. Select a term and move straight to checkout."
        />

        <div className="mt-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="inline-flex rounded-[3px] border-2 border-ink bg-paper p-1">
            {[
              { code: '1m', label: '1 month' },
              { code: '3m', label: '3 months' },
              { code: '12m', label: '12 months' },
            ].map((t) => (
              <button
                key={t.code}
                type="button"
                onClick={() => setSelectedTerm(t.code)}
                className={`type-label min-h-10 cursor-pointer rounded-[2px] px-4 text-sm transition-colors ${
                  selectedTerm === t.code
                    ? 'bg-ink text-paper'
                    : 'text-ink hover:bg-ink/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <DemoBadge label={source === 'api' ? 'LIVE CATALOG · DEMO PRICES' : 'DEMO PRICES'} />
            <p className="text-sm text-soft">
              Canonical Pace, Stride &amp; Sprint catalog — editable by Admin.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {corePlans.map((plan) => {
            const term = plan.terms.find((t) => t.termCode === selectedTerm) ?? plan.terms[0]
            const oneMonth = plan.terms.find((t) => t.termCode === '1m')
            const months = term?.termCode === '12m' ? 12 : term?.termCode === '3m' ? 3 : 1
            const totalNum = Number(term?.promoPriceEgp ?? term?.priceEgp ?? 0)
            const monthly = months > 0 ? Math.round(totalNum / months) : totalNum
            const saving = oneMonth?.priceEgp
              ? Math.max(0, Number(oneMonth.priceEgp) * months - totalNum)
              : 0

            return (
              <article
                key={plan.id}
                className={`flex flex-col justify-between rounded-[4px] border-2 p-6 ${
                  plan.isFeatured
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink bg-paper text-ink'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="type-display text-3xl">{plan.name}</h2>
                    {plan.isFeatured && <Badge tone="flame">Most popular</Badge>}
                  </div>
                  <p className={`mt-2 text-sm ${plan.isFeatured ? 'text-paper/80' : 'text-ink/75'}`}>
                    {plan.tagline}
                  </p>
                  <div className="mt-6 border-t border-current/15 pt-5">
                    <p className="type-display text-4xl tabular-nums">
                      EGP {monthly.toLocaleString('en-US')}
                      <span className="ml-1 text-sm font-semibold normal-case not-italic opacity-75">
                        / month
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-medium opacity-80">
                      {formatEgp(term?.promoPriceEgp ?? term?.priceEgp ?? null)} for {term?.label}
                    </p>
                    {saving > 0 && (
                      <p className="mt-1 text-xs font-semibold text-flame">
                        Save EGP {saving.toLocaleString('en-US')} vs monthly
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-8">
                  <Button
                    href={`/memberships/checkout?plan=${encodeURIComponent(plan.code)}&term=${encodeURIComponent(term?.termCode ?? '1m')}`}
                    variant={plan.isFeatured ? 'flame' : 'ink'}
                    className="w-full"
                  >
                    Choose {plan.name}
                  </Button>
                </div>
              </article>
            )
          })}
        </div>

        {flexiblePasses.length > 0 && (
          <div className="mt-12 rounded-[4px] border-2 border-ink bg-paper p-6 text-ink">
            <h2 className="type-display text-2xl">Flexible Passes &amp; Visit Packs</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Short-term weekly, daily, and visit-based options activated by club management.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {flexiblePasses.map((pass) => {
                const firstTerm = pass.terms[0]
                return (
                  <div key={pass.id} className="flex flex-col justify-between rounded border border-ink/15 p-4">
                    <div>
                      <Badge tone="neutral">{pass.planType.replace('_', ' ')}</Badge>
                      <h3 className="mt-2 font-bold text-ink">{pass.name}</h3>
                      <p className="mt-1 text-xs text-text-secondary">{pass.tagline}</p>
                      <p className="mt-3 text-lg font-bold tabular-nums">
                        {formatEgp(firstTerm?.promoPriceEgp ?? firstTerm?.priceEgp ?? null)}
                      </p>
                    </div>
                    {firstTerm && (
                      <Button
                        href={`/memberships/checkout?plan=${encodeURIComponent(pass.code)}&term=${encodeURIComponent(firstTerm.termCode)}`}
                        variant="neutral"
                        size="sm"
                        className="mt-4 w-full"
                      >
                        Select pass
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Section>

      <Section id="compare" tone="ink" edge="paper" className="py-16">
        <SectionHeading
          sectionId="compare"
          title={
            <>
              Compare <span className="type-outline">every benefit</span>
            </>
          }
          intro="All 19 canonical RALLY benefits across Pace, Stride, and Sprint."
        />

        <div className="mt-10 space-y-8 overflow-x-auto">
          {benefitGroups.map(([groupName, rows]) => (
            <div key={groupName}>
              <h3 className="type-label mb-3 text-lg text-flame">{groupName}</h3>
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-paper/20 text-xs uppercase tracking-wider text-paper/65">
                    <th className="py-2.5 pr-4">Benefit</th>
                    {corePlans.map((p) => (
                      <th key={p.id} className="py-2.5 px-3 text-center">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.code} className="border-b border-paper/10">
                      <td className="py-3 pr-4 font-medium text-paper">{row.name}</td>
                      {corePlans.map((p) => {
                        const ent = p.entitlements.find((e) => e.benefitCode === row.code)
                        return (
                          <td key={p.id} className="py-3 px-3 text-center">
                            {ent?.valueLabel ? (
                              <span className="font-semibold text-paper">{ent.valueLabel}</span>
                            ) : ent?.isIncluded ? (
                              <Check aria-label="Included" size={16} className="mx-auto text-flame" />
                            ) : (
                              <Minus aria-label="Not included" size={16} className="mx-auto text-paper/35" />
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </Section>

      <Section id="addons" tone="paper" edge="ink" className="py-16">
        <SectionHeading
          sectionId="addons"
          title={
            <>
              Optional <span className="type-outline">add-ons</span>
            </>
          }
          intro="Add extras whenever you need them — demo prices editable in Admin."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {addons.map((addon) => (
            <div key={addon.id} className="rounded-[4px] border-2 border-ink/15 p-5">
              <h3 className="font-bold text-ink">{addon.name}</h3>
              <p className="mt-1 text-xs text-text-secondary">{addon.description}</p>
              <p className="mt-4 text-xl font-black tabular-nums text-ink">
                {formatEgp(addon.priceEgp)}{' '}
                <span className="text-xs font-medium text-text-muted">/ {addon.perLabel}</span>
              </p>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
