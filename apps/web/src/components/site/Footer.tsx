'use client'

import React, { useState } from 'react'
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'

import { club, routes } from '@/data/club'
import { Wordmark } from '../brand/Wordmark'
import { useTransitionNav } from './PageTransition'

const TRAINING_LINKS = [
  { label: 'Classes & Schedule', href: routes.classes },
  { label: 'Personal Training', href: routes.trainers },
  { label: 'Coaches & Trainers', href: routes.trainers },
  { label: 'Facilities & Amenities', href: routes.facilities },
  { label: 'Strength & Cardio', href: routes.classes },
]

const NUTRITION_LINKS = [
  { label: 'Nutrition Coaches', href: routes.nutrition },
  { label: 'Meal Plans & Fueling', href: routes.nutrition },
  { label: 'Consultations', href: routes.contact },
  { label: 'Rally Shop & Gear', href: routes.shop },
  { label: 'Wellness Programs', href: routes.nutrition },
]

const MEMBERSHIP_LINKS = [
  { label: 'Plans & Pricing', href: routes.memberships },
  { label: 'Corporate Membership', href: routes.contact },
  { label: 'Offers & Promotions', href: routes.offers },
  { label: 'Locations & Branches', href: routes.locations },
  { label: 'Success Stories', href: routes.reviews },
]

function BrandLogo({ onNav }: { onNav: (href: string) => void }) {
  return (
    <a
      href={routes.home}
      onClick={(e) => {
        e.preventDefault()
        onNav(routes.home)
      }}
      className="inline-flex items-center gap-2.5 text-paper"
    >
      <svg width="28" height="28" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" className="sm:h-[34px] sm:w-[34px]">
        <circle cx="76" cy="21" r="10.5" />
        <path d="M22 15.5 L53 23.5 Q58 25 61 29 L68 37 Q70.5 40 67.5 43 L26 78.5 Q24 80 22 78 L17.5 72.5 Q16 70.5 18 68.5 L51 39 Q53 37 50 35.5 L21.5 27.5 Q19.5 27 20 24.5 L21 17 Q21.5 15.5 22 15.5 Z" />
        <path d="M56.5 55.5 L64.5 64.5 Q66 66.5 65.5 69 L63 83.5 Q62.5 85.5 60.5 85 L52 83.5 Q50 83 50.5 81 L52.5 68.5 Q52.8 66.8 51.5 65.5 L48.5 62 Q47.5 60.5 49 59 L54.5 55 Q55.5 54.5 56.5 55.5 Z" />
      </svg>
      <div className="leading-none">
        <Wordmark className="block h-4 w-auto text-paper sm:h-5" />
        <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.24em] text-paper/90 sm:text-[10px]">
          FITNESS CLUB
        </span>
      </div>
    </a>
  )
}

function Headline() {
  return (
    <div className="min-w-0">
      <h2 className="type-display text-[clamp(1.75rem,3.1vw,3.1rem)] leading-[0.95] text-paper drop-shadow-[0_2px_16px_rgba(0,0,0,0.3)]">
        READY TO RALLY?
      </h2>
      <p className="mt-1 font-display text-xs font-black uppercase tracking-tight text-paper/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.3)] sm:mt-2 sm:text-sm lg:text-base">
        JOIN THE COMMUNITY. OWN YOUR MOVEMENT.
      </p>
    </div>
  )
}

function PassCard({
  inputId,
  email,
  setEmail,
  claimed,
  setClaimed,
  onSubmit,
}: {
  inputId: string
  email: string
  setEmail: (v: string) => void
  claimed: string | null
  setClaimed: (v: string | null) => void
  onSubmit: (e: React.FormEvent) => void
}) {
  return (
    <div className="group/pass rounded-xl border border-paper/15 bg-ink/95 px-4 py-3.5 text-paper shadow-2xl backdrop-blur-sm transition-all duration-300 ease-run hover:-translate-y-0.5 hover:-skew-x-2 hover:rounded-2xl hover:border-paper/35 sm:px-6 sm:py-4">
      <div className="flex flex-col gap-3 transition-transform duration-300 ease-run group-hover/pass:skew-x-1 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div>
          <p className="font-display text-sm font-black italic uppercase tracking-wide text-paper sm:text-base">
            CLAIM YOUR 3-DAY FREE PASS
          </p>

          {claimed ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-flame/50 bg-flame/15 px-3 py-2 text-xs text-paper">
              <span>
                Pass reserved (demo) for <strong className="text-flame">{claimed}</strong>.
              </span>
              <button
                type="button"
                onClick={() => setClaimed(null)}
                className="cursor-pointer font-bold text-flame underline underline-offset-2"
              >
                Change
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-2 flex flex-row items-center gap-2 sm:mt-2.5">
              <label htmlFor={inputId} className="sr-only">
                Email address for 3-day free pass
              </label>
              <input
                id={inputId}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="h-9 min-w-0 flex-1 rounded-md border border-paper/20 bg-paper/10 px-3 text-xs text-paper placeholder:text-paper/55 focus:border-flame focus:outline-none sm:h-10 sm:w-52 sm:flex-none sm:px-3.5 sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md bg-paper px-3 text-[11px] font-black italic uppercase tracking-wider text-ink transition-all duration-200 ease-run hover:-skew-x-6 hover:rounded-xl hover:bg-flame hover:text-ink sm:h-10 sm:gap-1.5 sm:px-4 sm:text-xs"
              >
                <span>GET PASS</span>
                <ArrowUpRight aria-hidden="true" size={14} strokeWidth={2.5} />
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-paper/15 pt-2 sm:block sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7 sm:text-right">
          <div className="font-display text-xl font-black italic tracking-tight text-paper sm:text-3xl">14,800+</div>
          <div className="text-[9px] font-bold uppercase tracking-wider text-paper/70 sm:mt-0.5 sm:text-[10px]">
            ATHLETES IN MOTION • JOIN TODAY
          </div>
        </div>
      </div>
    </div>
  )
}

function ContactAndBadges({ onNav }: { onNav: (href: string) => void }) {
  return (
    <div>
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-paper/95 sm:text-[11px]">
        LIVE AT RALLY: 06:00 AM – 11:00 PM • CAIRO, EGYPT
      </p>

      <address className="mt-2.5 grid gap-1.5 text-xs font-medium text-paper/95 not-italic sm:mt-3 sm:gap-2 sm:text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:grid sm:gap-2">
          <a href={`tel:${club.phone}`} className="inline-flex items-center gap-1.5 text-paper hover:underline">
            <Phone aria-hidden="true" size={13} className="shrink-0" />
            <span>{club.phone}</span>
          </a>
          <a href={`mailto:${club.email}`} className="inline-flex items-center gap-1.5 text-paper hover:underline">
            <Mail aria-hidden="true" size={13} className="shrink-0" />
            <span>{club.email}</span>
          </a>
        </div>
        <a
          href={routes.locations}
          onClick={(e) => {
            e.preventDefault()
            onNav(routes.locations)
          }}
          className="inline-flex items-center gap-1.5 text-paper hover:underline"
        >
          <MapPin aria-hidden="true" size={13} className="shrink-0" />
          <span>{club.address}</span>
        </a>
      </address>

      <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-2.5">
        <a
          href={routes.memberships}
          onClick={(e) => {
            e.preventDefault()
            onNav(routes.memberships)
          }}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-paper/25 bg-ink px-3 text-paper shadow-md transition-all duration-200 ease-run hover:-translate-y-0.5 hover:-skew-x-3 hover:rounded-xl sm:h-11 sm:gap-2.5 sm:px-3.5"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="sm:h-[18px] sm:w-[18px]">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.53 2.72-1.3" />
          </svg>
          <span className="leading-tight">
            <span className="block text-[8px] font-medium text-paper/75 sm:text-[9px]">Download on the</span>
            <span className="block text-[11px] font-bold tracking-tight text-paper sm:text-xs">App Store</span>
          </span>
        </a>

        <a
          href={routes.memberships}
          onClick={(e) => {
            e.preventDefault()
            onNav(routes.memberships)
          }}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-paper/25 bg-ink px-3 text-paper shadow-md transition-all duration-200 ease-run hover:-translate-y-0.5 hover:-skew-x-3 hover:rounded-xl sm:h-11 sm:gap-2.5 sm:px-3.5"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="sm:h-[18px] sm:w-[18px]">
            <path fill="#4285F4" d="M3.61 1.81C3.22 2.2 3 2.78 3 3.53v16.94c0 .75.22 1.33.61 1.72l.09.08L13.18 12.8v-.22L3.7 1.73l-.09.08z" />
            <path fill="#34A853" d="M16.34 15.96l-3.16-3.16v-.22l3.16-3.16.07.04 3.74 2.13c1.07.61 1.07 1.6 0 2.21l-3.74 2.12-.07.04z" />
            <path fill="#FBBC05" d="M16.41 15.92L13.18 12.69 3.61 22.26c.35.38.94.42 1.6.05l11.2-6.39z" />
            <path fill="#EA4335" d="M16.41 8.46L5.21 2.07c-.66-.38-1.25-.33-1.6.05l9.57 9.57 3.23-3.23z" />
          </svg>
          <span className="leading-tight">
            <span className="block text-[8px] font-medium uppercase text-paper/75 sm:text-[9px]">GET IT ON</span>
            <span className="block text-[11px] font-bold tracking-tight text-paper sm:text-xs">Google Play</span>
          </span>
        </a>
      </div>
    </div>
  )
}

function NavColumns({ onNav }: { onNav: (href: string) => void }) {
  const linkItem = (item: { label: string; href: string }) => (
    <li key={item.label}>
      <a
        href={item.href}
        onClick={(e) => {
          e.preventDefault()
          onNav(item.href)
        }}
        className="text-paper/90 underline-offset-4 hover:text-paper hover:underline"
      >
        {item.label}
      </a>
    </li>
  )

  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4 lg:gap-8">
      <div>
        <h3 className="font-display text-xs font-black uppercase tracking-wide text-paper sm:text-sm">TRAINING</h3>
        <ul className="mt-1.5 grid gap-1 text-xs font-medium sm:mt-3.5 sm:gap-2.5 sm:text-sm">
          {TRAINING_LINKS.map(linkItem)}
        </ul>
      </div>

      <div>
        <h3 className="font-display text-xs font-black uppercase tracking-wide text-paper sm:text-sm">NUTRITION</h3>
        <ul className="mt-1.5 grid gap-1 text-xs font-medium sm:mt-3.5 sm:gap-2.5 sm:text-sm">
          {NUTRITION_LINKS.map(linkItem)}
        </ul>
      </div>

      <div>
        <h3 className="font-display text-xs font-black uppercase tracking-wide text-paper sm:text-sm">MEMBERSHIP</h3>
        <ul className="mt-1.5 grid gap-1 text-xs font-medium sm:mt-3.5 sm:gap-2.5 sm:text-sm">
          {MEMBERSHIP_LINKS.map(linkItem)}
        </ul>
      </div>

      <div>
        <h3 className="font-display text-xs font-black uppercase tracking-wide text-paper sm:text-sm">SOCIAL HUB</h3>
        <ul className="mt-1.5 grid gap-1 text-xs font-bold sm:mt-3.5 sm:gap-2.5 sm:text-sm">
          {['Instagram', 'TikTok', 'Facebook', 'YouTube'].map((name) => {
            const social = club.socials.find((s) => s.name === name)
            return (
              <li key={name}>
                <a
                  href={social?.href ?? 'https://www.instagram.com/'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-paper/95 underline-offset-4 hover:text-paper hover:underline"
                >
                  <span>{name}</span>
                  <ArrowUpRight aria-hidden="true" size={13} strokeWidth={2.5} />
                </a>
              </li>
            )
          })}
          <li>
            <a
              href={routes.community}
              onClick={(e) => {
                e.preventDefault()
                onNav(routes.community)
              }}
              className="inline-flex items-center gap-1 text-paper/95 underline-offset-4 hover:text-paper hover:underline"
            >
              <span>Rally Community</span>
              <ArrowUpRight aria-hidden="true" size={13} strokeWidth={2.5} />
            </a>
          </li>
        </ul>
      </div>
    </div>
  )
}

export function Footer() {
  const navigate = useTransitionNav()
  const [email, setEmail] = useState('')
  const [claimed, setClaimed] = useState<string | null>(null)

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    setClaimed(trimmed)
    setEmail('')
  }

  return (
    <footer className="relative overflow-hidden bg-flame pb-20 text-paper md:pb-8">
      <img
        src="/images/footer/footer-desktop.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-top select-none md:block"
      />
      <img
        src="/images/footer/footer-mobile.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block h-full w-full object-cover object-top select-none md:hidden"
      />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink/10" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-t from-flame/85 via-flame/35 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-6 drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)] sm:px-8 md:pt-12 lg:px-12 lg:pt-16">
        {/* Mobile Layout Order: Logo -> Ready to Rally -> Links -> 3-Day Pass -> Contact & Badges */}
        <div className="flex flex-col gap-5 lg:hidden">
          <div className="flex flex-col gap-2">
            <BrandLogo onNav={navigate} />
            <Headline />
          </div>
          <NavColumns onNav={navigate} />
          <PassCard
            inputId="footer-pass-email-mobile"
            email={email}
            setEmail={setEmail}
            claimed={claimed}
            setClaimed={setClaimed}
            onSubmit={handleClaim}
          />
          <ContactAndBadges onNav={navigate} />
        </div>

        {/* Desktop Layout */}
        <div className="hidden lg:block">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <Headline />
            <PassCard
              inputId="footer-pass-email-desktop"
              email={email}
              setEmail={setEmail}
              claimed={claimed}
              setClaimed={setClaimed}
              onSubmit={handleClaim}
            />
          </div>

          <div className="mt-14 grid gap-8 lg:grid-cols-[1.35fr_minmax(0,3fr)]">
            <div className="flex flex-col gap-4">
              <BrandLogo onNav={navigate} />
              <ContactAndBadges onNav={navigate} />
            </div>
            <NavColumns onNav={navigate} />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-paper/20 pt-3.5 text-[11px] font-medium text-paper/90 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:text-xs lg:mt-12">
          <p>© {new Date().getFullYear()} RALLY FITNESS CLUB. ALL RIGHTS RESERVED.</p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={routes.contact}
              onClick={(e) => {
                e.preventDefault()
                navigate(routes.contact)
              }}
              className="hover:underline"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true">•</span>
            <a
              href={routes.contact}
              onClick={(e) => {
                e.preventDefault()
                navigate(routes.contact)
              }}
              className="hover:underline"
            >
              Terms of Service
            </a>
            <span aria-hidden="true">•</span>
            <a
              href={routes.designSystem}
              onClick={(e) => {
                e.preventDefault()
                navigate(routes.designSystem)
              }}
              className="hover:underline"
            >
              Design System
            </a>
          </div>
          <p className="font-semibold uppercase tracking-wide">RALLY FITNESS CLUB — EST. 2024</p>
        </div>
      </div>
    </footer>
  )
}
