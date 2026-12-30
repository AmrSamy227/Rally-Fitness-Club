'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import QRCode from 'qrcode'
import {
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  Minus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import type {
  AttendanceRecordDto,
  AuthMeDto,
  DigitalCardDto,
  MemberPtPackageDto,
  PaymentTransactionDto,
  PtSessionDto,
  SubscriptionDto,
  TrainerProfileDto,
  TrainingMode,
  VisitLedgerEntryDto,
} from '@rally/shared'

import { BrandButton } from '@/components/brand/BrandButton'
import { Section } from '@/components/brand/Section'
import { Wordmark } from '@/components/brand/Wordmark'
import { Badge, ErrorState, FormField, Input, Select, Skeleton, StatusBadge } from '@/components/ui'
import { classType, clock, days, roomOf, slots } from '@/legacy/shared/data/schedule'
import { isApiConfigured } from '@/lib/api'
import {
  claimProvisionalRemote,
  fetchAuthMe,
  fetchOwnPayments,
  fetchOwnSubscriptions,
  updateOwnCoachingPreferencesRemote,
  updateOwnMemberProfile,
} from '@/lib/api/memberships'
import { cancelPtBookingRemote, fetchOwnPtBookings, fetchOwnPtPackages, fetchPublicTrainers } from '@/lib/api/pt'
import { fetchOwnAttendance, fetchOwnCard, rotateOwnCard } from '@/lib/api/reception'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

type PortalTab = 'overview' | 'card' | 'pt' | 'profile'

type PortalClientProps = {
  authUserId: string
  email: string
  emailVerified: boolean
}

function PortalInner({ email, emailVerified }: PortalClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawTab = searchParams.get('tab')
  const initialTab: PortalTab =
    rawTab === 'card' || rawTab === 'pt' || rawTab === 'profile' ? rawTab : 'overview'

  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab)
  const [me, setMe] = useState<AuthMeDto | null>(null)
  const [subscriptions, setSubscriptions] = useState<SubscriptionDto[]>([])
  const [visitLedger, setVisitLedger] = useState<VisitLedgerEntryDto[]>([])
  const [payments, setPayments] = useState<PaymentTransactionDto[]>([])
  const [card, setCard] = useState<DigitalCardDto | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [rotatingCard, setRotatingCard] = useState(false)
  const [attendance, setAttendance] = useState<AttendanceRecordDto[]>([])
  const [ptPackages, setPtPackages] = useState<MemberPtPackageDto[]>([])
  const [ptBookings, setPtBookings] = useState<PtSessionDto[]>([])
  const [cancellingPtId, setCancellingPtId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [claimMessage, setClaimMessage] = useState<string | null>(null)
  const [claiming, setClaiming] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [profileFullName, setProfileFullName] = useState('')
  const [profilePhone, setProfilePhone] = useState('')
  const [profileTrainingMode, setProfileTrainingMode] = useState<TrainingMode>('INDEPENDENT')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileNotice, setProfileNotice] = useState<{ text: string; ok: boolean } | null>(null)
  const [trainers, setTrainers] = useState<TrainerProfileDto[]>([])
  const [coachingMode, setCoachingMode] = useState<TrainingMode>('WITH_TRAINER')
  const [coachingTrainerId, setCoachingTrainerId] = useState<string>('')
  const [coachingSlotId, setCoachingSlotId] = useState<string>(slots[0]?.id ?? '')
  const [savingCoaching, setSavingCoaching] = useState(false)
  const [coachingNotice, setCoachingNotice] = useState<{ text: string; ok: boolean } | null>(null)

  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab])

  async function refreshPortal() {
    if (!isApiConfigured()) {
      setError('NEXT_PUBLIC_API_URL is not configured. Showing Supabase session only.')
      setLoading(false)
      return
    }
    try {
      const supabase = createSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.access_token) {
        setError('Session access token is unavailable. Please sign in again.')
        setLoading(false)
        return
      }

      const authMe = await fetchAuthMe(session.access_token)
      if (!authMe) return
      setMe(authMe)

      if (authMe.member) {
        setProfileFullName(authMe.member.fullName ?? '')
        setProfilePhone(authMe.member.phone ?? '')
        setProfileTrainingMode(authMe.member.trainingMode ?? 'INDEPENDENT')
        setCoachingMode(authMe.member.trainingMode ?? 'WITH_TRAINER')
        const [subData, payData, cardData, attData, ptPkgData, ptBookData, publicTrainers] = await Promise.all([
          fetchOwnSubscriptions(session.access_token).catch(() => null),
          fetchOwnPayments(session.access_token).catch(() => null),
          fetchOwnCard(session.access_token).catch(() => null),
          fetchOwnAttendance(session.access_token).catch(() => null),
          fetchOwnPtPackages(session.access_token).catch(() => null),
          fetchOwnPtBookings(session.access_token).catch(() => null),
          fetchPublicTrainers().catch(() => null),
        ])
        if (publicTrainers) setTrainers(publicTrainers)
        if (ptPkgData) setPtPackages(ptPkgData)
        if (ptBookData) setPtBookings(ptBookData)
        if (subData) {
          setSubscriptions(subData.subscriptions)
          setVisitLedger(subData.visitLedger)
          const currentActive = subData.subscriptions.find((s) => s.status === 'ACTIVE') ?? subData.subscriptions[0]
          const sel = currentActive?.planSnapshot.coachingSelection
          if (sel) {
            if (sel.trainingMode) setCoachingMode(sel.trainingMode)
            if (sel.preferredTrainerId) setCoachingTrainerId(sel.preferredTrainerId)
            if (sel.preferredSlotId) setCoachingSlotId(sel.preferredSlotId)
          } else if (publicTrainers && publicTrainers.length > 0) {
            setCoachingTrainerId(publicTrainers[0]!.id)
          }
        }
        if (payData) setPayments(payData)
        if (cardData) {
          setCard(cardData)
          if (cardData.qrPayload) {
            const url = await QRCode.toDataURL(cardData.qrPayload, {
              width: 200,
              margin: 1,
              color: { dark: '#171717', light: '#ffffff' },
            }).catch(() => null)
            setQrDataUrl(url)
          } else {
            setQrDataUrl(null)
          }
        }
        if (attData) setAttendance(attData)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach RALLY API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refreshPortal()
  }, [])

  function switchTab(next: PortalTab) {
    setActiveTab(next)
    router.replace(next === 'overview' ? '/portal' : `/portal?tab=${next}`, { scroll: false })
  }

  async function handleClaimGuest() {
    setClaiming(true)
    setClaimMessage(null)
    setError(null)
    try {
      const supabase = createSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.access_token) {
        setError('Please sign in again to claim your guest membership.')
        return
      }
      const claimed = await claimProvisionalRemote(session.access_token)
      setClaimMessage(`Linked guest profile ${claimed.memberNumber} to your verified account.`)
      setLoading(true)
      await refreshPortal()
    } catch (err) {
      setClaimMessage(
        err instanceof Error ? err.message : 'No matching provisional guest profile was found.',
      )
    } finally {
      setClaiming(false)
    }
  }

  async function handleRotateCard() {
    setRotatingCard(true)
    setError(null)
    try {
      const supabase = createSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.access_token) return
      const nextCard = await rotateOwnCard(session.access_token)
      if (nextCard) {
        setCard(nextCard)
        if (nextCard.qrPayload) {
          const url = await QRCode.toDataURL(nextCard.qrPayload, {
            width: 200,
            margin: 1,
            color: { dark: '#171717', light: '#ffffff' },
          }).catch(() => null)
          setQrDataUrl(url)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rotate digital card.')
    } finally {
      setRotatingCard(false)
    }
  }

  async function handleCancelPt(bookingId: string) {
    setCancellingPtId(bookingId)
    setError(null)
    try {
      const supabase = createSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.access_token) return
      await cancelPtBookingRemote(session.access_token, bookingId, 'Cancelled via Member Portal')
      await refreshPortal()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel session.')
    } finally {
      setCancellingPtId(null)
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!me?.member) return
    setSavingProfile(true)
    setProfileNotice(null)
    try {
      const supabase = createSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.access_token) {
        setProfileNotice({ text: 'Please sign in again to save profile changes.', ok: false })
        return
      }
      const updated = await updateOwnMemberProfile(session.access_token, {
        fullName: profileFullName.trim() || undefined,
        phone: profilePhone.trim() ? profilePhone.trim() : null,
        trainingMode: profileTrainingMode,
      })
      setMe((prev) => (prev ? { ...prev, member: updated } : prev))
      setProfileFullName(updated.fullName)
      setProfilePhone(updated.phone ?? '')
      setProfileTrainingMode(updated.trainingMode)
      setProfileNotice({ text: 'Profile updated successfully.', ok: true })
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('rally:profile-updated'))
      }
    } catch (err) {
      setProfileNotice({
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
        ok: false,
      })
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSaveCoaching(e: React.FormEvent) {
    e.preventDefault()
    if (!me?.member) return
    setSavingCoaching(true)
    setCoachingNotice(null)
    try {
      const supabase = createSupabaseBrowserClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.access_token) {
        setCoachingNotice({ text: 'Please sign in again to save your coaching schedule.', ok: false })
        return
      }
      const chosenSlot = slots.find((s) => s.id === coachingSlotId) ?? null
      const chosenClass = chosenSlot ? classType(chosenSlot.type) : null
      const chosenSlotLabel = chosenSlot
        ? `${days[chosenSlot.day]?.name} ${clock(chosenSlot.start)} · ${roomOf(chosenSlot).name}`
        : null

      await updateOwnCoachingPreferencesRemote(
        session.access_token,
        coachingMode === 'WITH_TRAINER'
          ? {
              trainingMode: 'WITH_TRAINER',
              preferredTrainerId: coachingTrainerId || null,
              preferredClassId: chosenClass?.id ?? null,
              preferredClassName: chosenClass?.name ?? null,
              preferredSlotId: chosenSlot?.id ?? null,
              preferredSlotLabel: chosenSlotLabel,
            }
          : {
              trainingMode: 'INDEPENDENT',
              preferredTrainerId: null,
              preferredClassId: null,
              preferredClassName: null,
              preferredSlotId: null,
              preferredSlotLabel: null,
            },
      )
      setCoachingNotice({ text: 'Coach, class, and weekly schedule updated.', ok: true })
      await refreshPortal()
    } catch (err) {
      setCoachingNotice({
        text: err instanceof Error ? err.message : 'Unable to save coaching schedule.',
        ok: false,
      })
    } finally {
      setSavingCoaching(false)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    const supabase = createSupabaseBrowserClient()
    await supabase.auth.signOut()
    router.replace('/')
    router.refresh()
  }

  const activeSub = subscriptions.find((s) => s.status === 'ACTIVE') ?? subscriptions[0] ?? null
  const isStaff = Boolean(me?.staff && me.staff.status === 'ACTIVE')

  const tabs: Array<{ id: PortalTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
    { id: 'overview', label: 'Membership', icon: Sparkles },
    { id: 'card', label: 'Digital Pass & Visits', icon: QrCode },
    { id: 'pt', label: 'PT & Sessions', icon: Dumbbell },
    { id: 'profile', label: 'Account & Payments', icon: User },
  ]

  return (
    <div className="pt-16 lg:pt-[74px]">
      {/* Flame Hero Banner — Matches RALLY Public Inner Pages */}
      <Section id="portal-hero" tone="flame" edge="ink" className="pt-10 pb-24 lg:pt-14 lg:pb-28">
        <div className="relative z-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="slant inline-block bg-ink px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-paper">
                <span className="inline-block skew-x-[18deg]">Member Hub</span>
              </span>
              {me?.member?.memberNumber && (
                <span className="rounded-[3px] border border-ink/30 bg-paper/90 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                  {me.member.memberNumber}
                </span>
              )}
              {emailVerified ? (
                <Badge tone="success">Verified Account</Badge>
              ) : (
                <Badge tone="warning">Email Unverified</Badge>
              )}
            </div>

            <h1 className="type-display mt-4 text-[clamp(2.25rem,5vw,3.75rem)] text-ink">
              Welcome back,{' '}
              <span className="type-outline">
                {me?.member?.fullName?.split(' ')[0] ?? me?.staff?.fullName?.split(' ')[0] ?? 'Athlete'}
              </span>
            </h1>
            <p className="mt-2 max-w-2xl text-base text-ink/90">
              Manage your active RALLY membership, scan into the club with your live digital pass,
              track attendance, and coordinate your personal training sessions.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {isStaff && (
              <BrandButton href="/admin" variant="ink">
                <ShieldCheck aria-hidden="true" size={16} />
                Staff / Admin Center
              </BrandButton>
            )}
            <BrandButton href="/memberships" variant="ink">
              Explore Plans
            </BrandButton>
            <BrandButton href="/trainers" variant="line">
              Book PT
            </BrandButton>
          </div>
        </div>

        {/* RALLY Slanted Section Tabs */}
        <div role="tablist" aria-label="Member Portal Sections" className="mt-8 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => switchTab(tab.id)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[3px] border-2 px-4 py-2 font-display text-xs font-extrabold italic uppercase tracking-wider transition-colors duration-150 ease-run sm:text-sm ${
                  selected
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/30 bg-paper/90 text-ink hover:border-ink hover:bg-paper'
                }`}
              >
                <Icon size={16} className={selected ? 'text-flame' : 'text-ink'} />
                {tab.label}
              </button>
            )
          })}
        </div>
        </div>
      </Section>

      {/* Operational Portal Workspace on Ink / Paper */}
      <Section id="portal-body" tone="ink" className="pt-10 pb-20">
        {error && (
          <div className="mb-6">
            <ErrorState title="Portal Sync Notice" description={error} />
          </div>
        )}

        {claimMessage && (
          <div className="mb-6 flex items-center gap-2.5 rounded-[3px] border border-flame/40 bg-flame/15 px-4 py-3 text-sm text-paper">
            <CheckCircle2 aria-hidden="true" size={18} className="shrink-0 text-flame" />
            <span>{claimMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : (
          <>
            {/* TAB 1: OVERVIEW & MEMBERSHIP */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {!me?.member ? (
                  <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                    <h2 className="type-display text-2xl text-ink">Link your club membership</h2>
                    <p className="mt-2 max-w-2xl text-sm text-soft">
                      Your account ({email}) is signed in, and no active member profile is linked yet.
                      If you completed a Guest-First Checkout using this email, claim your membership
                      below or explore RALLY plans to start.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <BrandButton onClick={() => void handleClaimGuest()} disabled={claiming} variant="flame">
                        {claiming ? 'Checking…' : 'Claim Guest Membership'}
                      </BrandButton>
                      <BrandButton href="/memberships" variant="ink">
                        View Membership Plans
                      </BrandButton>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                    {/* Active Membership Card */}
                    <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
                        <div>
                          <span className="type-label text-xs uppercase text-flame">Current Plan</span>
                          <h2 className="type-display mt-1 text-3xl text-ink">
                            {activeSub ? activeSub.planSnapshot.planName : 'No Active Plan'}
                          </h2>
                          {activeSub && (
                            <p className="mt-1 text-sm text-soft">
                              {activeSub.planSnapshot.termLabel} · {activeSub.planType}
                            </p>
                          )}
                        </div>
                        {activeSub && <StatusBadge status={activeSub.status} />}
                      </div>

                      {activeSub ? (
                        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                          <div>
                            <dt className="text-xs uppercase text-soft">Starts</dt>
                            <dd className="mt-1 font-bold text-ink">
                              {activeSub.startsAt ? new Date(activeSub.startsAt).toLocaleDateString() : '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs uppercase text-soft">Renews / Ends</dt>
                            <dd className="mt-1 font-bold text-ink">
                              {activeSub.endsAt ? new Date(activeSub.endsAt).toLocaleDateString() : '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs uppercase text-soft">Visits Left</dt>
                            <dd className="mt-1 font-bold text-ink">
                              {activeSub.visitBalance !== null ? activeSub.visitBalance.visitsRemaining : 'Unlimited'}
                            </dd>
                          </div>
                        </dl>
                      ) : (
                        <p className="mt-4 text-sm text-soft">
                          Pick Pace, Stride, Sprint, or a short-term pass to activate full club access.
                        </p>
                      )}

                      <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5">
                        <BrandButton onClick={() => switchTab('card')} variant="flame">
                          <QrCode aria-hidden="true" size={16} />
                          Open Digital Pass
                        </BrandButton>
                        <BrandButton href="/memberships" variant="ink">
                          Manage / Upgrade Plan
                        </BrandButton>
                      </div>
                    </div>

                    {/* Quick Snapshot: Digital Pass + PT */}
                    <div className="space-y-4">
                      <div className="rounded-[3px] border border-paper/15 bg-graphite-card p-6">
                        <div className="flex items-center justify-between">
                          <span className="type-label text-xs uppercase text-flame">Club Check-In</span>
                          <CreditCard aria-hidden="true" size={18} className="text-flame" />
                        </div>
                        <p className="type-display mt-2 text-xl text-paper">
                          {card ? 'Digital Pass Ready' : 'Pass Pending Activation'}
                        </p>
                        <p className="mt-1 text-xs text-paper/70">
                          {attendance.length} recorded visit{attendance.length === 1 ? '' : 's'} in your history.
                        </p>
                        <BrandButton onClick={() => switchTab('card')} variant="line" className="mt-4 w-full">
                          View QR &amp; Barcode
                        </BrandButton>
                      </div>

                      <div className="rounded-[3px] border border-paper/15 bg-graphite-card p-6">
                        <div className="flex items-center justify-between">
                          <span className="type-label text-xs uppercase text-flame">Personal Training</span>
                          <Dumbbell aria-hidden="true" size={18} className="text-flame" />
                        </div>
                        <p className="type-display mt-2 text-xl text-paper">
                          {ptPackages.reduce((acc, p) => acc + p.sessionsRemaining, 0)} Sessions Available
                        </p>
                        <p className="mt-1 text-xs text-paper/70">
                          {ptBookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'PENDING').length} upcoming
                          booking(s).
                        </p>
                        <BrandButton onClick={() => switchTab('pt')} variant="line" className="mt-4 w-full">
                          Manage PT Sessions
                        </BrandButton>
                      </div>
                    </div>
                  </div>
                )}

                {activeSub && activeSub.planSnapshot.entitlements && activeSub.planSnapshot.entitlements.length > 0 && (
                  <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                      <div>
                        <span className="type-label text-xs uppercase text-flame">Plan Privileges</span>
                        <h3 className="type-display mt-1 text-2xl text-ink">Included Benefits &amp; Entitlements</h3>
                      </div>
                      <Badge tone="neutral">
                        {activeSub.planSnapshot.entitlements.filter((e) => e.isIncluded).length} of{' '}
                        {activeSub.planSnapshot.entitlements.length} included
                      </Badge>
                    </div>
                    <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {activeSub.planSnapshot.entitlements.map((ent) => (
                        <li
                          key={ent.benefitCode}
                          className={`flex items-start justify-between gap-3 rounded-[3px] border p-3.5 text-sm ${
                            ent.isIncluded ? 'border-ink/20 bg-canvas' : 'border-line bg-paper opacity-65'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            {ent.isIncluded ? (
                              <Check aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-flame" />
                            ) : (
                              <Minus aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-soft" />
                            )}
                            <span className="font-semibold text-ink">{ent.benefitName}</span>
                          </div>
                          {ent.valueLabel && (
                            <span className="shrink-0 text-xs font-bold uppercase text-soft">{ent.valueLabel}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {visitLedger.length > 0 && (
                  <div className="rounded-[3px] border border-paper/15 bg-graphite-card p-6">
                    <h3 className="type-display text-lg text-paper">Visit Balance Ledger</h3>
                    <div className="mt-3 divide-y divide-paper/10 text-sm">
                      {visitLedger.slice(0, 6).map((entry) => (
                        <div key={entry.id} className="flex items-center justify-between py-2.5">
                          <div>
                            <span className="font-semibold text-paper">{entry.entryType}</span>
                            {entry.reason && <p className="text-xs text-paper/65">{entry.reason}</p>}
                          </div>
                          <div className="text-right">
                            <span className={entry.delta >= 0 ? 'font-bold text-flame' : 'font-bold text-paper'}>
                              {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                            </span>
                            <p className="text-xs text-paper/60">Bal: {entry.balanceAfter}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: DIGITAL PASS & ATTENDANCE */}
            {activeTab === 'card' && (
              <div className="grid gap-8 lg:grid-cols-[400px_1fr]">
                {/* Authentic RALLY Digital Member Card */}
                <div className="relative overflow-hidden rounded-[6px] border-2 border-flame bg-ink p-6 text-paper shadow-2xl">
                  <div className="flex items-center justify-between border-b border-paper/15 pb-4">
                    <Wordmark className="h-5 w-auto text-paper" />
                    <span className="slant bg-flame px-2.5 py-0.5 text-[11px] font-black uppercase text-ink">
                      <span className="inline-block skew-x-[18deg]">
                        {card?.status ?? 'INACTIVE'}
                      </span>
                    </span>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs uppercase tracking-wider text-paper/60">Member</p>
                    <p className="type-display mt-0.5 text-xl text-paper">
                      {me?.member?.fullName ?? 'RALLY Member'}
                    </p>
                    <p className="mt-1 font-mono text-xs text-flame">
                      {me?.member?.memberNumber ?? 'Pending ID'}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col items-center rounded-[4px] bg-paper p-5 text-ink">
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt="RALLY Digital Check-In QR Code" className="size-44" />
                    ) : card?.status === 'ACTIVE' ? (
                      <div className="flex size-44 flex-col items-center justify-center border border-dashed border-ink/30 px-3 text-center text-xs text-soft">
                        <QrCode aria-hidden="true" size={28} className="mb-2 text-flame" />
                        Tap <strong>Rotate QR</strong> below to display a fresh live QR code.
                      </div>
                    ) : (
                      <div className="flex size-44 items-center justify-center border border-dashed border-ink/30 text-center text-xs text-soft">
                        Activate a membership to generate your live QR pass.
                      </div>
                    )}
                    {card?.barcodeValue && (
                      <p className="mt-3 font-mono text-xs font-bold tracking-[0.2em] text-ink">
                        {card.barcodeValue}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <span className="text-xs text-paper/65">
                      Show at reception scanner
                    </span>
                    <button
                      type="button"
                      disabled={rotatingCard || !card}
                      onClick={() => void handleRotateCard()}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-flame hover:underline disabled:opacity-50"
                    >
                      <RefreshCw aria-hidden="true" size={14} className={rotatingCard ? 'animate-spin' : ''} />
                      Rotate QR
                    </button>
                  </div>
                </div>

                {/* Attendance History */}
                <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                  <h2 className="type-display text-2xl text-ink">Attendance History</h2>
                  <p className="mt-1 text-sm text-soft">
                    Recent check-ins recorded at RALLY reception and access points.
                  </p>
                  {attendance.length === 0 ? (
                    <p className="mt-6 text-sm text-soft">No club check-ins recorded yet.</p>
                  ) : (
                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-line text-xs uppercase text-soft">
                            <th className="py-2 pr-4">Date</th>
                            <th className="py-2 pr-4">Branch / Point</th>
                            <th className="py-2">Method</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {attendance.map((rec) => (
                            <tr key={rec.id}>
                              <td className="py-3 pr-4 font-semibold text-ink">
                                {new Date(rec.checkedInAt).toLocaleString()}
                              </td>
                              <td className="py-3 pr-4 text-soft">
                                {rec.branchName} · {rec.accessPointName}
                              </td>
                              <td className="py-3">
                                <Badge tone="neutral">{rec.credentialType}</Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: PT & SESSIONS */}
            {activeTab === 'pt' && (
              <div className="space-y-6">
                {/* Coach, Class & Weekly Schedule / Timeline Selector */}
                <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                    <div>
                      <span className="type-label text-xs uppercase text-flame">Weekly Training Plan</span>
                      <h2 className="type-display mt-1 text-2xl text-ink">Coach, Class &amp; Schedule</h2>
                    </div>
                    {activeSub?.planSnapshot.coachingSelection?.preferredTrainerName && (
                      <Badge tone="flame">
                        {activeSub.planSnapshot.coachingSelection.preferredTrainerName}
                      </Badge>
                    )}
                  </div>

                  {activeSub?.planSnapshot.coachingSelection?.preferredTrainerName && (
                    <div className="mt-4 rounded-[3px] border border-line bg-canvas p-4 text-sm">
                      <p className="font-bold text-ink">
                        Active Schedule: Coach {activeSub.planSnapshot.coachingSelection.preferredTrainerName}
                        {activeSub.planSnapshot.coachingSelection.preferredClassName
                          ? ` — ${activeSub.planSnapshot.coachingSelection.preferredClassName}`
                          : ''}
                      </p>
                      {activeSub.planSnapshot.coachingSelection.preferredSlotLabel && (
                        <p className="mt-1 text-xs text-soft">
                          {activeSub.planSnapshot.coachingSelection.preferredSlotLabel}
                        </p>
                      )}
                    </div>
                  )}

                  {coachingNotice && (
                    <p
                      role="status"
                      className={`mt-4 rounded-[3px] border px-3 py-2 text-xs font-semibold ${
                        coachingNotice.ok
                          ? 'border-success/30 bg-success-bg text-success'
                          : 'border-danger/30 bg-danger-bg text-danger'
                      }`}
                    >
                      {coachingNotice.text}
                    </p>
                  )}

                  <form onSubmit={(e) => void handleSaveCoaching(e)} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <FormField label="Training Mode" htmlFor="portal-coaching-mode">
                        <Select
                          id="portal-coaching-mode"
                          value={coachingMode}
                          onChange={(e) => setCoachingMode(e.target.value as TrainingMode)}
                        >
                          <option value="WITH_TRAINER">With a RALLY Coach</option>
                          <option value="INDEPENDENT">Independent Training</option>
                        </Select>
                      </FormField>

                      {coachingMode === 'WITH_TRAINER' && (
                        <>
                          <FormField label="Preferred Coach" htmlFor="portal-coaching-trainer">
                            <Select
                              id="portal-coaching-trainer"
                              value={coachingTrainerId}
                              onChange={(e) => setCoachingTrainerId(e.target.value)}
                            >
                              {trainers.length === 0 ? (
                                <option value="">Select coach</option>
                              ) : (
                                trainers.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.displayName} ({t.focus})
                                  </option>
                                ))
                              )}
                            </Select>
                          </FormField>

                          <FormField label="Preferred Class & Weekly Time" htmlFor="portal-coaching-slot">
                            <Select
                              id="portal-coaching-slot"
                              value={coachingSlotId}
                              onChange={(e) => setCoachingSlotId(e.target.value)}
                            >
                              {slots.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {days[s.day]?.short} {clock(s.start)} — {classType(s.type).name}
                                </option>
                              ))}
                            </Select>
                          </FormField>
                        </>
                      )}
                    </div>

                    <BrandButton type="submit" variant="flame" disabled={savingCoaching}>
                      {savingCoaching ? 'Saving Schedule…' : 'Save Coach & Class Schedule'}
                    </BrandButton>
                  </form>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6">
                    <h2 className="type-display text-2xl text-ink">My PT Packages</h2>
                    {ptPackages.length === 0 ? (
                      <div className="mt-4">
                        <p className="text-sm text-soft">No personal training packages assigned yet.</p>
                        <BrandButton href="/trainers" variant="flame" className="mt-4">
                          Meet RALLY Coaches
                        </BrandButton>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {ptPackages.map((pkg) => (
                          <div key={pkg.id} className="rounded-[3px] border border-line p-4">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-ink">{pkg.planName}</span>
                              <StatusBadge status={pkg.status} />
                            </div>
                            <p className="mt-1 text-xs text-soft">
                              {pkg.sessionsRemaining} of {pkg.sessionsTotal} sessions remaining
                              {pkg.assignedTrainerName ? ` · Coach ${pkg.assignedTrainerName}` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6">
                    <h2 className="type-display text-2xl text-ink">PT Sessions</h2>
                    {ptBookings.length === 0 ? (
                      <p className="mt-4 text-sm text-soft">No scheduled PT sessions yet.</p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {ptBookings.map((session) => (
                          <div key={session.id} className="rounded-[3px] border border-line p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="flex items-center gap-1.5 font-bold text-ink">
                                  <Calendar aria-hidden="true" size={14} className="text-flame" />
                                  {new Date(session.scheduledStart).toLocaleString()}
                                </p>
                                <p className="mt-1 text-xs text-soft">
                                  Coach {session.trainerName} · {session.branchName}
                                </p>
                              </div>
                              <StatusBadge status={session.status} />
                            </div>
                            {(session.status === 'CONFIRMED' || session.status === 'PENDING') && (
                              <button
                                type="button"
                                disabled={cancellingPtId === session.id}
                                onClick={() => void handleCancelPt(session.id)}
                                className="mt-3 cursor-pointer text-xs font-bold uppercase tracking-wider text-danger hover:underline disabled:opacity-50"
                              >
                                {cancellingPtId === session.id ? 'Cancelling…' : 'Cancel Session'}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ACCOUNT & PAYMENTS */}
            {activeTab === 'profile' && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                  <h2 className="type-display text-2xl text-ink">Account Identity</h2>
                  <dl className="mt-5 grid gap-3 text-sm">
                    <div className="flex justify-between border-b border-line py-2">
                      <dt className="text-soft">Email</dt>
                      <dd className="font-semibold text-ink">{email}</dd>
                    </div>
                    <div className="flex justify-between border-b border-line py-2">
                      <dt className="text-soft">Full Name</dt>
                      <dd className="font-semibold text-ink">
                        {me?.member?.fullName ?? me?.staff?.fullName ?? '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between border-b border-line py-2">
                      <dt className="text-soft">Membership ID</dt>
                      <dd className="font-mono font-semibold text-ink">
                        {me?.member?.memberNumber ?? '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2">
                      <dt className="text-soft">Phone</dt>
                      <dd className="font-semibold text-ink">{me?.member?.phone ?? '—'}</dd>
                    </div>
                  </dl>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <BrandButton href="/auth/set-password" variant="ink">
                      Update Password
                    </BrandButton>
                    <BrandButton onClick={() => void handleSignOut()} disabled={signingOut} variant="line">
                      {signingOut ? 'Signing Out…' : 'Sign Out'}
                    </BrandButton>
                  </div>

                  {me?.member && (
                    <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-8 space-y-4 border-t border-line pt-6">
                      <h3 className="type-display text-lg text-ink">Edit Member Details</h3>
                      {profileNotice && (
                        <p
                          role="status"
                          className={`rounded-[3px] border px-3 py-2 text-xs font-semibold ${
                            profileNotice.ok
                              ? 'border-success/30 bg-success-bg text-success'
                              : 'border-danger/30 bg-danger-bg text-danger'
                          }`}
                        >
                          {profileNotice.text}
                        </p>
                      )}
                      <FormField label="Full Name" htmlFor="portal-full-name" required>
                        <Input
                          id="portal-full-name"
                          value={profileFullName}
                          onChange={(e) => setProfileFullName(e.target.value)}
                          required
                          minLength={2}
                          maxLength={120}
                        />
                      </FormField>
                      <FormField label="Phone" htmlFor="portal-phone" hint="Egyptian mobile (e.g. 010 1234 5678)">
                        <Input
                          id="portal-phone"
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="010 1234 5678"
                        />
                      </FormField>
                      <FormField label="Training Mode" htmlFor="portal-training-mode">
                        <Select
                          id="portal-training-mode"
                          value={profileTrainingMode}
                          onChange={(e) => setProfileTrainingMode(e.target.value as TrainingMode)}
                        >
                          <option value="INDEPENDENT">Independent Training</option>
                          <option value="WITH_TRAINER">With Personal Trainer</option>
                        </Select>
                      </FormField>
                      <BrandButton type="submit" variant="flame" disabled={savingProfile}>
                        {savingProfile ? 'Saving…' : 'Save Changes'}
                      </BrandButton>
                    </form>
                  )}
                </div>

                <div className="tone-paper rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
                  <h2 className="type-display text-2xl text-ink">Payment History</h2>
                  {payments.length === 0 ? (
                    <p className="mt-4 text-sm text-soft">No payment transactions recorded yet.</p>
                  ) : (
                    <div className="mt-4 divide-y divide-line text-sm">
                      {payments.map((pay) => (
                        <div key={pay.id} className="flex items-center justify-between py-3">
                          <div>
                            <p className="font-bold text-ink">
                              EGP {Number(pay.amountEgp).toLocaleString()}
                            </p>
                            <p className="text-xs text-soft">
                              {pay.provider} · {new Date(pay.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <StatusBadge status={pay.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </Section>
    </div>
  )
}

export function PortalClient(props: PortalClientProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink pt-24" />}>
      <PortalInner {...props} />
    </Suspense>
  )
}
