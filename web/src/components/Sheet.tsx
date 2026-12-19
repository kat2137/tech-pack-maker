import { useRef, useState } from 'react'
import { assetUrl, figureUrl } from '../lib/api'
import { arrowGeometry, fitPair, placeCallouts, SHEET_H, SHEET_W, type Figures, type Placed, type Point, type Rect } from '../lib/layout'
import { pageLabel, VIEW_LABELS } from '../lib/pages'
import type { CanvasSettings, Page, StyleFields, Target, TechPack, View } from '../lib/types'
import { Header, headerHeight } from './Header'

const INK = '#16191B', RULE = '#D5D9DC', LABEL = '#8A9399', TEAL = '#129C8C'

export type Tool = 'select' | 'arrow' | 'fabric'
export interface LabelHit { id: string; box: Rect }
export interface SheetActions {
  onPick: (hit: LabelHit) => void
  onPoint: (target: Target, at: Point) => void
  onMoveTip: (calloutId: string, index: number, target: Target) => void
  onMissingView: (view: View, file: File) => void
  onHeader: (key: Exclude<keyof StyleFields, 'collection_id'>, value: string) => void
}

const needsCheck = (row: { source: string; confirmed: boolean }) => row.source === 'inferred' && !row.confirmed

function useAspects(pack: TechPack) {
  const [aspects, setAspects] = useState<Partial<Record<string, number>>>({})
  const learn = (key: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget
    setAspects(a => ({ ...a, [key]: naturalWidth / naturalHeight }))
  }
  const loaders = pack.figures.map(f => ({ key: `${f.view}${f.image_key}`, figure: f }))
  return {
    of: (view: View) => { const found = loaders.find(l => l.figure.view === view); return found && (aspects[found.key] ?? aspects[view]) },
    loaders: loaders.map(({ key, figure }) => <img key={key} src={figureUrl(pack.id, figure, false)} alt="" hidden onLoad={e => { learn(key)(e); learn(figure.view)(e) }} />),
  }
}

interface Drag { id: string; index: number; target: Target }

function Callouts({ placed, pack, settings, selected, drag, figures, onPick, onGrab }: {
  placed: Placed[]; pack: TechPack; settings: CanvasSettings; selected?: string; drag: Drag | null; figures: Figures
  onPick: (hit: LabelHit) => void; onGrab: (id: string, index: number) => void
}) {
  const lineHeight = settings.textSize * 1.43
  const stroke = settings.arrowWidth * 1.2
  return placed.map(p => {
    const callout = pack.callouts.find(c => c.id === p.id)!
    const x = p.align === 'start' ? p.box.x : p.align === 'end' ? p.box.x + p.box.w : p.box.x + p.box.w / 2
    const frame = { x: p.box.x - 5, y: p.box.y - 3, width: p.box.w + 10, height: p.box.h + 6 }
    return (
      <g key={p.id}>
        {selected === p.id && <rect className="editonly" {...frame} rx={3} fill="#E6F5F1" stroke={TEAL} strokeWidth={1.6} />}
        {selected !== p.id && needsCheck(callout) && (
          <g className="editonly">
            <rect {...frame} rx={3} fill="none" stroke={TEAL} strokeWidth={1.2} strokeDasharray="4 3" />
            <circle cx={frame.x} cy={frame.y} r={7} fill={TEAL} /><text x={frame.x} y={frame.y + 3.5} textAnchor="middle" fontSize={10} fill="#fff">?</text>
          </g>
        )}
        {p.lines.map((line, i) => <text key={i} x={x} y={p.box.y + i * lineHeight + settings.textSize} textAnchor={p.align} fontSize={settings.textSize} fill={INK}>{line}</text>)}
        <rect className="editonly" {...frame} fill="transparent" style={{ cursor: 'pointer' }} onDoubleClick={e => { e.stopPropagation(); onPick({ id: p.id, box: p.box }) }}><title>Double-click to change</title></rect>
        {p.arrows.map(arrow => {
          const moving = drag?.id === p.id && drag.index === arrow.target && figures[drag.target.view]
          const tip: Point = moving ? [moving.x + drag.target.x * moving.w, moving.y + drag.target.y * moving.h] : arrow.tip
          const shape = arrowGeometry(arrow.start, tip, stroke)
          return (
            <g key={arrow.target}>
              <line x1={arrow.start[0]} y1={arrow.start[1]} x2={shape.shaftEnd[0]} y2={shape.shaftEnd[1]} stroke={settings.arrowColor} strokeWidth={stroke} />
              <path d={shape.head} fill={settings.arrowColor} />
              <circle className="editonly tip" cx={tip[0]} cy={tip[1]} r={8} onPointerDown={e => { e.stopPropagation(); onGrab(p.id, arrow.target) }}><title>Drag to move</title></circle>
            </g>
          )
        })}
      </g>
    )
  })
}

function MissingView({ rect, view, onFile }: { rect: Rect; view: View; onFile: (file: File) => void }) {
  return (
    <label className="missing noprint" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      + Add {VIEW_LABELS[view].toLowerCase()}
      <input type="file" hidden accept=".png,.jpg,.jpeg,.pdf,.svg" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
    </label>
  )
}

function MaterialsTable({ pack }: { pack: TechPack }) {
  return (
    <table className="sheettable">
      <thead><tr><th>Material</th><th>Image</th><th>Placement</th><th>Quantity</th></tr></thead>
      <tbody>{pack.materials.map(m => (
        <tr key={m.id} className={needsCheck(m) ? 'assumed' : ''}>
          <td><b>{m.name}</b>{m.composition && <div>{m.composition}</div>}</td>
          <td className="swatch">{m.swatch_asset_id ? <img src={assetUrl(m.swatch_asset_id)} alt="" /> : m.color_hex && <div style={{ background: m.color_hex }} />}</td>
          <td>{m.placement}</td>
          <td>{[m.quantity, m.unit].filter(v => v != null && v !== '').join(' ')}</td>
        </tr>
      ))}</tbody>
    </table>
  )
}

function MeasurementsTable({ pack }: { pack: TechPack }) {
  return (
    <table className="sheettable">
      <thead><tr><th>No.</th><th>Dimension</th><th>cm</th><th>Allowance</th></tr></thead>
      <tbody>{pack.measurements.map(m => <tr key={m.id}><td>{m.number}</td><td>{m.name}</td><td>{m.value_cm ?? ''}</td><td>{m.tolerance_cm ?? 'N/A'}</td></tr>)}</tbody>
    </table>
  )
}

const DRAWN = new Set<Page['kind']>(['flats', 'construction', 'internal_bom', 'measurements', 'colorways'])
const WITH_ARROWS = new Set<Page['kind']>(['construction', 'internal_bom'])
const WITH_TABLE = new Set<Page['kind']>(['internal_bom', 'measurements'])

export function Sheet({ pack, page, settings, tool, zoom, selected, actions }: {
  pack: TechPack; page: Page; settings: CanvasSettings; tool: Tool; zoom: number; selected?: string; actions: SheetActions
}) {
  const aspects = useAspects(pack)
  const svg = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const top = headerHeight(settings) + 22
  const table = WITH_TABLE.has(page.kind)
  const arrows = WITH_ARROWS.has(page.kind)
  const tableWidth = page.kind === 'measurements' ? 360 : 330
  const area: Rect = { x: 24, y: top, w: SHEET_W - 48 - (table ? tableWidth + 16 : 0), h: SHEET_H - top - 44 }
  const width = arrows ? (table ? 168 : 260) : table ? 270 : 420
  const drawing = { ...area, h: area.h - 8 }
  const figures = DRAWN.has(page.kind) ? fitPair(drawing, width, Object.fromEntries(page.views.map(v => [v, aspects.of(v)])), page.views) : {}
  const slots = fitPair(drawing, width, Object.fromEntries(page.views.map(v => [v, 0.61])), page.views)
  const missing = DRAWN.has(page.kind) ? page.views.filter(v => !pack.figures.some(f => f.view === v)) : []
  const font = settings.font.includes(' ') ? `'${settings.font}'` : settings.font
  const style = { charWidth: settings.textSize * (settings.font.includes('Mono') ? 0.6 : settings.upper ? 0.64 : 0.52), lineHeight: settings.textSize * 1.43 }
  const inputs = pack.callouts.filter(c => c.internal === (page.kind === 'internal_bom'))
    .map(c => ({ id: c.id, text: settings.upper ? c.text.toUpperCase() : c.text, targets: c.targets }))
  const placed = arrows ? placeCallouts(inputs, figures, area, style) : []

  const spot = (e: React.PointerEvent | React.MouseEvent): { target: Target; at: Point } | null => {
    const r = svg.current!.getBoundingClientRect()
    const at: Point = [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]
    const hit = (Object.entries(figures) as [View, Rect][]).find(([, f]) => at[0] >= f.x && at[0] <= f.x + f.w && at[1] >= f.y && at[1] <= f.y + f.h)
    return hit ? { at, target: { view: hit[0], x: (at[0] - hit[1].x) / hit[1].w, y: (at[1] - hit[1].y) / hit[1].h } } : null
  }
  const release = () => {
    if (drag) actions.onMoveTip(drag.id, drag.index, drag.target)
    setDrag(null)
  }

  return (
    <div className="sheet" style={{ width: SHEET_W, height: SHEET_H, fontFamily: font }}>
      <div hidden>{aspects.loaders}</div>
      <Header pack={pack} settings={settings} onSave={actions.onHeader} />
      <svg ref={svg} width={SHEET_W} height={SHEET_H} viewBox={`0 0 ${SHEET_W} ${SHEET_H}`} fontFamily={font} className={`tool-${tool}`}
        onClick={e => { const found = tool !== 'select' && spot(e); if (found) actions.onPoint(found.target, found.at) }}
        onPointerMove={e => { const found = drag && spot(e); if (found) setDrag({ ...drag, target: found.target }) }}
        onPointerUp={release} onPointerLeave={release}>
        <rect x={12} y={12} width={SHEET_W - 24} height={SHEET_H - 24} fill="none" stroke={RULE} />
        {(Object.entries(figures) as [View, Rect][]).map(([view, f]) => {
          const figure = pack.figures.find(item => item.view === view)!
          return (
            <g key={view}>
              <image href={figureUrl(pack.id, figure, page.kind === 'flats' || page.kind === 'colorways')} x={f.x} y={f.y} width={f.w} height={f.h} preserveAspectRatio="none" />
              <text x={f.x + f.w / 2} y={Math.min(f.y + f.h + 16, SHEET_H - 20)} textAnchor="middle" fontSize={10} fill={LABEL} letterSpacing=".14em">{VIEW_LABELS[view].toUpperCase()}</text>
            </g>
          )
        })}
        <Callouts placed={placed} pack={pack} settings={settings} selected={selected} drag={drag} figures={figures} onPick={actions.onPick}
          onGrab={(id, index) => tool === 'select' && setDrag({ id, index, target: pack.callouts.find(c => c.id === id)!.targets[index] })} />
      </svg>
      {missing.map(view => slots[view] && <MissingView key={view} rect={slots[view]} view={view} onFile={file => actions.onMissingView(view, file)} />)}
      {table && <div style={{ position: 'absolute', right: 24, top, width: tableWidth }}>{page.kind === 'measurements' ? <MeasurementsTable pack={pack} /> : <MaterialsTable pack={pack} />}</div>}
      {!DRAWN.has(page.kind) && <div className="emptypage" style={{ top }}>{page.kind === 'blank' ? '' : `${pageLabel(page.kind)}: this page type isn't built yet`}</div>}
    </div>
  )
}
