// Garment flats as SVG markup in a 400 x 460 box. Front and back share the same silhouette and line weight.
import type { Garment, View } from './types'

type Pt = [number, number]
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [400 - x, y])
const poly = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L')

function shirt(view: View, c: string, w: number): string {
  const L: Pt[] = [[172, 40], [110, 62], [52, 300], [48, 338], [84, 344], [88, 306], [130, 150], [132, 392]]
  const R = mirror(L).reverse()
  const d = `${poly(L)} C140 436 176 446 200 446 C224 446 260 436 268 392 L${R.slice(1).map(([x, y]) => `${x} ${y}`).join(' L')} Z`
  let s = `<g fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">`
  s += `<path d="${d}" fill="#fff"/>`
  s += '<path d="M110 62 Q120 108 130 150"/><path d="M290 62 Q280 108 270 150"/>'
  s += '<path d="M52 300 L88 306"/><path d="M348 300 L312 306"/>'
  s += '<path d="M70 303 L73 258 L80 259 L79 304"/><path d="M330 303 L327 258 L320 259 L321 304"/>'
  const thin = 'stroke-dasharray="3 3" stroke-width="1"'
  if (view === 'front') {
    s += '<path d="M172 40 Q200 32 228 40"/><path d="M172 40 L162 76 L197 63 L200 66 L203 63 L238 76 L228 40" fill="#fff"/>'
    s += '<path d="M192 64 L192 446"/><path d="M208 64 L208 446"/>'
    s += `<path d="M218 112 L262 112 L262 158 L240 166 L218 158 Z"/><path d="M218 121 L262 121" ${thin}/>`
    s += `<path d="M133 384 C141 428 177 439 192 439" ${thin}/><path d="M208 439 C223 439 259 428 267 384" ${thin}/>`
    s += '</g>'
    s += `<g fill="#fff" stroke="${c}" stroke-width="${w * 0.85}">`
    for (let y = 84; y < 400; y += 50) s += `<circle cx="200" cy="${y}" r="4"/>`
    s += '<circle cx="64" cy="324" r="3.2"/><circle cx="336" cy="324" r="3.2"/></g>'
  } else {
    s += '<path d="M170 38 Q200 26 230 38 L228 52 Q200 60 172 52 Z" fill="#fff"/>'
    s += '<path d="M114 96 Q200 104 286 96"/>'
    s += `<path d="M186 100 L186 132 M214 100 L214 132 M186 132 L200 126 L214 132" stroke-width="${w * 0.85}"/>`
    s += `<path d="M133 384 C141 428 177 439 200 439 C223 439 259 428 267 384" ${thin}/>`
    s += '</g>'
  }
  return s
}

function tee(view: View, c: string, w: number): string {
  const neck = view === 'front' ? 'M150 50 Q200 92 250 50' : 'M150 50 Q200 66 250 50'
  return `<g fill="#fff" stroke="${c}" stroke-width="${w}" stroke-linejoin="round">
<path d="M150 50 Q200 76 250 50 L322 76 L372 170 L324 192 L300 150 L302 420 L98 420 L100 150 L76 192 L28 170 L78 76 Z"/>
<path d="${neck}" fill="none"/><path d="M300 150 Q296 110 322 76 M100 150 Q104 110 78 76" fill="none"/>
<path d="M98 406 L302 406 M48 176 L92 194 M352 176 L308 194" fill="none" stroke-dasharray="3 3" stroke-width="1"/></g>`
}

function trouser(view: View, c: string, w: number): string {
  const front = view === 'front'
  return `<g fill="#fff" stroke="${c}" stroke-width="${w}" stroke-linejoin="round">
<path d="M112 30 L288 30 L312 440 L218 440 L200 170 L182 440 L88 440 Z"/>
<path d="M110 60 L290 60" fill="none"/>
${front ? '<path d="M212 60 L212 132 Q212 150 200 156" fill="none" stroke-dasharray="3 3" stroke-width="1"/><path d="M126 60 Q150 100 116 118 M274 60 Q250 100 284 118" fill="none"/>'
      : '<path d="M200 60 L200 170" fill="none"/><path d="M130 92 L176 92 M224 92 L270 92" fill="none"/>'}
<path d="M150 60 L146 440 M250 60 L254 440" fill="none" stroke-width="${w * 0.7}"/>
<path d="M140 30 L140 60 M200 30 L200 60 M260 30 L260 60" fill="none"/></g>`
}

function dress(view: View, c: string, w: number): string {
  const neck = view === 'front' ? 'Q200 96 240 30' : 'Q200 60 240 30'
  return `<g fill="#fff" stroke="${c}" stroke-width="${w}" stroke-linejoin="round">
<path d="M150 30 L160 30 ${neck} L250 30 L262 76 L254 184 L330 440 L70 440 L146 184 L138 76 Z"/>
<path d="M146 184 Q200 196 254 184" fill="none"/><path d="M150 30 L146 8 M250 30 L254 8" fill="none" stroke-width="${w * 0.7}"/>
${view === 'back' ? '<path d="M200 44 L200 186" fill="none" stroke-dasharray="3 3" stroke-width="1"/>' : ''}
<path d="M84 424 Q200 434 316 424" fill="none" stroke-dasharray="3 3" stroke-width="1"/></g>`
}

export function flatSvg(g: Garment, view: View, color = '#16191B', width = 1.4): string {
  switch (g) {
    case 'shirt': return shirt(view, color, width)
    case 'tee': return tee(view, color, width)
    case 'trouser': return trouser(view, color, width)
    case 'dress': return dress(view, color, width)
  }
}
