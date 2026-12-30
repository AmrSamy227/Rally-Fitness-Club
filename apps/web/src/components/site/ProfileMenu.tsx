'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { AuthMeDto } from '@rally/shared'
import {
  ChevronDown,
  CreditCard,
  Dumbbell,
  LogOut,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react'

import { routes } from '@/data/club'
import { isApiConfigured } from '@/lib/api'
import { fetchAuthMe } from '@/lib/api/memberships'
import { createSupabaseBrowserClient, isSupabasePublicConfigured } from '@/lib/supabase/browser'
import { BrandButton } from '../brand/BrandButton'
import { useTransitionNav } from './PageTransition'

export type SiteAuthState = {
  ready: boolean
  signedIn: boolean
  email: string | null
  displayName: string | null
  me: AuthMeDto | null
  signOut: () => Promise<void>
}

export function useSiteAuth(): SiteAuthState {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const [me, setMe] = useState<AuthMeDto | null>(null)

  useEffect(() => {
    if (!isSupabasePublicConfigured()) {
      setReady(true)
      return
    }

    let mounted = true
    const supabase = createSupabaseBrowserClient()

    async function syncSession() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!mounted) return
        if (!session?.user) {
          setSignedIn(false)
          setEmail(null)
          setMe(null)
          setReady(true)
          return
        }

        setSignedIn(true)
        setEmail(session.user.email ?? null)
        if (isApiConfigured() && session.access_token) {
          const authMe = await fetchAuthMe(session.access_token).catch(() => null)
          if (mounted) setMe(authMe)
        }
      } finally {
        if (mounted) setReady(true)
      }
    }

    void syncSession()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void syncSession()
    })

    const onProfileUpdated = () => {
      void syncSession()
    }
    window.addEventListener('rally:profile-updated', onProfileUpdated)

    return () => {
      mounted = false
      window.removeEventListener('rally:profile-updated', onProfileUpdated)
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    if (isSupabasePublicConfigured()) {
      const supabase = createSupabaseBrowserClient()
      await supabase.auth.signOut()
    }
    setSignedIn(false)
    setEmail(null)
    setMe(null)
    router.push('/')
    router.refresh()
  }

  const displayName =
    me?.member?.fullName ||
    me?.staff?.fullName ||
    (email ? email.split('@')[0] : null)

  return { ready, signedIn, email, displayName, me, signOut }
}

function getInitials(name: string | null, email: string | null): string {
  const source = name || email || 'R'
  const parts = source.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function ProfileMenu({
  auth,
  atTop,
}: {
  auth: SiteAuthState
  atTop: boolean
}) {
  const navigate = useTransitionNav()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!auth.ready || !auth.signedIn) {
    return (
      <div className="hidden items-center gap-3 md:flex">
        <a
          href="/auth/login"
          onClick={(e) => {
            e.preventDefault()
            navigate('/auth/login')
          }}
          className={`min-h-11 inline-flex items-center px-2 font-display text-[0.8125rem] font-extrabold italic uppercase tracking-[0.06em] whitespace-nowrap transition-colors duration-150 ease-run ${
            atTop
              ? 'text-paper drop-shadow-[0_1px_4px_rgba(0,0,0,0.25)] hover:text-ink'
              : 'text-paper hover:text-flame'
          }`}
        >
          Sign In
        </a>
        <BrandButton
          href={routes.join}
          variant={atTop ? 'ink' : 'flame'}
          onClick={(e) => {
            e.preventDefault()
            navigate(routes.join)
          }}
        >
          Join Rally
        </BrandButton>
      </div>
    )
  }

  const initials = getInitials(auth.displayName, auth.email)
  const isStaff = Boolean(auth.me?.staff && auth.me.staff.status === 'ACTIVE')

  const go = (href: string) => {
    setOpen(false)
    navigate(href)
  }

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`group flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[3px] border px-3 py-1.5 transition-colors duration-150 ease-run ${
          atTop
            ? 'border-paper/35 bg-ink/75 text-paper hover:border-paper hover:bg-ink'
            : 'border-paper/20 bg-paper/5 text-paper hover:border-flame hover:text-flame'
        }`}
      >
        <span className="flex size-7 items-center justify-center rounded-[2px] bg-flame font-display text-xs font-black italic text-ink">
          {initials}
        </span>
        <span className="max-w-[120px] truncate font-display text-xs font-extrabold italic uppercase tracking-[0.05em]">
          {auth.displayName ?? 'Member'}
        </span>
        <ChevronDown
          aria-hidden="true"
          size={15}
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className="tone-ink absolute right-0 mt-2 w-64 rounded-[3px] border border-paper/15 bg-ink p-2 text-paper shadow-2xl"
        >
          <div className="border-b border-paper/10 px-3 py-2.5">
            <p className="truncate font-display text-sm font-black italic uppercase tracking-wide text-paper">
              {auth.displayName ?? 'RALLY Member'}
            </p>
            {auth.email && (
              <p className="truncate text-xs text-paper/65">{auth.email}</p>
            )}
            {auth.me?.member?.memberNumber && (
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-flame">
                {auth.me.member.memberNumber}
              </p>
            )}
          </div>

          <div className="py-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => go('/portal')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-paper hover:bg-paper/10 hover:text-flame"
            >
              <User aria-hidden="true" size={15} className="text-flame" />
              Member Portal
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => go('/portal?tab=card')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-paper hover:bg-paper/10 hover:text-flame"
            >
              <CreditCard aria-hidden="true" size={15} className="text-flame" />
              Digital Pass &amp; Attendance
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => go('/portal?tab=pt')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-paper hover:bg-paper/10 hover:text-flame"
            >
              <Dumbbell aria-hidden="true" size={15} className="text-flame" />
              PT &amp; Sessions
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => go('/portal?tab=profile')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-paper hover:bg-paper/10 hover:text-flame"
            >
              <Settings aria-hidden="true" size={15} className="text-flame" />
              Account Settings
            </button>
          </div>

          {isStaff && (
            <div className="border-t border-paper/10 py-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => go('/admin')}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-flame hover:bg-paper/10"
              >
                <ShieldCheck aria-hidden="true" size={15} />
                Staff / Admin Center
              </button>
            </div>
          )}

          <div className="border-t border-paper/10 pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                void auth.signOut()
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-paper/80 hover:bg-paper/10 hover:text-paper"
            >
              <LogOut aria-hidden="true" size={15} />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
