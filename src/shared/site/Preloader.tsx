import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

import preloaderVideo from '../../Public/Logo Preloader.webm'
import { Wordmark } from '../kit/Wordmark'

type Props = {
  onComplete: () => void
}

/**
 * Full-screen GSAP preloader playing the RALLY logo webm on initial site open,
 * followed by a kinetic flame-and-ink curtain transition into the page.
 */
export function Preloader({ onComplete }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const flameSweepRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const stripesRef = useRef<HTMLDivElement>(null)
  const exitingRef = useRef(false)
  const [progress, setProgress] = useState(0)

  const triggerExit = () => {
    if (exitingRef.current) return
    exitingRef.current = true

    const root = rootRef.current
    const content = contentRef.current
    const flameSweep = flameSweepRef.current
    const progressEl = progressRef.current

    if (!root) {
      onComplete()
      return
    }

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduceMotion) {
      onComplete()
      return
    }

    const tl = gsap.timeline({
      onComplete: () => {
        document.body.style.overflow = ''
        onComplete()
      },
    })

    if (progressEl) {
      tl.to(progressEl, { scaleX: 1, duration: 0.18, ease: 'power2.out' }, 0)
    }

    if (content) {
      tl.to(
        content,
        {
          scale: 0.94,
          opacity: 0,
          y: -24,
          duration: 0.32,
          ease: 'power3.in',
        },
        0.04,
      )
    }

    if (flameSweep) {
      tl.fromTo(
        flameSweep,
        { yPercent: 100 },
        { yPercent: -100, duration: 0.72, ease: 'power4.inOut' },
        0.16,
      )
    }

    tl.to(
      root,
      {
        yPercent: -100,
        duration: 0.68,
        ease: 'power4.inOut',
      },
      0.24,
    )
  }

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduceMotion) {
      const quick = window.setTimeout(triggerExit, 350)
      return () => {
        window.clearTimeout(quick)
        document.body.style.overflow = prevOverflow
      }
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        contentRef.current,
        { opacity: 0, scale: 0.92, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.65, ease: 'power3.out' },
      )

      gsap.to(glowRef.current, {
        scale: 1.15,
        opacity: 0.72,
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })

      gsap.fromTo(
        stripesRef.current,
        { xPercent: -6 },
        { xPercent: 6, duration: 4.5, repeat: -1, yoyo: true, ease: 'sine.inOut' },
      )
    }, rootRef)

    const video = videoRef.current
    if (video) {
      video.play().catch(() => {
        // If autoplay is blocked by browser policy, exit gracefully after a short beat
        window.setTimeout(triggerExit, 900)
      })
    }

    // Safety fallback so a slow/stalled video never traps the visitor
    const fallbackTimer = window.setTimeout(triggerExit, 6500)

    return () => {
      window.clearTimeout(fallbackTimer)
      ctx.revert()
      document.body.style.overflow = prevOverflow
    }
  }, [])

  const handleTimeUpdate = () => {
    const video = videoRef.current
    if (!video || !video.duration) return
    setProgress(Math.min(1, video.currentTime / video.duration))
  }

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label="Loading RALLY Fitness Club"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-paper text-ink"
    >
      {/* Ambient radial flame glow */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full opacity-55 blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255,106,42,0.22) 0%, rgba(255,106,42,0.06) 45%, rgba(255,255,255,0) 75%)',
        }}
      />

      {/* Kinetic 18° diagonal background speed stripes */}
      <div
        ref={stripesRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-20%] opacity-[0.06]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-72deg, #FF6A2A 0px, #FF6A2A 2px, transparent 2px, transparent 56px)',
        }}
      />

      {/* Subtle architectural outlined RALLY watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 opacity-[0.05]"
      >
        <Wordmark outline className="mx-auto block h-auto w-full max-w-[1180px] text-ink" />
      </div>

      {/* Main centered video + kinetic footer bar */}
      <div ref={contentRef} className="relative z-10 flex w-full max-w-[540px] flex-col items-center px-6">
        <video
          ref={videoRef}
          src={preloaderVideo}
          autoPlay
          muted
          playsInline
          preload="auto"
          onTimeUpdate={handleTimeUpdate}
          onEnded={triggerExit}
          onError={triggerExit}
          className="mx-auto block max-h-[320px] w-full object-contain sm:max-h-[380px]"
        />

        <div className="mt-6 flex w-full items-center justify-between text-[11px] font-bold uppercase tracking-[0.26em] text-ink/70">
          <span>STRONGER TOGETHER.</span>
          <span className="text-flame">{Math.round(progress * 100)}%</span>
        </div>

        <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-ink/10">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-flame transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${Math.max(0.06, progress)})` }}
          />
        </div>
      </div>

      {/* Skip control */}
      <button
        type="button"
        onClick={triggerExit}
        className="type-label slant absolute right-5 bottom-6 z-20 cursor-pointer border border-ink/20 bg-paper/90 px-4 py-2 text-xs text-ink/75 transition-colors hover:border-flame hover:text-flame sm:right-8 sm:bottom-8"
      >
        <span className="inline-block skew-x-[18deg]">Skip</span>
      </button>

      {/* Kinetic flame accent sweep on exit */}
      <div
        ref={flameSweepRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 bg-flame"
        style={{ transform: 'translateY(100%)' }}
      />
    </div>
  )
}
