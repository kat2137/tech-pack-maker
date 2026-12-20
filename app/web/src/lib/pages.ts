import type { PageKind, Shows, View } from './types'

export const PAGE_KINDS: { kind: PageKind; label: string; icon: string }[] = [
  { kind: 'flats', label: 'Technical specification', icon: '▭' },
  { kind: 'construction', label: 'Construction details', icon: '⌕' },
  { kind: 'internal_bom', label: 'Internal view & bill of materials', icon: '☰' },
  { kind: 'details', label: 'Detail specification', icon: '◎' },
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

export const COMMON_MEASUREMENTS = ['Front depth', 'Back depth', 'CF depth', 'CB depth', 'Chest width', 'Half waist', 'Half hip', 'Half hem', 'Shoulder width', 'Shoulder length', 'Full sleeve length', 'Cuff width', 'Cuff depth', 'Neckline width', 'Neckline depth', 'Collar depth', 'Side seam', 'Armhole', 'Dart length', 'Pocket opening', 'Pocket height', 'Back slit', 'Waistband width', 'Front rise', 'Back rise', 'Inseam', 'Leg length', 'Hem width', 'Front legline', 'Back legline', 'Gusset width', 'Strap length', 'Belt length']

export const SHOWS: { shows: Shows; label: string; hint: string }[] = [
  { shows: 'hidden', label: 'Hidden part', hint: 'drawn on top of your flat' },
  { shows: 'opened', label: 'Opened up', hint: 'cuff, fly or lapel open' },
  { shows: 'inside', label: 'Inside', hint: 'lining, facings' },
  { shows: 'element', label: 'Element on its own', hint: 'belt, pocket, strap' },
  { shows: 'closeup', label: 'Close-up', hint: 'same part, larger' },
]

export const words = (slug: string) => slug.replaceAll('_', ' ')
