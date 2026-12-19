import { describe, expect, test } from 'vitest'
import { detailGrid, type Rect } from './layout'
import { midpoint, parseQuantity, pathOf, simplified, reshaped } from './shapes'

const AREA: Rect = { x: 24, y: 140, w: 600, h: 540 }

test.each([1, 2, 3, 4, 6])('%i close-ups fit the area without overlapping', count => {
  const cells = detailGrid(AREA, count, count > 3 ? 2 : 1).flatMap(row => row.circles)
  expect(cells).toHaveLength(count)
  for (const c of cells) {
    expect(c.w).toBe(c.h)
    expect(c.x).toBeGreaterThanOrEqual(AREA.x)
    expect(c.x + c.w).toBeLessThanOrEqual(AREA.x + AREA.w)
    expect(c.y + c.h).toBeLessThanOrEqual(AREA.y + AREA.h)
  }
  const overlap = cells.some((a, i) => cells.slice(i + 1).some(b => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h))
  expect(overlap).toBe(false)
})

test('a double click does not leave two points in one place', () => {
  expect(simplified([[0, 0], [50, 0], [50.5, 0.4]])).toEqual([[0, 0], [50, 0]])
})

test('a straight path uses lines and a curved one passes through its points', () => {
  expect(pathOf([[0, 0], [10, 0], [10, 10]], false)).toBe('M0 0 L10 0 L10 10')
  expect(pathOf([[0, 0], [10, 0], [10, 10]], true)).toMatch(/^M0 0 C.* 10 0 C.* 10 10$/)
})

test('the middle of a path is measured along its length', () => {
  expect(midpoint([[0, 0], [10, 0], [10, 30]])).toEqual([10, 10])
})

test.each([
  ['0.3 m', 0.3, 'm'], ['3', 3, ''], ['1,05 m', 1.05, 'm'], ['19 + 1 extra', 19, '+ 1 extra'], ['To be confirmed', null, 'To be confirmed'], ['', null, ''],
])('quantity "%s" is understood', (text, quantity, unit) => {
  expect(parseQuantity(text)).toEqual({ quantity, unit })
})

describe('reshaped', () => {
  const line = [{ x: 0.2, y: 0.2 }, { x: 0.4, y: 0.4 }]
  test('moves one point', () => expect(reshaped(line, 1, { x: 0.1, y: -0.1 })).toEqual([line[0], { x: 0.5, y: expect.closeTo(0.3) }]))
  test('moves the whole line', () => expect(reshaped(line, null, { x: 0.1, y: 0 }).map(p => +p.x.toFixed(3))).toEqual([0.3, 0.5]))
  test('keeps the shape when it reaches the edge', () => expect(reshaped(line, null, { x: -0.5, y: 0 }).map(p => +p.x.toFixed(3))).toEqual([0, 0.2]))
  test('moves the joined end of a closed shape together with its start', () => {
    const closed = [line[0], line[1], { x: 0.6, y: 0.2 }, line[0]]
    expect(reshaped(closed, 0, { x: -0.1, y: 0 }).map(p => +p.x.toFixed(3))).toEqual([0.1, 0.4, 0.6, 0.1])
  })
})
