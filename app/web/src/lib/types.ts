import type { components } from './schema'

type Schemas = components['schemas']

export type TechPack = Omit<Schemas['TechPack'], 'callouts' | 'figures' | 'details' | 'measurements'> & { callouts: Callout[]; figures: Figure[]; details: Detail[]; measurements: Measurement[] }
export type StyleCard = Schemas['StyleCard']
export type StyleFields = Schemas['StyleFields']
export type Figure = Omit<Required<Schemas['FigureRead']>, 'strokes'> & { strokes: Stroke[] }
export type FigureFields = Schemas['FigureFields']
export type Crop = Schemas['Crop']
export type Material = Schemas['MaterialRead']
export type MaterialFields = Schemas['MaterialFields']
export type Callout = Required<Schemas['CalloutRead']>
export type CalloutFields = Schemas['CalloutFields']
export type Target = Schemas['Target']
export type Stroke = Required<Schemas['Stroke']>
export type StrokeKind = Schemas['StrokeKind']
export type Detail = Omit<Required<Schemas['DetailRead']>, 'strokes'> & { strokes: Stroke[] }
export type DetailFields = Schemas['DetailFields']
export type Measurement = Required<Schemas['NumberedMeasurement']>
export type MeasurementFields = Schemas['MeasurementFields']
export type Page = Schemas['PageWithViews']
export type PageFields = Schemas['PageFields']
export type PageKind = Schemas['PageKind']
export type View = Schemas['View']
export type Gender = Schemas['Gender']
export type Asset = Required<Schemas['AssetRead']>
export type Collection = Schemas['CollectionRead']
export type Options = Schemas['Options']
export type Drawing = Omit<Required<Schemas['DrawingRead']>, 'strokes'> & { strokes: Stroke[] }
export type DrawingInput = Schemas['DrawingInput']
export type DrawingName = Schemas['DrawingName']
export type Shows = Schemas['Shows']
export type Knowledge = Schemas['KnowledgeRead']

export interface CanvasSettings {
  arrowColor: string
  arrowWidth: number
  font: string
  upper: boolean
  textSize: number
  showFactory: boolean
  showDesigner: boolean
  showSizeRange: boolean
  showDescription: boolean
  scope: 'pack' | 'collection'
}

export const DEFAULT_SETTINGS: CanvasSettings = {
  arrowColor: '#D7263D',
  arrowWidth: 1,
  font: 'JetBrains Mono',
  upper: false,
  textSize: 10.5,
  showFactory: true,
  showDesigner: true,
  showSizeRange: true,
  showDescription: true,
  scope: 'collection',
}
