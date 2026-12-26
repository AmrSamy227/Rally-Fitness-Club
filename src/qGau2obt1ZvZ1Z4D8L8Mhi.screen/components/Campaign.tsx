import React from 'react'
import { motion } from 'framer-motion'

import heroBackdrop from '../../Public/images/shop/hero-backdrop.jpg'
import heroSubjects from '../../Public/images/shop/hero-subjects.png'
import { Button } from '../../shared/kit/Button'
import { links } from '../../shared/site/links'

/** Full-viewport studio hero: balanced mobile stack above bottom bar, left-copy + bottom-right cutout on desktop. */
export function Campaign() {
  return (
    <section
      id="shop"
      tabIndex={-1}
      aria-labelledby="shop-title"
      className="tone-flame relative flex min-h-[calc(100svh-64px)] flex-col justify-between overflow-hidden bg-flame outline-none lg:min-h-[calc(100svh-128px)] lg:justify-center"
    >
      {/* Seamless studio orange backdrop */}
      <img
        src={heroBackdrop}
        alt=""
        aria-hidden="true"
        loading="eager"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-[116%] w-full object-cover object-top"
      />

      {/* Copy block: centered on mobile, left-aligned on desktop */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-8 pb-4 text-center sm:px-8 lg:px-10 lg:py-16 lg:text-left">
        <motion.div
          initial={{ opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto max-w-xl lg:mx-0 lg:max-w-[46%]"
        >
          <h1
            id="shop-title"
            className="type-display text-[2.65rem] sm:text-[3.5rem] lg:text-[5rem] xl:text-[6rem]"
          >
            <span className="sr-only">Rally Shop. </span>
            <span className="block whitespace-nowrap">Train in it.</span>
            <span className="block whitespace-nowrap">Live in it.</span>
          </h1>

          <p className="mx-auto mt-3 max-w-[33ch] text-base font-medium text-soft sm:text-lg lg:mx-0 lg:mt-5 lg:max-w-[34ch] lg:text-xl">
            The official Rally collection, from the first set to the ride home.
          </p>

          <div className="mt-5 flex flex-nowrap items-center justify-center gap-3 px-1 sm:gap-5 lg:mt-7 lg:justify-start">
            <Button
              href="#new"
              variant="ink"
              size="md"
              className="whitespace-nowrap px-4 py-3 text-sm sm:px-6 lg:px-8 lg:py-4 lg:text-base"
            >
              See what is new
            </Button>
            <Button
              href={links.shopNutrition}
              variant="line"
              size="md"
              className="whitespace-nowrap px-4 py-3 text-sm sm:px-6 lg:px-8 lg:py-4 lg:text-base"
            >
              Rally Nutrition
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Athletes + gear cutout: full width on mobile sitting cleanly above bottom bar, bottom-right on desktop */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
        className="pointer-events-none relative z-0 mt-auto flex justify-center px-2 pb-[4.25rem] lg:absolute lg:inset-y-0 lg:right-3 lg:mt-0 lg:w-[60%] lg:items-end lg:justify-end lg:px-0 lg:pb-2 xl:w-[58%]"
      >
        <img
          src={heroSubjects}
          alt="Two Rally athletes surrounded by Rally gym bags, training equipment, and nutrition gear"
          loading="eager"
          draggable={false}
          className="h-auto w-full max-w-[540px] object-contain object-bottom lg:max-h-[92%] lg:w-auto lg:max-w-full"
        />
      </motion.div>
    </section>
  )
}
