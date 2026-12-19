// Boundary to the backend. Everything here is a stub returning sample data until the detection
// service and the finish-suggestion table exist. Replace the bodies; keep the signatures.
import type { Callout, Garment, Source } from './types'
import { SAMPLE_CALLOUTS } from '../data/mock'

export interface Detected {
  label: string
  detail: string
  source: Source
  /** Box in image-relative units (0..1), when the detector provides one. */
  box?: [number, number, number, number]
}

export interface Detection {
  garment: Garment
  garmentLabel: string
  elements: Detected[]
  /** True when this came from the stub rather than a model. */
  sample: boolean
}

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

/** POST /detect with the PNG. Stub: a fixed woven-shirt result. */
export async function detect(_png: string, withBoxes: boolean): Promise<Detection> {
  await wait(900)
  const b = (x: number, y: number, w: number, h: number) => (withBoxes ? ([x, y, w, h] as [number, number, number, number]) : undefined)
  return {
    garment: 'shirt',
    garmentLabel: 'Woven shirt',
    sample: true,
    elements: [
      { label: 'Collar', detail: 'two-piece, with band', source: 'observed', box: b(0.385, 0.07, 0.23, 0.11) },
      { label: 'Placket', detail: 'box, 7 buttons', source: 'observed', box: b(0.47, 0.14, 0.06, 0.82) },
      { label: 'Pocket', detail: 'patch, pointed', source: 'observed', box: b(0.54, 0.24, 0.12, 0.13) },
      { label: 'Cuffs', detail: 'barrel, 1 button', source: 'observed', box: b(0.11, 0.63, 0.11, 0.13) },
      { label: 'Hem', detail: 'shirttail, edge unclear', source: 'inferred', box: b(0.32, 0.83, 0.36, 0.16) },
    ],
  }
}

/** POST /generate: detection + style details -> callouts with ranked alternatives. Stub. */
export async function generateCallouts(garment: Garment, _fabric: string): Promise<Callout[]> {
  await wait(600)
  return structuredClone(SAMPLE_CALLOUTS[garment])
}
