import { VIEW_LABELS } from './pages'
import type { Material, TechPack, View } from './types'

const OUTLINED = ':inside'
const INSIDE_DRAWING = /inside.*back|back.*inside/i
const ON_THE_SIDE = /care|composition|content|wash/i
const SMALLEST_MARKER = 0.3
const USUAL_SHAPE = { wide: 2.4, tall: 0.6 }

export interface Focus { view: View; detail: string | null; inside: boolean }
type Garment = Pick<TechPack, 'figures' | 'details'>

export const focusOptions = (pack: Garment): { value: string; label: string }[] => {
  const views = pack.figures.map(f => f.view)
  const outside = (['back', 'front'] as View[]).filter(view => views.includes(view))
  return [
    ...(['inner_back', 'inner_front'] as View[]).filter(view => views.includes(view)).map(view => ({ value: view, label: VIEW_LABELS[view] })),
    ...pack.details.filter(d => d.asset_id).map(d => ({ value: d.id, label: d.title || 'Detail drawing' })),
    ...outside.map(view => ({ value: view + OUTLINED, label: `Inside ${view}, outline only` })),
    ...outside.map(view => ({ value: view, label: VIEW_LABELS[view] })),
  ]
}

const asFocus = (value: string): Focus => {
  const inside = value.endsWith(OUTLINED)
  const name = inside ? value.slice(0, -OUTLINED.length) : value
  return name in VIEW_LABELS ? { view: name as View, detail: null, inside } : { view: 'front', detail: name, inside: false }
}

export function focusValue(chosen: string, pack: Garment): string | null {
  const values = focusOptions(pack).map(option => option.value)
  if (values.includes(chosen)) return chosen
  const drawing = pack.details.find(d => d.asset_id && INSIDE_DRAWING.test(d.title))?.id
  return values.includes('inner_back') ? 'inner_back' : drawing ?? values[0] ?? null
}

export function labelFocus(chosen: string, pack: Garment): Focus | null {
  const value = focusValue(chosen, pack)
  return value === null ? null : asFocus(value)
}

export const focusKey = (focus: Focus) => focus.detail ?? focus.view

const lowered = (text: string) => (/^[A-Z][a-z]/.test(text) ? text[0].toLowerCase() + text.slice(1) : text)

export function labelNote({ name, placement, attachment }: Pick<Material, 'name' | 'placement' | 'attachment'>): string {
  const facts = placement ? [placement, attachment && lowered(attachment)] : [attachment && lowered(attachment)]
  return [name, facts.filter(Boolean).join(', ')].filter(Boolean).join(': ')
}

export const labelShape = (label: Pick<Material, 'name' | 'width_cm' | 'height_cm'>) =>
  label.width_cm && label.height_cm ? label.width_cm / label.height_cm : ON_THE_SIDE.test(label.name) ? USUAL_SHAPE.tall : USUAL_SHAPE.wide

type Measured = Pick<Material, 'width_cm' | 'height_cm'>
const longest = (label: Measured) => (label.width_cm && label.height_cm ? Math.max(label.width_cm, label.height_cm) : null)

export function relativeSize(label: Measured, labels: Measured[]): number {
  const own = longest(label)
  return own === null ? 1 : Math.max(SMALLEST_MARKER, own / Math.max(own, ...labels.map(other => longest(other) ?? 0)))
}

export function fittingSize<T extends { width: number; height: number }>(sizes: T[], shape: number): T | null {
  const distance = (size: T) => Math.abs(Math.log(size.width / size.height / shape))
  return sizes.reduce<T | null>((best, size) => (best && distance(best) <= distance(size) ? best : size), null)
}

export const LABEL_KINDS = [
  { name: 'Main label', placement: 'CB neck', attachment: 'Edgestitched on all sides' },
  { name: 'Size label', placement: 'CB neck, below the main label', attachment: 'Inserted into the seam' },
  { name: 'Care label', placement: 'Left side seam', attachment: 'Inserted into the seam' },
  { name: 'Other label', placement: '', attachment: '' },
]
export const ATTACHMENTS = ['Edgestitched on all sides', 'Edgestitched on the two short ends', 'Inserted into the seam', 'Inserted into the seam, folded in half', 'Inserted into the seam and overlocked', 'Hand-sewn at the corners', 'Heat transferred']
export const POSITIONS = ['CB neck', 'CB neck, below the main label', 'CB collar stand', 'CB inner waistband', 'Left side seam', 'Left side seam, 7cm up from the hem', 'Side seam, below the pocket', 'Inside left front facing']
