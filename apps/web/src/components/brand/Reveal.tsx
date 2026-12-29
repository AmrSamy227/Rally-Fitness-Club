'use client'

import React from 'react'
import { motion } from 'framer-motion'

type Props = {
  id?: string
  children: React.ReactNode
  order?: number
  className?: string
}

/** The page's one scroll reveal: runs in from the left, once. */
export function Reveal({ id, children, order = 0, className }: Props) {
  return (
    <motion.div
      id={id}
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
