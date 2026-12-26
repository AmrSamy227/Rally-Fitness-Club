import React from 'react'
import { motion } from 'framer-motion'

import heroDesktop from '../../Public/images/hero-desktop.jpg'
import heroMobile from '../../Public/images/hero-mobile.jpg'
import { Button } from '../../shared/kit/Button'
import { links } from '../../shared/site/links'

/**
 * Home hero: fits 100% above the fold on both mobile and desktop,
 * with white outlined middle word and compact side-by-side CTAs.
 */
export function Hero({ headline }: { headline: string }) {
  const words = headline.trim().split(/\s+/)
  const first = words[0] ?? 'Nobody'
  const middle = words.length > 2 ? words.slice(1, -1).join(' ') : ''
  const last = words.length > 1 ? words[words.length - 1] : ''

  return (
    <section
      id="hero"
      tabIndex={-1}
      className="relative flex min-h-svh flex-col justify-end overflow-hidden bg-ink outline-none lg:h-svh lg:min-h-[620px] lg:max-h-[900px]"
    >
      {/* Mobile portrait hero artwork */}
      <img
        src={heroMobile}
        alt="A runner at full sprint through the letters of the word Rally"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_26%] lg:hidden"
        loading="eager"
      />

      {/* Desktop wide hero artwork */}
      <img
        src={heroDesktop}
        alt="A runner at full sprint through the letters of the word Rally"
        width={2576}
        height={1449}
        className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-[50%_38%] lg:block"
        loading="eager"
      />

      {/* Bottom readability scrim so headline + buttons sit cleanly above the fold */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-[linear-gradient(to_top,#171717_20%,rgba(23,23,23,0.82)_55%,transparent)] lg:h-[42%] lg:bg-[linear-gradient(to_top,#171717_12%,rgba(23,23,23,0.72)_52%,transparent)]"
      />

      <div className="relative z-10 w-full">
        <motion.div
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto flex max-w-[1440px] flex-col gap-5 px-5 pt-16 pb-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-10 lg:pt-0 lg:pb-12"
        >
          <div className="min-w-0">
            <h1 className="type-display text-[2.45rem] leading-[0.94] sm:text-[3.25rem] lg:text-[clamp(2.5rem,3.8vw,4.25rem)]">
              <span className="sr-only">Rally Fitness Club. </span>
              <span>{first} </span>
              {middle && (
                <span
                  className="text-transparent"
                  style={{ WebkitTextStroke: '0.038em #ffffff' }}
                >
                  {middle}{' '}
                </span>
              )}
              <span>{last}</span>
            </h1>
            <p className="mt-3 max-w-[44ch] text-base text-soft sm:text-lg">
              Strength, endurance and classes, with coaches and people who keep you moving.
            </p>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-3.5 px-1 sm:gap-4">
            <Button
              href="#join"
              size="md"
              className="min-h-10 px-5 py-2.5 text-sm whitespace-nowrap sm:px-6 lg:min-h-11 lg:text-base"
            >
              Join Rally
            </Button>
            <Button
              href={links.classes}
              size="md"
              variant="line"
              className="min-h-10 px-5 py-2.5 text-sm whitespace-nowrap sm:px-6 lg:min-h-11 lg:text-base"
            >
              See classes
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
