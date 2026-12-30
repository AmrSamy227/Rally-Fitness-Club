'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import gsap from 'gsap'
import {
  Activity,
  BarChart3,
  Building2,
  CreditCard,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import type { AuthMeDto, PermissionKey } from '@rally/shared'

import { Wordmark } from '@/components/brand/Wordmark'
import { Badge, Button, ErrorState, Skeleton } from '@/components/ui'
import { fetchAuthMe } from '@/lib/api/memberships'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'

type NavDomain = {
  domain: string
  items: Array<{
    label: string
    href: string
    permission: PermissionKey
    icon: React.ComponentType<{ size?: number; className?: string }>
  }>
}

const ADMIN_DOMAINS: NavDomain[] = [
  {
    domain: '1. Overview',
    items: [{ label: 'Club Pulse', href: '/admin', permission: 'reports:read', icon: Activity }],
  },
  {
    domain: '2. CRM & Members',
    items: [
      { label: 'CRM Leads', href: '/admin/crm/leads', permission: 'crm:read', icon: UserCheck },
      { label: 'Members Directory', href: '/admin/members', permission: 'members:read', icon: Users },
    ],
  },
  {
    domain: '3. Memberships',
    items: [
      { label: 'Subscriptions & Passes', href: '/admin/memberships', permission: 'subscriptions:read', icon: CreditCard },
    ],
  },
  {
    domain: '4. People & Operations',
    items: [
      { label: 'Staff & RBAC', href: '/admin/staff', permission: 'staff:manage', icon: ShieldCheck },
    ],
  },
  {
    domain: '5. Branch Management',
    items: [
      { label: 'Operational Branches', href: '/admin/branches', permission: 'locations:manage', icon: Building2 },
    ],
  },
  {
    domain: '6. Reports',
    items: [
      { label: 'Operations Reports', href: '/admin/reports', permission: 'reports:read', icon: BarChart3 },
    ],
  },
  {
    domain: '7. System & Audit',
    items: [
      { label: 'Settings & Policies', href: '/admin/settings', permission: 'settings:manage', icon: Settings },
      { label: 'Audit Center', href: '/admin/audit', permission: 'audit:read', icon: ShieldCheck },
    ],
  },
]

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: (ctx: { accessToken: string; me: AuthMeDto }) => React.ReactNode
}) {
  const pathname = usePathname()
  const contentRef = useRef<HTMLDivElement>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [me, setMe] = useState<AuthMeDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const supabase = createSupabaseBrowserClient()
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session?.access_token) {
          if (active) setError('Session unavailable. Please sign in again.')
          return
        }
        const authMe = await fetchAuthMe(session.access_token)
        if (!active) return
        if (!authMe || !authMe.staff) {
          setError('Staff account required to access the Admin Operations Center.')
          return
        }
        setAccessToken(session.access_token)
        setMe(authMe)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to verify admin session.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (loading || !contentRef.current) return
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-pulse-item]', {
          opacity: 0,
          y: 8,
          duration: 0.28,
          stagger: 0.035,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        })
      })
    }, contentRef)
    return () => ctx.revert()
  }, [loading, pathname])

  const perms = new Set(me?.effectivePermissions ?? [])
  const visibleDomains = ADMIN_DOMAINS.map((d) => ({
    ...d,
    items: d.items.filter((item) => perms.has(item.permission)),
  })).filter((d) => d.items.length > 0)

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-ink px-4 py-5 text-paper">
      <div>
        <div className="flex items-center justify-between border-b border-paper/15 pb-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Wordmark className="h-5 w-auto text-flame" />
            <span className="text-[11px] font-bold uppercase tracking-widest text-paper/70">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-paper/70 hover:text-paper lg:hidden"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Admin domains" className="mt-5 space-y-5">
          {visibleDomains.map((group) => (
            <div key={group.domain}>
              <div className="px-2 text-[10px] font-bold uppercase tracking-widest text-paper/45">
                {group.domain}
              </div>
              <ul className="mt-1.5 space-y-1">
                {group.items.map((item) => {
                  const active =
                    item.href === '/admin'
                      ? pathname === '/admin'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`)
                  const Icon = item.icon
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-flame text-ink'
                            : 'text-paper/80 hover:bg-paper/10 hover:text-paper'
                        }`}
                      >
                        <Icon size={15} />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-paper/15 pt-4 text-xs text-paper/75">
        <div className="font-semibold text-paper">{me?.staff?.fullName ?? 'RALLY Staff'}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {(me?.roles ?? []).slice(0, 2).map((r) => (
            <Badge key={r} tone="neutral">
              {r}
            </Badge>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Button href="/portal" variant="neutral" size="sm">
            Portal
          </Button>
          <Button href="/reception" variant="neutral" size="sm">
            Reception
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div
            className="flex-1 bg-ink/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="border-b border-ink/10 bg-surface px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-ink/15 text-ink lg:hidden"
                aria-label="Open admin menu"
              >
                <Menu size={18} />
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-ink">{title}</h1>
                <p className="text-xs text-text-secondary sm:text-sm">{subtitle}</p>
              </div>
            </div>
            <Badge tone="flame">RALLY CLUB PULSE</Badge>
          </div>
        </header>

        <main ref={contentRef} className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
          {loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
              <Skeleton className="h-72 w-full" />
            </div>
          ) : error ? (
            <ErrorState title="Admin Access Restricted" description={error} />
          ) : accessToken && me ? (
            children({ accessToken, me })
          ) : null}
        </main>
      </div>
    </div>
  )
}
