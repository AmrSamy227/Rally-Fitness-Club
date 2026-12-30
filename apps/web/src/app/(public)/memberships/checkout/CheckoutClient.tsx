'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  Lock,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import type {
  CheckoutResultDto,
  MembershipPlanDto,
  PromotionValidationResultDto,
  PublicBranchDto,
  TrainerProfileDto,
  TrainingMode,
} from '@rally/shared'

import { BrandButton } from '@/components/brand/BrandButton'
import { CreditCard3D, formatCardNumber } from '@/components/payments/CreditCard3D'
import { Section } from '@/components/brand/Section'
import { Badge, Button, FormField, Input, Select, StatusBadge } from '@/components/ui'
import { FALLBACK_PLANS } from '@/data/memberships-fallback'
import { classType, clock, days, roomOf, slots } from '@/legacy/shared/data/schedule'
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
import { fetchPublicTrainers } from '@/lib/api/pt'
import { createSupabaseBrowserClient, isSupabasePublicConfigured } from '@/lib/supabase/browser'

type PaymentTab = 'CARD' | 'WALLET'
type WalletChannel = 'INSTAPAY' | 'VODAFONE_CASH' | 'ORANGE_CASH' | 'WE_CASH'

const WALLET_CHANNELS: Array<{
  id: WalletChannel
  label: string
  handle: string
  accent: string
  hint: string
}> = [
  {
    id: 'INSTAPAY',
    label: 'InstaPay',
    handle: 'rallyfitness@instapay',
    accent: 'border-purple-500/40 bg-purple-50',
    hint: 'Transfer instantly from any Egyptian bank app or InstaPay to rallyfitness@instapay.',
  },
  {
    id: 'VODAFONE_CASH',
    label: 'Vodafone Cash',
    handle: '0100 000 0000',
    accent: 'border-red-500/40 bg-red-50',
    hint: 'Send via *9*7# or Ana Vodafone app, then enter your transaction reference below.',
  },
  {
    id: 'ORANGE_CASH',
    label: 'Orange Cash',
    handle: '0120 000 0000',
    accent: 'border-orange-500/40 bg-orange-50',
    hint: 'Transfer via Orange Cash app or #7115#, then enter your transaction reference.',
  },
  {
    id: 'WE_CASH',
    label: 'WE Cash',
    handle: '0155 000 0000',
    accent: 'border-violet-500/40 bg-violet-50',
    hint: 'Transfer via WE Pay app, then enter your transaction reference below.',
  },
]

export function CheckoutClient() {
  const searchParams = useSearchParams()
  const initialPlan = searchParams.get('plan') ?? 'stride'
  const initialTerm = searchParams.get('term') ?? '3m'
  const initialPromo = searchParams.get('promo') ?? ''

  const [plans, setPlans] = useState<MembershipPlanDto[]>(FALLBACK_PLANS)
  const [branches, setBranches] = useState<PublicBranchDto[]>([])
  const [trainers, setTrainers] = useState<TrainerProfileDto[]>([])

  const [planCode, setPlanCode] = useState(initialPlan)
  const [termCode, setTermCode] = useState(initialTerm)
  const [branchId, setBranchId] = useState('')
  const [promoCode, setPromoCode] = useState(initialPromo)
  const [promoPreview, setPromoPreview] = useState<PromotionValidationResultDto | null>(null)

  // Coaching, Class & Schedule selection
  const [trainingMode, setTrainingMode] = useState<TrainingMode>('WITH_TRAINER')
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('')
  const [selectedSlotId, setSelectedSlotId] = useState<string>('')

  // Guest / Signed-in Member details
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined)

  // Payment state
  const [paymentTab, setPaymentTab] = useState<PaymentTab>('CARD')
  const [cardNumber, setCardNumber] = useState('')
  const [cardHolder, setCardHolder] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [cardFlipped, setCardFlipped] = useState(false)

  const [walletChannel, setWalletChannel] = useState<WalletChannel>('INSTAPAY')
  const [senderWallet, setSenderWallet] = useState('')
  const [transferRef, setTransferRef] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [signInRequired, setSignInRequired] = useState(false)
  const [completed, setCompleted] = useState<{
    result: CheckoutResultDto
    finalStatus: string
    paymentMode: PaymentTab
  } | null>(null)

  useEffect(() => {
    let active = true
    async function init() {
      const [livePlans, liveBranches, liveTrainers] = await Promise.all([
        fetchPublicPlans().catch(() => null),
        fetchOperationalBranches().catch(() => null),
        fetchPublicTrainers().catch(() => null),
      ])
      if (!active) return
      if (livePlans && livePlans.length > 0) setPlans(livePlans)
      if (liveBranches && liveBranches.length > 0) {
        setBranches(liveBranches)
        setBranchId(liveBranches[0]!.id)
      }
      if (liveTrainers && liveTrainers.length > 0) {
        setTrainers(liveTrainers)
        setSelectedTrainerId(liveTrainers[0]!.id)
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
          // Guest checkout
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

  const planSupportsCoaching = useMemo(() => {
    if (!selectedPlan) return true
    return selectedPlan.classEligibilityMode !== 'NONE' || selectedPlan.planType === 'TIME_BASED'
  }, [selectedPlan])

  const selectedTrainer = useMemo(
    () => trainers.find((t) => t.id === selectedTrainerId) ?? null,
    [trainers, selectedTrainerId],
  )

  const trainerSlots = useMemo(() => {
    if (!selectedTrainer) return slots.slice(0, 6)
    const slug = selectedTrainer.slug.toLowerCase()
    const matching = slots.filter((s) => s.coach === slug)
    return matching.length > 0 ? matching : slots.slice(0, 6)
  }, [selectedTrainer])

  useEffect(() => {
    if (trainerSlots.length > 0 && !trainerSlots.some((s) => s.id === selectedSlotId)) {
      setSelectedSlotId(trainerSlots[0]!.id)
    }
  }, [trainerSlots, selectedSlotId])

  const selectedSlot = useMemo(
    () => trainerSlots.find((s) => s.id === selectedSlotId) ?? trainerSlots[0] ?? null,
    [trainerSlots, selectedSlotId],
  )

  const listAmount = Number(selectedTerm?.promoPriceEgp ?? selectedTerm?.priceEgp ?? 0)
  const payableAmount =
    promoPreview?.valid && Number.isFinite(Number(promoPreview.finalAmountEgp))
      ? Number(promoPreview.finalAmountEgp)
      : listAmount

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

  function validatePaymentInputs(): string | null {
    if (paymentTab === 'CARD') {
      const digits = cardNumber.replace(/\D/g, '')
      if (digits.length < 13) return 'Enter a valid 16-digit Visa, Mastercard, or Meeza card number.'
      if (cardHolder.trim().length < 2) return 'Enter the cardholder name printed on the card.'
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) return 'Enter expiry date as MM/YY.'
      if (cardCvv.replace(/\D/g, '').length < 3) return 'Enter the 3 or 4 digit CVV security code.'
    } else {
      if (transferRef.trim().length < 4) {
        return 'Enter the transaction reference number from your InstaPay or mobile wallet receipt.'
      }
    }
    return null
  }

  async function handleCompleteOrder(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedPlan || !selectedTerm) return
    if (!branchId) {
      setError('Select a club branch to continue.')
      return
    }
    if (!accessToken && (!fullName.trim() || !email.trim())) {
      setError('Enter your full name and email address to complete your membership.')
      return
    }

    const payError = validatePaymentInputs()
    if (payError) {
      setError(payError)
      return
    }

    setError(null)
    setSignInRequired(false)
    setLoading(true)

    try {
      const slotClass = selectedSlot ? classType(selectedSlot.type) : null
      const slotLabel = selectedSlot
        ? `${days[selectedSlot.day]?.name} ${clock(selectedSlot.start)} · ${roomOf(selectedSlot).name}`
        : null

      const coachingSelection =
        planSupportsCoaching && trainingMode === 'WITH_TRAINER'
          ? {
              trainingMode: 'WITH_TRAINER' as const,
              ...(selectedTrainer ? { preferredTrainerId: selectedTrainer.id } : {}),
              ...(slotClass ? { preferredClassId: slotClass.id, preferredClassName: slotClass.name } : {}),
              ...(selectedSlot && slotLabel
                ? { preferredSlotId: selectedSlot.id, preferredSlotLabel: slotLabel }
                : {}),
            }
          : { trainingMode: 'INDEPENDENT' as const }

      const isCard = paymentTab === 'CARD'
      const result = await submitSubscriptionCheckout(
        {
          planCode: selectedPlan.code,
          termCode: selectedTerm.termCode,
          branchId,
          provider: isCard ? 'MOCK_SANDBOX' : 'MANUAL_TRANSFER',
          method: isCard ? 'CARD' : walletChannel === 'INSTAPAY' ? 'INSTAPAY' : 'WALLET',
          ...(promoCode.trim() ? { promoCode: promoCode.trim() } : {}),
          coachingSelection,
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

      if (isCard) {
        await completeMockPaymentRemote({
          paymentId: result.payment.id,
          outcome: 'SUCCEEDED',
          checkoutToken: result.checkoutToken,
          accessToken,
        })
        const verified = await pollPaymentStatusRemote({
          paymentId: result.payment.id,
          checkoutToken: result.checkoutToken,
          accessToken,
        })
        setCompleted({
          result: { ...result, payment: verified },
          finalStatus: verified.status,
          paymentMode: 'CARD',
        })
      } else {
        const refLabel = senderWallet.trim()
          ? `${walletChannel}: ${transferRef.trim()} (From: ${senderWallet.trim()})`
          : `${walletChannel}: ${transferRef.trim()}`
        const updated = await uploadManualReceiptRemote({
          paymentId: result.payment.id,
          receiptStoragePath: `payment-receipts/${result.payment.reference}-${Date.now()}.png`,
          transferReference: refLabel,
          checkoutToken: result.checkoutToken,
          accessToken,
        })
        setCompleted({
          result: { ...result, payment: updated },
          finalStatus: updated.status,
          paymentMode: 'WALLET',
        })
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'SIGN_IN_REQUIRED') {
        setSignInRequired(true)
      }
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.')
    } finally {
      setLoading(false)
    }
  }

  const activeWalletInfo = WALLET_CHANNELS.find((w) => w.id === walletChannel) ?? WALLET_CHANNELS[0]!

  return (
    <>
      <Section id="checkout-header" tone="flame" edge="ink" className="pt-24 pb-16 lg:pt-28 lg:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/memberships" className="type-label inline-flex items-center gap-1.5 text-sm text-ink hover:underline">
              ← Back to Memberships
            </Link>
            <h1 className="type-display mt-3 text-[clamp(2rem,4.5vw,3.5rem)] text-ink">
              Join <span className="type-outline">RALLY</span>
            </h1>
            <p className="mt-2 max-w-2xl text-base text-ink/90">
              Lock in your plan, pick your coach and preferred class schedule, and activate your membership.
            </p>
          </div>
          <div className="rounded-[3px] border-2 border-ink bg-paper px-4 py-2.5 text-right text-ink">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-soft">Total Due</span>
            <span className="type-display text-2xl tabular-nums">
              EGP {Number.isFinite(payableAmount) ? payableAmount.toLocaleString('en-US') : '—'}
            </span>
          </div>
        </div>
      </Section>

      <Section id="checkout" tone="ink" className="pt-8 pb-20">
        <div className="mx-auto max-w-4xl">
          {error && (
            <div role="alert" className="mb-6 rounded-[3px] border-2 border-danger bg-danger-bg p-4 text-sm text-danger">
              <p className="font-semibold">{error}</p>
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

          {completed ? (
            <div className="tone-paper space-y-6 rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 aria-hidden="true" size={32} className="text-flame" />
                  <div>
                    <h2 className="type-display text-2xl text-ink sm:text-3xl">
                      {completed.finalStatus === 'SUCCEEDED'
                        ? 'Membership Activated'
                        : 'Transfer Submitted'}
                    </h2>
                    <p className="text-sm text-soft">
                      Reference: <code className="font-mono font-bold text-ink">{completed.result.payment.reference}</code>
                    </p>
                  </div>
                </div>
                <StatusBadge status={completed.finalStatus} />
              </div>

              <div className="grid gap-4 rounded-[3px] border border-line bg-canvas p-5 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs uppercase text-soft">Plan</span>
                  <p className="font-bold text-ink">
                    {completed.result.subscription.planSnapshot.planName} ·{' '}
                    {completed.result.subscription.planSnapshot.termLabel}
                  </p>
                </div>
                <div>
                  <span className="text-xs uppercase text-soft">Amount</span>
                  <p className="font-bold text-ink">EGP {completed.result.pricing.payableEgp}</p>
                </div>
                <div>
                  <span className="text-xs uppercase text-soft">Member ID</span>
                  <p className="font-mono font-bold text-ink">{completed.result.member.memberNumber}</p>
                </div>
                {completed.result.subscription.planSnapshot.coachingSelection?.preferredTrainerName && (
                  <div>
                    <span className="text-xs uppercase text-soft">Coach &amp; Class</span>
                    <p className="font-bold text-ink">
                      {completed.result.subscription.planSnapshot.coachingSelection.preferredTrainerName}
                      {completed.result.subscription.planSnapshot.coachingSelection.preferredClassName
                        ? ` · ${completed.result.subscription.planSnapshot.coachingSelection.preferredClassName}`
                        : ''}
                    </p>
                    {completed.result.subscription.planSnapshot.coachingSelection.preferredSlotLabel && (
                      <p className="text-xs text-soft">
                        {completed.result.subscription.planSnapshot.coachingSelection.preferredSlotLabel}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {completed.finalStatus === 'PENDING_VERIFICATION' && (
                <p className="rounded-[3px] border border-warning/30 bg-warning-bg p-4 text-sm text-warning">
                  Your InstaPay / wallet transfer proof has been received and is queued for verification.
                  Your membership and digital pass will activate automatically once confirmed.
                </p>
              )}

              {completed.result.member.claimRequired && (
                <p className="rounded-[3px] border border-info/30 bg-info-bg p-4 text-sm text-info">
                  Your club profile (<strong>{completed.result.member.memberNumber}</strong>) is ready.
                  Create or sign in to your account with <strong>{email}</strong> to access your digital pass,
                  coach schedule, and portal.
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <BrandButton href={completed.result.member.claimRequired ? '/auth/register' : '/portal'} variant="flame">
                  {completed.result.member.claimRequired ? 'Activate Account & Open Portal' : 'Go to Member Portal'}
                </BrandButton>
                <BrandButton href="/memberships" variant="ink">
                  Back to Memberships
                </BrandButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCompleteOrder} className="space-y-6">
              {/* STEP 1: PLAN, BRANCH & PROMO */}
              <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                <div className="mb-5 flex items-center gap-2.5 border-b border-line pb-3">
                  <Sparkles aria-hidden="true" size={18} className="text-flame" />
                  <h2 className="type-display text-xl text-ink">1. Plan &amp; Club Branch</h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Membership Plan" htmlFor="co-plan" required>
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
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label="Duration / Option" htmlFor="co-term" required>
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
                          {t.label} — EGP {Number(t.promoPriceEgp ?? t.priceEgp ?? 0).toLocaleString('en-US')}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <FormField label="Home Club Branch" htmlFor="co-branch" required>
                    <Select
                      id="co-branch"
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      required
                    >
                      {branches.length === 0 ? (
                        <option value="">Loading branches…</option>
                      ) : (
                        branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))
                      )}
                    </Select>
                  </FormField>

                  <div>
                    <div className="flex items-end gap-2">
                      <FormField label="Promo Code (optional)" htmlFor="co-promo" className="flex-1">
                        <Input
                          id="co-promo"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          placeholder="e.g. STUDENT20"
                        />
                      </FormField>
                      <Button type="button" variant="neutral" onClick={handleValidatePromo}>
                        Apply
                      </Button>
                    </div>
                    {promoPreview && (
                      <p className={`mt-1.5 text-xs font-semibold ${promoPreview.valid ? 'text-success' : 'text-danger'}`}>
                        {promoPreview.valid
                          ? `Saved EGP ${promoPreview.discountEgp}${promoPreview.bonusDays > 0 ? ` + ${promoPreview.bonusDays} bonus days` : ''}`
                          : promoPreview.reason}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* STEP 2: COACH, CLASS & WEEKLY SCHEDULE */}
              {planSupportsCoaching && (
                <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div className="flex items-center gap-2.5">
                      <Dumbbell aria-hidden="true" size={18} className="text-flame" />
                      <h2 className="type-display text-xl text-ink">2. Coach, Class &amp; Weekly Schedule</h2>
                    </div>
                    <Badge tone="flame">Included in {selectedPlan?.name}</Badge>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setTrainingMode('WITH_TRAINER')}
                      className={`flex cursor-pointer items-start gap-3 rounded-[3px] border-2 p-4 text-left transition-colors ${
                        trainingMode === 'WITH_TRAINER'
                          ? 'border-flame bg-flame/10'
                          : 'border-line bg-paper hover:border-ink/40'
                      }`}
                    >
                      <UserCheck aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-flame" />
                      <div>
                        <p className="font-bold text-ink">Train with a RALLY Coach</p>
                        <p className="mt-0.5 text-xs text-soft">
                          Pick your coach, class format, and preferred weekly time slot now. You can edit anytime in your portal.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTrainingMode('INDEPENDENT')}
                      className={`flex cursor-pointer items-start gap-3 rounded-[3px] border-2 p-4 text-left transition-colors ${
                        trainingMode === 'INDEPENDENT'
                          ? 'border-ink bg-ink/5'
                          : 'border-line bg-paper hover:border-ink/40'
                      }`}
                    >
                      <Dumbbell aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-ink" />
                      <div>
                        <p className="font-bold text-ink">Train Independently</p>
                        <p className="mt-0.5 text-xs text-soft">
                          Full open-floor access on your own schedule. You can still assign a coach later in your account.
                        </p>
                      </div>
                    </button>
                  </div>

                  {trainingMode === 'WITH_TRAINER' && (
                    <div className="mt-6 space-y-5 border-t border-line pt-5">
                      <div>
                        <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-soft">
                          Select Your Coach
                        </p>
                        {trainers.length === 0 ? (
                          <p className="text-xs text-soft">Coaches will be selectable once connected to the club directory.</p>
                        ) : (
                          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {trainers.map((t) => {
                              const active = t.id === selectedTrainerId
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => setSelectedTrainerId(t.id)}
                                  className={`flex cursor-pointer items-center gap-3 rounded-[3px] border-2 p-3 text-left transition-colors ${
                                    active
                                      ? 'border-flame bg-ink text-paper'
                                      : 'border-line bg-canvas text-ink hover:border-ink/40'
                                  }`}
                                >
                                  {t.photoUrl && (
                                    <img
                                      src={t.photoUrl.replace(/\.(png|jpe?g)$/i, '.webp')}
                                      alt={t.displayName}
                                      className="size-11 shrink-0 rounded-[3px] bg-flame object-cover object-top"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <p className="truncate font-bold text-sm">{t.displayName}</p>
                                    <p className={`truncate text-xs ${active ? 'text-paper/75' : 'text-soft'}`}>
                                      {t.focus}
                                    </p>
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-soft">
                          <Calendar aria-hidden="true" size={14} className="text-flame" />
                          Preferred Class &amp; Weekly Time
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {trainerSlots.map((slot) => {
                            const cls = classType(slot.type)
                            const room = roomOf(slot)
                            const active = slot.id === selectedSlotId
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => setSelectedSlotId(slot.id)}
                                className={`flex cursor-pointer items-center justify-between gap-2 rounded-[3px] border-2 px-3.5 py-2.5 text-left text-sm transition-colors ${
                                  active
                                    ? 'border-flame bg-flame/15 font-semibold text-ink'
                                    : 'border-line bg-paper text-ink hover:border-ink/40'
                                }`}
                              >
                                <div>
                                  <p className="font-bold">{cls.name}</p>
                                  <p className="text-xs text-soft">
                                    {days[slot.day]?.name} · {clock(slot.start)} ({slot.minutes} min)
                                  </p>
                                </div>
                                <span className="shrink-0 text-[11px] font-bold uppercase text-soft">
                                  {room.name}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 3: MEMBER DETAILS */}
              <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                <h2 className="type-display mb-4 border-b border-line pb-3 text-xl text-ink">
                  {planSupportsCoaching ? '3. Your Details' : '2. Your Details'}
                </h2>

                {signedInEmail ? (
                  <div className="rounded-[3px] border border-line bg-canvas p-4 text-sm text-soft">
                    Checking out as <strong className="text-ink">{signedInEmail}</strong>. Your active
                    subscription and schedule will appear immediately in your Member Portal.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField label="Full Name" htmlFor="guest-name" required>
                      <Input
                        id="guest-name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Omar Hassan"
                        required
                      />
                    </FormField>
                    <FormField label="Email Address" htmlFor="guest-email" required>
                      <Input
                        id="guest-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                      />
                    </FormField>
                    <FormField label="Mobile Number" htmlFor="guest-phone">
                      <Input
                        id="guest-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="010 1234 5678"
                      />
                    </FormField>
                  </div>
                )}
              </div>

              {/* STEP 4: PAYMENT METHOD (3D CARD + INSTAPAY / E-WALLETS) */}
              <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex items-center gap-2.5">
                    <Lock aria-hidden="true" size={18} className="text-flame" />
                    <h2 className="type-display text-xl text-ink">
                      {planSupportsCoaching ? '4. Payment Method' : '3. Payment Method'}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-soft">Encrypted Checkout</span>
                </div>

                {/* Payment Method Switcher */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentTab('CARD')}
                    className={`flex cursor-pointer items-center gap-3 rounded-[3px] border-2 p-4 text-left transition-colors ${
                      paymentTab === 'CARD'
                        ? 'border-flame bg-ink text-paper'
                        : 'border-line bg-canvas text-ink hover:border-ink/40'
                    }`}
                  >
                    <CreditCard aria-hidden="true" size={22} className="shrink-0 text-flame" />
                    <div>
                      <p className="font-bold">Bank Card</p>
                      <p className={`text-xs ${paymentTab === 'CARD' ? 'text-paper/75' : 'text-soft'}`}>
                        Visa · Mastercard · Meeza
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentTab('WALLET')}
                    className={`flex cursor-pointer items-center gap-3 rounded-[3px] border-2 p-4 text-left transition-colors ${
                      paymentTab === 'WALLET'
                        ? 'border-flame bg-ink text-paper'
                        : 'border-line bg-canvas text-ink hover:border-ink/40'
                    }`}
                  >
                    <Smartphone aria-hidden="true" size={22} className="shrink-0 text-flame" />
                    <div>
                      <p className="font-bold">InstaPay &amp; Mobile Wallets</p>
                      <p className={`text-xs ${paymentTab === 'WALLET' ? 'text-paper/75' : 'text-soft'}`}>
                        InstaPay · Vodafone · Orange · WE Cash
                      </p>
                    </div>
                  </button>
                </div>

                {/* BANK CARD 3D PANEL */}
                {paymentTab === 'CARD' ? (
                  <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
                    <CreditCard3D
                      cardNumber={cardNumber}
                      cardHolder={cardHolder}
                      expiry={cardExpiry}
                      cvv={cardCvv}
                      flipped={cardFlipped}
                    />

                    <div className="space-y-4">
                      <FormField label="Card Number" htmlFor="card-number" required>
                        <Input
                          id="card-number"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          placeholder="4532 •••• •••• 8810"
                          value={cardNumber}
                          onFocus={() => setCardFlipped(false)}
                          onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        />
                      </FormField>

                      <FormField label="Cardholder Name" htmlFor="card-holder" required>
                        <Input
                          id="card-holder"
                          autoComplete="cc-name"
                          placeholder="OMAR HASSAN"
                          value={cardHolder}
                          onFocus={() => setCardFlipped(false)}
                          onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                        />
                      </FormField>

                      <div className="grid grid-cols-2 gap-4">
                        <FormField label="Expiry Date" htmlFor="card-expiry" required>
                          <Input
                            id="card-expiry"
                            inputMode="numeric"
                            autoComplete="cc-exp"
                            placeholder="MM/YY"
                            maxLength={5}
                            value={cardExpiry}
                            onFocus={() => setCardFlipped(false)}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 4)
                              setCardExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits)
                            }}
                          />
                        </FormField>

                        <FormField label="CVV" htmlFor="card-cvv" required>
                          <Input
                            id="card-cvv"
                            type="password"
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            placeholder="•••"
                            maxLength={4}
                            value={cardCvv}
                            onFocus={() => setCardFlipped(true)}
                            onBlur={() => setCardFlipped(false)}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          />
                        </FormField>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* INSTAPAY & MOBILE WALLETS PANEL */
                  <div className="mt-6 space-y-5">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {WALLET_CHANNELS.map((ch) => {
                        const active = ch.id === walletChannel
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setWalletChannel(ch.id)}
                            className={`cursor-pointer rounded-[3px] border-2 px-3 py-3 text-center text-xs font-extrabold uppercase tracking-wider transition-colors ${
                              active
                                ? 'border-flame bg-ink text-paper'
                                : 'border-line bg-canvas text-ink hover:border-ink/40'
                            }`}
                          >
                            {ch.label}
                          </button>
                        )
                      })}
                    </div>

                    <div className={`rounded-[3px] border p-4 ${activeWalletInfo.accent}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-ink/70">
                          Send to {activeWalletInfo.label}
                        </span>
                        <code className="rounded bg-ink px-2.5 py-1 font-mono text-sm font-bold text-paper">
                          {activeWalletInfo.handle}
                        </code>
                      </div>
                      <p className="mt-2 text-xs text-ink/80">{activeWalletInfo.hint}</p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField label="Your Wallet Number / IPA (optional)" htmlFor="wallet-sender">
                        <Input
                          id="wallet-sender"
                          value={senderWallet}
                          onChange={(e) => setSenderWallet(e.target.value)}
                          placeholder="010XXXXXXXX or name@instapay"
                        />
                      </FormField>

                      <FormField label="Transaction Reference Number" htmlFor="transfer-ref" required>
                        <Input
                          id="transfer-ref"
                          value={transferRef}
                          onChange={(e) => setTransferRef(e.target.value)}
                          placeholder="e.g. INSTA-849201"
                          required
                        />
                      </FormField>
                    </div>
                  </div>
                )}

                <div className="mt-8 border-t border-line pt-6">
                  <BrandButton type="submit" variant="flame" size="lg" disabled={loading} className="w-full">
                    {loading
                      ? 'Processing Payment…'
                      : paymentTab === 'CARD'
                        ? `Pay EGP ${Number.isFinite(payableAmount) ? payableAmount.toLocaleString('en-US') : ''} & Activate`
                        : `Submit ${activeWalletInfo.label} Transfer`}
                  </BrandButton>
                </div>
              </div>
            </form>
          )}
        </div>
      </Section>
    </>
  )
}
