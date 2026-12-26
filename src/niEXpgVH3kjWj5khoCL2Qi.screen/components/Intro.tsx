import React from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Dumbbell, Star } from 'lucide-react'

import trainerBackdrop from '../../Public/images/trainer-backdrop.jpg'
import type { Trainer } from '../../shared/data/trainers'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Container, Section } from '../../shared/kit/Section'
import { links } from '../../shared/site/links'

/** The coach, printed large on the orange, standing on the page's next block. */
export function Intro({ coach }: { coach: Trainer }) {
  const { joinWith } = useJoin()
  return (
    <Section id="profile" tone="flame" contained={false} className="pt-0 pb-0 lg:pt-6 lg:pb-0">
      {/* =========================================
          Mobile Trainer Profile (single isolate context so mix-blend-multiply blends into orange)
         ========================================= */}
      <motion.div
        key={`mobile-${coach.id}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
        className="relative isolate flex min-h-[calc(100svh-120px)] flex-col justify-between overflow-hidden bg-flame px-4 pt-4 pb-5 text-ink md:hidden"
      >
        {/* 1. Orange slanted backdrop */}
        <img
          src={trainerBackdrop}
          alt=""
          aria-hidden="true"
          loading="eager"
          draggable={false}
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"
        />

        {/* 2. Ghost outlined name behind portrait */}
        <div
          aria-hidden="true"
          className="type-display pointer-events-none absolute inset-x-0 top-[148px] -z-10 select-none text-center text-[5rem] leading-[0.84] text-transparent"
          style={{
            WebkitTextStroke: '1.5px rgba(255, 255, 255, 0.5)',
          }}
        >
          <div>{coach.first}</div>
          <div>{coach.last}</div>
        </div>

        {/* 3. Opaque PNG cutout anchored flush to bottom so ghost text stays cleanly behind */}
        <img
          src={coach.cutout}
          alt={`Placeholder portrait of ${coach.first} ${coach.last}`}
          className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-[440px] w-auto max-w-none -translate-x-[52%] object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.28)]"
        />

        {/* 4. Top navigation + Elite Trainer header */}
        <div className="relative z-10">
          <a
            href={links.trainers}
            className="type-label inline-flex min-h-10 items-center gap-2 text-sm text-ink underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden="true" size={16} strokeWidth={2.5} />
            All trainers
          </a>

          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink">
            <Star aria-hidden="true" size={12} className="fill-ink text-ink" />
            <span>Elite Trainer</span>
          </div>

          <h1
            id="profile-title-mobile"
            className="type-display mt-1 whitespace-nowrap text-[1.75rem] leading-none text-ink sm:text-[2.15rem]"
          >
            {coach.first} {coach.last}
          </h1>

          <p className="type-label mt-1 text-sm text-ink/90">{coach.focus}</p>
        </div>

        {/* 5. Bottom skewed dual CTAs */}
        <div className="relative z-20 mt-auto grid grid-cols-2 gap-3 px-1">
          <button
            type="button"
            onClick={() => joinWith({ about: `Training with ${coach.first}` })}
            className="slant flex min-h-11 cursor-pointer items-center justify-center rounded-[2px] bg-ink px-3 py-2.5 text-xs font-bold italic text-paper shadow-lg transition-transform active:scale-95"
          >
            <span className="flex skew-x-[18deg] items-center gap-1.5 truncate">
              <Dumbbell aria-hidden="true" size={14} className="shrink-0" />
              <span className="truncate">Train with {coach.first}</span>
            </span>
          </button>

          <a
            href="#week"
            className="slant flex min-h-11 items-center justify-center rounded-[2px] border-2 border-paper bg-flame/90 px-3 py-2.5 text-xs font-bold italic text-paper shadow-lg transition-transform active:scale-95"
          >
            <span className="skew-x-[18deg]">See Classes</span>
          </a>
        </div>
      </motion.div>

      {/* =========================================
          Desktop Trainer Profile (preserved)
         ========================================= */}
      <Container className="hidden gap-x-10 md:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="flex flex-col lg:pb-20">
          <a
            href={links.trainers}
            className="type-label inline-flex min-h-11 items-center gap-2 self-start underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden="true" size={18} strokeWidth={2.5} />
            All trainers
          </a>
          <div className="mt-8 lg:mt-auto lg:pt-12">
            <h1 id="profile-title" className="type-display text-[clamp(2.75rem,13vw,6rem)] lg:text-[clamp(5rem,8.4vw,7.75rem)]">
              {coach.first}
              <br />
              {coach.last}
            </h1>
            <p className="type-label mt-5 text-xl lg:text-2xl">{coach.focus}</p>
            <p className="mt-4 max-w-[48ch] text-lg lg:text-xl">{coach.intro}</p>
            <div className="mt-8 flex flex-wrap gap-5 px-2.5">
              <Button size="lg" onClick={() => joinWith({ about: `Training with ${coach.first}` })}>
                Train with {coach.first}
              </Button>
              <Button href="#week" size="lg" variant="line">
                See classes
              </Button>
            </div>
          </div>
        </div>

        <motion.div
          key={coach.id}
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="mt-4 min-w-0 lg:mt-0 lg:self-end"
        >
          {/* Multiply turns the white studio background into the section's orange. */}
          <div className="isolate flex h-[26rem] justify-center overflow-hidden bg-flame sm:h-[34rem] lg:h-auto">
            <img
              src={coach.photo}
              alt={`Placeholder portrait of ${coach.first} ${coach.last}`}
              width={928}
              height={1152}
              className="h-full w-auto max-w-none shrink-0 origin-bottom mix-blend-multiply brightness-110 contrast-125 lg:h-auto lg:w-[116%]"
              style={{ scale: String(Math.min(coach.zoom, 1.06)) }}
            />
          </div>
        </motion.div>
      </Container>
    </Section>
  )
}
