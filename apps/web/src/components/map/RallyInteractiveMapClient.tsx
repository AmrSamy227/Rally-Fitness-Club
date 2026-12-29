'use client'

import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, Minus, Plus } from 'lucide-react'

import { marketingLocations } from '@/data/marketing-locations'

type Props = {
  selectedSlug: string
  onSelect: (slug: string) => void
  className?: string
}

const PIN_STYLE = (active: boolean, label: string) => `
  <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;">
    <div style="
      width:${active ? 40 : 32}px;
      height:${active ? 40 : 32}px;
      border-radius:4px;
      background:${active ? '#FF6A2A' : '#171717'};
      color:${active ? '#171717' : '#FF6A2A'};
      border:2px solid ${active ? '#FFFFFF' : '#FF6A2A'};
      display:flex;
      align-items:center;
      justify-content:center;
      box-shadow:${active ? '0 0 0 6px rgba(255,106,42,0.28), 0 8px 20px rgba(0,0,0,0.55)' : '0 4px 12px rgba(0,0,0,0.5)'};
      transition:all 180ms ease;
    ">
      <svg width="${active ? 24 : 18}" height="${active ? 24 : 18}" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
        <circle cx="76" cy="21" r="10.5" />
        <path d="M22 15.5 L53 23.5 Q58 25 61 29 L68 37 Q70.5 40 67.5 43 L26 78.5 Q24 80 22 78 L17.5 72.5 Q16 70.5 18 68.5 L51 39 Q53 37 50 35.5 L21.5 27.5 Q19.5 27 20 24.5 L21 17 Q21.5 15.5 22 15.5 Z" />
        <path d="M56.5 55.5 L64.5 64.5 Q66 66.5 65.5 69 L63 83.5 Q62.5 85.5 60.5 85 L52 83.5 Q50 83 50.5 81 L52.5 68.5 Q52.8 66.8 51.5 65.5 L48.5 62 Q47.5 60.5 49 59 L54.5 55 Q55.5 54.5 56.5 55.5 Z" />
      </svg>
    </div>
    <span style="
      margin-top:4px;
      padding:2px 6px;
      border-radius:2px;
      background:${active ? '#FF6A2A' : 'rgba(23,23,23,0.92)'};
      color:${active ? '#171717' : '#FFFFFF'};
      font-family:Archivo,sans-serif;
      font-size:10px;
      font-weight:800;
      font-style:italic;
      white-space:nowrap;
      border:1px solid ${active ? '#171717' : 'rgba(255,255,255,0.2)'};
      box-shadow:0 2px 8px rgba(0,0,0,0.4);
    ">${label}</span>
  </div>
`

/**
 * Real interactive Leaflet map (OpenStreetMap tiles + dark CSS filter, zero API key).
 * Uses `isolate` so Leaflet's internal z-[400] panes/controls never bleed over the sticky MobileBar.
 */
export function RallyInteractiveMapClient({ selectedSlug, onSelect, className = 'h-[320px] sm:h-[380px]' }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<Record<string, L.Marker>>({})
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    const initial = marketingLocations.find((b) => b.slug === selectedSlug) ?? marketingLocations[1]!
    const map = L.map(el, {
      center: [initial.lat, initial.lng],
      zoom: 11,
      zoomControl: false,
      attributionControl: false,
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map)

    marketingLocations.forEach((b) => {
      const icon = L.divIcon({
        className: 'rally-map-pin',
        html: PIN_STYLE(b.slug === selectedSlug, b.name),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })
      const marker = L.marker([b.lat, b.lng], { icon })
        .addTo(map)
        .on('click', () => onSelectRef.current(b.slug))
      markersRef.current[b.slug] = marker
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      markersRef.current = {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    marketingLocations.forEach((b) => {
      const marker = markersRef.current[b.slug]
      if (!marker) return
      marker.setIcon(
        L.divIcon({
          className: 'rally-map-pin',
          html: PIN_STYLE(b.slug === selectedSlug, b.name),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      )
      marker.setZIndexOffset(b.slug === selectedSlug ? 500 : 0)
    })

    const active = marketingLocations.find((b) => b.slug === selectedSlug)
    if (active) {
      map.flyTo([active.lat, active.lng], 12, { duration: 0.65 })
    }
  }, [selectedSlug])

  const fitAll = () => {
    const map = mapRef.current
    if (!map) return
    const bounds = L.latLngBounds(marketingLocations.map((b) => [b.lat, b.lng] as [number, number]))
    map.flyToBounds(bounds, { padding: [48, 48], duration: 0.65 })
  }

  return (
    <div className={`relative isolate z-0 w-full overflow-hidden bg-ink ${className}`}>
      <div ref={containerRef} className="rally-dark-map z-0 size-full" />

      <div className="pointer-events-none absolute top-3 right-14 left-3 z-[400] flex flex-wrap gap-1.5">
        {marketingLocations.map((b) => {
          const on = b.slug === selectedSlug
          return (
            <button
              key={b.slug}
              type="button"
              onClick={() => onSelect(b.slug)}
              aria-pressed={on}
              className={`pointer-events-auto type-label cursor-pointer rounded-[2px] border px-2.5 py-1 text-[11px] shadow-md transition-colors ${
                on
                  ? 'border-flame bg-flame text-ink'
                  : 'border-line bg-ink/90 text-paper hover:border-flame hover:text-flame'
              }`}
            >
              {b.name}
            </button>
          )
        })}
      </div>

      <div className="absolute right-3 bottom-3 z-[400] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={fitAll}
          aria-label="Show all RALLY locations"
          title="Show all locations"
          className="grid size-9 cursor-pointer place-items-center rounded-[3px] border border-line bg-ink/95 text-paper shadow-lg hover:border-flame hover:text-flame"
        >
          <LocateFixed aria-hidden="true" size={16} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in"
          className="grid size-9 cursor-pointer place-items-center rounded-[3px] border border-line bg-ink/95 text-paper shadow-lg hover:border-flame hover:text-flame"
        >
          <Plus aria-hidden="true" size={16} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out"
          className="grid size-9 cursor-pointer place-items-center rounded-[3px] border border-line bg-ink/95 text-paper shadow-lg hover:border-flame hover:text-flame"
        >
          <Minus aria-hidden="true" size={16} />
        </button>
      </div>
    </div>
  )
}
