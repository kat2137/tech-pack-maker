export const SHEET_W = 1040
export const SHEET_H = 735

const GUTTER = 24
const GAP = 12
const CROSSING_PENALTY = 10_000
const PASSES = 8

export interface Rect { x: number; y: number; w: number; h: number }
export type Point = [number, number]
export interface Arrow { start: Point; tip: Point; target: number }
export type Figures = Partial<Record<string, Rect>>
export interface Aim { view: string; x: number; y: number }
export interface LabelInput { id: string; text: string; targets: Aim[] }
export interface LabelStyle { charWidth: number; lineHeight: number }
export interface Placed {
  id: string
  lines: string[]
  align: 'start' | 'middle' | 'end'
  box: Rect
  arrows: Arrow[]
}

interface Column { x: number; w: number; align: 'start' | 'end' | 'auto' }
interface Item { id: string; lines: string[]; width: number; height: number; column: number; tips: { tip: Point; target: number; side: 'left' | 'right' }[] }

export function wrap(text: string, limit: number): string[] {
  return text.split(/\s+/).filter(Boolean).reduce<string[]>((lines, word) => {
    const last = lines.at(-1)
    const joined = `${last} ${word}`
    return last !== undefined && joined.length <= limit ? [...lines.slice(0, -1), joined] : [...lines, word]
  }, [])
}

export function fitPair(area: Rect, maxWidth: number, aspects: Partial<Record<string, number>>, views: string[]): Figures {
  const known = views.filter(view => aspects[view])
  const height = Math.min(area.h, ...known.map(view => maxWidth / aspects[view]!))
  const columns = (area.w - views.length * maxWidth) / (views.length + 1)
  return Object.fromEntries(known.map(view => {
    const index = views.indexOf(view)
    const cell = area.x + columns + index * (maxWidth + columns)
    const w = height * aspects[view]!
    return [view, { x: cell + (maxWidth - w) / 2, y: area.y + (area.h - height) / 2, w, h: height }]
  }))
}

const TITLE_ROOM = 34
const ROW_GAP = 12
const LARGEST_CIRCLE = 260
const CIRCLE_SHARE = 0.44

export function detailGrid(area: Rect, count: number, perRow: number): { area: Rect; circles: Rect[] }[] {
  const rows = Math.ceil(count / perRow)
  const height = (area.h - (rows - 1) * ROW_GAP) / rows
  const size = Math.min(height - TITLE_ROOM, LARGEST_CIRCLE, (area.w * CIRCLE_SHARE) / perRow)
  return Array.from({ length: rows }, (_, r) => {
    const row: Rect = { x: area.x, y: area.y + r * (height + ROW_GAP), w: area.w, h: height }
    const inRow = Math.min(perRow, count - r * perRow)
    const space = (area.w - inRow * size) / (inRow + 1)
    return { area: row, circles: Array.from({ length: inRow }, (_, i) => ({ x: area.x + space + i * (size + space), y: row.y + (height - TITLE_ROOM - size) / 2, w: size, h: size })) }
  })
}

export function arrowsCross(a: Pick<Arrow, 'start' | 'tip'>, b: Pick<Arrow, 'start' | 'tip'>): boolean {
  const turn = (p: Point, q: Point, r: Point) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return turn(a.start, a.tip, b.start) * turn(a.start, a.tip, b.tip) < 0 && turn(b.start, b.tip, a.start) * turn(b.start, b.tip, a.tip) < 0
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

function columnsAround(figures: Figures, area: Rect): { columns: Column[]; split: number } {
  const [first, second = first] = (Object.values(figures) as Rect[]).sort((a, b) => a.x - b.x)
  const right = area.x + area.w
  const middle = first === second ? right : second.x
  return {
    split: first === second ? Infinity : (first.x + first.w + second.x) / 2,
    columns: [
      { x: area.x, w: first.x - GUTTER - area.x, align: 'end' },
      { x: first.x + first.w + GUTTER, w: middle - first.x - first.w - 2 * GUTTER, align: 'auto' },
      { x: second.x + second.w + GUTTER, w: right - second.x - second.w - GUTTER, align: 'start' },
    ],
  }
}

function columnFor(tips: Item['tips'], figures: Figures, targets: Aim[]): number {
  const sides = new Set(tips.map(t => t.side))
  if (sides.size > 1) return 1
  const across = mean(tips.map(t => targets[t.target].x))
  if (sides.has('left')) return across < 0.5 ? 0 : 1
  return across < 0.5 ? 1 : 2
}

function stacked(items: Item[], area: Rect): number[] {
  const total = items.reduce((sum, item) => sum + item.height, 0)
  const gap = items.length > 1 ? Math.min(GAP, (area.h - total) / (items.length - 1)) : 0
  const down = items.reduce<number[]>((tops, item, i) => {
    const wanted = mean(item.tips.map(t => t.tip[1])) - item.height / 2
    const earliest = i ? tops[i - 1] + items[i - 1].height + gap : area.y
    return [...tops, Math.max(wanted, earliest)]
  }, [])
  return items.reduceRight<number[]>((tops, item, i) => {
    const latest = (i === items.length - 1 ? area.y + area.h : tops[0] - gap) - item.height
    return [Math.min(down[i], latest), ...tops]
  }, [])
}

function position(items: Item[], column: Column, area: Rect): Placed[] {
  const tops = stacked(items, area)
  return items.map((item, i) => {
    const sides = new Set(item.tips.map(t => t.side))
    const align = column.align !== 'auto' ? column.align : sides.size > 1 ? 'middle' : sides.has('left') ? 'start' : 'end'
    const shift = { start: 0, middle: (column.w - item.width) / 2, end: column.w - item.width }[align]
    const box = { x: column.x + shift, y: tops[i], w: item.width, h: item.height }
    const middle = box.y + box.h / 2
    return {
      id: item.id, lines: item.lines, align, box,
      arrows: item.tips.map(({ tip, target }) => ({ tip, target, start: [tip[0] < box.x + box.w / 2 ? box.x - 5 : box.x + box.w + 5, middle] as Point })),
    }
  })
}

function cost(placed: Placed[]): number {
  const arrows = placed.flatMap(p => p.arrows.map(arrow => ({ ...arrow, id: p.id })))
  return arrows.reduce((sum, a, i) => {
    const crossings = arrows.slice(i + 1).filter(b => a.id !== b.id && arrowsCross(a, b)).length
    return sum + crossings * CROSSING_PENALTY + Math.hypot(a.tip[0] - a.start[0], a.tip[1] - a.start[1])
  }, 0)
}

function swapped<T>(items: T[], i: number, j: number): T[] {
  return items.map((item, k) => (k === i ? items[j] : k === j ? items[i] : item))
}

function untangled(groups: Item[][], columns: Column[], area: Rect): Placed[] {
  const arrange = (candidate: Item[][]) => candidate.flatMap((items, c) => position(items, columns[c], area))
  let best = groups
  let lowest = cost(arrange(best))
  for (let pass = 0; pass < PASSES; pass++) {
    const before = lowest
    for (let c = 0; c < best.length; c++) {
      for (let i = 0; i < best[c].length; i++) {
        for (let j = i + 1; j < best[c].length; j++) {
          const candidate = best.map((items, k) => (k === c ? swapped(items, i, j) : items))
          const price = cost(arrange(candidate))
          if (price < lowest - 0.01) [best, lowest] = [candidate, price]
        }
      }
    }
    if (lowest === before) break
  }
  return arrange(best)
}

function notesBelow(notes: LabelInput[], area: Rect, style: LabelStyle): Placed[] {
  const limit = Math.floor(area.w / style.charWidth)
  const blocks = notes.map(note => ({ note, lines: wrap(note.text, limit) }))
  const height = blocks.reduce((sum, block) => sum + block.lines.length * style.lineHeight, 0)
  return blocks.map(({ note, lines }, i) => {
    const above = blocks.slice(0, i).reduce((sum, block) => sum + block.lines.length * style.lineHeight, 0)
    const w = Math.max(0, ...lines.map(line => line.length)) * style.charWidth
    return { id: note.id, lines, align: 'middle', arrows: [], box: { x: area.x + (area.w - w) / 2, y: area.y + area.h - height + above, w, h: lines.length * style.lineHeight } }
  })
}

export function placeCallouts(labels: LabelInput[], figures: Figures, area: Rect, style: LabelStyle): Placed[] {
  const reachable = (label: LabelInput) => label.targets.some(target => figures[target.view])
  const notes = notesBelow(labels.filter(label => !reachable(label)), area, style)
  if (!Object.keys(figures).length) return notes
  const free = { ...area, h: area.h - notes.reduce((sum, note) => sum + note.box.h + 4, 0) }
  const { columns, split } = columnsAround(figures, area)
  const items = labels.filter(reachable).map((label): Item => {
    const tips = label.targets.flatMap((target, index) => {
      const figure = figures[target.view]
      if (!figure) return []
      const side = figure.x < split ? 'left' as const : 'right' as const
      return [{ target: index, side, tip: [figure.x + target.x * figure.w, figure.y + target.y * figure.h] as Point }]
    })
    const column = columnFor(tips, figures, label.targets)
    const lines = wrap(label.text || '…', Math.max(6, Math.floor(columns[column].w / style.charWidth)))
    return { id: label.id, lines, tips, column, width: Math.max(...lines.map(line => line.length)) * style.charWidth, height: lines.length * style.lineHeight }
  })
  const groups = columns.map((_, c) => items.filter(item => item.column === c).sort((a, b) => mean(a.tips.map(t => t.tip[1])) - mean(b.tips.map(t => t.tip[1]))))
  return [...untangled(groups, columns, free), ...notes]
}

export function arrowToBox([x, y]: Point, box: Rect): Point {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2
  const share = Math.max(Math.abs(x - cx) / (box.w / 2), Math.abs(y - cy) / (box.h / 2))
  return share <= 1 ? [cx, cy] : [cx + (x - cx) / share, cy + (y - cy) / share]
}

export function arrowGeometry(start: Point, tip: Point, strokePx: number) {
  const [x0, y0] = start, [x1, y1] = tip
  const length = Math.hypot(x1 - x0, y1 - y0) || 1
  const ux = (x1 - x0) / length, uy = (y1 - y0) / length, nx = -uy, ny = ux
  const k = Math.min(Math.sqrt(strokePx / 1.2), (length * 0.8) / 17)
  const back = 17 * k, half = 3 * k, notch = 12 * k
  const bx = x1 - ux * back, by = y1 - uy * back, mx = x1 - ux * notch, my = y1 - uy * notch
  return {
    shaftEnd: [mx, my] as Point,
    head: `M${x1} ${y1} L${bx + nx * half} ${by + ny * half} L${mx} ${my} L${bx - nx * half} ${by - ny * half} Z`,
  }
}
