import { LETTERS } from '../kit/Wordmark'
import type { Shot } from './types'

/** Photo space is 1000 units wide, whatever the file's size. 1% of its width is 10 units. */
export const UNIT = 10

type Point = [number, number]
type Bend = (x: number, y: number) => Point

/** Wraps a point on a flat label round the shot's cylinder. Without one it stays put. */
export function bendFor(wrap: Shot['wrap'], sag?: number): Bend {
  if (!wrap) return (x, y) => [x, y]
  const middle = wrap.x * UNIT
  const radius = wrap.radius * UNIT
  const drop = (sag ?? wrap.sag) * UNIT
  return (x, y) => {
    const angle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, (x - middle) / radius))
    return [middle + radius * Math.sin(angle), y - drop * (1 - Math.cos(angle))]
  }
}

// The traced letters run from 58 to 2515 across and 384 to 792 down.
const LOGO = { x: 1286.5, y: 588, width: 2457, height: 408 }

/** The wordmark's own letters, centred on x, y at a width, following the bend. */
export function logoPath(x: number, y: number, width: number, bend: Bend) {
  const scale = width / LOGO.width
  return LETTERS.map((d) => reshape(d, (px, py) => bend(x + (px - LOGO.x) * scale, y + (py - LOGO.y) * scale))).join('')
}

/** A patch behind the wordmark, leaning at its 18 degrees. `grow` insets or outsets its edge. */
export function patchPath(x: number, y: number, width: number, bend: Bend, grow = 0) {
  const halfHeight = (width * LOGO.height) / LOGO.width / 2 + width * 0.07 + grow
  const halfWidth = width / 2 + width * 0.09 + grow
  const lean = halfHeight * Math.tan((18 * Math.PI) / 180)
  const [l, r, t, b] = [x - halfWidth, x + halfWidth, y - halfHeight, y + halfHeight]
  return reshape(`M${l + lean} ${t}L${r + lean} ${t}L${r - lean} ${b}L${l - lean} ${b}Z`, bend)
}

/** The line a row of type sits on. */
export function baseline(x: number, y: number, reach: number, bend: Bend, align: 'middle' | 'start') {
  const from = align === 'start' ? x : x - reach
  const steps = Array.from({ length: 25 }, (_, i) => bend(from + ((x + reach - from) * i) / 24, y))
  return `M${steps.map(round).join('L')}`
}

const round = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`

/** Redraws a path point by point. Straight edges are cut into short ones so they can curve. */
function reshape(d: string, move: Bend) {
  let at: Point = [0, 0]
  let start: Point = [0, 0]
  let out = ''
  const line = (to: Point) => {
    for (let i = 1; i <= 6; i++) {
      out += `L${round(move(at[0] + ((to[0] - at[0]) * i) / 6, at[1] + ((to[1] - at[1]) * i) / 6))}`
    }
    at = to
  }
  for (const [, command, rest] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number)
    if (command === 'M') {
      at = start = [n[0], n[1]]
      out += `M${round(move(...at))}`
      for (let i = 2; i < n.length; i += 2) line([n[i], n[i + 1]])
    } else if (command === 'L') {
      for (let i = 0; i < n.length; i += 2) line([n[i], n[i + 1]])
    } else if (command === 'H') n.forEach((x) => line([x, at[1]]))
    else if (command === 'V') n.forEach((y) => line([at[0], y]))
    else if (command === 'C') {
      for (let i = 0; i < n.length; i += 6) {
        out += `C${[0, 2, 4].map((j) => round(move(n[i + j], n[i + j + 1]))).join(' ')}`
        at = [n[i + 4], n[i + 5]]
      }
    } else {
      line(start)
      out += 'Z'
    }
  }
  return out
}
