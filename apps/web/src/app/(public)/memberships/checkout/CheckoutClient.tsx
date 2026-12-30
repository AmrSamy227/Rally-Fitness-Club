'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type {
  CheckoutResultDto,
  MembershipPlanDto,
  PaymentProviderKey,
  PromotionValidationResultDto,
  PublicBranchDto,
} from '@rally/shared'

import { Section } from '@/components/brand/Section'
import { Badge, Button, DemoBadge, FormField, Input, Select, StatusBadge } from '@/components/ui'
import { FALLBACK_PLANS } from '@/data/memberships-fallback'
import { ApiClientError } from '@/lib/api/client'
import {
  completeMockPaymentRemote,
  fetchOperationalBranches,
  fetchPublicPlans,
  pollPaymentStatusRemote,
  submitSubscriptionCheckout,
  uploadManualReceiptRemote,
  validatePromoRemote,
} from '@/lib/api/memberships'
import { createSupabaseBrowserClient, isSupabasePublicConfigured } from '@/lib/supabase/browser'

export function CheckoutClient() {
  const searchParams = useSearchParams()
  const initialPlan = searchParams.get('plan') ?? 'stride'
  const initialTerm = searchParams.get('term') ?? '3m'
  const initialPromo = searchParams.get('promo') ?? ''

  const [plans, setPlans] = useState<MembershipPlanDto[]>(FALLBACK_PLANS)
  const [branches, setBranches] = useState<PublicBranchDto[]>([])
  const [planCode, setPlanCode] = useState(initialPlan)
  const [termCode, setTermCode] = useState(initialTerm)
  const [branchId, setBranchId] = useState('')
  const [provider, setProvider] = useState<PaymentProviderKey>('MOCK_SANDBOX')
  const [promoCode, setPromoCode] = useState(initialPromo)
  const [promoPreview, setPromoPreview] = useState<PromotionValidationResultDto | null>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [signInRequired, setSignInRequired] = useState(false)
  const [checkout, setCheckout] = useState<CheckoutResultDto | null>(null)
  const [receiptRef, setReceiptRef] = useState('')
  const [actionResult, setActionResult] = useState<{ status: string; message: string } | null>(null)

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const [livePlans, liveBranches] = await Promise.all([
          fetchPublicPlans().catch(() => null),
          fetchOperationalBranches().catch(() => null),
        ])
        if (!active) return
        if (livePlans && livePlans.length > 0) setPlans(livePlans)
        if (liveBranches && liveBranches.length > 0) {
          setBranches(liveBranches)
          setBranchId(liveBranches[0]!.id)
        }
      } catch {
        // Ignore network errors on initial load
      }
      if (isSupabasePublicConfigured()) {
        try {
          const supabase = createSupabaseBrowserClient()
          const {
            data: { session },
          } = await supabase.auth.getSession()
          if (active && session) {
            setSignedInEmail(session.user.email ?? null)
            setAccessToken(session.access_token)
          }
        } catch {
          // Guest mode
        }
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [])

  const selectedPlan = useMemo(
    () => plans.find((p) => p.code === planCode) ?? plans[0],
    [plans, planCode],
  )
  const selectedTerm = useMemo(
    () => selectedPlan?.terms.find((t) => t.termCode === termCode) ?? selectedPlan?.terms[0],
    [selectedPlan, termCode],
  )

  async function handleValidatePromo() {
    if (!promoCode.trim() || !selectedPlan || !selectedTerm) return
    setError(null)
    try {
      const result = await validatePromoRemote({
        code: promoCode.trim(),
        planCode: selectedPlan.code,
        termCode: selectedTerm.termCode,
      })
      setPromoPreview(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not validate promotion code.')
    }
  }

  async function handleSubmitCheckout(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedPlan || !selectedTerm) return
    if (!branchId) {
      setError('Select an operational branch (configure NEXT_PUBLIC_API_URL to load live branches).')
      return
    }
    setError(null)
    setSignInRequired(false)
    setLoading(true)
    try {
      const result = await submitSubscriptionCheckout(
        {
          planCode: selectedPlan.code,
          termCode: selectedTerm.termCode,
          branchId,
          provider,
          method: provider === 'MOCK_SANDBOX' ? 'DEMO_SIM' : 'INSTAPAY',
          ...(promoCode.trim() ? { promoCode: promoCode.trim() } : {}),
          ...(!accessToken
            ? {
                guest: {
                  email: email.trim(),
                  fullName: fullName.trim(),
                  ...(phone.trim() ? { phone: phone.trim() } : {}),
                },
              }
            : {}),
        },
        accessToken,
      )
      setCheckout(result)
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'SIGN_IN_REQUIRED') {
        setSignInRequired(true)
      }
      setError(err instanceof Error ? err.message : 'Checkout failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleMockOutcome(outcome: 'SUCCEEDED' | 'FAILED' | 'CANCELLED') {
    if (!checkout) return
    setLoading(true)
    setError(null)
    try {
      await completeMockPaymentRemote({
        paymentId: checkout.payment.id,
        outcome,
        checkoutToken: checkout.checkoutToken,
        accessToken,
      })
      // Always confirm final status via read-only server polling endpoint
      const verified = await pollPaymentStatusRemote({
        paymentId: checkout.payment.id,
        checkoutToken: checkout.checkoutToken,
        accessToken,
      })
      setCheckout((prev) => (prev ? { ...prev, payment: verified } : prev))
      setActionResult({
        status: verified.status,
        message:
          verified.status === 'SUCCEEDED'
            ? 'Demo sandbox payment confirmed (SUCCEEDED). Your subscription is now active.'
            : `Demo sandbox payment ended as ${verified.status}. Your subscription remains unpaid.`,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mock completion failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleUploadReceipt(e: React.FormEvent) {
    e.preventDefault()
    if (!checkout || !receiptRef.trim()) return
    setLoading(true)
    setError(null)
    try {
      const updated = await uploadManualReceiptRemote({
        paymentId: checkout.payment.id,
        receiptStoragePath: `payment-receipts/${checkout.payment.reference}-${Date.now()}.png`,
        transferReference: receiptRef.trim(),
        checkoutToken: checkout.checkoutToken,
        accessToken,
      })
      setCheckout((prev) => (prev ? { ...prev, payment: updated } : prev))
      setActionResult({
        status: updated.status,
        message: `Transfer proof submitted. Payment status: ${updated.status}. Finance approval is required before activation.`,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Receipt submission failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Section id="checkout" tone="paper" edge="ink" className="min-h-[80vh] bg-canvas py-12 text-ink">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/memberships" className="text-xs font-semibold text-text-secondary hover:underline">
              ← Back to Memberships
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Membership Checkout</h1>
          </div>
          <DemoBadge label="DEMO SANDBOX" />
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-md border border-danger/25 bg-danger-bg p-4 text-sm text-danger">
            <p>{error}</p>
            {signInRequired && (
              <Button
                href={`/auth/login?next=${encodeURIComponent(`/memberships/checkout?plan=${planCode}&term=${termCode}`)}`}
                variant="primary"
                size="sm"
                className="mt-3"
              >
                Sign in to continue
              </Button>
            )}
          </div>
        )}

        {checkout ? (
          <div className="space-y-5 rounded-xl border border-ink/10 bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">Checkout created</h2>
              <StatusBadge status={checkout.payment.status} />
            </div>
            <p className="text-sm text-text-secondary">
              Reference: <code className="font-mono font-semibold text-ink">{checkout.payment.reference}</code> &bull;
              Payable: <strong className="text-ink">EGP {checkout.pricing.payableEgp}</strong>
            </p>
            {checkout.payment.isSimulated && (
              <div className="rounded-md border border-warning/30 bg-warning-bg p-3 text-xs text-warning">
                Simulated DEMO SANDBOX payment — no real card or bank funds are charged.
              </div>
            )}
            {checkout.member.claimRequired && (
              <div className="rounded-md border border-info/30 bg-info-bg p-3 text-xs text-info">
                Provisional guest profile created (<strong>{checkout.member.memberNumber}</strong>). Verify your
                email via registration to link this pass to your member portal.
              </div>
            )}

            {actionResult ? (
              <div
                className={`space-y-3 rounded-md border p-4 text-sm ${
                  actionResult.status === 'SUCCEEDED'
                    ? 'border-success/30 bg-success-bg text-success'
                    : actionResult.status === 'PENDING_VERIFICATION'
                      ? 'border-warning/30 bg-warning-bg text-warning'
                      : 'border-danger/30 bg-danger-bg text-danger'
                }`}
              >
                <p>{actionResult.message}</p>
                <div className="flex flex-wrap gap-2">
                  {actionResult.status !== 'SUCCEEDED' && actionResult.status !== 'PENDING_VERIFICATION' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setCheckout(null)
                        setActionResult(null)
                      }}
                    >
                      Start new checkout
                    </Button>
                  )}
                  <Button href="/portal" variant={actionResult.status === 'SUCCEEDED' ? 'primary' : 'neutral'} size="sm">
                    Open Portal
                  </Button>
                  <Button href="/memberships" variant="neutral" size="sm">
                    Browse Plans
                  </Button>
                </div>
              </div>
            ) : checkout.payment.provider === 'MOCK_SANDBOX' ? (
              <div className="space-y-3 border-t border-ink/10 pt-4">
                <p className="text-sm font-semibold text-ink">Simulate Sandbox Payment Result</p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="primary" size="sm" loading={loading} onClick={() => handleMockOutcome('SUCCEEDED')}>
                    Simulate Success
                  </Button>
                  <Button variant="neutral" size="sm" loading={loading} onClick={() => handleMockOutcome('FAILED')}>
                    Simulate Failure
                  </Button>
                  <Button variant="ghost" size="sm" loading={loading} onClick={() => handleMockOutcome('CANCELLED')}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUploadReceipt} className="space-y-3 border-t border-ink/10 pt-4">
                <FormField label="InstaPay / Bank Transfer Reference" htmlFor="transfer-ref" required>
                  <Input
                    id="transfer-ref"
                    value={receiptRef}
                    onChange={(e) => setReceiptRef(e.target.value)}
                    placeholder="e.g. INSTA-2026-12345"
                    required
                  />
                </FormField>
                <Button type="submit" variant="primary" size="sm" loading={loading}>
                  Submit Proof for Verification
                </Button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitCheckout} className="space-y-5 rounded-xl border border-ink/10 bg-surface p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Plan" htmlFor="co-plan" required>
                <Select
                  id="co-plan"
                  value={planCode}
                  onChange={(e) => {
                    setPlanCode(e.target.value)
                    setPromoPreview(null)
                  }}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.name} ({p.planType})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Term / Option" htmlFor="co-term" required>
                <Select
                  id="co-term"
                  value={selectedTerm?.termCode ?? termCode}
                  onChange={(e) => {
                    setTermCode(e.target.value)
                    setPromoPreview(null)
                  }}
                >
                  {(selectedPlan?.terms ?? []).map((t) => (
                    <option key={t.id} value={t.termCode}>
                      {t.label} — EGP {t.promoPriceEgp ?? t.priceEgp ?? 'TBD'}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <FormField label="Operational Branch" htmlFor="co-branch" required>
              <Select
                id="co-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                required
              >
                {branches.length === 0 ? (
                  <option value="">Load branches from live API</option>
                ) : (
                  branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.isDemo ? '(Demo)' : ''}
                    </option>
                  ))
                )}
              </Select>
            </FormField>

            <div className="rounded-lg border border-ink/10 bg-canvas p-4">
              <div className="flex flex-wrap items-end gap-3">
                <FormField label="Promotion code (optional)" htmlFor="co-promo" className="flex-1">
                  <Input
                    id="co-promo"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="e.g. STUDENT20"
                  />
                </FormField>
                <Button type="button" variant="neutral" onClick={handleValidatePromo}>
                  Check code
                </Button>
              </div>
              {promoPreview && (
                <p
                  className={`mt-2 text-xs font-medium ${
                    promoPreview.valid ? 'text-success' : 'text-danger'
                  }`}
                >
                  {promoPreview.valid
                    ? `Applied! Discount EGP ${promoPreview.discountEgp}${promoPreview.bonusDays > 0 ? ` + ${promoPreview.bonusDays} bonus days` : ''}. Estimated total: EGP ${promoPreview.finalAmountEgp}`
                    : promoPreview.reason}
                </p>
              )}
            </div>

            <FormField label="Payment Method" htmlFor="co-provider" required>
              <Select
                id="co-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as PaymentProviderKey)}
              >
                <option value="MOCK_SANDBOX">Mock Sandbox (DEMO — No real charge)</option>
                <option value="MANUAL_TRANSFER">Manual Transfer (InstaPay / Bank — Admin Verified)</option>
              </Select>
            </FormField>

            {signedInEmail ? (
              <div className="rounded-md border border-ink/10 bg-canvas p-3 text-sm text-text-secondary">
                Checking out as signed-in account: <strong className="text-ink">{signedInEmail}</strong>
              </div>
            ) : (
              <div className="space-y-4 border-t border-ink/10 pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-ink">Guest Details</h2>
                  <Badge tone="neutral">Correction A Protected</Badge>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Full name" htmlFor="guest-name" required>
                    <Input id="guest-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </FormField>
                  <FormField label="Email" htmlFor="guest-email" required>
                    <Input
                      id="guest-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </FormField>
                </div>
                <FormField label="Mobile (Egypt, optional)" htmlFor="guest-phone">
                  <Input
                    id="guest-phone"
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </FormField>
              </div>
            )}

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Create Checkout &amp; Continue
            </Button>
          </form>
        )}
      </div>
    </Section>
  )
}
