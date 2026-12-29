'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Info, Layers, MoreHorizontal, Plus, Sparkles } from 'lucide-react'

import { Wordmark } from '@/components/brand/Wordmark'
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  DataTable,
  DemoBadge,
  Drawer,
  Dropdown,
  EmptyState,
  ErrorState,
  FormField,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Radio,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  Textarea,
  Tooltip,
  type ColumnDef,
} from '@/components/ui'

type SpecimenRow = {
  id: string
  component: string
  surface: string
  status: string
  touchTarget: string
}

const SPECIMEN_ROWS: SpecimenRow[] = [
  { id: 'c-1', component: 'Button (slanted)', surface: 'Public', status: 'ACTIVE', touchTarget: '44px / 56px' },
  { id: 'c-2', component: 'Button (flat)', surface: 'Member & Admin', status: 'ACTIVE', touchTarget: '36px / 44px' },
  { id: 'c-3', component: 'FormField + Input', surface: 'All Portals', status: 'ACTIVE', touchTarget: '44px' },
  { id: 'c-4', component: 'StatusBadge', surface: 'All Portals', status: 'VERIFIED', touchTarget: 'Display' },
  { id: 'c-5', component: 'Modal & Drawer', surface: 'Admin & Store', status: 'OPEN', touchTarget: '44px close' },
  { id: 'c-6', component: 'DataTable', surface: 'Admin & CRM', status: 'SCHEDULED', touchTarget: '36px pager' },
  { id: 'c-7', component: 'Reception Scanner View', surface: 'Reception Dark', status: 'PROPOSED', touchTarget: 'Phase 03' },
  { id: 'c-8', component: 'Checkout Provider Form', surface: 'Member Portal', status: 'PENDING', touchTarget: 'Phase 02' },
]

const COLUMNS: ColumnDef<SpecimenRow>[] = [
  {
    id: 'component',
    header: 'Primitive',
    sortValue: (r) => r.component,
    cell: (r) => <span className="font-semibold text-ink">{r.component}</span>,
  },
  {
    id: 'surface',
    header: 'Surface Scope',
    sortValue: (r) => r.surface,
    cell: (r) => <span className="text-text-secondary">{r.surface}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    sortValue: (r) => r.status,
    cell: (r) => <StatusBadge status={r.status} />,
  },
  {
    id: 'touchTarget',
    header: 'Target / Milestone',
    cell: (r) => <span className="font-mono text-xs text-text-secondary">{r.touchTarget}</span>,
  },
]

const BRAND_SWATCHES = [
  { name: 'Flame', token: '--color-flame', hex: '#FF6A2A', className: 'bg-flame text-ink' },
  { name: 'Flame Hover', token: '--color-flame-hover', hex: '#E85A1C', className: 'bg-flame-hover text-ink' },
  { name: 'Ink', token: '--color-ink', hex: '#171717', className: 'bg-ink text-paper' },
  { name: 'Paper', token: '--color-paper', hex: '#FFFFFF', className: 'bg-paper text-ink border border-ink/15' },
  { name: 'Canvas', token: '--color-canvas', hex: '#F6F6F5', className: 'bg-canvas text-ink border border-ink/10' },
  { name: 'Graphite', token: '--color-graphite', hex: '#111111', className: 'bg-graphite text-paper' },
]

export function DesignSystemClient() {
  const [tab, setTab] = useState<'tokens' | 'components' | 'surfaces'>('tokens')
  const [modalOpen, setModalOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loadingDemo, setLoadingDemo] = useState(false)
  const [lastAction, setLastAction] = useState<string | null>(null)
  const [surfaceChoice, setSurfaceChoice] = useState('member')

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="border-b border-ink/10 bg-ink text-paper">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <Link href="/" className="inline-flex items-center gap-2 text-paper hover:text-flame">
              <Wordmark className="h-4 w-auto" />
              <span className="text-xs font-bold uppercase tracking-widest text-paper/70">Design System</span>
            </Link>
            <DemoBadge label="PHASE 01 SPEC" className="border-flame/50 bg-flame/15 text-flame" />
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-paper/80 hover:text-paper">
              <ArrowLeft aria-hidden="true" size={15} />
              Public Home
            </Link>
            <Link href="/locations" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-paper/80 hover:text-paper">
              Locations Pilot
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] space-y-10 px-5 py-10 sm:px-8 lg:px-10">
        <PageHeader
          title="RALLY Design System"
          description="Unified tokens, typography, multi-surface grammar, and reusable UI primitives for both the public website and upcoming operational portals."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Design System' }]}
          badge={<Badge tone="flame">Tailwind v4</Badge>}
          actions={
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { id: 'tokens', label: 'Tokens & Type' },
                { id: 'components', label: 'UI Primitives', count: 15 },
                { id: 'surfaces', label: 'Portal Surfaces', count: 4 },
              ]}
            />
          }
        />

        {tab === 'tokens' && (
          <div className="space-y-10">
            <section aria-labelledby="palette-heading" className="space-y-4">
              <h2 id="palette-heading" className="text-lg font-bold text-ink">
                Color Tokens
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                {BRAND_SWATCHES.map((swatch) => (
                  <div key={swatch.name} className="overflow-hidden rounded-lg border border-ink/10 bg-surface">
                    <div className={`flex h-20 items-end p-3 font-mono text-xs font-bold ${swatch.className}`}>
                      {swatch.hex}
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-bold text-ink">{swatch.name}</p>
                      <p className="font-mono text-[11px] text-text-muted">{swatch.token}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <StatusBadge status="ACTIVE" />
                <StatusBadge status="OPEN" />
                <StatusBadge status="COMING_SOON" />
                <StatusBadge status="PROPOSED" />
                <StatusBadge status="PENDING_PAYMENT" />
                <StatusBadge status="EXPIRED" />
                <StatusBadge status="DENIED" />
                <DemoBadge />
              </div>
            </section>

            <section aria-labelledby="type-heading" className="space-y-4">
              <h2 id="type-heading" className="text-lg font-bold text-ink">
                Typography Scale (Archivo Variable)
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="tone-ink rounded-lg bg-ground p-6">
                  <p className="text-xs uppercase tracking-widest text-soft">Public Display · 125% width · Italic</p>
                  <p className="type-display mt-3 text-4xl sm:text-5xl">
                    Nobody <span className="type-outline">rallies</span> alone.
                  </p>
                  <p className="type-label mt-4 text-lg text-flame">type-label · 112% width · Buttons &amp; Nav</p>
                </div>
                <div className="tone-flame rounded-lg bg-ground p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-ink/80">Outline Fill Fix on Flame Ground</p>
                  <p className="type-display mt-3 text-4xl sm:text-5xl">
                    Our <span className="type-outline">locations</span>
                  </p>
                  <p className="mt-4 text-sm font-semibold text-ink/90">
                    --outline-fill: #FFFFFF guarantees crisp legibility over #FF6A2A.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'components' && (
          <div className="space-y-10">
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-lg border border-ink/10 bg-surface p-6">
                <h2 className="text-base font-bold">Buttons &amp; Actions</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary">Primary Action</Button>
                  <Button variant="neutral">Neutral</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="danger">Danger</Button>
                  <Button variant="primary" loading>Saving</Button>
                </div>
                <div className="tone-ink flex flex-wrap items-center gap-4 rounded-md bg-ground p-4">
                  <Button variant="mark">Mark (Slant)</Button>
                  <Button variant="flame">Flame</Button>
                  <Button variant="line">Line</Button>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Tooltip content="Add new record">
                    <IconButton aria-label="Add item" variant="neutral">
                      <Plus aria-hidden="true" size={18} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip content="Info tooltip">
                    <IconButton aria-label="Information" variant="ghost">
                      <Info aria-hidden="true" size={18} />
                    </IconButton>
                  </Tooltip>
                  <Dropdown
                    label="Quick Actions"
                    items={[
                      { id: 'modal', label: 'Open Modal', onSelect: () => setModalOpen(true) },
                      { id: 'drawer', label: 'Open Drawer', onSelect: () => setDrawerOpen(true) },
                      { id: 'toast', label: 'Log action', onSelect: () => setLastAction('Dropdown action triggered') },
                      { id: 'danger', label: 'Danger option', danger: true, onSelect: () => setLastAction('Danger item clicked') },
                    ]}
                  />
                  <Button variant="neutral" size="sm" onClick={() => setModalOpen(true)}>Modal</Button>
                  <Button variant="neutral" size="sm" onClick={() => setDrawerOpen(true)}>Drawer</Button>
                  <Avatar name="Omar Adel" src="/images/trainers/omar.webp" size="md" />
                  <Avatar name="Salma Nabil" size="md" />
                  <Avatar name="M K" size="sm" />
                </div>
                {lastAction && (
                  <p className="rounded bg-info-bg px-3 py-2 text-xs font-medium text-info">{lastAction}</p>
                )}
              </div>

              <div className="space-y-4 rounded-lg border border-ink/10 bg-surface p-6">
                <h2 className="text-base font-bold">Form Controls</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Member name" htmlFor="ds-name" required>
                    <Input id="ds-name" placeholder="Omar Hassan" />
                  </FormField>
                  <FormField label="Location" htmlFor="ds-loc">
                    <Select id="ds-loc" defaultValue="fifth-settlement">
                      <option value="fifth-settlement">Fifth Settlement (Open)</option>
                      <option value="heliopolis">Heliopolis (Coming Soon)</option>
                      <option value="zayed-october">Sheikh Zayed &amp; October (Proposed)</option>
                    </Select>
                  </FormField>
                </div>
                <FormField label="Validation error example" htmlFor="ds-err" error="Use 11 digits starting with 010, 011, 012 or 015.">
                  <Input id="ds-err" invalid defaultValue="019 123" />
                </FormField>
                <FormField label="Notes" htmlFor="ds-notes">
                  <Textarea id="ds-notes" placeholder="Optional training notes…" />
                </FormField>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Checkbox id="ds-cb" label="Include towel service" description="Optional add-on" defaultChecked />
                  <Radio
                    id="ds-rd-1"
                    name="surface-choice"
                    label="Member Portal"
                    checked={surfaceChoice === 'member'}
                    onChange={() => setSurfaceChoice('member')}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">DataTable Specimen (Component Inventory Only)</h2>
                <Button variant="neutral" size="sm" onClick={() => setLoadingDemo((v) => !v)}>
                  {loadingDemo ? 'Show rows' : 'Preview Skeleton'}
                </Button>
              </div>
              <DataTable
                rows={SPECIMEN_ROWS}
                columns={COLUMNS}
                loading={loadingDemo}
                searchPlaceholder="Filter primitives…"
                searchFilter={(row, q) =>
                  row.component.toLowerCase().includes(q) || row.surface.toLowerCase().includes(q)
                }
                pageSize={5}
              />
            </section>

            <section className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-3 rounded-lg border border-ink/10 bg-surface p-5">
                <h3 className="text-sm font-bold">Skeleton Loading</h3>
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
              <EmptyState
                icon={Layers}
                title="Empty State"
                description="Reusable zero-data message for tables, schedules, and filtered lists."
              />
              <ErrorState
                title="Recoverable Error"
                description="Clear feedback block with retry action for API or network issues."
                onRetry={() => setLastAction('Retry clicked')}
              />
            </section>
          </div>
        )}

        {tab === 'surfaces' && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="tone-ink rounded-lg bg-ground p-6">
              <Badge tone="flame">Public Marketing</Badge>
              <h3 className="type-display mt-3 text-3xl">Ink / Flame / Paper</h3>
              <p className="mt-2 text-sm text-soft">
                High-energy editorial contrast, 18° forward slant, kinetic SpeedEdge transitions, and Archivo wide display headlines.
              </p>
            </div>
            <div className="rounded-lg border border-ink/10 bg-canvas p-6 text-ink">
              <Badge tone="info">Member Portal</Badge>
              <h3 className="mt-3 text-2xl font-bold tracking-tight">Calm Light Canvas</h3>
              <p className="mt-2 text-sm text-text-secondary">
                Clean neutral `#F6F6F5` canvas with white cards, generous touch targets (44px+), and Flame reserved for primary actions.
              </p>
            </div>
            <div className="rounded-lg border border-ink/10 bg-surface p-6 text-ink">
              <div className="flex items-center justify-between">
                <Badge tone="neutral">Admin / CRM / Store</Badge>
                <IconButton variant="ghost" aria-label="Surface options">
                  <MoreHorizontal aria-hidden="true" size={16} />
                </IconButton>
              </div>
              <h3 className="mt-3 text-2xl font-bold tracking-tight">Dense Precision Workspace</h3>
              <p className="mt-2 text-sm text-text-secondary">
                Neutral tables, semantic status pills, upright readable sans-serif, and predictable keyboard-navigable overlays. No operational KPIs rendered in Phase 01.
              </p>
            </div>
            <div className="rounded-lg border border-paper/10 bg-graphite p-6 text-paper">
              <Badge tone="success">Reception Dark</Badge>
              <h3 className="mt-3 text-2xl font-bold tracking-tight">High-Contrast Check-in Surface</h3>
              <p className="mt-2 text-sm text-paper/70">
                Low-glare `#111111` graphite base designed for fast QR scanning and instant Granted / Already Checked In / Denied states in Phase 03.
              </p>
            </div>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title="Modal Primitive Preview" onClose={() => setModalOpen(false)}>
        <p className="text-sm text-text-secondary">
          Press Escape or click the backdrop to close. Body scroll is safely locked while open.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="neutral" size="sm" onClick={() => setModalOpen(false)}>Close</Button>
          <Button variant="primary" size="sm" onClick={() => { setLastAction('Modal confirmed'); setModalOpen(false) }}>
            <Sparkles aria-hidden="true" size={14} />
            Confirm
          </Button>
        </div>
      </Modal>

      <Drawer open={drawerOpen} title="Drawer Primitive Preview" onClose={() => setDrawerOpen(false)}>
        <p className="text-sm text-text-secondary">
          Side drawer container ready for member inspection panels, cart preview, and order details in later phases.
        </p>
        <div className="mt-6 space-y-3">
          <FormField label="Quick note" htmlFor="drawer-note">
            <Input id="drawer-note" placeholder="Accessible Escape-to-close drawer…" />
          </FormField>
          <Button variant="primary" size="sm" onClick={() => setDrawerOpen(false)}>Done</Button>
        </div>
      </Drawer>
    </div>
  )
}
