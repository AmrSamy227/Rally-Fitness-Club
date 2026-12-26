import React from 'react'
import { motion } from 'framer-motion'
import { Dumbbell, Star } from 'lucide-react'

import trainerBackdrop from '../../Public/images/trainer-backdrop.jpg'
import type { Trainer } from '../../shared/data/trainers'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'

export function TrainerProfile({ coach }: { coach: Trainer }) {
  const { joinWith } = useJoin()

  return (
    <div aria-live="polite" className="mt-4 md:mt-12">
      {/* =========================================
          Mobile Trainer Profile (single isolate context so mix-blend-multiply blends into orange)
         ========================================= */}
      <motion.div
        key={`mobile-${coach.id}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
        className="relative isolate -mx-5 flex min-h-[540px] flex-col justify-between overflow-hidden bg-flame px-4 pt-5 pb-6 text-ink sm:mx-0 sm:rounded-[3px] md:hidden"
      >
        {/* 1. Orange slanted backdrop */}
        <img
          src={trainerBackdrop}
          alt=""
          aria-hidden="true"
          loading="lazy"
          draggable={false}
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover"
        />

        {/* 2. Ghost outlined name behind portrait */}
        <div
          aria-hidden="true"
          className="type-display pointer-events-none absolute inset-x-0 top-[110px] -z-10 select-none text-center text-[4.75rem] leading-[0.84] text-transparent"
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
          alt={`${coach.first} ${coach.last}`}
          className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-[415px] w-auto max-w-none -translate-x-[52%] object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.28)]"
        />

        {/* 4. Top header */}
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

        {/* 5. Skewed dual CTAs */}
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
            href="#classes"
            className="slant flex min-h-11 items-center justify-center rounded-[2px] border-2 border-paper bg-flame/90 px-3 py-2.5 text-xs font-bold italic text-paper shadow-lg transition-transform active:scale-95"
          >
            <span className="skew-x-[18deg]">See Classes</span>
          </a>
        </div>
      </motion.div>

      {/* =========================================
          Desktop Trainer Profile (preserved)
         ========================================= */}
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
            <Button
              size="lg"
              className="mt-8 ml-2.5"
              onClick={() => joinWith({ about: `Training with ${coach.first}` })}
            >
              Train with {coach.first}
            </Button>
          </div>
        </motion.div>
        <p className="mt-10 text-soft">Placeholder coaches. Names, photos and bios are demo content.</p>
      </div>
    </div>
  )
}
