'use client'

import React from 'react'
import { motion } from 'framer-motion'

export type Tone = 'ink' | 'paper' | 'flame'

const LANES = ['w-[24%]', 'w-[71%]', 'w-[46%]']
const FILL: Record<Tone, string> = { ink: 'bg-ink', paper: 'bg-paper', flame: 'bg-flame' }

/** Three lanes of the next section's colour, racing in from the left at the wordmark's 18° angle. */
export function SpeedEdge({ to }: { to: Tone }) {
  return (
    <motion.div
      aria-hidden="true"
      initial="off"
      whileInView="on"
      viewport={{ once: true }}
      transition={{ staggerChildren: 0.05 }}
      className="pointer-events-none absolute inset-x-0 -bottom-px overflow-hidden"
    >
      {LANES.map((width) => (
        <motion.div
          key={width}
          variants={{ off: { x: '-60%' }, on: { x: 0 } }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className={`-mt-px h-4 lg:h-6 ${width}`}
        >
          <div className={`slant -ml-8 h-full ${FILL[to]}`} />
        </motion.div>
      ))}
    </motion.div>
  )
}
