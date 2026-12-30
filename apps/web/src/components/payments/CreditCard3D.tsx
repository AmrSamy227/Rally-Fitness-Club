'use client'

import React from 'react'
import { Wifi } from 'lucide-react'

export type CardNetwork = 'VISA' | 'MASTERCARD' | 'MEEZA' | 'CARD'

export function detectCardNetwork(rawNumber: string): CardNetwork {
  const digits = rawNumber.replace(/\D/g, '')
  if (digits.startsWith('5078') || digits.startsWith('5079')) return 'MEEZA'
  if (digits.startsWith('4')) return 'VISA'
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'MASTERCARD'
  return 'CARD'
}

export function formatCardNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

type CreditCard3DProps = {
  cardNumber: string
  cardHolder: string
  expiry: string
  cvv: string
  flipped: boolean
}

export function CreditCard3D({
  cardNumber,
  cardHolder,
  expiry,
  cvv,
  flipped,
}: CreditCard3DProps) {
  const network = detectCardNetwork(cardNumber)
  const digits = cardNumber.replace(/\D/g, '').padEnd(16, '•')
  const maskedGroups = [
    digits.slice(0, 4),
    digits.slice(4, 8),
    digits.slice(8, 12),
    digits.slice(12, 16),
  ].join('  ')

  return (
    <div className="mx-auto w-full max-w-[380px] [perspective:1200px]">
      <div
        className="relative h-[220px] w-full transition-transform duration-700 [transform-style:preserve-3d]"
        style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
      >
        {/* FRONT FACE */}
        <div
          className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-paper/15 bg-[linear-gradient(135deg,#171717_0%,#262626_55%,#111111_100%)] p-6 text-paper shadow-2xl [backface-visibility:hidden]"
        >
          {/* Decorative Flame Accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-flame/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-flame/15 blur-2xl"
          />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* EMV Chip */}
              <div className="h-8 w-11 rounded-md border border-amber-200/40 bg-[linear-gradient(135deg,#f6d365_0%,#d4af37_100%)] p-1 shadow-inner">
                <div className="grid h-full w-full grid-cols-2 gap-0.5 rounded-sm border border-amber-950/25" />
              </div>
              <Wifi aria-hidden="true" size={18} className="rotate-90 text-paper/60" />
            </div>

            <NetworkBadge network={network} />
          </div>

          <div className="relative z-10 my-2">
            <p className="font-mono text-lg font-semibold tracking-[0.14em] text-paper sm:text-xl">
              {maskedGroups}
            </p>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-paper/55">
                Cardholder
              </p>
              <p className="mt-0.5 truncate font-display text-sm font-bold uppercase tracking-wider text-paper">
                {cardHolder.trim() || 'YOUR NAME'}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-paper/55">
                Expires
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold tracking-wider text-paper">
                {expiry.trim() || 'MM/YY'}
              </p>
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div
          className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-paper/15 bg-[linear-gradient(135deg,#1c1c1c_0%,#111111_100%)] py-6 text-paper shadow-2xl [backface-visibility:hidden]"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <div className="h-11 w-full bg-black/90" />

          <div className="px-6">
            <p className="mb-1 text-right text-[10px] font-bold uppercase tracking-[0.18em] text-paper/60">
              Security Code (CVV)
            </p>
            <div className="flex h-10 items-center justify-end rounded bg-paper px-4 font-mono text-base font-bold tracking-[0.2em] text-ink">
              {cvv.replace(/\D/g, '').padEnd(3, '•')}
            </div>
          </div>

          <div className="flex items-center justify-between px-6">
            <span className="text-[10px] uppercase tracking-[0.2em] text-paper/50">
              RALLY SECURE PAY
            </span>
            <NetworkBadge network={network} />
          </div>
        </div>
      </div>
    </div>
  )
}

function NetworkBadge({ network }: { network: CardNetwork }) {
  if (network === 'VISA') {
    return (
      <span className="font-display text-xl font-black italic tracking-tight text-paper">
        VISA
      </span>
    )
  }
  if (network === 'MASTERCARD') {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex items-center">
          <span className="size-5 rounded-full bg-[#EB001B]" />
          <span className="-ml-2 size-5 rounded-full bg-[#F79E1B]/90" />
        </span>
        <span className="text-xs font-bold tracking-wide text-paper/90">Mastercard</span>
      </span>
    )
  }
  if (network === 'MEEZA') {
    return (
      <span className="rounded bg-flame px-2.5 py-1 font-display text-xs font-black italic uppercase tracking-wider text-ink">
        MEEZA
      </span>
    )
  }
  return (
    <span className="text-[11px] font-bold uppercase tracking-widest text-paper/70">
      VISA · MC · MEEZA
    </span>
  )
}
