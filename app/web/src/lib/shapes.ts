import type { Point } from './layout'

const TOO_CLOSE = 4
const EASE = 6

export function simplified(points: Point[]): Point[] {
  return points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) >= TOO_CLOSE)
}

export function pathOf(points: Point[], curved: boolean): string {
  const [first, ...rest] = points
  if (!curved || points.length < 3) return [`M${first[0]} ${first[1]}`, ...rest.map(p => `L${p[0]} ${p[1]}`)].join(' ')
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]
  return [`M${first[0]} ${first[1]}`, ...rest.map((end, i) => {
    const [before, start, after] = [at(i - 1), at(i), at(i + 2)]
    const c1 = [start[0] + (end[0] - before[0]) / EASE, start[1] + (end[1] - before[1]) / EASE]
    const c2 = [end[0] - (after[0] - start[0]) / EASE, end[1] - (after[1] - start[1]) / EASE]
    return `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${end[0]} ${end[1]}`
  })].join(' ')
}

interface Place { x: number; y: number }

const same = (a: Place, b: Place) => a.x === b.x && a.y === b.y
const limited = (shift: number, values: number[]) => Math.min(1 - Math.max(...values), Math.max(-Math.min(...values), shift))

export function reshaped(points: Place[], index: number | null, by: Place): Place[] {
  const moves = (p: Place, i: number) => index === null || i === index || (points.length > 2 && same(points[0], points.at(-1)!) && same(p, points[index]))
  const moving = points.filter(moves)
  const x = limited(by.x, moving.map(p => p.x)), y = limited(by.y, moving.map(p => p.y))
  return points.map((p, i) => (moves(p, i) ? { x: p.x + x, y: p.y + y } : p))
}

export function midpoint(points: Point[]): Point {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]))
  let left = lengths.reduce((sum, length) => sum + length, 0) / 2
  for (const [i, length] of lengths.entries()) {
    if (left <= length) {
      const share = length ? left / length : 0
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * share, points[i][1] + (points[i + 1][1] - points[i][1]) * share]
    }
    left -= length
  }
  return points[0]
}

export function parseQuantity(text: string): { quantity: number | null; unit: string } {
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/)
  return match ? { quantity: Number(match[1].replace(',', '.')), unit: match[2] } : { quantity: null, unit: text.trim() }
}

export const formatQuantity = (row: { quantity?: number | null; unit: string }) => [row.quantity, row.unit].filter(v => v != null && v !== '').join(' ')

export const parseCm = (text: string): number | null => {
  const value = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : null
}
