'use client'

import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ChevronLeft, ChevronRight, Dumbbell, Star } from 'lucide-react'

import { routes } from '@/data/club'
import { trainers } from '@/data/landing'
import { BrandButton } from '../brand/BrandButton'
import { Reveal } from '../brand/Reveal'
import { useTransitionNav } from '../site/PageTransition'

export function TrainerCarousel() {
  const navigate = useTransitionNav()
  const [picked, setPicked] = useState(2)
  const [dir, setDir] = useState<1 | -1>(1)
  const touchStartX = useRef<number | null>(null)
  const mobileStageRef = useRef<HTMLDivElement>(null)
  const coach = trainers[picked] ?? trainers[0]!

  const prev = () => {
    setDir(-1)
    setPicked((i) => (i === 0 ? trainers.length - 1 : i - 1))
  }
  const next = () => {
    setDir(1)
    setPicked((i) => (i === trainers.length - 1 ? 0 : i + 1))
  }

  useEffect(() => {
    const el = mobileStageRef.current
    if (!el) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { x: dir * 36, opacity: 0.45, scale: 0.97 },
        { x: 0, opacity: 1, scale: 1, duration: 0.32, ease: 'power3.out', clearProps: 'transform,opacity' },
      )
    }, el)
    return () => ctx.revert()
  }, [picked, dir])

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
    const delta = endX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) < 32) return
    if (delta < 0) next()
    else prev()
  }

  const leftIndex = (picked - 1 + trainers.length) % trainers.length
  const rightIndex = (picked + 1) % trainers.length
  const mobileNeighbors = [leftIndex, picked, rightIndex]

  return (
    <>
      <Reveal className="mt-3 lg:mt-10">
        {/* Mobile Swipeable GSAP Carousel */}
        <div className="touch-pan-y md:hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="relative flex items-end justify-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous trainer"
              className="mb-20 grid size-9 shrink-0 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-ink text-paper active:scale-95"
            >
              <ChevronLeft aria-hidden="true" size={18} />
            </button>

            <div ref={mobileStageRef} className="grid flex-1 grid-cols-[1fr_1.65fr_1fr] items-end gap-1">
              {mobileNeighbors.map((idx, pos) => {
                const t = trainers[idx]!
                const isCenter = pos === 1
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={isCenter}
                    aria-label={`${t.first} ${t.last}, ${t.focus}`}
                    onClick={() => {
                      if (idx === picked) return
                      setDir(pos === 2 ? 1 : -1)
                      setPicked(idx)
                    }}
                    className="flex cursor-pointer flex-col items-center text-center"
                  >
                    <div
                      className={`relative flex w-full items-end justify-center overflow-hidden ${
                        isCenter ? 'h-[300px]' : 'h-[195px] opacity-70'
                      }`}
                    >
                      <img
                        src={t.cutout}
                        alt={`${t.first} ${t.last}`}
                        loading="lazy"
                        className="h-full w-auto max-w-none object-contain object-bottom"
                      />
                    </div>
                    <span
                      className={`type-label mt-1.5 leading-tight ${
                        isCenter ? 'text-base text-ink underline decoration-2 underline-offset-4' : 'text-xs text-ink/75'
                      }`}
                    >
                      {t.first}
                    </span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={next}
              aria-label="Next trainer"
              className="mb-20 grid size-9 shrink-0 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-ink text-paper active:scale-95"
            >
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] font-semibold text-ink/70">Swipe left or right to switch coaches</p>
        </div>

        {/* Desktop Lineup */}
        <div className="hidden md:block">
          <div className="mb-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous trainer"
              className="grid size-10 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-paper text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              <ChevronLeft aria-hidden="true" size={18} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next trainer"
              className="grid size-10 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-paper text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </div>

          <div role="group" aria-label="Choose a coach" className="grid grid-cols-5 items-end gap-2 pt-6">
            {trainers.map((t, i) => {
              const on = i === picked
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${t.first} ${t.last}, ${t.focus}`}
                  onClick={() => setPicked(i)}
                  className="group/coach flex min-w-0 cursor-pointer flex-col text-center"
                >
                  <span className="relative flex h-[280px] w-full items-end justify-center overflow-visible lg:h-[340px]">
                    <img
                      src={t.cutout}
                      alt={`Placeholder portrait of ${t.first} ${t.last}`}
                      loading="lazy"
                      className={`h-full w-auto max-w-none origin-bottom object-contain object-bottom transition-[transform,opacity] duration-200 ease-run ${
                        on
                          ? 'z-10 scale-[1.16] opacity-100 drop-shadow-[0_14px_24px_rgba(0,0,0,0.22)]'
                          : 'scale-[0.9] opacity-65 group-hover/coach:scale-95 group-hover/coach:opacity-95'
                      }`}
                    />
                  </span>
                  <span className="relative flex w-full flex-col items-center border-t-2 border-fg pt-4 pb-1">
                    <span
                      aria-hidden="true"
                      className={`slant absolute inset-x-4 top-0 h-2.5 origin-left bg-ink transition-opacity duration-150 ease-run ${on ? 'opacity-100' : 'opacity-0 group-hover/coach:opacity-40'}`}
                    />
                    <span className="type-label mt-1 text-xl leading-tight">{t.first}</span>
                    <span className="mt-1 hidden px-2 leading-snug lg:block">{t.focus}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </Reveal>

      <div aria-live="polite" className="mt-4 md:mt-12">
        {/* Mobile Trainer Profile Card */}
        <motion.div
          key={`mobile-${coach.id}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="relative isolate -mx-5 flex min-h-[540px] flex-col justify-between overflow-hidden bg-flame px-4 pt-5 pb-6 text-ink sm:mx-0 sm:rounded-[3px] md:hidden"
        >
          <img
            src="/images/trainer-backdrop.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            draggable={false}
            className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="type-display pointer-events-none absolute inset-x-0 top-[110px] -z-10 select-none text-center text-[4.75rem] leading-[0.84] text-transparent"
            style={{ WebkitTextStroke: '1.5px rgba(255, 255, 255, 0.5)' }}
          >
            <div>{coach.first}</div>
            <div>{coach.last}</div>
          </div>
          <img
            src={coach.cutout}
            alt={`${coach.first} ${coach.last}`}
            className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-[415px] w-auto max-w-none -translate-x-[52%] object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.28)]"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink">
              <Star aria-hidden="true" size={12} className="fill-ink text-ink" />
              <span>Elite Trainer</span>
            </div>
            <h3 className="type-display mt-1 whitespace-nowrap text-[1.75rem] leading-none text-ink sm:text-[2.15rem]">
              {coach.first} {coach.last}
            </h3>
            <p className="type-label mt-1 text-sm text-ink/90">{coach.focus}</p>
          </div>

          <div className="relative z-20 mt-auto grid grid-cols-2 gap-3 px-1">
            <button
              type="button"
              onClick={() => navigate(routes.join)}
              className="slant flex min-h-11 cursor-pointer items-center justify-center rounded-[2px] bg-ink px-3 py-2.5 text-xs font-bold italic text-paper shadow-lg transition-transform active:scale-95"
            >
              <span className="flex skew-x-[18deg] items-center gap-1.5 truncate">
                <Dumbbell aria-hidden="true" size={14} className="shrink-0" />
                <span className="truncate">Train with {coach.first}</span>
              </span>
            </button>

            <a
              href={routes.classes}
              onClick={(e) => {
                e.preventDefault()
                navigate(routes.classes)
              }}
              className="slant flex min-h-11 items-center justify-center rounded-[2px] border-2 border-paper bg-flame/90 px-3 py-2.5 text-xs font-bold italic text-paper shadow-lg transition-transform active:scale-95"
            >
              <span className="skew-x-[18deg]">See Classes</span>
            </a>
          </div>
        </motion.div>

        {/* Desktop Trainer Profile */}
        <div className="hidden md:block">
          <motion.div
            key={`desktop-${coach.id}`}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-16"
          >
            <div>
              <h3 className="type-display text-[clamp(2.25rem,6vw,5rem)]">
                {coach.first}
                <br />
                {coach.last}
              </h3>
              <p className="type-label mt-4 text-xl">{coach.focus}</p>
            </div>
            <div className="md:min-h-72">
              <p className="max-w-[48ch] text-lg lg:text-xl">{coach.intro}</p>
              <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 sm:gap-8">
                <div>
                  <dt className="text-soft">Good for</dt>
                  <dd className="font-semibold">{coach.goodFor}</dd>
                </div>
                <div>
                  <dt className="text-soft">Leads</dt>
                  <dd className="font-semibold">{coach.leads}</dd>
                </div>
              </dl>
              <BrandButton
                size="lg"
                className="mt-8 ml-2.5"
                onClick={() => navigate(routes.join)}
              >
                Train with {coach.first}
              </BrandButton>
            </div>
          </motion.div>
          <p className="mt-10 text-soft">Placeholder coaches. Names, photos and bios are demo content.</p>
        </div>
      </div>
    </>
  )
}
