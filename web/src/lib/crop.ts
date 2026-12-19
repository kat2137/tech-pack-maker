import type { Asset, Crop, View } from './types'

export const WHOLE: Crop = { x: 0, y: 0, width: 1, height: 1 }
export interface Placement { asset: Asset; crop: Crop }
export type Placements = Partial<Record<View, Placement>>

const PARTNER: Partial<Record<View, View>> = { front: 'back', inner_front: 'inner_back' }
const SMALLEST = 0.03
const limit = (value: number) => Math.min(1, Math.max(0, value))

export function placeUpload(placements: Placements, view: View, asset: Asset): Placements {
  const [first = WHOLE, second] = asset.figures
  const partner = PARTNER[view]
  const both = second && partner && !placements[partner] ? { [partner]: { asset, crop: second } } : {}
  return { ...placements, ...both, [view]: { asset, crop: first } }
}

export function cropBetween(a: [number, number], b: [number, number]): Crop | null {
  const [x1, x2] = [limit(a[0]), limit(b[0])].sort((p, q) => p - q)
  const [y1, y2] = [limit(a[1]), limit(b[1])].sort((p, q) => p - q)
  return x2 - x1 < SMALLEST || y2 - y1 < SMALLEST ? null : { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
}
