// Places callout labels around the front and back flats so that arrows never cross each other.
import type { Callout } from './types'

export const SHEET_W = 1040
export const SHEET_H = 735
export const FLAT_SCALE = 1.05
export const FRONT_ORIGIN: [number, number] = [150, 150]
export const BACK_ORIGIN: [number, number] = [632, 150]

const LINE = 15
const GAP = 16
const TOP = 132
const BOTTOM = 690

export interface Placed {
  callout: Callout
  lines: string[]
  /** Text anchor x and baseline of the first line. */
  x: number
  y: number
  anchor: 'start' | 'end'
  start: [number, number]
  tip: [number, number]
}

export function toSheet(c: Callout): [number, number] {
  const [ox, oy] = c.view === 'front' ? FRONT_ORIGIN : BACK_ORIGIN
  return [ox + FLAT_SCALE * c.target[0], oy + FLAT_SCALE * c.target[1]]
}

type Col = { x: number; anchor: 'start' | 'end'; startX: number }
// Left column: front details on the wearer's right. Middle column is shared: front details on the
// wearer's left point left, back details point right, so the two groups can never cross.
const LEFT: Col = { x: 186, anchor: 'end', startX: 194 }
const MID_FRONT: Col = { x: 538, anchor: 'start', startX: 530 }
const MID_BACK: Col = { x: 668, anchor: 'end', startX: 676 }

function colFor(c: Callout): { col: Col; group: 'left' | 'mid' } {
  if (c.view === 'back') return { col: MID_BACK, group: 'mid' }
  return c.target[0] < 200 ? { col: LEFT, group: 'left' } : { col: MID_FRONT, group: 'mid' }
}

function cross(a: Placed, b: Placed): boolean {
  const o = (p: number[], q: number[], r: number[]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  const [p1, p2, p3, p4] = [a.start, a.tip, b.start, b.tip]
  return o(p1, p2, p3) * o(p1, p2, p4) < 0 && o(p3, p4, p1) * o(p3, p4, p2) < 0
}

function stack(items: { c: Callout; col: Col; lines: string[]; tip: [number, number] }[]): Placed[] {
  items.sort((a, b) => a.tip[1] - b.tip[1])
  const ys: number[] = []
  let prevBottom = TOP - GAP
  for (const it of items) {
    const h = it.lines.length * LINE
    const y = Math.max(it.tip[1] - h / 2 + 4, prevBottom + GAP)
    ys.push(y)
    prevBottom = y + h - LINE
  }
  // Pull the stack back up if it runs off the bottom of the sheet.
  const overflow = prevBottom - BOTTOM
  if (overflow > 0) for (let i = ys.length - 1, push = overflow; i >= 0; i--) {
    ys[i] -= push
    if (i > 0) {
      const room = ys[i] - (ys[i - 1] + items[i - 1].lines.length * LINE - LINE + GAP)
      push = room < 0 ? -room : 0
    }
  }
  const placed: Placed[] = items.map((it, i) => ({
    callout: it.c, lines: it.lines, x: it.col.x, y: ys[i], anchor: it.col.anchor,
    start: [it.col.startX, ys[i] - 4], tip: it.tip,
  }))
  // Swap label slots of any pair that still crosses (only possible within one arrow direction).
  for (let pass = 0; pass < 4; pass++) {
    let swapped = false
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i], b = placed[j]
      if (a.anchor !== b.anchor || !cross(a, b)) continue
      if (a.lines.length !== b.lines.length) continue
      ;[a.tip, b.tip] = [b.tip, a.tip]
      ;[a.callout, b.callout] = [b.callout, a.callout]
      ;[a.lines, b.lines] = [b.lines, a.lines]
      swapped = true
    }
    if (!swapped) break
  }
  return placed
}

export function layoutCallouts(callouts: Callout[], upper: boolean): Placed[] {
  const groups: Record<'left' | 'mid', { c: Callout; col: Col; lines: string[]; tip: [number, number] }[]> = { left: [], mid: [] }
  for (const c of callouts) {
    const { col, group } = colFor(c)
    groups[group].push({ c, col, lines: upper ? c.text.map(t => t.toUpperCase()) : c.text, tip: toSheet(c) })
  }
  return [...stack(groups.left), ...stack(groups.mid)]
}

/** Points of a spiky barbed arrowhead plus the shaft end, tip exactly on the target. */
export function arrowGeometry(start: [number, number], tip: [number, number], strokePx: number) {
  const [x0, y0] = start, [x1, y1] = tip
  const L = Math.hypot(x1 - x0, y1 - y0) || 1
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux
  const k = Math.sqrt(strokePx / 1.2)
  const hl = 17 * k, hw = 3 * k, notch = 12 * k
  const bx = x1 - ux * hl, by = y1 - uy * hl, mx = x1 - ux * notch, my = y1 - uy * notch
  return {
    shaftEnd: [mx, my] as [number, number],
    head: `M${x1} ${y1} L${bx + nx * hw} ${by + ny * hw} L${mx} ${my} L${bx - nx * hw} ${by - ny * hw} Z`,
  }
}
