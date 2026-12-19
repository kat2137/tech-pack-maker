import { describe, expect, test } from 'vitest'
import { fittingSize, labelFocus, labelNote, relativeSize } from './labels'

const pack = (figures: string[], details: { id: string; title: string; asset_id: string | null }[] = []) => ({ figures: figures.map(view => ({ view })), details }) as never

describe('labelFocus', () => {
  test('shows the inside back when there is one', () => expect(labelFocus('', pack(['front', 'back', 'inner_front', 'inner_back']))).toEqual({ view: 'inner_back', detail: null, inside: false }))
  test('uses an inside drawing from the library', () => expect(labelFocus('', pack(['front', 'back'], [{ id: 'd1', title: 'Back, inside', asset_id: 'a' }]))).toEqual({ view: 'front', detail: 'd1', inside: false }))
  test('otherwise shows the back as an empty outline', () => expect(labelFocus('', pack(['front', 'back']))).toEqual({ view: 'back', detail: null, inside: true }))
  test('follows the choice on the page', () => expect(labelFocus('back', pack(['front', 'back', 'inner_back']))).toEqual({ view: 'back', detail: null, inside: false }))
  test('ignores a choice that no longer exists', () => expect(labelFocus('gone', pack(['front', 'back']))?.view).toBe('back'))
  test('is empty without a drawing', () => expect(labelFocus('', pack([]))).toBeNull())
})

describe('labelNote', () => {
  test('says where and how the label is attached', () => expect(labelNote({ name: 'Main label', placement: 'CB neck', attachment: 'Edgestitched on all sides' })).toBe('Main label: CB neck, edgestitched on all sides'))
  test('works with only the method', () => expect(labelNote({ name: 'Care label', placement: '', attachment: 'Heat transferred' })).toBe('Care label: heat transferred'))
  test('keeps capitals such as CB', () => expect(labelNote({ name: 'Size label', placement: '', attachment: 'CB seam, folded in' })).toBe('Size label: CB seam, folded in'))
  test('is only the name when nothing is known', () => expect(labelNote({ name: 'Size label', placement: '', attachment: '' })).toBe('Size label'))
})

test('the printed size that matches the picture is chosen', () => {
  const sizes = [{ width: 5, height: 2 }, { width: 2, height: 5 }]
  expect(fittingSize(sizes, 0.4)).toEqual(sizes[1])
  expect(fittingSize(sizes, 2.4)).toEqual(sizes[0])
  expect(fittingSize([], 1)).toBeNull()
})

describe('relativeSize', () => {
  const label = (width_cm: number | null, height_cm: number | null) => ({ width_cm, height_cm })
  test('the longest label is drawn full size and the others in proportion', () => {
    const labels = [label(5, 2), label(3, 6)]
    expect(relativeSize(labels[1], labels)).toBe(1)
    expect(relativeSize(labels[0], labels)).toBeCloseTo(5 / 6)
  })
  test('a tiny label stays visible', () => expect(relativeSize(label(0.5, 0.5), [label(0.5, 0.5), label(10, 5)])).toBe(0.3))
  test('a label without a size is drawn full size', () => expect(relativeSize(label(null, null), [label(5, 2)])).toBe(1))
})
