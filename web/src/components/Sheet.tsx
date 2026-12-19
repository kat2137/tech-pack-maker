import type { CSSProperties } from 'react'
import type { CanvasSettings, Page, TechPack } from '../lib/types'
import { flatSvg } from '../lib/flats'
import { arrowGeometry, BACK_ORIGIN, FLAT_SCALE, FRONT_ORIGIN, layoutCallouts, SHEET_H, SHEET_W } from '../lib/layout'
import { BOM, POMS } from '../data/mock'

const INK = '#16191B', RULE = '#D5D9DC', LBL = '#8A9399'
export const HEADER_H = 100

export interface LabelHit { id: string; x: number; y: number; w: number; h: number }

function Header({ pack, s }: { pack: TechPack; s: CanvasSettings }) {
  const row1: [string, string, number][] = [['Brand', pack.brand, 1], ['Style no.', pack.styleNo, 1], ['Style name', pack.styleName, 1.3], ['Season', pack.season, .8]]
  if (s.showFactory) row1.push(['Factory', pack.factory, 2.6])
  const row2: [string, string, number][] = [['Main fabric', pack.mainFabric, 2.3], ['Colorway', pack.colorway, 1], ['Sample size', pack.sampleSize, .8]]
  if (s.showSizeRange) row2.push(['Size range', pack.sizeRange, .8])
  if (s.showColorways) row2.push(['Colorways', pack.colorways.join(' · '), 1.9])
  const W = SHEET_W - 24 - 150
  const cells = (row: [string, string, number][], y: number) => {
    const tot = row.reduce((a, r) => a + r[2], 0)
    let x = 162
    return row.map(([l, v, wt]) => {
      const w = (W * wt) / tot, cx = x
      x += w
      return (
        <g key={l}>
          <rect x={cx} y={y} width={w} height={44} fill="none" stroke={RULE} />
          <text x={cx + 10} y={y + 16} fontSize={8.5} fill={LBL} letterSpacing=".06em">{l.toUpperCase()}</text>
          <text x={cx + 10} y={y + 34} fontSize={11.5} fontWeight={600} fill={INK}>{v}</text>
        </g>
      )
    })
  }
  return (
    <g>
      <rect x={12} y={12} width={150} height={88} fill="none" stroke={RULE} />
      <g transform="translate(36,42)">
        <path d="M0 0 V22 M0 11 H14 M14 0 V22" stroke={INK} strokeWidth={2.4} fill="none" />
        <text x={24} y={17} fontFamily="Geist Sans" fontWeight={700} fontSize={17} letterSpacing=".28em" fill={INK}>{pack.brand.slice(1).toUpperCase()}</text>
      </g>
      {cells(row1, 12)}
      {cells(row2, 56)}
    </g>
  )
}

function TechSpec({ pack, s, selected, onPick }: { pack: TechPack; s: CanvasSettings; selected?: string; onPick: (hit: LabelHit) => void }) {
  const placed = layoutCallouts(pack.callouts, s.upper)
  const cw = s.textSize * (s.font.includes('Mono') ? 0.6 : 0.52)
  const lh = s.textSize * 1.43
  const px = s.arrowWidth * 1.2
  return (
    <g>
      <g transform={`translate(${FRONT_ORIGIN[0]},${FRONT_ORIGIN[1]}) scale(${FLAT_SCALE})`} dangerouslySetInnerHTML={{ __html: flatSvg(pack.garment, 'front') }} />
      <g transform={`translate(${BACK_ORIGIN[0]},${BACK_ORIGIN[1]}) scale(${FLAT_SCALE})`} dangerouslySetInnerHTML={{ __html: flatSvg(pack.garment, 'back') }} />
      <text x={FRONT_ORIGIN[0] + FLAT_SCALE * 200} y={672} textAnchor="middle" fontSize={10} fill={LBL} letterSpacing=".14em">FRONT</text>
      <text x={BACK_ORIGIN[0] + FLAT_SCALE * 200} y={672} textAnchor="middle" fontSize={10} fill={LBL} letterSpacing=".14em">BACK</text>
      {placed.map(p => {
        const w = Math.max(...p.lines.map(l => l.length)) * cw
        const h = 14 + lh * p.lines.length
        const x0 = p.anchor === 'end' ? p.x - w - 8 : p.x - 8
        const hit: LabelHit = { id: p.callout.id, x: x0, y: p.y - 14, w: w + 16, h }
        const g = arrowGeometry(p.start, p.tip, px)
        const isSel = selected === p.callout.id
        return (
          <g key={p.callout.id}>
            {isSel && <rect className="editonly" x={hit.x} y={hit.y} width={hit.w} height={hit.h} rx={4} fill="#E6F5F1" stroke="#129C8C" strokeWidth={1.6} />}
            {!isSel && p.callout.source === 'inferred' && (
              <g className="editonly">
                <rect x={hit.x} y={hit.y} width={hit.w} height={hit.h} rx={4} fill="none" stroke="#129C8C" strokeWidth={1.2} strokeDasharray="4 3" />
                <circle cx={p.anchor === 'end' ? hit.x - 9 : hit.x + hit.w + 9} cy={p.y - 4} r={7} fill="#129C8C" />
                <text x={p.anchor === 'end' ? hit.x - 9 : hit.x + hit.w + 9} y={p.y} textAnchor="middle" fontSize={10} fill="#fff">?</text>
              </g>
            )}
            {p.lines.map((l, k) => <text key={k} x={p.x} y={p.y + k * lh} textAnchor={p.anchor} fontSize={s.textSize} fill={INK}>{l}</text>)}
            <line x1={p.start[0]} y1={p.start[1]} x2={g.shaftEnd[0]} y2={g.shaftEnd[1]} stroke={s.arrowColor} strokeWidth={px} />
            <path d={g.head} fill={s.arrowColor} />
            <rect className="editonly" x={hit.x} y={hit.y} width={hit.w} height={hit.h} fill="transparent" style={{ cursor: 'pointer' }}
              onDoubleClick={() => onPick(hit)}><title>Double-click to change the finish</title></rect>
          </g>
        )
      })}
    </g>
  )
}

const th: CSSProperties = { padding: '7px 10px', fontSize: 9.5, color: LBL, letterSpacing: '.06em', borderBottom: `1.5px solid ${INK}`, textAlign: 'left', fontWeight: 500 }
const td: CSSProperties = { padding: '7px 10px', borderBottom: '1px solid #E3E6E8' }

function Table({ head, rows, right = [] }: { head: string[]; rows: (string | number)[][]; right?: number[] }) {
  return (
    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 11.5, color: INK }}>
      <thead><tr>{head.map((h, i) => <th key={h} style={{ ...th, textAlign: right.includes(i) ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} style={{ ...td, textAlign: right.includes(j) ? 'right' : 'left', fontWeight: j === 0 ? 600 : 400 }}>{v}</td>)}</tr>)}</tbody>
    </table>
  )
}

function Body({ page, pack }: { page: Page; pack: TechPack }) {
  switch (page.type) {
    case 'Measurements':
      return <Table head={['POM', 'DESCRIPTION', 'XS', 'S', 'M', 'L', 'XL', 'TOL ±']} right={[2, 3, 4, 5, 6, 7]}
        rows={POMS.map(([c, d, v, t]) => [c, d, ...v, t])} />
    case 'Bill of materials':
      return <Table head={['PLACEMENT', 'DESCRIPTION', 'COLOUR', 'QTY', 'SUPPLIER']} rows={BOM} />
    case 'Construction details':
      return <Table head={['AREA', 'FINISH', 'VIEW']} rows={pack.callouts.map(c => [c.text[0], c.text.slice(1).join(', ') || '—', c.view])} />
    default:
      return (
        <div style={{ height: 560, border: `1.5px dashed ${RULE}`, display: 'grid', placeItems: 'center', color: LBL, fontSize: 12 }}>
          {page.reusedFrom ? `${page.type}, reused from ${page.reusedFrom}` : `${page.type}: drop artwork or start drawing`}
        </div>
      )
  }
}

export function Sheet({ pack, page, settings, selected, onPick }: {
  pack: TechPack; page: Page; settings: CanvasSettings; selected?: string; onPick: (hit: LabelHit) => void
}) {
  const font = settings.font.includes(' ') ? `'${settings.font}'` : settings.font
  const frame = <rect x={12} y={12} width={SHEET_W - 24} height={SHEET_H - 24} fill="none" stroke={RULE} />
  if (page.type === 'Technical specification') {
    return (
      <svg width={SHEET_W} height={SHEET_H} viewBox={`0 0 ${SHEET_W} ${SHEET_H}`} fontFamily={font} style={{ display: 'block' }}>
        <rect width={SHEET_W} height={SHEET_H} fill="#fff" />{frame}
        <Header pack={pack} s={settings} />
        <TechSpec pack={pack} s={settings} selected={selected} onPick={onPick} />
      </svg>
    )
  }
  return (
    <div style={{ width: SHEET_W, height: SHEET_H, position: 'relative', background: '#fff', fontFamily: font }}>
      <svg width={SHEET_W} height={SHEET_H} style={{ position: 'absolute', inset: 0 }} fontFamily={font}>{frame}<Header pack={pack} s={settings} /></svg>
      <div style={{ position: 'absolute', left: 24, right: 24, top: HEADER_H + 20 }}><Body page={page} pack={pack} /></div>
    </div>
  )
}
