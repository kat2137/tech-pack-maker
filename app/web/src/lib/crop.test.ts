import { expect, test } from 'vitest'
import { cropBetween, placeUpload, WHOLE, withoutAsset } from './crop'
import type { Asset } from './types'

const asset = (id: string, figures: Asset['figures']): Asset => ({ id, figures, original_name: id, width: 10, height: 10, page_count: 1, sizes_cm: [] })
const left = { x: 0, y: 0, width: 0.4, height: 1 }
const right = { x: 0.5, y: 0, width: 0.4, height: 1 }

test('one image with two garments fills front and back', () => {
  const placed = placeUpload({}, 'front', asset('a', [left, right]))
  expect([placed.front?.crop, placed.back?.crop]).toEqual([left, right])
})

test('an existing back is not replaced by a new front', () => {
  const back = { asset: asset('b', []), crop: WHOLE }
  expect(placeUpload({ back }, 'front', asset('a', [left, right])).back).toBe(back)
})

test('an image without a clear garment is used whole', () => {
  expect(placeUpload({}, 'back', asset('a', [])).back?.crop).toEqual(WHOLE)
})

test('a selection can be dragged in any direction and stays on the image', () => {
  expect(cropBetween([0.9, 1.4], [0.4, 0.5])).toEqual({ x: 0.4, y: 0.5, width: 0.5, height: 0.5 })
})

test('a click is not a selection', () => {
  expect(cropBetween([0.5, 0.5], [0.505, 0.5])).toBeNull()
})

test('choosing another PDF page clears both views cut from the old page', () => {
  const other = { asset: asset('b', []), crop: WHOLE }
  const placed = { ...placeUpload({}, 'front', asset('a', [left, right])), inner_front: other }
  expect(withoutAsset(placed, 'a')).toEqual({ inner_front: other })
})
