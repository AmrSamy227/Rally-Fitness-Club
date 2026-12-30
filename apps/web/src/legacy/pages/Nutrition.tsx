'use client'

import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

import { nutritionCoaches, nutritionPrograms } from '../shared/data/nutrition'
import { Button } from '../shared/kit/Button'
import { useJoin } from '../shared/kit/join'
import { Reveal } from '../shared/kit/Reveal'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { links } from '../shared/site/links'
import { Page } from '../shared/site/Page'
import { SmartMealPlanner } from './components/SmartMealPlanner'

type Props = { onNavigate?: (href: string) => void }

export default function Nutrition({ onNavigate }: Props) {
  const { joinWith } = useJoin()
  const [picked, setPicked] = useState(1) // Start with Yahya centered between Hana & Mariam
  const [openProgram, setOpenProgram] = useState<string | null>(nutritionPrograms[0].id)
  const [dir, setDir] = useState<1 | -1>(1)
  const touchStartX = useRef<number | null>(null)
  const mobileStageRef = useRef<HTMLDivElement>(null)
  const activeCoach = nutritionCoaches[picked]

  const prev = () => {
    setDir(-1)
    setPicked((i) => (i === 0 ? nutritionCoaches.length - 1 : i - 1))
  }
  const next = () => {
    setDir(1)
    setPicked((i) => (i === nutritionCoaches.length - 1 ? 0 : i + 1))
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

  const leftIndex = (picked - 1 + nutritionCoaches.length) % nutritionCoaches.length
  const rightIndex = (picked + 1) % nutritionCoaches.length
  const mobileOrder = [leftIndex, picked, rightIndex]

  return (
    <Page page="nutrition" onNavigate={onNavigate}>
      <Section id="nutrition" tone="ink" edge="flame" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="nutrition"
          title={
            <>
              Nutrition &amp; <span className="type-outline">wellness</span>
            </>
          }
          intro="Specialized nutrition coaches, structured programs, and a free Smart Meal Planner to help you fuel every session."
          action={
            <Button href="#meal-planner" variant="flame" size="lg">
              Try Smart Meal Planner
            </Button>
          }
        />

        <div className="mt-10 grid gap-3 md:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-5">
          {nutritionPrograms.map((program, i) => {
            const expanded = openProgram === program.id
            return (
              <Reveal
                key={program.id}
                order={i % 3}
                className="tone-paper rounded-[3px] border-2 border-fg bg-paper"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenProgram((curr) => (curr === program.id ? null : program.id))}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left"
                >
                  <div>
                    <span className="type-label text-xs uppercase text-soft">{program.subtitle}</span>
                    <h2 className="type-display mt-1 text-2xl sm:text-3xl">{program.title}</h2>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    size={22}
                    className={`shrink-0 transition-transform duration-200 ease-run ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>

                {expanded && (
                  <div className="border-t border-line px-5 pt-4 pb-5">
                    <p className="text-sm text-soft">{program.summary}</p>
                    <ul className="mt-4 grid gap-1.5 border-t border-line pt-3 text-sm font-semibold">
                      {program.focusPoints.map((pt) => (
                        <li key={pt}>• {pt}</li>
                      ))}
                    </ul>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                      <span className="text-xs text-soft">{program.idealFor}</span>
                      <Button
                        variant="ink"
                        onClick={() => joinWith({ about: `Nutrition Program: ${program.title}` })}
                        className="shrink-0"
                      >
                        Request
                      </Button>
                    </div>
                  </div>
                )}
              </Reveal>
            )
          })}
        </div>
      </Section>

      {/* Nutrition Coaches — Open Lineup + Interactive Spotlight (matching Trainers section) */}
      <Section id="nutrition-coaches" tone="flame" edge="paper">
        <SectionHeading
          sectionId="nutrition-coaches"
          title={
            <>
              Nutrition <span className="type-outline">coaches</span>
            </>
          }
          intro="Certified specialists who build realistic plans around your training, schedule, and food preferences. Pick a coach to meet them."
        />

        <Reveal className="mt-3 lg:mt-10">
          {/* Mobile Swipeable GSAP Carousel */}
          <div className="md:hidden touch-pan-y" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div className="relative flex items-end justify-center gap-1.5">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous nutrition coach"
                className="mb-20 grid size-9 shrink-0 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-ink text-paper active:scale-95"
              >
                <ChevronLeft aria-hidden="true" size={18} />
              </button>

              <div ref={mobileStageRef} className="grid flex-1 grid-cols-[1fr_1.65fr_1fr] items-end gap-1">
                {mobileOrder.map((idx, pos) => {
                  const c = nutritionCoaches[idx]
                  const isCenter = pos === 1
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={isCenter}
                      aria-label={`${c.name}, ${c.role}`}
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
                          src={c.image}
                          alt={c.alt}
                          loading="lazy"
                          className="h-full w-auto max-w-none object-contain object-bottom"
                        />
                      </div>
                      <span
                        className={`type-label mt-1.5 leading-tight ${
                          isCenter ? 'text-base text-ink underline decoration-2 underline-offset-4' : 'text-xs text-ink/75'
                        }`}
                      >
                        {c.name.split(' ')[0]}
                      </span>
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={next}
                aria-label="Next nutrition coach"
                className="mb-14 grid size-10 shrink-0 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-ink text-paper active:scale-95"
              >
                <ChevronRight aria-hidden="true" size={20} />
              </button>
            </div>
          </div>

          {/* Desktop Open Lineup */}
          <div className="hidden md:block">
            <div className="mb-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous nutrition coach"
                className="grid size-10 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-paper text-ink transition-colors hover:bg-ink hover:text-paper"
              >
                <ChevronLeft aria-hidden="true" size={18} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next nutrition coach"
                className="grid size-10 cursor-pointer place-items-center rounded-[3px] border-2 border-ink bg-paper text-ink transition-colors hover:bg-ink hover:text-paper"
              >
                <ChevronRight aria-hidden="true" size={18} />
              </button>
            </div>

            <div role="group" aria-label="Choose a nutrition coach" className="grid grid-cols-3 items-end gap-4 pt-6">
              {nutritionCoaches.map((c, i) => {
                const on = i === picked
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${c.name}, ${c.role}`}
                    onClick={() => setPicked(i)}
                    className="group/coach flex min-w-0 cursor-pointer flex-col text-center"
                  >
                    <span className="relative flex h-[290px] w-full items-end justify-center overflow-visible lg:h-[350px]">
                      <img
                        src={c.image}
                        alt={c.alt}
                        loading="lazy"
                        className={`h-full w-auto max-w-none origin-bottom object-contain object-bottom transition-[transform,opacity] duration-200 ease-run ${
                          on
                            ? 'z-10 scale-[1.15] opacity-100 drop-shadow-[0_14px_24px_rgba(0,0,0,0.22)]'
                            : 'scale-[0.9] opacity-65 group-hover/coach:scale-95 group-hover/coach:opacity-95'
                        }`}
                      />
                    </span>
                    <span className="relative flex w-full flex-col items-center border-t-2 border-fg pt-4 pb-1">
                      <span
                        aria-hidden="true"
                        className={`slant absolute inset-x-8 top-0 h-2.5 origin-left bg-ink transition-opacity duration-150 ease-run ${
                          on ? 'opacity-100' : 'opacity-0 group-hover/coach:opacity-40'
                        }`}
                      />
                      <span className="type-label mt-1 text-xl leading-tight">{c.name}</span>
                      <span className="mt-1 hidden px-2 text-sm leading-snug lg:block">{c.role}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </Reveal>

        {/* Active Coach Spotlight Profile */}
        <div aria-live="polite" className="mt-8 md:mt-12">
          <motion.div
            key={activeCoach.id}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-16"
          >
            <div>
              <h3 className="type-display text-[clamp(2.25rem,6vw,4.5rem)]">
                {activeCoach.name.split(' ')[0]}
                <br />
                {activeCoach.name.split(' ').slice(1).join(' ')}
              </h3>
              <p className="type-label mt-4 text-xl">{activeCoach.specialty}</p>
            </div>

            <div>
              <p className="max-w-[48ch] text-lg lg:text-xl">{activeCoach.experience}</p>
              <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 sm:gap-8">
                <div>
                  <dt className="text-soft">Credentials (Demo)</dt>
                  <dd className="font-semibold">{activeCoach.credentials.join(' · ')}</dd>
                </div>
                <div>
                  <dt className="text-soft">Plan Focus</dt>
                  <dd className="font-semibold">{activeCoach.planTypes.join(', ')}</dd>
                </div>
              </dl>

              <div className="mt-8 flex flex-wrap items-center gap-4 px-2">
                <Button
                  size="lg"
                  variant="ink"
                  onClick={() => joinWith({ about: `Nutrition Consultation with ${activeCoach.name}` })}
                >
                  Book with {activeCoach.name.split(' ')[0]}
                </Button>
                <Button href={links.shopNutrition} size="lg" variant="line">
                  Shop Nutrition
                </Button>
              </div>
            </div>
          </motion.div>

          <p className="mt-10 text-sm text-soft">
            Placeholder nutrition coaches &amp; credentials. Verified client reviews will appear after real
            consultations with member consent.
          </p>
        </div>
      </Section>

      <SmartMealPlanner />
    </Page>
  )
}
