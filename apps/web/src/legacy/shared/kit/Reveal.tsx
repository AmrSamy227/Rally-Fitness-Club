'use client'

import React from 'react'
import { motion } from 'framer-motion'

type Props = {
  children: React.ReactNode
  /** Position in a staggered group: 50ms apart, capped at 250ms. */
  order?: number
  className?: string
}

/** The page's one scroll reveal: runs in from the left, once. With reduced motion it only fades. */
export function Reveal({ children, order = 0, className }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -40 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: Math.min(order, 5) * 0.05 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
