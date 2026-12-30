'use client'

import React from 'react'
import { motion } from 'framer-motion'

/** How hard the session gets, start to finish. The hardest stretches take the strong colour. */
export function Effort({ effort, feel }: { effort: number[]; feel: string }) {
  const hard = Math.max(...effort) * 0.85
  return (
    <figure>
      <motion.div
        aria-hidden="true"
        initial="off"
        whileInView="on"
        viewport={{ once: true, amount: 0.4 }}
        transition={{ staggerChildren: 0.02 }}
        className="flex h-28 items-end gap-1 border-b-2 border-fg pl-3 lg:h-32 lg:gap-1.5"
      >
        {effort.map((value, i) => (
          <motion.span
            key={i}
            variants={{ off: { opacity: 0, y: 12 }, on: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="flex-1"
            style={{ height: `${value}%` }}
          >
            <span className={`block h-full origin-bottom -skew-x-[12deg] ${value >= hard ? 'bg-mark' : 'bg-fg/35'}`} />
          </motion.span>
        ))}
      </motion.div>
      <figcaption className="mt-2 text-soft">Effort, start to finish: {feel.charAt(0).toLowerCase() + feel.slice(1)}.</figcaption>
    </figure>
  )
}
