import { describe, expect, test } from 'vitest'
import trench from '../../../api/scripts/trench.json'
import { arrowGeometry, arrowsCross, arrowToBox, fitPair, placeCallouts, wrap, type LabelInput, type Rect } from './layout'
type View = 'front' | 'back' | 'inner_front' | 'inner_back'

const AREA: Rect = { x: 24, y: 140, w: 992, h: 560 }
const STYLE = { charWidth: 6.3, lineHeight: 15 }

const labels = (internal: boolean): LabelInput[] =>
  trench.callouts
    .filter(c => c.internal === internal)
    .map((c, i) => ({ id: String(i), text: c.text, targets: c.targets as LabelInput['targets'] }))

const figures = (views: [View, View], width: number) => fitPair(AREA, width, { [views[0]]: 0.61, [views[1]]: 0.61 }, views)

describe('wrap', () => {
  test('breaks between words within the limit', () => {
    expect(wrap('Back slit topstitched twice', 12)).toEqual(['Back slit', 'topstitched', 'twice'])
  })
  test('keeps a single long word whole', () => {
    expect(wrap('Edgestitchedandbagged out', 8)).toEqual(['Edgestitchedandbagged', 'out'])
  })
})

describe('fitPair', () => {
  test('draws front and back at the same height', () => {
    const pair = fitPair(AREA, 260, { front: 0.6, back: 0.5 }, ['front', 'back'])
    expect(pair.front!.h).toBeCloseTo(pair.back!.h)
    expect(Math.max(pair.front!.w, pair.back!.w)).toBeLessThanOrEqual(260)
  })
  test('leaves out a view that has no image', () => {
    expect(fitPair(AREA, 260, { front: 0.6 }, ['front', 'back']).back).toBeUndefined()
  })
})

describe.each([
  ['outside', false, ['front', 'back']],
  ['inside', true, ['inner_front', 'inner_back']],
] as const)('trench %s callouts', (_, internal, views) => {
  const inputs = labels(internal)
  const placed = placeCallouts(inputs, figures([...views], 260), AREA, STYLE)

  test('every description is placed', () => {
    expect(placed.map(p => p.id).sort()).toEqual(inputs.map(i => i.id).sort())
  })
  test('arrows of different descriptions never cross', () => {
    const arrows = placed.flatMap(p => p.arrows.map(a => ({ ...a, id: p.id })))
    const crossings = arrows.flatMap((a, i) => arrows.slice(i + 1).filter(b => a.id !== b.id && arrowsCross(a, b)).map(b => [a.id, b.id]))
    expect(crossings).toEqual([])
  })
  test('labels stay on the sheet and do not overlap', () => {
    for (const p of placed) {
      expect(p.box.x).toBeGreaterThanOrEqual(AREA.x - 1)
      expect(p.box.x + p.box.w).toBeLessThanOrEqual(AREA.x + AREA.w + 1)
      expect(p.box.y).toBeGreaterThanOrEqual(AREA.y - 1)
      expect(p.box.y + p.box.h).toBeLessThanOrEqual(AREA.y + AREA.h + 1)
    }
    const overlaps = placed.flatMap((a, i) => placed.slice(i + 1).filter(b =>
      a.box.x < b.box.x + b.box.w && b.box.x < a.box.x + a.box.w && a.box.y < b.box.y + b.box.h && b.box.y < a.box.y + a.box.h))
    expect(overlaps).toEqual([])
  })
})

test('a description with several targets gets one arrow for each', () => {
  const targets = [0.1, 0.3, 0.5].map(y => ({ view: 'front' as const, x: 0.5, y }))
  const [placed] = placeCallouts([{ id: 'a', text: '3 snap buttons', targets }], figures(['front', 'back'], 260), AREA, STYLE)
  expect(placed.arrows).toHaveLength(3)
})

test('a description whose view has no image waits without an arrow', () => {
  const only = fitPair(AREA, 260, { front: 0.6 }, ['front', 'back'])
  const [placed] = placeCallouts([{ id: 'a', text: 'Back slit', targets: [{ view: 'back', x: 0.5, y: 0.5 }] }], only, AREA, STYLE)
  expect(placed.arrows).toEqual([])
})

test('a very short arrow keeps its head inside its own length', () => {
  const { shaftEnd, head } = arrowGeometry([100, 0], [92, 0], 1.2)
  const xs = [...head.matchAll(/[ML](-?[\d.]+)/g)].map(m => Number(m[1]))
  expect(Math.max(shaftEnd[0], ...xs)).toBeLessThanOrEqual(100)
})

describe('arrowToBox', () => {
  const label: Rect = { x: 100, y: 50, w: 40, h: 20 }
  test('stops at the nearest side of the label', () => {
    expect(arrowToBox([0, 60], label)).toEqual([100, 60])
    expect(arrowToBox([300, 60], label)).toEqual([140, 60])
    expect(arrowToBox([120, 200], label)).toEqual([120, 70])
  })
  test('points at the centre when it starts inside', () => {
    expect(arrowToBox([118, 58], label)).toEqual([120, 60])
  })
})
