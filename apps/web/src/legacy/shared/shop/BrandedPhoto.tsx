'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { twMerge } from 'tailwind-merge'

import { baseline, bendFor, logoPath, patchPath, UNIT } from './logo'
import type { ColourId, LogoMark, Mark, Shot, TextMark } from './types'

type Props = {
  shot: Shot
  /** Fills in `{flavour}` on the pack. */
  flavour?: string
  /** cover: fills the frame. contain: shows the whole photo. */
  fit?: 'cover' | 'contain'
  eager?: boolean
  /** Sizes and shapes the frame. */
  className?: string
}

/**
 * A blank product photo with the real wordmark laid into it. The branding takes its light
 * from the photo underneath, so folds, weave and shadow run through the letters.
 */
export function BrandedPhoto({ shot, flavour, fit = 'cover', eager, className }: Props) {
  const img = useRef<HTMLImageElement>(null)
  // Height for a width of 1000. Known once the photo is in, so no logo ever shows without its product.
  const [height, setHeight] = useState(0)
  const measure = () => {
    const el = img.current
    if (el?.complete && el.naturalWidth) setHeight((1000 * el.naturalHeight) / el.naturalWidth)
  }
  useEffect(() => {
    setHeight(0)
    measure()
  }, [shot.src])

  const { zoom } = shot
  return (
    <div className={twMerge('relative aspect-[4/5] overflow-hidden', className)}>
      <div
        className="absolute inset-0"
        style={zoom && { transform: `scale(${zoom.scale})`, transformOrigin: `${zoom.x}% ${zoom.y}%` }}
      >
        <img
          ref={img}
          src={shot.src}
          alt={shot.alt}
          loading={eager ? 'eager' : 'lazy'}
          draggable={false}
          onLoad={measure}
          className={`absolute inset-0 h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
        />
        {height > 0 && (
          <svg
            aria-hidden="true"
            viewBox={`0 0 1000 ${height}`}
            preserveAspectRatio={`xMidYMid ${fit === 'cover' ? 'slice' : 'meet'}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {shot.marks.map((mark, i) => (
              <Branding key={i} mark={mark} shot={shot} height={height} flavour={flavour} />
            ))}
          </svg>
        )}
      </div>
    </div>
  )
}

type BrandingProps = { mark: Mark; shot: Shot; height: number; flavour?: string }

function Branding({ mark, shot, height, flavour }: BrandingProps) {
  const x = mark.x * UNIT
  const y = (mark.y * height) / 100
  const turn = `translate(${x} ${y}) rotate(${mark.rotate ?? 0}) skewX(${mark.skewX ?? 0}) skewY(${mark.skewY ?? 0}) translate(${-x} ${-y})`
  const bend = bendFor(shot.wrap, mark.sag)
  const paint = { photo: shot.src, height, on: mark.on }

  if ('text' in mark) {
    const text = mark.text.replace('{flavour}', flavour ?? '')
    const size = mark.size * UNIT
    // Wide capitals run to about 0.9 of their size each.
    const reach = Math.max(size * text.length * 0.9, size * 2)
    const line = baseline(x, y + size * 0.36, reach, bend, mark.align ?? 'middle')
    return (
      <Inlay {...paint} colour={mark.colour} box={around(x, y, reach + size)}>
        <g transform={turn}>
          <Words text={text} line={line} mark={mark} size={size} />
        </g>
      </Inlay>
    )
  }

  const width = mark.width * UNIT
  const logo = logoPath(x, y, width, bend)
  return <Logo mark={mark} logo={logo} turn={turn} width={width} paint={paint} patch={(grow) => patchPath(x, y, width, bend, grow)} box={around(x, y, width)} />
}

type LogoProps = {
  mark: LogoMark
  logo: string
  turn: string
  width: number
  paint: { photo: string; height: number; on: Mark['on'] }
  patch: (grow?: number) => string
  box: Box
}

function Logo({ mark, logo, turn, width, paint, patch, box }: LogoProps) {
  const thread = useId()
  const fine = width / 1000
  const letters = <path d={logo} transform={turn} />
  const inlay = { ...paint, box, colour: mark.colour }

  if (mark.finish === 'deboss') {
    return (
      <>
        <path d={logo} transform={`translate(0 ${4 * fine}) ${turn}`} fill="#fff" opacity={mark.on === 'dark' ? 0.2 : 0.5} />
        <path d={logo} transform={turn} fill="#171717" opacity={mark.on === 'dark' ? 0.7 : 0.32} />
      </>
    )
  }

  if (mark.finish === 'engraving') {
    return (
      <>
        <path d={logo} transform={`translate(0 ${3.5 * fine}) ${turn}`} fill="#fff" opacity={0.3} />
        <Inlay {...inlay} shape={letters}>
          <path d={logo} transform={`translate(0 ${3 * fine}) ${turn}`} fill="none" stroke="#171717" strokeWidth={5 * fine} opacity={0.45} />
        </Inlay>
      </>
    )
  }

  if (mark.finish === 'embroidery') {
    const step = Math.max(2.4, width * 0.011)
    return (
      <>
        <path d={logo} transform={`translate(${3 * fine} ${9 * fine}) ${turn}`} fill="#171717" stroke="#171717" strokeWidth={6 * fine} opacity={0.35} />
        <Inlay {...inlay} shape={letters}>
          <defs>
            <pattern id={thread} width={step} height={step} patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
              <rect width={step} height={step * 0.4} fill="#171717" opacity={0.22} />
              <rect y={step * 0.55} width={step} height={step * 0.3} fill="#fff" opacity={0.3} />
            </pattern>
          </defs>
          <rect {...box} fill={`url(#${thread})`} />
          <path d={logo} transform={turn} fill="none" stroke="#171717" strokeWidth={7 * fine} opacity={0.28} />
        </Inlay>
      </>
    )
  }

  if (mark.finish === 'patch') {
    const back = patch()
    return (
      <>
        <path d={back} transform={`translate(${5 * fine} ${14 * fine}) ${turn}`} fill="#171717" opacity={0.35} />
        <Inlay {...inlay} colour={mark.patch ?? 'ink'} shape={<path d={back} transform={turn} />}>
          <path d={back} transform={turn} fill="none" stroke="#fff" strokeWidth={8 * fine} opacity={0.22} />
          <path d={patch(-22 * fine)} transform={turn} fill="none" stroke={HEX[mark.colour]} strokeWidth={4 * fine} strokeDasharray={`${14 * fine} ${9 * fine}`} opacity={0.7} />
        </Inlay>
        <path d={logo} transform={`translate(${2 * fine} ${7 * fine}) ${turn}`} fill="#171717" opacity={0.45} />
        <Inlay {...inlay} shape={letters} />
      </>
    )
  }

  return <Inlay {...inlay} shape={letters} />
}

function Words({ text, line, mark, size }: { text: string; line: string; mark: TextMark; size: number }) {
  const path = useId()
  const start = mark.align === 'start'
  const type = mark.type ?? 'label'
  return (
    <>
      <path id={path} d={line} fill="none" />
      <text
        fontSize={size}
        textAnchor={start ? 'start' : 'middle'}
        className={type === 'plain' ? 'font-sans font-semibold' : 'type-label'}
        style={type === 'display' ? { fontWeight: 900, fontStretch: '125%', textTransform: 'uppercase' } : undefined}
      >
        <textPath href={`#${path}`} startOffset={start ? '0%' : '50%'}>
          {text}
        </textPath>
      </text>
    </>
  )
}

type InlayProps = {
  photo: string
  height: number
  on: Mark['on']
  colour: ColourId
  box: Box
  /** What to fill. Left out, the children are the shape. */
  shape?: React.ReactNode
  /** With a shape: extra detail, kept inside it. */
  children?: React.ReactNode
}

/** Fills a shape with a brand colour, then lights it with the photo it covers. */
function Inlay({ photo, height, on, colour, box, shape, children }: InlayProps) {
  const id = useId()
  const { gain, lift } = LIGHT[on]
  const grey = `${0.2126 * gain} ${0.7152 * gain} ${0.0722 * gain} 0 ${lift} `
  return (
    <g>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" {...box}>
        <g fill="#fff">{shape ?? children}</g>
      </mask>
      <filter id={`${id}f`} filterUnits="userSpaceOnUse" {...box} colorInterpolationFilters="sRGB">
        <feColorMatrix values={`${grey}${grey}${grey}0 0 0 1 0`} />
      </filter>
      <g mask={`url(#${id}m)`} style={{ isolation: 'isolate' }}>
        <rect {...box} fill={HEX[colour]} />
        {shape && children}
        <image
          href={photo}
          width={1000}
          height={height}
          preserveAspectRatio="none"
          filter={`url(#${id}f)`}
          style={{ mixBlendMode: 'multiply' }}
        />
      </g>
    </g>
  )
}

type Box = { x: number; y: number; width: number; height: number }

const around = (x: number, y: number, reach: number): Box => ({
  x: x - reach,
  y: y - reach,
  width: reach * 2,
  height: reach * 2,
})

const HEX: Record<ColourId, string> = { ink: '#171717', paper: '#ffffff', flame: '#ff6a2a' }

/** Brings each material's usual brightness up to just under white, keeping its folds and grain. */
const LIGHT = {
  dark: { gain: 2.4, lift: 0.57 },
  mid: { gain: 1.4, lift: 0.2 },
  light: { gain: 1.2, lift: -0.1 },
}
