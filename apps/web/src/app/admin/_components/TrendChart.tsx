'use client'

import React from 'react'
import type { AdminOverviewTrendPointDto } from '@rally/shared'

export function TrendChart({ points }: { points: AdminOverviewTrendPointDto[] }) {
  if (points.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-text-secondary">
        No activity recorded in this period yet.
      </p>
    )
  }

  const maxCheckIns = Math.max(1, ...points.map((p) => p.checkIns))
  const maxRevenue = Math.max(1, ...points.map((p) => Number(p.revenueEgp)))
  const w = 640
  const h = 180
  const padX = 24
  const padY = 20
  const plotW = w - padX * 2
  const plotH = h - padY * 2
  const barW = Math.max(10, Math.floor(plotW / points.length) - 8)

  const linePoints = points
    .map((p, idx) => {
      const x = padX + (idx + 0.5) * (plotW / points.length)
      const y = padY + plotH - (Number(p.revenueEgp) / maxRevenue) * plotH
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-ink/80" /> Check-Ins
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-flame" /> Revenue (EGP)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="14-day club check-ins and revenue trend"
        className="w-full overflow-visible"
      >
        <line x1={padX} y1={padY + plotH} x2={w - padX} y2={padY + plotH} stroke="#d4d4d4" />
        {points.map((p, idx) => {
          const slotW = plotW / points.length
          const x = padX + idx * slotW + (slotW - barW) / 2
          const barH = (p.checkIns / maxCheckIns) * plotH
          const y = padY + plotH - barH
          return (
            <g key={p.date}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, barH)}
                rx={2}
                fill="#171717"
                fillOpacity={0.82}
              >
                <title>{`${p.date}: ${p.checkIns} check-ins, EGP ${p.revenueEgp}`}</title>
              </rect>
              {idx % 2 === 0 && (
                <text
                  x={x + barW / 2}
                  y={h - 3}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#737373"
                >
                  {p.date.slice(5)}
                </text>
              )}
            </g>
          )
        })}

        <polyline
          fill="none"
          stroke="#ff6a2a"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={linePoints}
        />
      </svg>

      <details className="mt-3 text-xs text-text-secondary">
        <summary className="cursor-pointer font-medium text-ink">View daily data table</summary>
        <div className="mt-2 max-h-40 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-ink/10 text-text-muted">
                <th className="py-1 pr-3">Date (Cairo)</th>
                <th className="py-1 pr-3">Check-Ins</th>
                <th className="py-1 pr-3">Revenue (EGP)</th>
                <th className="py-1">New Leads</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.date} className="border-b border-ink/5">
                  <td className="py-1 pr-3 font-mono">{p.date}</td>
                  <td className="py-1 pr-3">{p.checkIns}</td>
                  <td className="py-1 pr-3">EGP {p.revenueEgp}</td>
                  <td className="py-1">{p.newLeads}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
