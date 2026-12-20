import { useState } from 'react'
import { COMMON_MEASUREMENTS } from '../lib/pages'
import { parseCm } from '../lib/shapes'
import type { Material, Measurement, StrokeKind } from '../lib/types'
import type { Pen } from './Sheet'

const KINDS: { kind: StrokeKind; label: string; hint: string }[] = [
  { kind: 'line', label: 'Line', hint: 'seams, edges' },
  { kind: 'stitch', label: 'Stitching', hint: 'dashed' },
  { kind: 'hidden', label: 'Hidden part', hint: 'red, e.g. pocket bag' },
]

const Head = ({ title, onClose }: { title: string; onClose: () => void }) => (
  <div className="ink" style={{ display: 'flex', alignItems: 'center', padding: '9px 14px' }}><span style={{ flex: 1, fontWeight: 500 }}>{title}</span><button type="button" className="mono esc" onClick={onClose}>esc</button></div>
)

export function DrawPalette({ pen, canUndo, style, onPen, onUndo, onClose }: { pen: Pen; canUndo: boolean; style: React.CSSProperties; onPen: (pen: Pen) => void; onUndo: () => void; onClose: () => void }) {
  return (
    <div className="palette" style={{ width: 250, ...style }} role="dialog" aria-label="Draw">
      <Head title="Draw on top" onClose={onClose} />
      <div style={{ padding: 8 }}>
        {KINDS.map(k => (
          <button key={k.kind} className={`alt ${pen.kind === k.kind ? 'on' : ''}`} onClick={() => onPen({ ...pen, kind: k.kind })}>
            <svg width="34" height="10" aria-hidden><line x1="1" y1="5" x2="33" y2="5" stroke={k.kind === 'hidden' ? '#C22A2A' : '#16191B'} strokeWidth="1.6" strokeDasharray={k.kind === 'stitch' ? '4 3' : undefined} /></svg>
            <span style={{ flex: 1, fontSize: 13 }}>{k.label}</span><span style={{ fontSize: 11.5, color: '#5B646B' }}>{k.hint}</span>
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', padding: '0 14px 10px' }}>
        <button className={`chk ${pen.curved ? 'on' : ''}`} onClick={() => onPen({ ...pen, curved: !pen.curved })}><span>{pen.curved ? '✓' : ''}</span>Curved</button>
        <span style={{ flex: 1 }} /><button onClick={onUndo} disabled={!canUndo} style={{ fontSize: 13, textDecoration: 'underline' }}>Undo last line</button>
      </div>
      <div className="palettenote">Click point by point. Double-click or press Enter to finish. Drag a point or a line to adjust it. Works on page 2, inside views and close-ups.</div>
    </div>
  )
}

export function MeasurePalette({ rows, style, onSave, onClose }: { rows: Measurement[]; style: React.CSSProperties; onSave: (row: { id?: string; name: string; value_cm: number | null; tolerance_cm: number | null }) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [cm, setCm] = useState('')
  const [allowance, setAllowance] = useState('')
  const existing = rows.find(r => r.name.toLowerCase() === name.trim().toLowerCase())
  const names = [...new Set([...rows.filter(r => !r.lines.length).map(r => r.name), ...COMMON_MEASUREMENTS])]
  const choose = (value: string) => {
    const row = rows.find(r => r.name.toLowerCase() === value.trim().toLowerCase())
    setName(value)
    if (row) { setCm(row.value_cm == null ? '' : String(row.value_cm)); setAllowance(row.tolerance_cm == null ? '' : String(row.tolerance_cm)) }
  }
  return (
    <form className="palette" style={{ width: 290, ...style }} aria-label="Measurement" onClick={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}
      onSubmit={e => { e.preventDefault(); if (name.trim()) onSave({ id: existing?.id, name: existing?.name ?? name.trim(), value_cm: parseCm(cm), tolerance_cm: parseCm(allowance) }) }}>
      <Head title="What does this line measure?" onClose={onClose} />
      <div style={{ padding: '12px 14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <input className="box text" style={{ gridColumn: '1 / 3' }} autoFocus list="measurement-names" value={name} maxLength={200} onChange={e => choose(e.target.value)} placeholder="e.g. Back depth" aria-label="Dimension" />
        <datalist id="measurement-names">{names.map(n => <option key={n} value={n} />)}</datalist>
        <input className="box text" value={cm} onChange={e => setCm(e.target.value)} placeholder="cm" inputMode="decimal" aria-label="cm" />
        <input className="box text" value={allowance} onChange={e => setAllowance(e.target.value)} placeholder="± allowance" inputMode="decimal" aria-label="Allowance" />
        <button className="ink" type="submit" disabled={!name.trim()} style={{ gridColumn: '1 / 3', padding: 8, fontSize: 13, fontWeight: 500 }}>{existing?.lines.length ? `Add second line to ${existing.number}` : 'Save'}</button>
      </div>
    </form>
  )
}

export function LabelPicker({ labels, current, style, onPick, onNew, onDelete, onAdjust, onClose }: { labels: Material[]; current: string | null; style: React.CSSProperties; onAdjust: (label: Material) => void; onPick: (id: string) => void; onNew: () => void; onDelete?: () => void; onClose: () => void }) {
  const chosen = labels.find(l => l.id === current)
  const slider = (name: string, key: 'marker_width' | 'marker_angle', least: number, most: number, step: number) => chosen && (
    <label className="markerfact">{name}<input type="range" min={least} max={most} step={step} defaultValue={chosen[key]} onPointerUp={e => onAdjust({ ...chosen, [key]: Number(e.currentTarget.value) })} onKeyUp={e => onAdjust({ ...chosen, [key]: Number(e.currentTarget.value) })} /></label>
  )
  return (
    <div className="palette" style={{ width: 270, ...style }} role="dialog" aria-label="Choose a label" onClick={e => e.stopPropagation()}>
      <Head title="Which label goes here?" onClose={onClose} />
      <div style={{ padding: 8 }}>
        {labels.map(l => <button key={l.id} className={`alt ${l.id === current ? 'on' : ''}`} onClick={() => onPick(l.id)}><span style={{ fontSize: 13 }}>{l.name}</span></button>)}
        <button className="alt" onClick={onNew}><span style={{ fontSize: 13 }}>+ New label</span></button>
        {slider('Size', 'marker_width', 0.04, 0.5, 0.01)}{slider('Angle', 'marker_angle', -90, 90, 5)}
        {onDelete && <button className="alt" onClick={onDelete} style={{ color: '#A3202F' }}><span style={{ fontSize: 13 }}>Take off the garment</span></button>}
      </div>
    </div>
  )
}
