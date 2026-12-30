'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import type {
  AttendanceRecordDto,
  AuthMeDto,
  DigitalCardDto,
  MemberPtPackageDto,
  PaymentTransactionDto,
  PtSessionDto,
  SubscriptionDto,
  VisitLedgerEntryDto,
} from '@rally/shared'

import { Wordmark } from '@/components/brand/Wordmark'
import { Badge, Button, DemoBadge, ErrorState, Skeleton, StatusBadge } from '@/components/ui'
import { isApiConfigured } from '@/lib/api'
import {
  claimProvisionalRemote,
  fetchAuthMe,
  fetchOwnPayments,
  fetchOwnSubscriptions,
} from '@/lib/api/memberships'
import { cancelPtBookingRemote, fetchOwnPtBookings, fetchOwnPtPackages } from '@/lib/api/pt'
import { fetchOwnAttendance, fetchOwnCard, rotateOwnCard } from '@/lib/api/reception'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

type PortalClientProps = {
  authUserId: string
  email: string
  emailVerified: boolean
}

export function PortalClient({ authUserId, email, emailVerified }: PortalClientProps) {
  const router = useRouter()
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
        const [subData, payData, cardData, attData, ptPkgData, ptBookData] = await Promise.all([
          fetchOwnSubscriptions(session.access_token).catch(() => null),
          fetchOwnPayments(session.access_token).catch(() => null),
          fetchOwnCard(session.access_token).catch(() => null),
          fetchOwnAttendance(session.access_token).catch(() => null),
          fetchOwnPtPackages(session.access_token).catch(() => null),
          fetchOwnPtBookings(session.access_token).catch(() => null),
        ])
        if (ptPkgData) setPtPackages(ptPkgData)
        if (ptBookData) setPtBookings(ptBookData)
        if (subData) {
          setSubscriptions(subData.subscriptions)
          setVisitLedger(subData.visitLedger)
        }
        if (payData) {
          setPayments(payData)
        }
        if (cardData) {
          setCard(cardData)
          if (cardData.qrPayload) {
            const url = await QRCode.toDataURL(cardData.qrPayload, {
              width: 192,
              margin: 1,
              color: { dark: '#111111', light: '#ffffff' },
            }).catch(() => null)
            setQrDataUrl(url)
          } else {
            setQrDataUrl(null)
          }
        }
        if (attData) {
          setAttendance(attData)
        }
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
            width: 192,
            margin: 1,
            color: { dark: '#111111', light: '#ffffff' },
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
      await cancelPtBookingRemote(session.access_token, bookingId, 'Cancelled by member in Portal')
      await refreshPortal()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel PT booking.')
    } finally {
      setCancellingPtId(null)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    try {
      const supabase = createSupabaseBrowserClient()
      await supabase.auth.signOut()
      router.replace('/auth/login')
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-ink/10 bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-3 text-ink">
            <Wordmark className="h-6 w-auto text-flame" />
            <span className="border-l border-ink/20 pl-3 text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Portal
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {(me?.effectivePermissions.includes('reports:read') ||
              me?.effectivePermissions.includes('crm:read') ||
              me?.effectivePermissions.includes('staff:manage')) && (
              <Button href="/admin" variant="neutral" size="sm">
                Admin Center
              </Button>
            )}
            {me?.effectivePermissions.includes('pt:manage') && (
              <Button href="/trainer" variant="neutral" size="sm">
                Trainer Portal
              </Button>
            )}
            {me?.effectivePermissions.includes('reception:checkin') && (
              <Button href="/reception" variant="primary" size="sm">
                Reception Desk
              </Button>
            )}
            <Button href="/memberships" variant="neutral" size="sm">
              Plans
            </Button>
            <Button variant="neutral" size="sm" onClick={handleSignOut} loading={signingOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink">Member &amp; Identity Portal</h1>
              <p className="mt-1 text-sm text-text-secondary">
                Live identity, active memberships, visit balances, and payment history.
              </p>
            </div>
            <StatusBadge status={emailVerified ? 'VERIFIED' : 'PENDING_VERIFICATION'} />
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-ink/10 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Email</dt>
              <dd className="mt-1 font-medium text-ink">{email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Auth User ID</dt>
              <dd className="mt-1 break-all font-mono text-xs text-text-secondary">{authUserId}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-ink/10 bg-surface p-6">
          <h2 className="text-base font-bold text-ink">Backend RBAC &amp; Profile Resolution</h2>
          <div className="mt-4">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-72" />
              </div>
            ) : error ? (
              <ErrorState title="Could not load API identity" description={error} />
            ) : me ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">Roles:</span>
                  {me.roles.length > 0 ? (
                    me.roles.map((role) => (
                      <Badge key={role} tone={role === 'OWNER_SUPER_ADMIN' ? 'flame' : 'ink'}>
                        {role}
                      </Badge>
                    ))
                  ) : (
                    <Badge tone="neutral">No profiles linked yet</Badge>
                  )}
                </div>

                {!me.member && emailVerified && (
                  <div className="rounded-lg border border-info/25 bg-info-bg p-4 text-sm">
                    <p className="font-medium text-ink">Purchased a membership or pass as a guest?</p>
                    <p className="mt-1 text-xs text-text-secondary">
                      Link any provisional guest profile matching your verified email address.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      className="mt-3"
                      loading={claiming}
                      onClick={handleClaimGuest}
                    >
                      Claim Guest Membership
                    </Button>
                    {claimMessage && <p className="mt-2 text-xs text-ink">{claimMessage}</p>}
                  </div>
                )}

                {me.member && (
                  <div className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">Member Profile</span>
                      <StatusBadge status={me.member.identityStatus} />
                    </div>
                    <p className="mt-1 text-text-secondary">
                      {me.member.fullName} &bull;{' '}
                      <span className="font-mono text-xs">{me.member.memberNumber}</span>
                    </p>
                  </div>
                )}

                {me.staff && (
                  <div className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">Staff Profile</span>
                      <StatusBadge status={me.staff.status} />
                    </div>
                    <p className="mt-1 text-text-secondary">{me.staff.fullName}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {me.effectivePermissions.map((perm) => (
                        <Badge key={perm} tone="neutral">
                          {perm}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </section>

        {me?.member && (
          <>
            <section className="rounded-xl border border-ink/10 bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-ink">Digital Membership Card</h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Opaque rotating QR &amp; barcode for front-desk check-in. Zero personal data is embedded in the code.
                  </p>
                </div>
                {card && (
                  <div className="flex items-center gap-2">
                    <StatusBadge status={card.status} />
                    <Button
                      variant="neutral"
                      size="sm"
                      loading={rotatingCard}
                      onClick={handleRotateCard}
                    >
                      Rotate QR
                    </Button>
                  </div>
                )}
              </div>

              {card ? (
                <div className="mt-4 flex flex-col gap-4 rounded-lg border border-ink/10 bg-canvas p-4 sm:flex-row sm:items-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Member QR check-in code"
                      className="h-36 w-36 shrink-0 rounded border border-ink/10 bg-white p-1.5"
                    />
                  ) : (
                    <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded border border-ink/10 bg-white text-xs text-text-muted">
                      {card.status === 'REVOKED' ? 'Card Revoked' : 'QR Unavailable'}
                    </div>
                  )}
                  <dl className="grid flex-1 grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Member</dt>
                      <dd className="mt-0.5 font-semibold text-ink">{card.memberName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Member ID</dt>
                      <dd className="mt-0.5 font-mono text-xs text-ink">{card.memberNumber}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Barcode</dt>
                      <dd className="mt-0.5 font-mono text-xs text-ink">{card.barcodeValue}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Issued</dt>
                      <dd className="mt-0.5 text-xs text-text-secondary">
                        {new Date(card.issuedAt).toLocaleString()}
                      </dd>
                    </div>
                    {card.revokedReason && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">Revocation Note</dt>
                        <dd className="mt-0.5 text-xs text-danger">{card.revokedReason}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ) : (
                <p className="mt-4 text-sm text-text-secondary">Digital card will appear once your profile is active.</p>
              )}
            </section>

            <section className="rounded-xl border border-ink/10 bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">Subscriptions &amp; Access Passes</h2>
                <Button href="/memberships" variant="neutral" size="sm">
                  Add / Upgrade Plan
                </Button>
              </div>
              {subscriptions.length === 0 ? (
                <p className="mt-4 text-sm text-text-secondary">No subscriptions or access passes yet.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {subscriptions.map((sub) => (
                    <div key={sub.id} className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-ink">{sub.planSnapshot.planName}</span>
                          <Badge tone="neutral">{sub.planType.replace('_', ' ')}</Badge>
                          {sub.planSnapshot.isDemo && <DemoBadge label="DEMO" />}
                        </div>
                        <StatusBadge status={sub.status} />
                      </div>
                      <p className="mt-1 text-xs text-text-secondary">
                        Term: {sub.planSnapshot.termLabel} &bull; Paid: EGP {sub.pricePaidEgp}
                        {sub.endsAt ? ` • Ends: ${new Date(sub.endsAt).toLocaleDateString()}` : ''}
                      </p>
                      {sub.visitBalance && (
                        <p className="mt-2 text-xs font-semibold text-ink">
                          Visits remaining: {sub.visitBalance.visitsRemaining} / {sub.visitBalance.visitsTotal}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {visitLedger.length > 0 && (
                <div className="mt-5 border-t border-ink/10 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-text-muted">Recent Visit Ledger</h3>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {visitLedger.slice(0, 10).map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between text-text-secondary">
                        <span>
                          {entry.entryType} ({entry.delta > 0 ? `+${entry.delta}` : entry.delta}) — {entry.reason}
                        </span>
                        <span className="font-mono font-semibold text-ink">bal: {entry.balanceAfter}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-ink/10 bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">Personal Training &amp; Sessions</h2>
                <Button href="/trainers" variant="neutral" size="sm">
                  Browse Coaches
                </Button>
              </div>
              {ptPackages.length === 0 ? (
                <p className="mt-4 text-sm text-text-secondary">No PT packages allocated yet.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {ptPackages.map((pkg) => (
                    <div key={pkg.id} className="rounded-lg border border-ink/10 bg-canvas p-4 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-ink">{pkg.planName}</span>
                        <StatusBadge status={pkg.status} />
                      </div>
                      <p className="mt-1 text-xs text-text-secondary">
                        Sessions remaining: {pkg.sessionsRemaining} / {pkg.sessionsTotal}
                        {pkg.assignedTrainerName ? ` • Coach: ${pkg.assignedTrainerName}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {ptBookings.length > 0 && (
                <div className="mt-4 space-y-2.5 border-t border-ink/10 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-text-muted">PT Bookings</h3>
                  {ptBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{b.trainerName ?? 'Coach'}</span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {new Date(b.scheduledStart).toLocaleString()} &bull; {b.branchName ?? 'Branch'}
                        </p>
                      </div>
                      {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                        <Button
                          variant="neutral"
                          size="sm"
                          loading={cancellingPtId === b.id}
                          onClick={() => handleCancelPt(b.id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-ink/10 bg-surface p-6">
              <h2 className="text-base font-bold text-ink">Recent Attendance</h2>
              {attendance.length === 0 ? (
                <p className="mt-4 text-sm text-text-secondary">No check-ins recorded yet.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {attendance.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{rec.branchName ?? 'RALLY Branch'}</span>
                          <Badge tone="neutral">{rec.credentialType}</Badge>
                          {rec.isCorrected && <Badge tone="warning">Corrected</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {rec.accessPointName ?? 'Front Desk'} &bull; In: {new Date(rec.checkedInAt).toLocaleString()}
                          {rec.checkedOutAt ? ` • Out: ${new Date(rec.checkedOutAt).toLocaleString()}` : ' • Open session'}
                        </p>
                      </div>
                      <StatusBadge status={rec.checkedOutAt ? 'COMPLETED' : 'ACTIVE'} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-ink/10 bg-surface p-6">
              <h2 className="text-base font-bold text-ink">Payment History</h2>
              {payments.length === 0 ? (
                <p className="mt-4 text-sm text-text-secondary">No payments recorded yet.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 bg-canvas p-3 text-sm"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <code className="font-mono text-xs font-semibold text-ink">{pay.reference}</code>
                          {pay.isSimulated && <DemoBadge label="DEMO" />}
                        </div>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {pay.provider} &bull; {pay.method} &bull; EGP {pay.amountEgp}
                        </p>
                      </div>
                      <StatusBadge status={pay.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
