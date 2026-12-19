import type { PageKind, View } from './types'

export const PAGE_KINDS: { kind: PageKind; label: string; icon: string }[] = [
  { kind: 'flats', label: 'Technical specification', icon: '▭' },
  { kind: 'construction', label: 'Construction details', icon: '⌕' },
  { kind: 'internal_bom', label: 'Internal view & bill of materials', icon: '☰' },
  { kind: 'measurements', label: 'Measurements', icon: '↔' },
  { kind: 'grading', label: 'Grading', icon: '⇲' },
  { kind: 'labels', label: 'Label specification', icon: '▤' },
  { kind: 'packaging', label: 'Packaging', icon: '▣' },
  { kind: 'artwork', label: 'Artwork & print', icon: '✦' },
  { kind: 'colorways', label: 'Colorways', icon: '◑' },
  { kind: 'fit_comments', label: 'Fit comments', icon: '✎' },
  { kind: 'blank', label: 'Blank page', icon: '□' },
]

export const pageLabel = (kind: PageKind) => PAGE_KINDS.find(page => page.kind === kind)!.label

export const VIEW_LABELS: Record<View, string> = {
  front: 'Front', back: 'Back', inner_front: 'Inside front', inner_back: 'Inside back',
}

export const words = (slug: string) => slug.replaceAll('_', ' ')
