// Every upload becomes a PNG image before detection: the model only ever sees images.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export const ACCEPT = '.png,.jpg,.jpeg,.pdf,.svg,image/png,image/jpeg,application/pdf,image/svg+xml'
const LONG_EDGE = 2000

export interface Ingested {
  name: string
  kind: 'png' | 'jpeg' | 'pdf' | 'svg'
  dataUrl: string
  width: number
  height: number
}

function kindOf(f: File): Ingested['kind'] {
  const n = f.name.toLowerCase()
  if (f.type === 'application/pdf' || n.endsWith('.pdf')) return 'pdf'
  if (f.type === 'image/svg+xml' || n.endsWith('.svg')) return 'svg'
  if (f.type === 'image/png' || n.endsWith('.png')) return 'png'
  if (f.type === 'image/jpeg' || /\.jpe?g$/.test(n)) return 'jpeg'
  throw new Error('Upload a PNG, JPEG, PDF or SVG file.')
}

function toCanvas(w: number, h: number) {
  const s = LONG_EDGE / Math.max(w, h)
  const c = document.createElement('canvas')
  c.width = Math.round(w * s)
  c.height = Math.round(h * s)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fff' // flats are line drawings: flatten transparency onto white
  ctx.fillRect(0, 0, c.width, c.height)
  return { c, ctx, s }
}

async function imageToPng(src: string): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = new Image()
  img.src = src
  await img.decode()
  const w = img.naturalWidth || 1000, h = img.naturalHeight || 1000
  const { c, ctx } = toCanvas(w, h)
  ctx.drawImage(img, 0, 0, c.width, c.height)
  return { dataUrl: c.toDataURL('image/png'), width: c.width, height: c.height }
}

async function pdfToPng(buf: ArrayBuffer) {
  const pdfjs = await import('pdfjs-dist') // loaded only when a PDF is uploaded
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const doc = await pdfjs.getDocument({ data: buf }).promise
  const page = await doc.getPage(1) // first page holds the flats in our source packs
  const vp = page.getViewport({ scale: 1 })
  const { c, s } = toCanvas(vp.width, vp.height)
  await page.render({ canvas: c, viewport: page.getViewport({ scale: s }) }).promise
  return { dataUrl: c.toDataURL('image/png'), width: c.width, height: c.height }
}

export async function ingest(file: File): Promise<Ingested> {
  const kind = kindOf(file)
  let out
  if (kind === 'pdf') out = await pdfToPng(await file.arrayBuffer())
  else {
    const url = URL.createObjectURL(file)
    try { out = await imageToPng(url) } finally { URL.revokeObjectURL(url) }
  }
  return { name: file.name, kind, ...out }
}
