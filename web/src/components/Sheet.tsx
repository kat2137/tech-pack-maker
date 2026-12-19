import { Fragment, useEffect, useRef, useState } from 'react'
import { detailUrl, figureUrl } from '../lib/api'
import { arrowGeometry, arrowToBox, detailGrid, fitPair, placeCallouts, SHEET_H, SHEET_W, type Figures, type Placed, type Point, type Rect } from '../lib/layout'
import { focusKey, focusOptions, focusValue, labelFocus, labelNote, labelShape, relativeSize } from '../lib/labels'
import { pageLabel, VIEW_LABELS } from '../lib/pages'
import { midpoint, pathOf, reshaped, simplified } from '../lib/shapes'
import type { CanvasSettings, Detail, Material, Measurement, Page, Stroke, StrokeKind, StyleFields, Target, TechPack, View } from '../lib/types'
import { Editable } from './Editable'
import { Header, headerHeight } from './Header'
import { LabelCards, type LabelActions } from './Labels'
import { BomTable, MeasurementsTable, needsCheck } from './tables'

const INK = '#16191B', RULE = '#D5D9DC', LABEL = '#8A9399', TEAL = '#129C8C', HIDDEN = '#C22A2A'
const WIDE = { aspect: 0.8, stretch: 1.18 }
const DETAILS_BESIDE_BOM = 2
const STILL = 2
const LABEL_VIEW = 280
const DEFAULT_RADIUS = 0.12, SMALLEST_RADIUS = 0.02, LARGEST_RADIUS = 0.6
const INSIDE: View[] = ['inner_front', 'inner_back']

export type Tool = 'select' | 'arrow' | 'library' | 'draw' | 'closeup' | 'measure' | 'fabric'
export interface Pen { kind: StrokeKind; curved: boolean }
export interface LabelHit { id: string; box: Rect }
export interface SheetActions extends LabelActions {
  onFocus: (page: Page, focus: string) => void
  onPick: (hit: LabelHit) => void
  onPoint: (target: Target, at: Point) => void
  onMoveTip: (calloutId: string, index: number, target: Target) => void
  onMissingView: (view: View, file: File) => void
  onOutline: (view: View) => void
  onHeader: (key: Exclude<keyof StyleFields, 'collection_id'>, value: string) => void
  onStroke: (key: string, points: { x: number; y: number }[]) => void
  onRemoveStroke: (key: string, index: number) => void
  onChangeStroke: (key: string, index: number, points: { x: number; y: number }[]) => void
  onSaveDetail: (detail: Detail) => void
  onCloseUp: (place: { view: View; x: number; y: number; radius: number }) => void
  onDetail: (detail: Detail) => void
  onRemoveDetail: (id: string) => void
  onMeasure: (view: View, points: { x: number; y: number }[], at: Point) => void
  onRemoveLine: (measurement: Measurement, index: number) => void
}

interface Plan { views: View[]; width: number; table: 'bom' | 'measurements' | 'labels' | null; tableWidth: number; details: Detail[]; perRow: number; arrows: boolean; filled: boolean }

export const detailsFitBesideBom = (pack: TechPack, count: number) => count <= DETAILS_BESIDE_BOM && !pack.figures.some(f => INSIDE.includes(f.view))

export function planPage(page: Page, pack: TechPack): Plan {
  const inside = INSIDE.filter(view => pack.figures.some(f => f.view === view))
  const beside = inside.length ? [] : pack.details.slice(0, DETAILS_BESIDE_BOM)
  const others = pack.details.slice(beside.length)
  const base: Plan = { views: page.views, width: 260, table: null, tableWidth: 0, details: [], perRow: 2, arrows: false, filled: false }
  switch (page.kind) {
    case 'flats': case 'colorways': return { ...base, width: 420, filled: true }
    case 'construction': return { ...base, arrows: true }
    case 'internal_bom': {
      return { ...base, arrows: true, table: 'bom', tableWidth: 345, width: 152, details: beside, views: beside.length ? [] : page.views, perRow: 1 }
    }
    case 'details': return { ...base, arrows: true, views: [], details: others, perRow: others.length === 1 ? 1 : 2 }
    case 'measurements': return { ...base, width: 270, table: 'measurements', tableWidth: 360 }
    case 'labels': {
      const focus = labelFocus(page.focus, pack)
      return { ...base, arrows: true, width: LABEL_VIEW, table: 'labels', tableWidth: 395, views: focus && !focus.detail ? [focus.view] : [] }
    }
    default: return { ...base, views: [] }
  }
}

function useAspects(pack: TechPack) {
  const [aspects, setAspects] = useState<Partial<Record<string, number>>>({})
  const learn = (...keys: string[]) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const aspect = e.currentTarget.naturalWidth / e.currentTarget.naturalHeight
    setAspects(a => ({ ...a, ...Object.fromEntries(keys.map(key => [key, aspect])) }))
  }
  const keyOf = (view: View) => { const f = pack.figures.find(item => item.view === view); return f && `${view}${f.image_key}` }
  return {
    of: (view: View) => { const key = keyOf(view); return key ? (aspects[key] ?? aspects[view]) : undefined },
    loaders: pack.figures.map(f => <img key={f.view + f.image_key} src={figureUrl(pack.id, f, false)} alt="" hidden onLoad={learn(f.view + f.image_key, f.view)} />),
  }
}

const within = (box: Rect) => (p: { x: number; y: number }): Point => [box.x + p.x * box.w, box.y + p.y * box.h]

function StrokePath({ stroke, box, onRemove }: { stroke: Pick<Stroke, 'kind' | 'curved' | 'points'>; box: Rect; onRemove?: () => void }) {
  const d = pathOf(stroke.points.map(within(box)), stroke.curved)
  return (
    <g>
      <path d={d} fill="none" stroke={stroke.kind === 'hidden' ? HIDDEN : INK} strokeWidth={stroke.kind === 'stitch' ? 1 : 1.3} strokeDasharray={stroke.kind === 'stitch' ? '4 2.5' : undefined} strokeLinecap="round" strokeLinejoin="round" />
      {onRemove && <path className="editonly grab" d={d} onDoubleClick={e => { e.stopPropagation(); onRemove() }}><title>Double-click to delete this line</title></path>}
    </g>
  )
}

function Dimension({ points, number, settings, onRemove }: { points: Point[]; number?: number; settings: CanvasSettings; onRemove?: () => void }) {
  const stroke = settings.arrowWidth * 1.2
  const first = arrowGeometry(points[1], points[0], stroke), last = arrowGeometry(points.at(-2)!, points.at(-1)!, stroke)
  const [x, y] = midpoint(points)
  const d = pathOf([first.shaftEnd, ...points.slice(1, -1), last.shaftEnd], true)
  return (
    <g>
      <path d={d} fill="none" stroke={settings.arrowColor} strokeWidth={stroke} /><path d={first.head} fill={settings.arrowColor} /><path d={last.head} fill={settings.arrowColor} />
      {number != null && <><rect x={x - 9} y={y - 8} width={18} height={14} fill="#fff" opacity={0.85} /><text x={x} y={y + 3} textAnchor="middle" fontSize={10} fontWeight={700} fill={settings.arrowColor}>{number}</text></>}
      {onRemove && <path className="editonly grab" d={pathOf(points, true)} onDoubleClick={e => { e.stopPropagation(); onRemove() }}><title>Double-click to delete this line</title></path>}
    </g>
  )
}

function Handles({ stroke, box, onGrab }: { stroke: Pick<Stroke, 'curved' | 'points'>; box: Rect; onGrab: (index: number | null, e: React.PointerEvent) => void }) {
  const quiet = (e: React.MouseEvent) => e.stopPropagation()
  const points = stroke.points.map(within(box))
  return (
    <g className="editonly">
      <path className="grab whole" d={pathOf(points, stroke.curved)} onPointerDown={e => onGrab(null, e)} onClick={quiet}><title>Drag to move</title></path>
      {points.map(([x, y], i) => <circle key={i} className="knob" cx={x} cy={y} r={4.5} onPointerDown={e => onGrab(i, e)} onClick={quiet}><title>Drag to reshape</title></circle>)}
    </g>
  )
}

function LabelMarker({ label, place, color, onGrab, onOpen }: { label: Material; place: Rect; color: string; onGrab: () => void; onOpen: () => void }) {
  return (
    <g transform={`rotate(${label.marker_angle} ${place.x + place.w / 2} ${place.y + place.h / 2})`} className="labelmarker" onPointerDown={e => { e.stopPropagation(); onGrab() }} onDoubleClick={e => { e.stopPropagation(); onOpen() }}>
      <rect x={place.x} y={place.y} width={place.w} height={place.h} fill="#fff" /><rect x={place.x} y={place.y} width={place.w} height={place.h} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.5}><title>Drag to move. Double-click for size and angle</title></rect>
    </g>
  )
}

function markerBox(label: Material, labels: Material[], at: { x: number; y: number }, box: Rect): Rect {
  const shape = labelShape(label), longest = label.marker_width * box.w * relativeSize(label, labels)
  const w = longest * Math.min(1, shape), h = longest * Math.min(1, 1 / shape)
  const [x, y] = within(box)(at)
  return { x: x - w / 2, y: y - h / 2, w, h }
}

interface Bend { key: string; index: number; point: number | null; from: Point; points: { x: number; y: number }[] }
interface Drag { id: string; index: number; target: Target; key: string }

function Callouts({ placed, pack, settings, selected, drag, figures, ends, onPick, onGrab }: {
  placed: Placed[]; pack: TechPack; settings: CanvasSettings; selected?: string; drag: Drag | null; figures: Figures
  ends?: (id: string, start: Point, at: { x: number; y: number }, box: Rect) => Point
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
          const moving = drag?.id === p.id && drag.index === arrow.target && figures[drag.key]
          const target = callout.targets[arrow.target]
          const box = figures[moving ? drag.key : target.detail_id ?? target.view]
          const tip: Point = ends && box ? ends(p.id, arrow.start, moving ? drag.target : target, box) : moving ? within(moving)(drag.target) : arrow.tip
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

function MissingView({ rect, view, outline, onFile, onOutline }: { rect: Rect; view: View; outline: boolean; onFile: (file: File) => void; onOutline: () => void }) {
  return (
    <div className="missing noprint" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      <label>+ Add {VIEW_LABELS[view].toLowerCase()}<input type="file" hidden accept=".png,.jpg,.jpeg,.pdf,.svg" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} /></label>
      {outline && <button onClick={onOutline}>Start from the {view === 'inner_front' ? 'front' : 'back'} outline</button>}
    </div>
  )
}

export function Sheet({ pack, page, settings, tool, pen, zoom, selected, actions }: {
  pack: TechPack; page: Page; settings: CanvasSettings; tool: Tool; pen: Pen; zoom: number; selected?: string; actions: SheetActions
}) {
  const aspects = useAspects(pack)
  const svg = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [path, setPath] = useState<{ key: string; points: Point[] } | null>(null)
  const [bend, setBend] = useState<Bend | null>(null)
  const bent = useRef(false)
  const pressed = useRef<Point | null>(null)
  const [cursor, setCursor] = useState<Point | null>(null)
  const [lens, setLens] = useState<{ view: View; center: Point; radius: number } | null>(null)
  const plan = planPage(page, pack)
  const top = headerHeight(settings) + 22
  const area: Rect = { x: 24, y: top, w: SHEET_W - 48 - (plan.table ? plan.tableWidth + 16 : 0), h: SHEET_H - top - 36 }
  const drawing = { ...area, h: area.h - 16 }
  const known = Object.fromEntries(plan.views.map(v => [v, aspects.of(v)]))
  const wide = page.kind !== 'labels' && Object.values(known).some(aspect => aspect && aspect > WIDE.aspect)
  const views = fitPair(drawing, plan.width * (wide ? WIDE.stretch : 1), known, plan.views)
  const slots = fitPair(drawing, plan.width, Object.fromEntries(plan.views.map(v => [v, 0.61])), plan.views)
  const missing = plan.views.filter(v => !pack.figures.some(f => f.view === v))
  const rows = plan.details.length ? detailGrid(area, plan.details.length, plan.perRow) : []
  const circles = Object.fromEntries(rows.flatMap(row => row.circles).map((circle, i) => [plan.details[i].id, circle]))
  const focus = page.kind === 'labels' ? labelFocus(page.focus, pack) : null
  const shownDetail = focus?.detail ? pack.details.find(d => d.id === focus.detail) : undefined
  const square = Math.min(LABEL_VIEW + 20, drawing.h)
  const inset: Rect | undefined = shownDetail && { x: drawing.x + (drawing.w - square) / 2, y: drawing.y + (drawing.h - square) / 2, w: square, h: square }
  const boxes: Figures = { ...views, ...circles, ...(inset && { [shownDetail!.id]: inset }) }
  const labels = pack.materials.filter(m => m.role === 'label')
  const labelOf = (id: string) => pack.materials.find(m => m.id === pack.callouts.find(c => c.id === id)?.material_id)
  const viewKeys = Object.keys(views) as View[]
  const font = settings.font.includes(' ') ? `'${settings.font}'` : settings.font
  const textStyle = { charWidth: settings.textSize * (settings.font.includes('Mono') ? 0.6 : settings.upper ? 0.64 : 0.52), lineHeight: settings.textSize * 1.43 }

  const keyOf = (target: Target) => target.detail_id ?? target.view
  const textOf = (c: TechPack['callouts'][number]) => {
    const label = c.material_id && pack.materials.find(m => m.id === c.material_id)
    const text = label ? labelNote(label) : c.text
    return settings.upper ? text.toUpperCase() : text
  }
  const belongs = (c: TechPack['callouts'][number]) => {
    if (page.kind === 'labels') return !!c.material_id && !!focus && c.targets.some(t => keyOf(t) === focusKey(focus))
    if (c.material_id) return false
    const inDetail = c.targets.some(t => t.detail_id)
    if (inDetail) return c.targets.some(t => t.detail_id && circles[t.detail_id])
    if (page.kind === 'internal_bom') return c.internal && !plan.details.length
    return page.kind === 'construction' && !c.internal
  }
  const inputs = plan.arrows ? pack.callouts.filter(belongs).map(c => ({ id: c.id, text: textOf(c), targets: c.targets.map(t => ({ view: keyOf(t), x: t.x, y: t.y })) })) : []
  const placed = rows.length
    ? rows.flatMap((row, r) => {
      const keys = plan.details.slice(r * plan.perRow, r * plan.perRow + row.circles.length).map(d => d.id)
      return placeCallouts(inputs.filter(i => i.targets.some(t => keys.includes(t.view))), Object.fromEntries(keys.map(key => [key, circles[key]])), row.area, textStyle)
    })
    : placeCallouts(inputs, inset ? { [shownDetail!.id]: inset } : views, area, textStyle)

  const pointAt = (e: React.PointerEvent | React.MouseEvent): Point => {
    const r = svg.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom]
  }
  const boxAt = ([x, y]: Point) => Object.entries(boxes).find(([, b]) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) as [string, Rect] | undefined
  const fraction = (box: Rect, [x, y]: Point) => ({ x: Math.min(1, Math.max(0, (x - box.x) / box.w)), y: Math.min(1, Math.max(0, (y - box.y) / box.h)) })
  const targetIn = (key: string, at: Point): Target => {
    const detail = pack.details.find(d => d.id === key)
    return { ...fraction(boxes[key]!, at), view: detail ? detail.view : key as View, detail_id: detail?.id ?? null }
  }
  const pathing = (tool === 'draw' && plan.arrows && page.kind !== 'labels') || (tool === 'measure' && page.kind === 'measurements')
  const finish = () => {
    if (!path) return
    const points = simplified(path.points)
    const box = boxes[path.key]
    setPath(null)
    if (points.length < 2 || !box) return
    const fractions = points.map(p => fraction(box, p))
    if (tool === 'measure') actions.onMeasure(path.key as View, fractions, midpoint(points))
    else actions.onStroke(path.key, fractions)
  }
  useEffect(() => { setPath(null); setLens(null) }, [tool])
  useEffect(() => {
    if (!path) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter') finish(); if (e.key === 'Escape') { e.stopImmediatePropagation(); setPath(null) } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  const bendStroke = (key: string, index: number, strokes: Stroke[]) => (point: number | null, e: React.PointerEvent) => {
    if (path) return
    e.stopPropagation()
    setCursor(null)
    setBend({ key, index, point, from: pointAt(e), points: strokes[index].points })
  }
  const bentPoints = (at: Point) => {
    const box = boxes[bend!.key]!
    return reshaped(bend!.points, bend!.point, { x: (at[0] - bend!.from[0]) / box.w, y: (at[1] - bend!.from[1]) / box.h })
  }
  const click = (e: React.MouseEvent) => {
    if (bent.current) { bent.current = false; return }
    if (tool === 'select' || tool === 'closeup') return
    const at = pointAt(e), hit = boxAt(at)
    if (!pathing) { if (hit) actions.onPoint(targetIn(hit[0], at), at); return }
    if (path) setPath({ ...path, points: [...path.points, at] })
    else if (hit) setPath({ key: hit[0], points: [at] })
  }
  const press = (e: React.PointerEvent) => {
    const at = pointAt(e), hit = boxAt(at)
    if (tool === 'closeup' && hit && viewKeys.includes(hit[0] as View)) setLens({ view: hit[0] as View, center: at, radius: 0 })
  }
  const move = (e: React.PointerEvent) => {
    const at = pointAt(e)
    if (bend) { setCursor(at); return }
    if (path) setCursor(at)
    if (lens) setLens({ ...lens, radius: Math.hypot(at[0] - lens.center[0], at[1] - lens.center[1]) })
    const hit = drag && boxAt(at)
    if (drag && hit) setDrag({ ...drag, key: hit[0], target: targetIn(hit[0], at) })
  }
  const release = (e: React.PointerEvent) => {
    const at = pointAt(e), from = pressed.current
    const moved = !!from && Math.hypot(at[0] - from[0], at[1] - from[1]) > STILL
    if (bend && moved) { bent.current = true; setTimeout(() => { bent.current = false }); actions.onChangeStroke(bend.key, bend.index, bentPoints(at)) }
    if (bend) { setBend(null); setCursor(null) }
    if (drag && moved) { const hit = boxAt(at); actions.onMoveTip(drag.id, drag.index, hit ? targetIn(hit[0], at) : drag.target) }
    if (lens) {
      const box = views[lens.view]!
      const radius = Math.hypot(at[0] - lens.center[0], at[1] - lens.center[1]) / box.w
      actions.onCloseUp({ view: lens.view, ...fraction(box, lens.center), radius: radius < SMALLEST_RADIUS ? DEFAULT_RADIUS : Math.min(LARGEST_RADIUS, radius) })
    }
    setDrag(null); setLens(null); pressed.current = null
  }
  const editing = tool === 'select' || undefined
  const drawStrokes = (key: string, strokes: Stroke[], box: Rect) => strokes.map((saved, i) => {
    const stroke = bend && cursor && bend.key === key && bend.index === i ? { ...saved, points: bentPoints(cursor) } : saved
    return (
      <Fragment key={i}>
        <StrokePath stroke={stroke} box={box} onRemove={editing && (() => actions.onRemoveStroke(key, i))} />
        {tool === 'draw' && !path && <Handles stroke={stroke} box={box} onGrab={bendStroke(key, i, strokes)} />}
      </Fragment>
    )
  })
  const live: Point[] = path ? [...path.points, ...(cursor ? [cursor] : [])] : []
  const showStrokes = (view: View) => page.kind === 'construction' || (page.kind === 'internal_bom' && INSIDE.includes(view)) || (page.kind === 'labels' && INSIDE.includes(view))

  return (
    <div className="sheet" style={{ width: SHEET_W, height: SHEET_H, fontFamily: font }}>
      <div hidden>{aspects.loaders}</div>
      <Header pack={pack} settings={settings} onSave={actions.onHeader} />
      <svg ref={svg} width={SHEET_W} height={SHEET_H} viewBox={`0 0 ${SHEET_W} ${SHEET_H}`} fontFamily={font} className={`tool-${tool}`}
        onClick={click} onDoubleClick={finish} onPointerDownCapture={e => { pressed.current = pointAt(e) }} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerLeave={release}>
        <rect x={12} y={12} width={SHEET_W - 24} height={SHEET_H - 24} fill="none" stroke={RULE} />
        {viewKeys.map(view => {
          const f = views[view]!, figure = pack.figures.find(item => item.view === view)!
          return (
            <g key={view}>
              <image href={figureUrl(pack.id, figure, plan.filled, focus?.inside)} x={f.x} y={f.y} width={f.w} height={f.h} preserveAspectRatio="none" />
              {showStrokes(view) && drawStrokes(view, figure.strokes, f)}
              <text x={f.x + f.w / 2} y={Math.min(f.y + f.h + 16, SHEET_H - 20)} textAnchor="middle" fontSize={10} fill={LABEL} letterSpacing=".14em">{(focus?.inside ? `Inside ${view}` : VIEW_LABELS[view]).toUpperCase()}</text>
              {tool === 'closeup' && pack.details.filter(d => d.view === view && !d.asset_id).map(d => <circle key={d.id} className="editonly" cx={f.x + d.x * f.w} cy={f.y + d.y * f.h} r={d.radius * f.w} fill="none" stroke={TEAL} strokeDasharray="4 3" />)}
            </g>
          )
        })}
        {inset && shownDetail && <><image href={detailUrl(pack.id, shownDetail)} x={inset.x} y={inset.y} width={inset.w} height={inset.h} /><text x={inset.x + inset.w / 2} y={inset.y + inset.h + 16} textAnchor="middle" fontSize={10} fill={LABEL} letterSpacing=".14em">{shownDetail.title.toUpperCase()}</text></>}
        {page.kind === 'labels' && inputs.flatMap(({ id }) => pack.callouts.find(c => c.id === id)!.targets.map((target, index) => {
          const moving = drag?.id === id && drag.index === index
          const box = boxes[moving ? drag.key : keyOf(target)]
          const open = placed.find(p => p.id === id)
          return box && <LabelMarker key={id + index} label={labelOf(id)!} place={markerBox(labelOf(id)!, labels, moving ? drag.target : target, box)} color={settings.arrowColor} onGrab={() => tool === 'select' && setDrag({ id, index, target, key: keyOf(target) })} onOpen={() => open && actions.onPick({ id, box: open.box })} />
        }))}
        {plan.details.map(d => {
          const c = circles[d.id], cx = c.x + c.w / 2, cy = c.y + c.h / 2, clip = `clip-${page.id}-${d.id}`
          return (
            <g key={d.id}>
              <clipPath id={clip}>{d.round ? <circle cx={cx} cy={cy} r={c.w / 2} /> : <rect x={c.x} y={c.y} width={c.w} height={c.h} />}</clipPath>
              <g clipPath={`url(#${clip})`}>
                <image href={detailUrl(pack.id, d)} x={c.x} y={c.y} width={c.w} height={c.h} />
                {drawStrokes(d.id, d.strokes, c)}
              </g>
              {d.round && <circle cx={cx} cy={cy} r={c.w / 2} fill="none" stroke={INK} strokeWidth={1.4} />}
              {needsCheck(d) && <rect className="editonly" x={c.x - 4} y={c.y - 4} width={c.w + 8} height={c.h + 8} rx={3} fill="none" stroke={TEAL} strokeWidth={1.2} strokeDasharray="4 3" pointerEvents="none" />}
            </g>
          )
        })}
        {page.kind === 'measurements' && pack.measurements.flatMap(m => m.lines.map((line, i) => {
          const box = views[line.view]
          return box && <Dimension key={m.id + i} points={line.points.map(within(box))} number={m.number} settings={settings} onRemove={editing && (() => actions.onRemoveLine(m, i))} />
        }))}
        <Callouts placed={placed} pack={pack} settings={settings} selected={selected} drag={drag} figures={boxes} ends={page.kind === 'labels' ? (id, start, at, box) => arrowToBox(start, markerBox(labelOf(id)!, labels, at, box)) : undefined} onPick={actions.onPick}
          onGrab={(id, index) => { const target = pack.callouts.find(c => c.id === id)!.targets[index]; if (tool === 'select') setDrag({ id, index, target, key: keyOf(target) }) }} />
        {live.length > 1 && (tool === 'measure' ? <Dimension points={live} settings={settings} /> : <StrokePath stroke={{ ...pen, points: live.map(([x, y]) => ({ x, y })) }} box={{ x: 0, y: 0, w: 1, h: 1 }} />)}
        {lens && <circle cx={lens.center[0]} cy={lens.center[1]} r={Math.max(4, lens.radius)} fill="rgba(18,156,140,.08)" stroke={TEAL} strokeWidth={1.6} />}
      </svg>
      {plan.details.map(d => {
        const c = circles[d.id]
        return (
          <Fragment key={d.id}>
            <div className="detailtitle" style={{ left: c.x - 40, top: c.y + c.w + 6, width: c.w + 80 }}><Editable value={d.title} label="Close-up title" className="plain" placeholder="Double-click to name this close-up" onSave={title => actions.onDetail({ ...d, title })} /></div>
            <button className="detailsave noprint" style={{ left: c.x + c.w / 2 - 45, top: c.y + c.w + 21 }} onClick={() => actions.onSaveDetail(d)}>Save to library</button>
            <button className="detailremove noprint" style={{ left: c.x + c.w - 22, top: c.y }} onClick={() => actions.onRemoveDetail(d.id)} aria-label="Remove close-up" title="Remove close-up">✕</button>
          </Fragment>
        )
      })}
      {missing.map(view => slots[view] && (
        <MissingView key={view} rect={slots[view]!} view={view} outline={INSIDE.includes(view) && pack.figures.some(f => f.view === view.replace('inner_', ''))}
          onFile={file => actions.onMissingView(view, file)} onOutline={() => actions.onOutline(view)} />
      ))}
      {plan.table && (
        <div style={{ position: 'absolute', right: 24, top, width: plan.tableWidth }}>
          {plan.table === 'bom' ? <BomTable pack={pack} height={SHEET_H - top - 24} actions={actions} /> : plan.table === 'labels' ? <LabelCards pack={pack} shown={new Set(inputs.map(i => labelOf(i.id)!.id))} color={settings.arrowColor} actions={actions} /> : <MeasurementsTable pack={pack} height={SHEET_H - top - 24} actions={actions} />}
        </div>
      )}
      {focus && (
        <label className="focuspick noprint" style={{ left: area.x + 4, top: top - 6 }}>Shown on
          <select value={focusValue(page.focus, pack)!} onChange={e => actions.onFocus(page, e.target.value)}>{focusOptions(pack).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
      )}
      {page.kind === 'labels' && !focus && <div className="emptypage noprint" style={{ top }}>Add a front or back drawing first</div>}
      {page.kind === 'details' && !plan.details.length && <div className="emptypage noprint" style={{ top }}>{pack.details.length > 0 && 'The first two details sit beside the BOM. '}Pick a drawing from the library, or choose the magnifier and drag a circle over a detail on page 2</div>}
      {!plan.views.length && !plan.details.length && page.kind !== 'labels' && page.kind !== 'details' && page.kind !== 'blank' && <div className="emptypage noprint" style={{ top }}>{pageLabel(page.kind)}: this page type isn't built yet</div>}
    </div>
  )
}
