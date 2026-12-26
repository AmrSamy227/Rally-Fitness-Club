import React, { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'

import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'

/** Picks up on the hero's black floor: four lines run into place as the visitor scrolls. */
export function About() {
  return (
    <Section id="about" tone="ink" edge="flame">
      <Reveal>
        <h2
          id="about-title"
          className="type-label max-w-[26ch] text-[clamp(1.5rem,2.8vw,2.5rem)] leading-[1.15] text-balance"
        >
          To rally is to regroup and go again. We built a club around it.
        </h2>
      </Reveal>
      <div className="mt-10 lg:mt-16">
        {LINES.map((line) => (
          <Lane key={line.title} {...line} />
        ))}
      </div>
    </Section>
  )
}

function Lane({ title, copy, indent, outline }: (typeof LINES)[number]) {
  const lane = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: lane, offset: ['start end', 'start 0.6'] })
  const x = useTransform(scrollYProgress, [0, 1], ['-50%', '0%'])

  return (
    <div ref={lane} className="relative border-b-2 border-line py-7 sm:py-9">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem] md:items-end md:gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <motion.h3
          style={still ? undefined : { x }}
          className={`type-display text-[clamp(1.75rem,9vw,4rem)] whitespace-nowrap md:text-[5.6vw] xl:text-[clamp(4.25rem,5.6vw,5.25rem)] ${indent} ${outline ? 'type-outline' : ''}`}
        >
          {title}
        </motion.h3>
        <p className="max-w-[44ch] text-lg text-soft">{copy}</p>
      </div>
      <motion.div
        aria-hidden="true"
        style={still ? undefined : { scaleX: scrollYProgress }}
        className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-mark"
      />
    </div>
  )
}

/** The indents step back line by line, so the block leans like the wordmark. */
const LINES = [
  {
    title: 'Show up.',
    copy: 'Fitness starts at the door. Come as you are, at the level you are.',
    indent: 'lg:pl-[7.5vw]',
    outline: false,
  },
  {
    title: 'Go further.',
    copy: 'Progress is personal. The only pace you measure against is your own last one.',
    indent: 'lg:pl-[5vw]',
    outline: false,
  },
  {
    title: 'Keep going.',
    copy: 'Motivation comes and goes. A coach who expects you helps on the days it goes.',
    indent: 'lg:pl-[2.5vw]',
    outline: false,
  },
  {
    title: 'Together.',
    copy: 'Train beside people who notice when you are missing, and cheer when you are back.',
    indent: '',
    outline: true,
  },
]
