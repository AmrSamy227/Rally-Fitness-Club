'use client'

import React, { createContext, useCallback, useContext, useId, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

import { SpeedEdge } from '../brand/SpeedEdge'
import { Wordmark } from '../brand/Wordmark'

gsap.registerPlugin(CustomEase)

CustomEase.create(
  'hop',
  'M0,0 C0,0 0.056,0.442 0.175,0.442 0.294,0.442 0.332,0 0.332,0 0.332,0 0.414,1 0.671,1 0.991,1 1,0 1,0',
)

type TransitionContextValue = {
  navigate: (href: string) => void
}

const TransitionContext = createContext<TransitionContextValue | null>(null)

export function useTransitionNav() {
  const ctx = useContext(TransitionContext)
  const router = useRouter()
  const pathname = usePathname()

  return useCallback(
    (href: string) => {
      if (href.startsWith('#')) {
        const target = document.getElementById(href.slice(1))
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' })
          return
        }
      }
      if (href.startsWith('/#') && pathname === '/') {
        const target = document.getElementById(href.slice(2))
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' })
          return
        }
      }
      if (href === pathname) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      if (ctx) {
        ctx.navigate(href)
      } else {
        router.push(href)
      }
    },
    [ctx, pathname, router],
  )
}

/**
 * GSAP inter-page transition provider:
 * 1. Progressively draws the solid orange Main Body & Lower Leg via SVG mask strokes.
 * 2. Drops the Head circle with gravity, squash & stretch, and decaying bounces.
 * 3. Fires directional speed trails behind the runner over RALLY's architectural backdrop.
 * 4. Calls Next.js router.push() cleanly at peak cover, then wipes open.
 */
export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const uid = useId().replace(/:/g, '')
  const bodyMaskId = `rally-body-mask-${uid}`
  const legMaskId = `rally-leg-mask-${uid}`

  const [active, setActive] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const flameLayerRef = useRef<HTMLDivElement>(null)
  const inkLayerRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const hudRef = useRef<HTMLDivElement>(null)
  const centerRef = useRef<HTMLDivElement>(null)
  const bodyGroupRef = useRef<SVGGElement>(null)
  const bodyMaskStrokeRef = useRef<SVGPathElement>(null)
  const legGroupRef = useRef<SVGGElement>(null)
  const legMaskStrokeRef = useRef<SVGPathElement>(null)
  const headRef = useRef<SVGCircleElement>(null)
  const trailsRef = useRef<SVGGElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)

  const navigate = useCallback(
    (href: string) => {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      if (reduceMotion) {
        router.push(href)
        return
      }

      if (tlRef.current) {
        tlRef.current.kill()
        tlRef.current = null
      }

      setActive(true)

      requestAnimationFrame(() => {
        const root = rootRef.current
        const flameLayer = flameLayerRef.current
        const inkLayer = inkLayerRef.current
        const backdrop = backdropRef.current
        const hud = hudRef.current
        const center = centerRef.current
        const bodyGroup = bodyGroupRef.current
        const bodyMaskStroke = bodyMaskStrokeRef.current
        const legGroup = legGroupRef.current
        const legMaskStroke = legMaskStrokeRef.current
        const head = headRef.current
        const trails = trailsRef.current
        const label = labelRef.current

        if (
          !root ||
          !flameLayer ||
          !inkLayer ||
          !backdrop ||
          !hud ||
          !center ||
          !bodyGroup ||
          !bodyMaskStroke ||
          !legGroup ||
          !legMaskStroke ||
          !head ||
          !trails ||
          !label
        ) {
          router.push(href)
          setActive(false)
          return
        }

        const bodyLen = bodyMaskStroke.getTotalLength()
        const legLen = legMaskStroke.getTotalLength()
        const trailPaths = Array.from(trails.querySelectorAll<SVGPathElement>('[data-trail]'))

        let swapped = false
        const safeSwap = () => {
          if (swapped) return
          swapped = true
          router.push(href)
        }

        gsap.set(flameLayer, { yPercent: 105 })
        gsap.set(inkLayer, { yPercent: 105 })
        gsap.set(backdrop, { opacity: 0, scale: 1.04 })
        gsap.set(hud, { opacity: 0, y: 10 })
        gsap.set(center, { x: 0, opacity: 1, scale: 1 })
        gsap.set(bodyGroup, { x: 0, y: 0, scaleX: 1, scaleY: 1, transformOrigin: '48% 48%' })
        gsap.set(bodyMaskStroke, { strokeDasharray: bodyLen, strokeDashoffset: bodyLen })
        gsap.set(legGroup, { y: 0, rotation: 0, transformOrigin: '55% 60%' })
        gsap.set(legMaskStroke, { strokeDasharray: legLen, strokeDashoffset: legLen })
        gsap.set(head, { y: -76, opacity: 0, scaleX: 0.72, scaleY: 0.72, transformOrigin: '50% 50%' })
        gsap.set(label, { opacity: 0, y: 8 })

        trailPaths.forEach((p) => {
          const len = p.getTotalLength()
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: -len, opacity: 0, x: 0 })
        })

        const tl = gsap.timeline({
          onComplete: () => {
            tlRef.current = null
            setActive(false)
          },
        })
        tlRef.current = tl

        tl.to(flameLayer, { yPercent: 0, duration: 0.28, ease: 'power4.inOut' }, 0)
          .to(inkLayer, { yPercent: 0, duration: 0.32, ease: 'power4.inOut' }, 0.04)
          .to(backdrop, { opacity: 1, scale: 1, duration: 0.42, ease: 'power3.out' }, 0.14)
          .to(hud, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.18)
          .to(bodyMaskStroke, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.inOut' }, 0.2)
          .to(legMaskStroke, { strokeDashoffset: 0, duration: 0.26, ease: 'power2.out' }, 0.44)
          .to(legGroup, { y: -2, rotation: -3, duration: 0.08, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.68)
          .to(head, { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.14, ease: 'back.out(1.6)' }, 0.52)
          .to(head, { y: 0, scaleX: 0.9, scaleY: 1.14, duration: 0.16, ease: 'power3.in' }, 0.64)
          .to(head, { scaleX: 1.28, scaleY: 0.72, duration: 0.07, ease: 'power2.out' }, 0.8)
          .to(bodyGroup, { y: 3.5, scaleX: 1.04, scaleY: 0.95, duration: 0.07, ease: 'power2.out' }, 0.8)
          .to(bodyGroup, { y: 0, scaleX: 1, scaleY: 1, duration: 0.16, ease: 'elastic.out(1, 0.5)' }, 0.87)
          .to(head, { scaleX: 1, scaleY: 1, duration: 0.05 }, 0.87)
          .to(head, { y: -26, duration: 0.22, ease: 'hop' }, 0.87)
          .to(head, { scaleX: 1.14, scaleY: 0.86, duration: 0.045, yoyo: true, repeat: 1 }, 1.08)
          .to(head, { y: -11, duration: 0.16, ease: 'hop' }, 1.13)
          .to(head, { scaleX: 1.06, scaleY: 0.94, duration: 0.04, yoyo: true, repeat: 1 }, 1.28)

        trailPaths.forEach((p, idx) => {
          const start = 0.82 + idx * 0.04
          const targetOpacity = Number(p.dataset.opacity || '0.85')
          const drift = Number(p.dataset.drift || '-14')
          tl.to(p, { strokeDashoffset: 0, opacity: targetOpacity, duration: 0.22, ease: 'power3.out' }, start).to(
            p,
            { x: drift, opacity: 0, duration: 0.32, ease: 'power2.in' },
            start + 0.22,
          )
        })

        tl.to(label, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 0.9)
          .add(safeSwap, 0.92)
          .to(hud, { opacity: 0, duration: 0.18, ease: 'power2.in' }, 1.32)
          .to(backdrop, { opacity: 0, scale: 1.06, duration: 0.22, ease: 'power2.in' }, 1.34)
          .to(center, { x: 60, scale: 1.06, opacity: 0, duration: 0.22, ease: 'power3.in' }, 1.36)
          .to(inkLayer, { yPercent: -105, duration: 0.36, ease: 'power4.inOut' }, 1.42)
          .to(flameLayer, { yPercent: -105, duration: 0.36, ease: 'power4.inOut' }, 1.47)
      })
    },
    [router],
  )

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {children}
      {active && (
        <div ref={rootRef} aria-hidden="true" className="pointer-events-auto fixed inset-0 z-[95] overflow-hidden">
          <div ref={flameLayerRef} className="absolute inset-0 bg-flame" />
          <div
            ref={inkLayerRef}
            className="absolute inset-0 flex items-center justify-center bg-ink"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-72deg, rgba(255,106,42,0.055) 0px, rgba(255,106,42,0.055) 1px, transparent 1px, transparent 52px)',
            }}
          >
            <div ref={backdropRef} className="pointer-events-none absolute inset-0 overflow-hidden">
              <div
                className="absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-[110px] md:h-[540px] md:w-[540px]"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,106,42,0.45) 0%, rgba(255,106,42,0.12) 48%, rgba(23,23,23,0) 75%)',
                }}
              />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 opacity-[0.07] md:px-14">
                <Wordmark outline className="mx-auto block h-auto w-full max-w-[1240px] text-flame" />
              </div>
              <div className="pointer-events-none absolute inset-x-0 top-0 rotate-180">
                <SpeedEdge to="flame" />
              </div>
              <SpeedEdge to="flame" />
            </div>

            <div
              ref={hudRef}
              className="pointer-events-none absolute inset-0 mx-auto flex max-w-[1440px] flex-col justify-between px-6 py-14 sm:px-10 md:py-20"
            >
              <div className="flex items-center justify-between border-b border-paper/10 pb-3">
                <Wordmark className="h-3.5 w-auto text-paper/70 sm:h-4" />
                <span className="font-display text-[10px] font-bold italic uppercase tracking-[0.26em] text-flame/85 sm:text-xs">
                  STRONGER TOGETHER.
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-paper/10 pt-3 text-[10px] font-bold uppercase tracking-[0.24em] text-paper/45 sm:text-[11px]">
                <span>RALLY FITNESS CLUB</span>
                <span>CAIRO • ALEXANDRIA</span>
              </div>
            </div>

            <div ref={centerRef} className="relative z-10 flex flex-col items-center justify-center">
              <svg
                viewBox="-38 0 148 100"
                className="h-28 w-auto overflow-visible drop-shadow-[0_10px_26px_rgba(255,106,42,0.35)] sm:h-32 md:h-36"
              >
                <defs>
                  <mask id={bodyMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                    <path
                      ref={bodyMaskStrokeRef}
                      d="M19 20 L57 27 L63 36 L19 75"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="22"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </mask>
                  <mask id={legMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                    <path
                      ref={legMaskStrokeRef}
                      d="M50 56 L59 66 L57 87"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </mask>
                </defs>

                <g ref={trailsRef} fill="none" strokeLinecap="round">
                  <path data-trail data-opacity="0.9" data-drift="-16" d="M 16 19 L -18 19" stroke="#FF6A2A" strokeWidth="2.8" />
                  <path data-trail data-opacity="0.65" data-drift="-12" d="M 22 28 L -6 28" stroke="#FFFFFF" strokeWidth="1.8" />
                  <path data-trail data-opacity="0.8" data-drift="-18" d="M 30 46 L -12 46" stroke="#FF6A2A" strokeWidth="2.4" />
                  <path data-trail data-opacity="0.85" data-drift="-20" d="M 16 74 L -26 74" stroke="#FF6A2A" strokeWidth="3" />
                  <path data-trail data-opacity="0.6" data-drift="-14" d="M 46 83 L 10 83" stroke="#FFFFFF" strokeWidth="2" />
                </g>

                <g ref={bodyGroupRef} mask={`url(#${bodyMaskId})`} fill="#FF6A2A">
                  <path d="M23 15.5 L57 21.5 Q60.5 22.3 62.5 25.5 L69 35.5 Q71 38.5 68 41.5 L25.5 78 Q23.5 79.8 21.5 77.8 L17.5 72.5 Q16 70.5 18 68.5 L52 38.5 Q54.5 36.2 51.5 34.5 L22.5 27.5 Q20.5 27 21 24.5 L22 17 Q22.2 15.5 23 15.5 Z" />
                </g>

                <g ref={legGroupRef} mask={`url(#${legMaskId})`} fill="#FF6A2A">
                  <path d="M56.5 55.5 L64.5 64.5 Q66 66.5 65.5 69 L63 83.5 Q62.5 85.5 60.5 85 L52 83.5 Q50 83 50.5 81 L52.5 68.5 Q52.8 66.8 51.5 65.5 L48.5 62 Q47.5 60.5 49 59 L54.5 55 Q55.5 54.5 56.5 55.5 Z" />
                </g>

                <circle ref={headRef} cx="75.5" cy="22.5" r="9.2" fill="#FF6A2A" />
              </svg>

              <span
                ref={labelRef}
                className="mt-3 font-display text-[11px] font-black italic uppercase tracking-[0.34em] text-paper/80 sm:text-xs"
              >
                RALLY
              </span>
            </div>
          </div>
        </div>
      )}
    </TransitionContext.Provider>
  )
}
