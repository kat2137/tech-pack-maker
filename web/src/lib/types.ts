// One structured tech-pack object; every screen is a view over it.

/** Where an attribute came from. Kept per callout, never per garment. */
export type Source = 'observed' | 'inferred' | 'manual'

export type Garment = 'shirt' | 'tee' | 'trouser' | 'dress'
export type View = 'front' | 'back'

export interface Callout {
  id: string
  /** Taxonomy element key. Used for lookups and suggestions, never shown on the sheet. */
  element: string
  view: View
  /** Target point in flat-local units (the 400 x 460 flat drawing box). */
  target: [number, number]
  /** Description lines shown on the sheet, sentence case, at most ~25 chars each. */
  text: string[]
  source: Source
  /** Other finishes, best first. The model's confidence is never stored on the client. */
  alternatives: string[][]
}

export type PageType =
  | 'Technical specification'
  | 'Construction details'
  | 'Bill of materials'
  | 'Measurements'
  | 'Grading'
  | 'Label specification'
  | 'Packaging'
  | 'Artwork & print'
  | 'Colorways'
  | 'Fit comments'
  | 'Blank page'

export interface Page {
  id: string
  type: PageType
  subtitle?: string
  /** Set when the page was reused from another pack in the collection or brand. */
  reusedFrom?: string
}

export type Status = 'review' | 'draft' | 'ready' | 'exported'

export interface TechPack {
  id: string
  styleNo: string
  styleName: string
  season: string
  brand: string
  factory: string
  mainFabric: string
  colorway: string
  sampleSize: string
  sizeRange: string
  colorways: string[]
  garment: Garment
  collectionId: string
  status: Status
  updated: string
  callouts: Callout[]
  pages: Page[]
}

export interface Collection {
  id: string
  name: string
  season: string
}

export interface CanvasSettings {
  arrowColor: string
  /** Arrow stroke in points. */
  arrowWidth: number
  font: string
  upper: boolean
  textSize: number
  showFactory: boolean
  showColorways: boolean
  showSizeRange: boolean
  scope: 'pack' | 'collection'
}

export const DEFAULT_SETTINGS: CanvasSettings = {
  arrowColor: '#D7263D',
  arrowWidth: 1,
  font: 'JetBrains Mono',
  upper: false,
  textSize: 10.5,
  showFactory: true,
  showColorways: true,
  showSizeRange: true,
  scope: 'collection',
}
