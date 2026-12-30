'use client'

import React, { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { twMerge } from 'tailwind-merge'

type Props = {
  src: string
  alt: string
  /** drift: slides against the scroll. dolly: moves forward into the room. still: does neither. */
  move?: 'drift' | 'dolly' | 'still'
  /** CSS object-position: the part that must survive a crop. */
  focus?: string
  /** Reprinted in black and orange, for pictures whose own colours are off-brand. */
  duotone?: boolean
  eager?: boolean
  /** Sizes and shapes the frame. */
  className?: string
}

export function Photo({ src, alt, move = 'drift', focus = '50% 50%', duotone, eager, className }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.3])
  const reduced = useReducedMotion()
  const motionStyle = reduced || move === 'still' ? {} : move === 'dolly' ? { scale } : { y }

  return (
    <div ref={frame} className={twMerge('relative overflow-hidden', duotone ? 'bg-flame' : 'bg-ink', className)}>
      <motion.img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        draggable={false}
        style={{ ...motionStyle, objectPosition: focus }}
        className={`absolute inset-x-0 w-full max-w-none object-cover ${move === 'drift' ? '-top-[8%] h-[116%]' : 'top-0 h-full'} ${duotone ? 'mix-blend-multiply brightness-125 contrast-125 grayscale' : ''}`}
      />
    </div>
  )
}
