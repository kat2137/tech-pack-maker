import type {
  Asset, CalloutFields, Collection, Crop, Figure, DetailFields, Drawing, DrawingInput, DrawingName, FigureFields, Knowledge, MaterialFields, Material, MeasurementFields, Options, PageFields, StyleCard, StyleFields, TechPack, View,
} from './types'
import type { Focus } from './labels'

const OFFLINE = 'The server is not answering. Check that it is still running in the terminal.'

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData ? body : null
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
    body: form ?? (body ? JSON.stringify(body) : undefined),
  }).catch(() => { throw new Error(OFFLINE) })
  if (!response.ok) throw new Error(await reason(response))
  return response.status === 204 ? (undefined as T) : response.json()
}

async function reason(response: Response): Promise<string> {
  const detail = await response.json().then(body => body.detail, () => null)
  if (typeof detail === 'string') return detail
  return Array.isArray(detail) ? detail.map(item => item.msg).join('. ') : OFFLINE
}

export interface RowFields { materials: MaterialFields; callouts: CalloutFields; measurements: MeasurementFields; pages: PageFields; details: DetailFields }
export type RowKind = keyof RowFields

export const api = {
  options: () => call<Options>('GET', '/options'),
  collections: () => call<Collection[]>('GET', '/collections'),
  addCollection: (name: string) => call<Collection>('POST', '/collections', { name }),
  styles: () => call<StyleCard[]>('GET', '/styles'),
  style: (id: string) => call<TechPack>('GET', `/styles/${id}`),
  addStyle: (fields: Partial<StyleFields> & { name: string }) => call<TechPack>('POST', '/styles', fields),
  saveStyle: (id: string, fields: StyleFields) => call<TechPack>('PUT', `/styles/${id}`, fields),
  deleteStyle: (id: string) => call<void>('DELETE', `/styles/${id}`),
  upload: (file: File, options: { page?: number; clean?: boolean } = {}) => {
    const form = new FormData()
    form.append('file', file)
    return call<Asset>('POST', `/assets?page=${options.page ?? 1}&clean=${options.clean ?? false}`, form)
  },
  placeFigure: (id: string, view: View, fields: Partial<FigureFields> & { asset_id: string }) => call<Figure>('PUT', `/styles/${id}/figures/${view}`, fields),
  addRow: <K extends RowKind>(id: string, kind: K, fields: Partial<RowFields[K]>) => call<RowFields[K] & { id: string }>('POST', `/styles/${id}/${kind}`, fields),
  saveRow: <K extends RowKind>(id: string, kind: K, row: RowFields[K] & { id: string }) => call<RowFields[K] & { id: string }>('PUT', `/styles/${id}/${kind}/${row.id}`, row),
  deleteRow: (id: string, kind: RowKind, rowId: string) => call<void>('DELETE', `/styles/${id}/${kind}/${rowId}`),
  assumeMaterials: (id: string, role?: Material['role']) => call<Material[]>('POST', `/styles/${id}/materials/assume${role ? `?role=${role}` : ''}`),
  drawings: (id: string) => call<Drawing[]>('GET', `/styles/${id}/drawings`),
  addDrawing: (fields: DrawingInput) => call<Drawing>('POST', '/drawings', fields),
  deleteDrawing: (drawingId: string) => call<void>('DELETE', `/drawings/${drawingId}`),
  cropAsset: (assetId: string, crop: Crop) => call<Asset>('POST', `/assets/${assetId}/crop`, crop),
  placeLabel: (id: string, labelId: string, focus: Focus) => call<unknown>('POST', `/styles/${id}/labels/${labelId}/place`, { view: focus.view, detail_id: focus.detail, inside: focus.inside }),
  useDrawing: (id: string, drawingId: string, place: { view?: View; x?: number; y?: number; size?: number; mirrored?: boolean } = {}) => call<{ detail_id: string | null }>('POST', `/styles/${id}/drawings/${drawingId}/use`, place),
  saveDetail: (id: string, detailId: string, name: DrawingName) => call<Drawing>('POST', `/styles/${id}/details/${detailId}/save`, name),
  suggestions: (id: string, element: string) => call<Knowledge[]>('GET', `/styles/${id}/suggestions?kind=callout&element=${encodeURIComponent(element)}`),
}

export const assetUrl = (assetId: string) => `/api/assets/${assetId}/image`
export const detailUrl = (styleId: string, detail: { id: string; image_key: string }) => `/api/styles/${styleId}/details/${detail.id}/image?key=${detail.image_key}`
export const figureUrl = (styleId: string, figure: Pick<Figure, 'view' | 'image_key'>, filled: boolean, outline = false) =>
  `/api/styles/${styleId}/figures/${figure.view}/image?filled=${filled}&outline=${outline}&key=${figure.image_key}`
